// @vitest-environment node
import { expect, test, vi } from "vitest";
import { fromHash } from "./lib/link";
import * as entry from "./worker";

const worker = entry.default;

const env = {
  ASSETS: { fetch: vi.fn(async () => new Response("page")) },
  HUB: { fetch: vi.fn(async () => new Response(null, { status: 204 })) },
};
type Answer = {
  result?: {
    isError?: boolean;
    tools?: { name: string }[];
    prompts?: { name: string }[];
    messages?: { content: { text: string } }[];
    content?: { text: string }[];
    serverInfo?: { name: string };
  };
  error?: { message: string };
};

async function ask(method: string, params: object): Promise<Answer> {
  const response = await worker.fetch(
    new Request("https://notes.test/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    env,
  );
  const body = await response.text();
  return JSON.parse(/^data: (.*)$/m.exec(body)?.[1] ?? body) as Answer;
}
const call = (args: object) => ask("tools/call", { name: "write_handwriting", arguments: args });

test("an AI client can start up and find the tool", async () => {
  const hello = await ask("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  expect(hello.result?.serverInfo?.name).toBeTruthy();
  const list = await ask("tools/list", {});
  expect(list.result?.tools?.map((t) => t.name)).toEqual(["write_handwriting"]);
});

test("writing returns a link that opens the same note, and the SVG when it is short", async () => {
  const { result } = await call({ text: "ที่นี่ 漢", ink: "red" });
  const [first, svg] = result?.content ?? [];
  expect(first?.text).toContain("漢");
  expect(svg?.text).toMatch(/^<svg /);
  const link = /^https:\/\/notes\.test\/(#\S+)/.exec(first?.text ?? "");
  expect(await fromHash(link?.[1] ?? "")).toMatchObject({
    text: "ที่นี่ 漢",
    look: { ink: "red" },
  });
  expect((await call({ text: "ก".repeat(900) })).result?.content).toHaveLength(1);
});

test("text over the limit is refused", async () => {
  const { result, error } = await call({ text: "ก".repeat(4001) });
  expect(result?.isError ?? Boolean(error)).toBe(true);
});

test("everything else goes to the page", async () => {
  const response = await worker.fetch(new Request("https://notes.test/"), env);
  expect(await response.text()).toBe("page");
});

test("exports only the handler, or the Worker does not start", () => {
  expect(Object.keys(entry)).toEqual(["default"]);
});

test("offers skills as prompts, and writes with a made-up hand unless told not to", async () => {
  const list = await ask("prompts/list", {});
  expect(list.result?.prompts?.map((p) => p.name)).toContain("study_notes");
  const got = await ask("prompts/get", { name: "letter", arguments: { topic: "แม่" } });
  expect(got.result?.messages?.[0]?.content.text).toContain("แม่");
  const svg = async (croc?: string) =>
    (await call({ text: "กขค", croc })).result?.content?.[1]?.text ?? "";
  const mixed = await svg();
  expect(mixed).toMatch(/^<svg /);
  expect(mixed).not.toBe(await svg("off"));
  expect(mixed).toBe(await svg("mixed"));
});

test("a font file is passed through for this site only, and nothing else is", async () => {
  const get = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("zip"));
  const ask = (path: string, site = "same-origin") =>
    worker.fetch(
      new Request(`https://notes.test${path}`, { headers: { "sec-fetch-site": site } }),
      env,
    );
  expect(await (await ask("/f0nt-file/a/b.zip")).text()).toBe("zip");
  expect((get.mock.calls[0]?.[0] as URL).href).toBe(
    "https://www.f0nt.com/wp-content/files/a/b.zip",
  );
  expect((await ask("/f0nt-file/a/b.zip", "cross-site")).status).toBe(404);
  expect((await ask("/f0nt-file/..%2f..%2fwp-login.php")).status).toBe(404);
  expect((await ask("/f0nt-file/x.php")).status).toBe(404);
  expect(get).toHaveBeenCalledTimes(1);
});
