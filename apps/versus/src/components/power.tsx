import { useState } from "react";
import { CopyBox } from "@/components/copy-box";
import type { SharedPc } from "@/lib/api";
import { advice, having, NEEDS, type JobNeed } from "@/lib/compare";
import { nameOf } from "@/lib/sample";
import type { Pc } from "@/lib/scan";

const SHOW = 5;

/** "Frontend: TypeScript, React" for each field that has something in the list. */
function byJob(needs: JobNeed[]) {
  const map = new Map<string, string[]>();
  for (const { job, label } of needs) map.set(job, [...(map.get(job) ?? []), label]);
  return [...map];
}

export function Power({ a, b, others }: { a: Pc; b: Pc; others: SharedPc[] }) {
  const [picked, setPicked] = useState(0);
  const sides = [a, b].map((pc, i) => ({
    pc,
    tone: i ? "g" : undefined,
    ready: having(pc.scan, "ready"),
  }));
  const target = picked ? b : a;
  const { tips, rest } = advice(target.scan);
  const top = tips.slice(0, SHOW);
  const half = having(target.scan, "half");
  const totals = others.map((r) => having(r.scan, "ready").length);
  const mine = having(a.scan, "ready").length;

  return (
    <section aria-labelledby="h-power" className="vs-part">
      <div className="vs-bar">
        <h2 id="h-power">Claude ของใครทำได้มากกว่า</h2>
      </div>
      <div className="vs-tray">
        <div className="vs-sheet">
          <dl className="vs-total">
            {sides.map(({ pc, tone, ready }) => (
              <div key={pc.id}>
                <dt>{nameOf(pc)}</dt>
                <dd>
                  <mark className={tone}>{ready.length}</mark> จาก {NEEDS.length} เรื่อง
                </dd>
              </div>
            ))}
          </dl>
          <div className="vs-story">
            {totals.length > 0 && (
              <p>
                เครื่องอื่นที่แชร์ไว้ {totals.length} เครื่อง พร้อมใช้เฉลี่ย{" "}
                {Math.round(totals.reduce((x, y) => x + y, 0) / totals.length)} เรื่อง {a.label}{" "}
                ทำได้มากกว่า {totals.filter((t) => t < mine).length} เครื่อง
              </p>
            )}
            {sides.map(({ pc, tone, ready }, i) => {
              const only = ready.filter((n) => !sides[1 - i]?.ready.includes(n));
              return (
                <div key={pc.id}>
                  <h3>
                    <mark className={tone}>{pc.label}</mark> ทำได้เครื่องเดียว {only.length} เรื่อง
                  </h3>
                  <ul className="vs-can">
                    {byJob(only).map(([job, labels]) => (
                      <li key={job}>
                        <b>{job}</b> {labels.join(", ")}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
        <div className="vs-sheet">
          <div className="vs-strip" role="group" aria-label="แนะนำให้เครื่องไหน">
            {sides.map(({ pc }, i) => (
              <button
                key={pc.id}
                type="button"
                className="vs-tab"
                aria-pressed={i === picked}
                onClick={() => {
                  setPicked(i);
                }}
              >
                แนะนำให้ {pc.label}
              </button>
            ))}
          </div>
          {half.length > 0 && (
            <p className="vs-tip-note">
              มีอยู่แล้ว แค่เปิดหรือเข้าสู่ระบบก็ใช้ได้: {half.map((n) => n.label).join(", ")}
            </p>
          )}
          <ol className="vs-tips">
            {top.map(({ name, kind, note, adds }) => (
              <li key={kind + name}>
                <b>{name}</b>
                <span>{kind}</span>
                <em>เพิ่ม {adds.length} เรื่อง</em>
                <p>
                  {adds.length > 5
                    ? byJob(adds)
                        .map(([job, labels]) => `${job} ${labels.length}`)
                        .join(", ")
                    : adds.map((n) => n.label).join(", ")}
                  {note && <small>{note}</small>}
                </p>
              </li>
            ))}
          </ol>
          <div className="vs-fill">
            <h3>ติดตั้งใน {target.label}</h3>
            {top.length > 0 && (
              <p>
                ครบทั้ง {top.length} ตัวจะพร้อมใช้{" "}
                {having(target.scan, "ready").length + top.reduce((n, t) => n + t.adds.length, 0)}{" "}
                จาก {NEEDS.length} เรื่อง ลบบรรทัดที่ไม่ต้องการออกได้ เปิดดู repo
                ก่อนติดตั้งทุกครั้ง
              </p>
            )}
            {rest.length > 0 && (
              <p>
                ยังไม่มีแหล่งติดตั้งที่ตรวจแล้ว {rest.length} เรื่อง:{" "}
                {rest.map((n) => n.label).join(", ")}
              </p>
            )}
            {top.length > 0 && (
              <CopyBox
                key={target.id}
                label={`คำสั่งติดตั้งใน ${target.label}`}
                text={[...new Set(top.flatMap((t) => t.run))].join("\n")}
                action="คัดลอกคำสั่ง"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
