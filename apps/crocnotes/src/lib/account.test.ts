import { beforeEach, expect, test, vi } from "vitest";
import { toShelf } from "./docs";
import { toHands } from "./hands";
import { otherAccount, run, SYNC_KEY, type Work } from "./sync";

const { rows, upsert } = vi.hoisted(() => ({ rows: [] as unknown[], upsert: vi.fn() }));
vi.mock("./supabase", () => ({
  supabase: {
    schema: () => ({
      from: () => ({
        select: () => ({ eq: () => Promise.resolve({ data: rows, error: null }) }),
        upsert: (sent: unknown) => {
          upsert(sent);
          return Promise.resolve({ error: null });
        },
      }),
    }),
  },
}));

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
});
beforeEach(() => {
  store.clear();
  rows.length = 0;
  upsert.mockClear();
});

const written = (id: string, text: string) => toShelf({ docs: [{ id, text, updatedAt: 1 }] });

test("the first sync after signing in keeps both sides", async () => {
  const theirs = written("b", "in the account").docs[0];
  rows.push({ id: "b", kind: "doc", data: theirs, updated_at: 1 });
  let work: Work = { hands: toHands(null), shelf: written("a", "on this device") };
  await run(
    "me",
    () => work,
    (next) => (work = next),
  );

  expect(work.shelf.docs.map((doc) => doc.id).sort()).toEqual(["a", "b"]);
  const sent = upsert.mock.calls[0]?.[0] as { id: string }[];
  expect(sent.map((row) => row.id)).toContain("a");
  expect(otherAccount("me")).toBe(false);
});

test("work synced to someone else's account is held back", () => {
  expect(otherAccount("me")).toBe(false);
  store.set(SYNC_KEY, JSON.stringify({ user: "them", at: 1, base: {} }));
  expect(otherAccount("me")).toBe(true);
});
