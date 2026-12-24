/** Working on one document together: the shared state, what travels, and who is here. */
import * as Y from "yjs";
import { MAX_TEXT, toDoc, type Doc } from "./doc";
import { supabase } from "./supabase";

const LISTS = ["strokes", "boxes", "items", "comments", "notes"] as const;
const FIELDS = ["title", "look", "pages"] as const;
type Entry = { v: unknown; at: number };

/** Strokes have no id, so the line itself is its name. */
const keyOf = (value: unknown) => {
  const { id, page, ink, w, d } = value as Record<string, string | number | undefined>;
  return String(id ?? [page, ink, w, d].join("|"));
};

const isHigh = (code: number) => code >= 0xd800 && code <= 0xdbff;

/** Writes what changed between two versions of the screen, and only that. */
export function push(ydoc: Y.Doc, before: Doc | null, after: Doc, origin: unknown = "local") {
  ydoc.transact(() => {
    const fields = ydoc.getMap("fields");
    for (const name of FIELDS)
      if (!before || JSON.stringify(before[name]) !== JSON.stringify(after[name]))
        fields.set(name, after[name]);

    const was = before?.text ?? "";
    const now = after.text;
    if (was !== now) {
      let head = 0;
      while (head < was.length && was[head] === now[head]) head++;
      if (head && isHigh(was.charCodeAt(head - 1))) head--;
      let tail = 0;
      while (
        tail < was.length - head &&
        tail < now.length - head &&
        was[was.length - 1 - tail] === now[now.length - 1 - tail]
      )
        tail++;
      if (tail && isHigh(was.charCodeAt(was.length - tail - 1))) tail--;
      const text = ydoc.getText("text");
      const at = Math.min(head, text.length);
      text.delete(at, Math.min(was.length - head - tail, text.length - at));
      text.insert(at, now.slice(head, now.length - tail));
    }

    for (const name of LISTS) {
      const map = ydoc.getMap<Entry>(name);
      const old = new Map((before?.[name] ?? []).map((v) => [keyOf(v), JSON.stringify(v)]));
      const next = new Map((after[name] as unknown[]).map((v) => [keyOf(v), v]));
      for (const key of old.keys()) if (!next.has(key)) map.delete(key);
      // positions are only rewritten when the order itself changed, so others' edits survive
      const kept = [...old.keys()].filter((key) => next.has(key));
      const moved = [...next.keys()]
        .filter((key) => old.has(key))
        .some((key, i) => key !== kept[i]);
      let top = Math.max(0, ...[...map.values()].map((entry) => entry.at));
      let i = 0;
      for (const [key, v] of next) {
        i++;
        const entry = map.get(key);
        if (moved) map.set(key, { v, at: i });
        else if (!old.has(key)) map.set(key, { v, at: ++top });
        else if (old.get(key) !== JSON.stringify(v)) map.set(key, { v, at: entry?.at ?? ++top });
      }
    }
  }, origin);
}

/** The shared state as a document. Everything from others is checked like stored work. */
export function pull(ydoc: Y.Doc, local: Doc): Doc {
  const lists = Object.fromEntries(
    LISTS.map((name) => [
      name,
      [...ydoc.getMap<Entry>(name).entries()]
        .sort(([a, x], [b, y]) => x.at - y.at || (a < b ? -1 : 1))
        .map(([, entry]) => entry.v),
    ]),
  );
  return toDoc({
    ...local,
    ...Object.fromEntries(ydoc.getMap("fields")),
    ...lists,
    text: ydoc.getText("text").toJSON().slice(0, MAX_TEXT),
    updatedAt: Date.now(),
  });
}

export const toBase64 = (bytes: Uint8Array) => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
};
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export type Cursor = { page: number; x: number; y: number };
export type Peer = { id: string; name: string; cursor: Cursor | null; seen: number };

type Message =
  | { t: "hello"; sv: string }
  | { t: "update"; u: string }
  | { t: "here"; id: string; name: string; cursor: Cursor | null }
  | { t: "bye"; id: string };
type Part = { t: "part"; id: string; i: number; n: number; s: string };

/** Realtime refuses big messages; pictures make updates big. */
const PART = 100_000;
const MAX_PARTS = 80;

export function cut(message: Message): (Message | Part)[] {
  const whole = JSON.stringify(message);
  if (whole.length <= PART) return [message];
  const id = crypto.randomUUID();
  const n = Math.ceil(whole.length / PART);
  return Array.from({ length: n }, (_, i) => ({
    t: "part" as const,
    id,
    i,
    n,
    s: whole.slice(i * PART, (i + 1) * PART),
  }));
}

export function joiner() {
  const waiting = new Map<string, string[]>();
  return (raw: unknown): Message | null => {
    const m = (typeof raw === "object" && raw ? raw : {}) as Message | Part;
    if (m.t !== "part") return typeof m.t === "string" ? m : null;
    const { id, i, n, s } = m;
    if (typeof s !== "string" || !Number.isInteger(n) || n < 1 || n > MAX_PARTS) return null;
    if (!Number.isInteger(i) || i < 0 || i >= n) return null;
    const parts = waiting.get(id) ?? Array.from({ length: n }, () => "");
    parts[i] = s;
    waiting.set(id, parts);
    if (parts.some((part) => !part)) return null;
    waiting.delete(id);
    try {
      return JSON.parse(parts.join("")) as Message;
    } catch {
      return null;
    }
  };
}

export type Wire = { send: (data: unknown) => void; close: () => void };
export type Connect = (room: string, hear: (data: unknown) => void, ready: () => void) => Wire;

