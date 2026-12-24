import { tr } from "./lang";
/** Copies this browser's handwriting, documents and card to the signed-in account and back. */
import { useCallback, useEffect, useRef, useState } from "react";
import { CARD_KEY, toCard } from "./card";
import { toDoc, type Doc } from "./doc";
import { SHELF_KEY, toShelf, type Shelf } from "./docs";
import { HANDS_KEY, toHands, toSet, type Hands, type HandSet } from "./hands";
import { merge, type Base } from "./merge";
import { supabase } from "./supabase";
import type { Item } from "./trash";

export const SYNC_KEY = "crocnotes-sync";

export type Work = { hands: Hands; shelf: Shelf };
type Synced = { user: string; at: number; base: Base };

export function lastSync(user: string): Synced | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null") as Synced | null;
    return saved?.user === user ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Like merge, but what the app made by itself and nobody touched is never uploaded, and it gives
 * way when the account already has something of that kind.
 */
export function combine<T extends Item>(
  local: T[],
  remote: T[],
  base: Base,
  copy: (loser: T) => T,
  untouched: (item: T) => boolean,
) {
  const fresh = local.filter((item) => base[item.id] === undefined && untouched(item));
  const result = merge(
    local.filter((item) => !fresh.includes(item)),
    remote,
    base,
    copy,
  );
  if (!result.items.some((item) => item.deletedAt === null)) result.items.push(...fresh);
  return result;
}

const sample = toDoc(null);
export const emptySet = (set: HandSet) =>
  set.deletedAt === null &&
  !set.writer &&
  !Object.keys(set.hand).length &&
  /^(ลายมือของฉัน|My handwriting) \d+$/.test(set.name);
export const sampleDoc = (doc: Doc) =>
  doc.deletedAt === null &&
  !doc.title &&
  (!doc.text || doc.text === sample.text) &&
  !doc.boxes.length &&
  !doc.comments.length &&
  !doc.notes.length &&
  !doc.items.length &&
  !doc.strokes.length;

const table = () => {
  if (!supabase) throw new Error("no supabase");
  return supabase.schema("crocnotes").from("items");
};

/** Work last synced to someone else's account is never uploaded without a click. */
export function otherAccount(user: string): boolean {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null") as Synced | null;
    return !!saved && saved.user !== user;
  } catch {
    return false;
  }
}

export async function run(user: string, local: () => Work, apply: (next: Work) => void) {
  const { data, error } = await table().select("id,kind,data,updated_at").eq("user_id", user);
  if (error) throw error;

  // read after the download, so nothing written meanwhile is lost
  const { hands, shelf } = local();
  // a list missing from this browser was cleared, not emptied by hand: remove nothing for it
  const stored = [HANDS_KEY, SHELF_KEY].every((key) => localStorage.getItem(key) !== null);
  const base = (stored && lastSync(user)?.base) || {};
  const stamp = <T>(kind: string, read: (raw: unknown) => T) =>
    data
      .filter((row) => row.kind === kind)
      .map((row) => ({ ...read(row.data), id: row.id, updatedAt: row.updated_at }));

  const sets = combine(
    hands.sets,
    stamp("hand", toSet),
    base,
    (loser) => ({
      ...loser,
      id: crypto.randomUUID(),
      name: tr(`${loser.name} (สำเนา)`, `${loser.name} (copy)`).slice(0, 40),
    }),
    emptySet,
  );
  const docs = combine(
    shelf.docs,
    stamp("doc", toDoc),
    base,
    (loser) => ({
      ...loser,
      id: crypto.randomUUID(),
      title: tr(`${loser.title} (สำเนา)`, `${loser.title} (copy)`),
    }),
    sampleDoc,
  );
  const next = {
    hands: toHands({ active: hands.active, sets: sets.items }),
    shelf: toShelf({ active: shelf.active, docs: docs.items }),
  };
  // throws when storage is full, before anything is recorded as synced (and so deletable later)
  localStorage.setItem(HANDS_KEY, JSON.stringify(next.hands));
  localStorage.setItem(SHELF_KEY, JSON.stringify(next.shelf));
  apply(next);

  // one card per account: the newer one wins
  const card = toCard(JSON.parse(localStorage.getItem(CARD_KEY) ?? "null"));
  const theirs = data.find((row) => row.kind === "card");
  if (theirs && theirs.updated_at > card.updatedAt) {
    localStorage.setItem(
      CARD_KEY,
      JSON.stringify({ ...toCard(theirs.data), updatedAt: theirs.updated_at }),
    );
  }
  const mine =
    card.updatedAt > (theirs?.updated_at ?? 0)
      ? [{ kind: "card", item: { ...card, id: "card" } }]
      : [];

  const rows = [
    ...sets.push.map((item) => ({ kind: "hand", item })),
    ...docs.push.map((item) => ({ kind: "doc", item })),
    ...mine,
  ].map(({ kind, item }) => ({
    user_id: user,
    id: item.id,
    kind,
    data: item,
    updated_at: item.updatedAt,
  }));

  if (rows.length) {
    const sent = await table().upsert(rows, { onConflict: "user_id,id" });
    if (sent.error) throw sent.error;
  }
  const gone = [...sets.remove, ...docs.remove];
  if (gone.length) {
    const removed = await table().delete().eq("user_id", user).in("id", gone);
    if (removed.error) throw removed.error;
  }
  const at = Date.now();
  localStorage.setItem(
    SYNC_KEY,
    JSON.stringify({ user, at, base: { ...sets.base, ...docs.base } } satisfies Synced),
  );
}

