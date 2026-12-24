import { describe, expect, it } from "vitest";
import { newDoc } from "./doc";
import { cut, joiner, openRoom, type Connect, type Peer } from "./room";

/** Tabs without a browser: what one sends, the others hear at once. */
function hub(): Connect {
  const all = new Set<(data: unknown) => void>();
  return (_room, hear, ready) => {
    all.add(hear);
    queueMicrotask(ready);
    return {
      send: (data) => {
        for (const other of all) if (other !== hear) other(structuredClone(data));
      },
      close: () => all.delete(hear),
    };
  };
}

const join = (via: Connect, seed = null as ReturnType<typeof newDoc> | null, state = "") => {
  const box = { state, peers: [] as Peer[] };
  const room = openRoom({
    room: "r",
    name: "x",
    state: state || null,
    seed,
    via,
    changed: () => undefined,
    peers: (peers) => (box.peers = peers),
    keep: (next) => (box.state = next),
  });
  return { room, box };
};
// long enough for queued edits to go out
const settle = () => new Promise((done) => setTimeout(done, 400));
const box = (id: string, text: string) => ({ id, page: 0, x: 1, y: 1, text });

describe("a shared room", () => {
  it("gives a newcomer the work and merges edits made at once", async () => {
    const via = hub();
    const start = newDoc({ id: "r", text: "hello", boxes: [box("a", "one")] });
    const host = join(via, start);
    await settle();
    const guest = join(via);
    await settle();
    expect(guest.room.read(newDoc()).text).toBe("hello");

    const seen = guest.room.read(newDoc());
    host.room.write(start, { ...start, text: "hello world" });
    guest.room.write(seen, { ...seen, text: "oh hello", boxes: [...seen.boxes, box("b", "two")] });
    await settle();
    for (const side of [host, guest]) {
      const doc = side.room.read(newDoc());
      expect(doc.text).toBe("oh hello world");
      expect(doc.boxes.map((b) => b.id)).toEqual(["a", "b"]);
    }

    // undo takes back your own change only
    host.room.history.undo();
    await settle();
    expect(guest.room.read(newDoc()).text).toBe("oh hello");
    expect(host.box.peers).toHaveLength(1);

    // a closed page takes its name along
    guest.room.leave();
    await settle();
    expect(host.box.peers).toHaveLength(0);
    host.room.close();
    guest.room.close();
  });

  it("does not double the text when somebody comes back", async () => {
    const via = hub();
    const host = join(via, newDoc({ id: "r", text: "abc" }));
    await settle();
    host.room.close();
    const back = join(via, null, host.box.state);
    const guest = join(via);
    await settle();
    expect(guest.room.read(newDoc()).text).toBe("abc");
    back.room.close();
    guest.room.close();
  });

  it("puts a big message back together", () => {
    const read = joiner();
    const message = { t: "update" as const, u: "x".repeat(250_000) };
    const parts = cut(message);
    expect(parts.length).toBe(3);
    expect(parts.map(read).at(-1)).toEqual(message);
  });
});

describe("leaving early", () => {
  it("sends nothing when the wire comes up after the room was left", async () => {
    let sent = 0;
    const room = join(
      (_room, _hear, ready) => {
        queueMicrotask(ready);
        return { send: () => sent++, close: () => undefined };
      },
      newDoc({ id: "r", text: "abc" }),
    );
    room.room.close();
    await settle();
    expect(sent).toBe(0);
  });
});
