"use client";

import { Button } from "@empire/ui";
import { useActionState } from "react";
import { saveProfile, type ProfileState } from "./actions";

const input =
  "w-full rounded-lg border bg-background px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";

// the columns of the rows below it (page.tsx)
const row = "grid gap-x-12 gap-y-1.5 sm:grid-cols-[18rem_minmax(0,1fr)]";

export function ProfileForm({ name, bio }: { name: string; bio: string }) {
  const [state, save, saving] = useActionState<ProfileState, FormData>(saveProfile, null);
  return (
    <form action={save} className="grid gap-5">
      <label className={row}>
        <span className="text-sm font-medium sm:pt-3">ชื่อที่แสดง</span>
        <input
          name="display_name"
          defaultValue={name}
          required
          maxLength={60}
          autoComplete="nickname"
          className={input}
        />
      </label>
      <label className={row}>
        <span className="text-sm font-medium sm:pt-3">แนะนำตัว</span>
        <textarea name="bio" defaultValue={bio} maxLength={280} rows={4} className={input} />
        <span className="text-xs text-muted-foreground sm:col-start-2">ไม่เกิน 280 ตัวอักษร</span>
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:ml-84">
        <Button type="submit" disabled={saving} className="cw-btn-blue h-11 px-6 font-semibold">
          {saving ? "กำลังบันทึก…" : "บันทึก"}
        </Button>
        <p
          role="status"
          className={
            state?.ok === false ? "text-sm text-destructive" : "text-sm text-muted-foreground"
          }
        >
          {state?.message}
        </p>
      </div>
    </form>
  );
}
