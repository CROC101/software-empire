import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "./app";
import { LETTERS } from "./components/flock";
import { parts } from "./components/rig";
import type { SharedPc } from "./lib/api";
import { SAMPLE_A, SAMPLE_B } from "./lib/sample";

const db = vi.hoisted(() => ({
  user: null as { id: string } | null,
  rows: [] as SharedPc[],
  share: vi.fn(),
  stop: vi.fn(),
}));
vi.mock("./lib/session", () => ({
  useSession: () => ({ user: db.user, ready: true }),
  signInUrl: () => "https://hub.test/login",
  loadSupabase: () => Promise.resolve({}),
}));
vi.mock("@empire/core/presence", () => ({ startBeacon: () => ({ page: vi.fn(), stop: vi.fn() }) }));
vi.mock("./lib/api", () => ({
  fetchShared: () => Promise.resolve(db.rows),
  sharePc: db.share,
  stopSharing: db.stop,
}));

vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

const row = (id: string, label: string, more: Partial<SharedPc>): SharedPc => ({
  id,
  label,
  scan: SAMPLE_B.scan,
  updated_at: "2026-12-23T00:00:00Z",
  online: false,
  mine: false,
  ...more,
});
const scanFile = (body: string) => new File([body], "pc-scan.json", { type: "application/json" });
const pc1 = () => screen.getByRole("region", { name: "PC1 เครื่องเรา" });
const pc2 = () => screen.getByRole("region", { name: "PC2 เครื่องคนอื่น" });

beforeEach(() => {
  db.user = null;
  db.rows = [];
  db.share.mockReset().mockResolvedValue(undefined);
  db.stop.mockReset().mockResolvedValue(undefined);
});

test("all 44 consonants stay on the stage", () => {
  expect(new Set(LETTERS.map((l) => l.name.charAt(0))).size).toBe(44);
  for (const { x, y } of LETTERS) {
    expect(x).toBeGreaterThan(2);
    expect(x).toBeLessThan(98);
    expect(y).toBeGreaterThan(10);
    expect(y).toBeLessThan(95);
  }
});

test("signed out: samples are labelled and sharing is not offered", () => {
  render(<App />);
  expect(within(pc1()).getByText("PC1 (ตัวอย่าง)")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "แชร์เครื่องนี้" })).toBeNull();
  expect(within(pc2()).getByRole("link", { name: "เข้าสู่ระบบ" })).toHaveAttribute(
    "href",
    "https://hub.test/login",
  );
});

test("a file that is not a scan says so and changes nothing", async () => {
  render(<App />);
  await userEvent.upload(within(pc1()).getByLabelText(/เปิดไฟล์/), scanFile("{}"));
  expect(await within(pc1()).findByRole("alert")).toBeInTheDocument();
  expect(within(pc1()).getByText("PC1 (ตัวอย่าง)")).toBeInTheDocument();
});

test("signed in: open my scan, share it, then compare with someone online", async () => {
  db.user = { id: "me" };
  db.rows = [row("1", "โน้ตบุ๊กฟ้า", { online: true }), row("2", "เครื่องแล็บ", {})];
  render(<App />);
  await userEvent.click(await within(pc2()).findByRole("button", { name: /โน้ตบุ๊กฟ้า/ }));
  expect(
    within(pc2()).getByText("ออนไลน์อยู่ 1 เครื่อง จากที่แชร์ไว้ 2 เครื่อง"),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /มีแค่ โน้ตบุ๊กฟ้า/ })).toBeInTheDocument();
  expect(screen.getByText(/เครื่องอื่นที่แชร์ไว้ 2 เครื่อง/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "แนะนำให้ โน้ตบุ๊กฟ้า" }));
  expect(screen.getByLabelText("คำสั่งติดตั้งใน โน้ตบุ๊กฟ้า")).toHaveTextContent("claude plugin");

  await userEvent.upload(
    within(pc1()).getByLabelText(/เปิดไฟล์/),
    scanFile(JSON.stringify(SAMPLE_A.scan)),
  );
  await userEvent.click(await within(pc1()).findByRole("button", { name: "แชร์เครื่องนี้" }));
  expect(db.share).toHaveBeenCalledWith("me", "PC1", SAMPLE_A.scan);
});

test("my shared setup loads by itself and can be taken back", async () => {
  db.user = { id: "me" };
  db.rows = [row("9", "เครื่องฉัน", { mine: true })];
  render(<App />);
  await userEvent.click(await within(pc1()).findByRole("button", { name: "เลิกแชร์" }));
  expect(db.stop).toHaveBeenCalledWith("me");
  // my own row is not offered as someone else's computer
  expect(within(pc2()).queryByRole("button", { name: /เครื่องฉัน/ })).toBeNull();
});

test("the drawn case fits its slots and still counts every plugin", () => {
  const plugin = (name: string, on: boolean) => ({ name, on, version: "", market: "", repo: "" });
  const skill = (name: string) => ({ name, state: "auto" as const, from: "" });
  const seven = parts({
    ...SAMPLE_A.scan,
    plugins: [plugin("off", false), ..."abcdef".split("").map((n) => plugin(n, true))],
    skills: Array.from({ length: 11 }, (_, i) => skill(`s${i}`)),
  });
  expect(seven.cards).toEqual(["a", "b", "c", "d"]);
  expect(seven.more).toBe(3);
  expect(seven.sticks).toBe(2);
  const none = parts({ ...SAMPLE_A.scan, plugins: [], mcp: [], skills: [] });
  expect(none).toEqual({ cards: [], more: 0, sticks: 0, ports: [] });
});

test("a part of the case opens its list below", async () => {
  render(<App />);
  await userEvent.click(within(pc2()).getByRole("link", { name: /^MCP/ }));
  expect(screen.getByRole("button", { name: "MCP" })).toHaveAttribute("aria-pressed", "true");
});
