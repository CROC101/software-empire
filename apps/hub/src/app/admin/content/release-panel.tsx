"use client";

import { useActionState } from "react";
import { releaseAction, type SaveState } from "../actions";
import { ConfirmButton } from "../confirm";
import { Toast } from "../toast";

const button =
  "min-h-10 rounded-lg border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50";

export type Release = {
  id: number;
  kind: "baseline" | "publish" | "rollback";
  rollbackOf: number | null;
  at: string;
};

const labelOf = (r: Release) =>
  r.kind === "baseline"
    ? "ก่อนเผยแพร่ครั้งแรก"
    : r.kind === "publish"
      ? "เผยแพร่"
      : `ย้อนกลับไป #${r.rollbackOf ?? "?"}`;

/** The page's draft (publish / throw away) and its release history (roll back to any of them). */
export function ReleasePanel({
  app,
  page,
  pending,
  releases,
}: {
  app: string;
  page: string;
  pending: string[];
  releases: Release[];
}) {
  const [state, act, busy] = useActionState<SaveState, FormData>(releaseAction, null);

  return (
    <form action={act} className="cw-glass grid gap-3 rounded-2xl p-4">
      <input type="hidden" name="app" value={app} />
      <input type="hidden" name="page" value={page} />
      {pending.length > 0 ? (
        <>
          <div>
            <h2 className="font-black">ร่างที่ยังไม่เผยแพร่ {pending.length} รายการ</h2>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {pending.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <ConfirmButton
              name="intent"
              value="discard"
              title="ทิ้งร่างนี้?"
              body="การแก้ที่ยังไม่เผยแพร่ของหน้านี้จะหายทั้งหมด หน้าเว็บยังเป็นแบบเดิม"
              disabled={busy}
              className={`${button} text-destructive`}
            >
              ทิ้งร่าง
            </ConfirmButton>
            <ConfirmButton
              name="intent"
              value="publish"
              title="เผยแพร่หน้านี้?"
              body="ทุกคนจะเห็นการเปลี่ยนแปลงทันที ถ้าไม่ชอบ ย้อนกลับได้จากประวัติด้านล่าง"
              disabled={busy}
              className="cw-btn-blue min-h-10 rounded-xl px-5 text-sm font-bold disabled:opacity-60"
            >
              เผยแพร่
            </ConfirmButton>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">ไม่มีร่างค้าง หน้าเว็บตรงกับที่เห็นด้านล่าง</p>
      )}

      {releases.length > 0 && (
        <details className="border-t pt-3">
          <summary className="cursor-pointer text-sm font-semibold">
            ประวัติการเผยแพร่ ({releases.length} ล่าสุด)
          </summary>
          <ol className="mt-2 grid gap-2">
            {releases.map((r, i) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  <span className="font-mono text-muted-foreground">#{r.id}</span> {labelOf(r)} ·{" "}
                  <span className="text-muted-foreground">{r.at}</span>
                </span>
                {i === 0 ? (
                  <span className="text-xs text-muted-foreground">ฉบับที่ขึ้นเว็บอยู่</span>
                ) : (
                  <ConfirmButton
                    name="intent"
                    value={`restore:${r.id}`}
                    title={`ย้อนกลับไปฉบับ #${r.id}?`}
                    body="หน้าเว็บจะกลับเป็นแบบฉบับนั้นทันที ร่างที่ค้างอยู่ไม่หาย"
                    disabled={busy}
                    className={button}
                  >
                    ย้อนกลับ
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
      <Toast state={state} />
    </form>
  );
}
