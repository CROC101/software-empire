"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

type Result = { ok: boolean; message: string } | null | undefined;

/**
 * The answer to a save, in the corner: read aloud, gone after 4 s when it worked; an error stays
 * until closed so the reason can be read. A new result (a new object) shows again.
 */
export function Toast({ state }: { state: Result }) {
  const [closed, setClosed] = useState<Result>(null);
  const shown = state && state !== closed ? state : null;

  useEffect(() => {
    if (!state?.ok) return;
    const timer = setTimeout(() => setClosed(state), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:left-auto"
    >
      {shown && (
        <p
          className={`cw-glass pointer-events-auto flex max-w-sm items-start gap-3 rounded-xl bg-background px-4 py-3 text-sm shadow-lg ${
            shown.ok ? "" : "text-destructive"
          }`}
        >
          <span className="flex-1">{shown.message}</span>
          <button
            type="button"
            onClick={() => setClosed(shown)}
            aria-label="ปิดข้อความ"
            className="-m-1 rounded-md p-1 text-muted-foreground hover:bg-accent"
          >
            <X aria-hidden className="size-4" />
          </button>
        </p>
      )}
    </div>
  );
}
