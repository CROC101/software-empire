/** The room a `#live=` link points at, kept open for as long as the link is in the address bar. */
import { useEffect, useRef, useState } from "react";
import type { Doc } from "./doc";
import { openRoom, type Peer, type Room } from "./room";

const fromHash = () => /^#live=([\w-]{8,64})$/.exec(location.hash)?.[1] ?? null;

export function useLiveRoom(
  name: string,
  onDoc: (id: string, read: (local: Doc) => Doc) => void,
  onJoin: (id: string) => void,
) {
  const [id, setId] = useState(fromHash);
  const [room, setRoom] = useState<Room | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  // only whoever pressed Share fills the room; everybody else receives it
  const seed = useRef<Doc | null>(null);

  useEffect(() => {
    const read = () => {
      setId(fromHash());
    };
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("hashchange", read);
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    const key = `crocnotes-live:${id}`;
    onJoin(id);
    const next: Room = openRoom({
      room: id,
      name,
      state: localStorage.getItem(key),
      seed: seed.current?.id === id ? seed.current : null,
      changed: () => {
        if (next.has()) onDoc(id, next.read);
      },
      peers: setPeers,
      keep: (state) => {
        try {
          localStorage.setItem(key, state);
        } catch {
          // storage is full: others in the room still hold the work
        }
      },
    });
    setRoom(next);
    window.addEventListener("pagehide", next.leave);
    if (next.has()) onDoc(id, next.read);
    return () => {
      window.removeEventListener("pagehide", next.leave);
      next.close();
      setRoom(null);
      setPeers([]);
    };
    // the room belongs to the link; a new name or callback must not reconnect it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return {
    id,
    room,
    peers,
    share: (doc: Doc) => {
      seed.current = doc;
      location.hash = `live=${doc.id}`;
    },
    leave: () => {
      history.replaceState(null, "", location.pathname);
      setId(null);
    },
  };
}
