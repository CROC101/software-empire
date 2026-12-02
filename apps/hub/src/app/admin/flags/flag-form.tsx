"use client";

import { useActionState, useState } from "react";
import { ConfirmButton } from "../confirm";
import { Toast } from "../toast";
import { saveFlag, type FlagState } from "./actions";

const field = "cw-glass w-full rounded-xl bg-background px-3 py-2 text-base";
const button =
  "min-h-10 rounded-lg border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50";

export const ROLLOUT = [
  ["off", "ปิด"],
  ["admins", "แอดมิน"],
  ["testers", "แอดมิน + ผู้ทดสอบ"],
  ["on", "ทุกคน"],
] as const;

export type Rollout = (typeof ROLLOUT)[number][0];
export type Flag = {
  key: string;
  note: string;
  rollout: Rollout;
  testers: { id: string; email: string | null }[];
};

/** One flag: who gets it, a note, and the test accounts. Without `flag` it creates a new one. */
export function FlagForm({ flag }: { flag?: Flag }) {
  const [state, act, pending] = useActionState<FlagState, FormData>(saveFlag, null);
  const [rollout, setRollout] = useState<Rollout>(flag?.rollout ?? "off");
  const title = flag ? flag.key : "flag ใหม่";
  return (
    <form action={act} className="cw-glass grid gap-3 rounded-2xl p-4">
      {flag ? (
        <div className="flex items-center justify-between gap-2">
          <h3 className="break-all font-mono font-bold">{flag.key}</h3>
          <input type="hidden" name="key" value={flag.key} />
        </div>
      ) : (
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">ชื่อ flag (a-z 0-9 - _ .)</span>
          <input
            name="key"
            required
            maxLength={48}
            pattern="[a-z0-9][a-z0-9_.\-]{0,47}"
            autoComplete="off"
            spellCheck={false}
            placeholder="new-feed"
            className={`${field} font-mono`}
          />
        </label>
      )}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">ใครเห็น {title}</legend>
        {ROLLOUT.map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:font-bold"
          >
            <input
              type="radio"
              name="rollout"
              value={value}
              defaultChecked={rollout === value}
              onChange={() => setRollout(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1 text-sm">
        <span className="sr-only">โน้ต</span>
        <input
          name="note"
          maxLength={200}
          defaultValue={flag?.note}
          placeholder="flag นี้คุมอะไร"
          className={field}
        />
      </label>
      {rollout === "testers" && (
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">ผู้ทดสอบ (อีเมลหรือ ID บรรทัดละคน สูงสุด 50)</span>
          <textarea
            name="testers"
            rows={3}
            defaultValue={flag?.testers.map((t) => t.id).join("\n")}
            spellCheck={false}
            className={`${field} font-mono text-sm`}
          />
          {flag && flag.testers.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {flag.testers.map((t) => t.email ?? "บัญชีที่ถูกลบ").join(" · ")}
            </span>
          )}
        </label>
      )}
      {/* other rollouts keep the saved testers so switching back does not lose them */}
      {rollout !== "testers" && flag && (
        <input type="hidden" name="testers" value={flag.testers.map((t) => t.id).join("\n")} />
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {flag && (
          <ConfirmButton
            name="intent"
            value="delete"
            typed
            title={`ลบ ${flag.key}?`}
            body="โค้ดที่ถาม flag นี้จะเห็นว่าปิด จนกว่าจะสร้างชื่อเดิมใหม่"
            disabled={pending}
            className={`${button} text-destructive`}
          >
            ลบ
          </ConfirmButton>
        )}
        <ConfirmButton
          name="intent"
          value="save"
          ask={rollout === "on" && flag?.rollout !== "on"}
          title={`เปิด ${title} ให้ทุกคน?`}
          body="ทุกคนที่เข้าเว็บจะเห็นฟีเจอร์นี้ทันที รวมคนที่ไม่ได้ล็อกอิน"
          disabled={pending}
          className={button}
        >
          {flag ? "บันทึก" : "สร้าง"}
        </ConfirmButton>
      </div>
      <Toast state={state} />
    </form>
  );
}
