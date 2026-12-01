"use client";

import { Eye } from "lucide-react";
import { useState, useTransition } from "react";
import { revealContact } from "../actions";

type Shown = { email: string | null; phone: string | null };

/** Masked email from the server; the full one (and phone) only after a click, which is logged. */
export function RevealContact({ target, masked }: { target: string; masked: string | null }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  if (shown) {
    return (
      <p className="mt-1 break-all text-muted-foreground">
        {shown.email ?? "ไม่มีอีเมล"}
        {shown.phone && <span className="tabular-nums"> · {shown.phone}</span>}
      </p>
    );
  }
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted-foreground">
      <span className="break-all">{masked ?? "ไม่มีอีเมล"}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await revealContact(target);
            setFailed(!r);
            if (r) setShown(r);
          })
        }
        className="cw-glass flex min-h-10 items-center gap-1 rounded-md px-3 text-sm font-semibold text-foreground disabled:opacity-60"
      >
        <Eye aria-hidden className="size-4" />
        {pending ? "กำลังเปิด" : "แสดงอีเมล/เบอร์"}
      </button>
      <span className="text-xs">ทุกครั้งที่กดจะถูกบันทึก</span>
      {failed && (
        <span role="alert" className="text-sm text-destructive">
          แสดงไม่สำเร็จ
        </span>
      )}
    </p>
  );
}
