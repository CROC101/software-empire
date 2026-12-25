"use client";

import { ORBIT_INTRO_EVENT } from "@empire/ui/components/orbit-intro";

/** Quiet link under the page: the opening film once more, and whose maps it flies over. */
export function ReplayIntro() {
  return (
    <p className="pb-24 text-center motion-reduce:hidden">
      <button
        type="button"
        className="min-h-11 px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        onClick={() => {
          window.dispatchEvent(new Event(ORBIT_INTRO_EVENT));
        }}
      >
        ดูฉากเปิดอีกครั้ง
      </button>
      <span className="block text-xs text-muted-foreground">ภาพโลกจาก NASA Earth Observatory</span>
    </p>
  );
}