/** Supabase when it is set up; otherwise between the tabs of this browser. */
export const connect: Connect = (room, hear, ready) => {
  const name = `crocnotes:${room}`;
  if (!supabase) {
    const tabs = new BroadcastChannel(name);
    tabs.onmessage = (e) => {
      hear(e.data);
    };
    queueMicrotask(ready);
    return {
      send: (data) => {
        tabs.postMessage(data);
      },
      close: () => {
        tabs.close();
      },
    };
  }
  const client = supabase;
  const channel = client.channel(name);
  channel
    .on("broadcast", { event: "m" }, ({ payload }) => {
      hear(payload);
    })
    .subscribe((status) => {
      const joined: string = status;
      if (joined === "SUBSCRIBED") ready();
    });
  return {
    send: (data) => {
      void channel.send({ type: "broadcast", event: "m", payload: data });
    },
    close: () => {
      void client.removeChannel(channel);
    },
  };
};

const GONE = 12_000;

/** One person's place in a room. `seed` is given only by the one who starts sharing. */
export function openRoom(options: {
  room: string;
  name: string;
  state: string | null;
  seed: Doc | null;
  changed: () => void;
  peers: (peers: Peer[]) => void;
  keep: (state: string) => void;
  via?: Connect;
}) {
  const { room, name, state, seed, changed, peers, keep, via = connect } = options;
  const ydoc = new Y.Doc();
  if (state) Y.applyUpdate(ydoc, fromBase64(state), "stored");
  else if (seed) push(ydoc, null, seed, "stored");

  const me = crypto.randomUUID();
  const here = new Map<string, Peer>();
  let cursor: Cursor | null = null;
  let ready = false;
  let closed = false;
  const read = joiner();

  const has = () => ydoc.getMap("fields").size > 0;
  const save = () => {
    if (has()) keep(toBase64(Y.encodeStateAsUpdate(ydoc)));
  };
  const send = (message: Message) => {
    if (ready) for (const piece of cut(message)) wire.send(piece);
  };
  // Realtime counts one event per receiver (free plan: 100 a second), so a full room sends less often
  const gap = () => Math.max(150, (here.size + 1) ** 2 * 20);
  let queued: Uint8Array[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (queued.length) send({ t: "update", u: toBase64(Y.mergeUpdates(queued)) });
    queued = [];
  };
  const tell = () => {
    peers([...here.values()]);
  };
  const announce = () => {
    send({ t: "here", id: me, name, cursor });
  };
  const hello = () => {
    send({ t: "hello", sv: toBase64(Y.encodeStateVector(ydoc)) });
  };

  const hear = (raw: unknown) => {
    const message = read(raw);
    if (!message) return;
    try {
      if (message.t === "hello") {
        if (has())
          send({ t: "update", u: toBase64(Y.encodeStateAsUpdate(ydoc, fromBase64(message.sv))) });
        announce();
      } else if (message.t === "update") {
        const first = !has();
        Y.applyUpdate(ydoc, fromBase64(message.u), "remote");
        // somebody who was away may hold edits the room has not seen
        if (first) hello();
      } else if (message.t === "here") {
        const { id, cursor: c } = message;
        if (typeof id !== "string" || typeof message.name !== "string") return;
        const ok = c && [c.page, c.x, c.y].every(Number.isFinite);
        const known = here.has(id);
        here.set(id, {
          id,
          name: message.name.slice(0, 30),
          cursor: ok ? { page: c.page, x: c.x, y: c.y } : null,
          seen: Date.now(),
        });
        if (!known) announce();
        tell();
      } else {
        here.delete(message.id);
        tell();
      }
    } catch {
      // a broken message from somebody else is dropped
    }
  };

  const wire = via(room, hear, () => {
    // a room can be left before the wire is up
    if (closed) return;
    ready = true;
    hello();
    // our own stored edits, for those already inside
    if (has()) send({ t: "update", u: toBase64(Y.encodeStateAsUpdate(ydoc)) });
    announce();
  });

  const mine = new Y.UndoManager(
    [ydoc.getText("text"), ydoc.getMap("fields"), ...LISTS.map((name) => ydoc.getMap(name))],
    { trackedOrigins: new Set(["local"]), captureTimeout: 600 },
  );

  ydoc.on("update", (update: Uint8Array, origin: unknown) => {
    if (origin !== "remote") {
      queued.push(update);
      timer ??= setTimeout(flush, gap());
    }
    save();
    changed();
  });
  save();

  const beat = setInterval(() => {
    for (const [id, peer] of here) if (Date.now() - peer.seen > GONE) here.delete(id);
    tell();
    announce();
    if (!has()) hello();
  }, 4000);

  let moved = 0;
  const leave = () => {
    flush();
    send({ t: "bye", id: me });
  };
  return {
    ydoc,
    has,
    write: (before: Doc, after: Doc) => {
      if (has()) push(ydoc, before, after);
    },
    read: (local: Doc) => pull(ydoc, local),
    point: (next: Cursor | null) => {
      cursor = next;
      if (next && Date.now() - moved < gap() * 2) return;
      moved = Date.now();
      announce();
    },
    history: {
      keep: (fresh = false) => {
        if (fresh) mine.stopCapturing();
      },
      undo: () => {
        mine.undo();
      },
      redo: () => {
        mine.redo();
      },
      get canUndo() {
        return mine.undoStack.length > 0;
      },
      get canRedo() {
        return mine.redoStack.length > 0;
      },
    },
    /** the page is going away: hand over the last edits and take the name off the list */
    leave,
    close: () => {
      closed = true;
      clearInterval(beat);
      leave();
      wire.close();
      ydoc.destroy();
    },
  };
}
export type Room = ReturnType<typeof openRoom>;
