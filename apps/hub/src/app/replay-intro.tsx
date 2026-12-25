"use client";

import { ORBIT_INTRO_EVENT } from "@empire/ui/components/orbit-intro";
import { useState } from "react";

/** Quiet link under the page: the opening film once more, and whose maps it flies over. */
export function ReplayIntro() {
  const [blocked, setBlocked] = useState(false);
  return (
    <p aria-live="polite" className="pb-24 text-center motion-reduce:hidden">
      <button
        type="button"
        className="min-h-11 px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        onClick={() => {
          // the film needs WebGL2: say so instead of doing nothing
          if (document.createElement("canvas").getContext("webgl2"))
            window.dispatchEvent(new Event(ORBIT_INTRO_EVENT));
          else setBlocked(true);
        }}
      >
        {blocked ? "เบราว์เซอร์นี้เล่นฉากเปิดไม่ได้" : "ดูฉากเปิดอีกครั้ง"}
      </button>
      <span className="block text-xs text-muted-foreground">ภาพโลกจาก NASA Earth Observatory</span>
    </p>
  );
}
