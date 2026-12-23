import { useEffect, useState } from "react";
import { load, type Kind, type Kinds } from "./data";

/** One list from the data files. `list` is null while it loads. */
export function useList<K extends Kind>(kind: K) {
  const [got, setGot] = useState<{ kind: K; list: Kinds[K][] | null }>();
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let gone = false;
    load(kind).then(
      (list) => !gone && setGot({ kind, list }),
      () => !gone && setGot({ kind, list: null }),
    );
    return () => {
      gone = true;
    };
  }, [kind, turn]);
  const mine = got?.kind === kind ? got : undefined;
  return {
    list: mine?.list ?? null,
    failed: mine?.list === null,
    retry: () => {
      setGot(undefined);
      setTurn((n) => n + 1);
    },
  };
}