/** Removes everything CrocNotes holds, in the account first and then here. Not the account itself. */
export async function eraseAll(user: string) {
  const { error } = await table().delete().eq("user_id", user);
  if (error) throw error;
  for (const key of Object.keys(localStorage)) {
    if (/^(crocnotes|goodnotes)/.test(key)) localStorage.removeItem(key);
  }
}

/** `card` only has to change whenever the card is saved; the card itself is read from storage. */
export function useSync(
  user: string | undefined,
  work: Work,
  apply: (next: Work) => void,
  card: number,
) {
  const latest = useRef({ ...work, card });
  const applyRef = useRef(apply);
  useEffect(() => {
    latest.current = { ...work, card };
    applyRef.current = apply;
  });
  const busy = useRef(false);
  const again = useRef(false);
  const started = useRef<string | undefined>(undefined);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  // what the server has acknowledged, and for whom
  const [done, setDone] = useState<(Work & { card: number; user: string }) | null>(null);

  const sync = useCallback(async () => {
    if (!user) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    setState("busy");
    try {
      let sent = latest.current;
      do {
        again.current = false;
        sent = latest.current;
        await run(
          user,
          () => (sent = latest.current),
          (next) => {
            // applying an equal copy would start another sync, for ever
            const { hands, shelf } = sent;
            if (JSON.stringify(next) === JSON.stringify({ hands, shelf })) return;
            sent = latest.current = { ...next, card: sent.card };
            applyRef.current(next);
          },
        );
        setDone({ ...sent, user });
        // a change made while this was running goes up too
      } while ((again.current as boolean) && latest.current !== sent);
      setState("idle");
    } catch {
      setState("failed");
    } finally {
      busy.current = false;
    }
  }, [user]);

  const { hands, shelf } = work;
  const held = !!user && done?.user !== user && otherAccount(user);
  const pending =
    !done ||
    done.user !== user ||
    done.hands !== hands ||
    done.shelf !== shelf ||
    done.card !== card;

  // at once after signing in, then a few seconds after the last change
  useEffect(() => {
    if (!user || otherAccount(user)) return;
    const timer = setTimeout(
      () => {
        started.current = user;
        void sync();
      },
      started.current === user ? 5000 : 0,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [user, hands, shelf, card, sync]);

  // whatever is still waiting goes when the tab is left or the network comes back
  useEffect(() => {
    if (!user || held || !pending) return;
    const flush = () => void sync();
    const hidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    addEventListener("online", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      removeEventListener("online", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [user, held, pending, sync]);

  return { sync, state, pending, held };
}
