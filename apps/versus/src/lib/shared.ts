import { startBeacon } from "@empire/core/presence";
import { useCallback, useEffect, useState } from "react";
import { fetchShared, type SharedPc } from "./api";
import { loadSupabase } from "./session";

const REFRESH_MS = 60_000;

/** Setups shared on the site, re-read every minute while the page is visible. Signed-in users only. */
export function useShared(userId: string | undefined) {
  const [state, setState] = useState<{ rows: SharedPc[]; failed: boolean; ready: boolean }>({
    rows: [],
    failed: false,
    ready: false,
  });
  const refresh = useCallback(async () => {
    try {
      const rows = await fetchShared();
      setState({ rows, failed: false, ready: true });
    } catch (error) {
      console.warn("โหลดรายชื่อเครื่องไม่สำเร็จ", error);
      setState((s) => ({ ...s, failed: true, ready: true }));
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    let beacon: ReturnType<typeof startBeacon> | undefined;
    // the beacon is what marks this user online for everyone else
    void loadSupabase()
      .then((supabase) => {
        if (!live) return;
        beacon = startBeacon(supabase, "versus");
        beacon.page(location.pathname);
      })
      .then(refresh);
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, REFRESH_MS);
    return () => {
      live = false;
      clearInterval(timer);
      beacon?.stop();
    };
  }, [userId, refresh]);

  return { ...state, rows: userId ? state.rows : [], refresh };
}
