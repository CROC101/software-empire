import { Button, Input } from "@empire/ui";
import { useState } from "react";
import { commands, compare, type Item, type Side } from "@/lib/compare";
import { nameOf } from "@/lib/sample";
import type { Kind, Mcp, Pc } from "@/lib/scan";

const KINDS: Record<Kind, string> = { plugins: "ปลั๊กอิน", mcp: "MCP", skills: "สกิล" };
const MCP_STATE: Record<Mcp["status"], string> = {
  ok: "ต่อติด",
  auth: "รอเข้าสู่ระบบ",
  off: "ปิดอยู่",
  fail: "ต่อไม่ติด",
  project: "มีเฉพาะบางโปรเจกต์",
  unknown: "ยังไม่ได้ตรวจ",
};
const PAGE = 120;

function detail(item: Item): string {
  if ("status" in item) return MCP_STATE[item.status];
  const parts =
    "on" in item
      ? [item.on ? "เปิดอยู่" : "ปิดอยู่", item.version, item.repo]
      : [
          { auto: "Claude เรียกเอง", manual: "พิมพ์เรียกเอง", off: "ปิดอยู่" }[item.state],
          item.from && `จาก ${item.from}`,
        ];
  return parts.filter(Boolean).join(", ");
}
const weak = (items: Item[]) =>
  items.filter((x) => ("on" in x && !x.on) || ("status" in x && x.status !== "ok"));

export function Diff({ a, b }: { a: Pc; b: Pc }) {
  const [kind, setKind] = useState<Kind>("plugins");
  const [side, setSide] = useState<Side>("a");
  const [find, setFind] = useState("");
  const [max, setMax] = useState(PAGE);
  const diff = compare(a.scan[kind], b.scan[kind]);
  const query = find.trim().toLowerCase();
  const rows = diff[side].filter(({ item }) => item.name.toLowerCase().includes(query));
  const sides: [Side, string][] = [
    ["a", `มีแค่ ${a.label}`],
    ["b", `มีแค่ ${b.label}`],
    ["both", "มีทั้งคู่"],
  ];
  const notReady = [
    { pc: a, items: weak([...diff.a, ...diff.both].map((r) => r.item)) },
    {
      pc: b,
      items: weak([...diff.b.map((r) => r.item), ...diff.both.flatMap((r) => r.other ?? [])]),
    },
  ].filter((w) => w.items.length);

  return (
    <section aria-labelledby="h-diff" className="vs-part">
      <div className="vs-bar">
        <h2 id="h-diff">ต่างกันตรงไหน</h2>
        <Input
          type="search"
          aria-label="ค้นหาชื่อ"
          placeholder="ค้นหาชื่อ"
          value={find}
          className="w-full sm:w-56"
          onChange={(e) => {
            setFind(e.target.value);
          }}
        />
      </div>
      <div className="vs-tray">
        <div className="vs-sheet">
          <div className="vs-strip" role="group" aria-label="ชนิด">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <button
                key={k}
                type="button"
                className="vs-kind"
                aria-pressed={k === kind}
                onClick={() => {
                  setKind(k);
                  setMax(PAGE);
                }}
              >
                {KINDS[k]}
              </button>
            ))}
          </div>
          <div className="vs-story">
            <p>
              {nameOf(a)} มี{KINDS[kind]} <b>{diff.a.length + diff.both.length}</b> ตัว ส่วน{" "}
              {nameOf(b)} มี <b>{diff.b.length + diff.both.length}</b> ตัว
            </p>
            <p>
              <mark>{diff.a.length} ตัว</mark> มีแค่ใน {a.label} และ{" "}
              <mark className="g">{diff.b.length} ตัว</mark> มีแค่ใน {b.label} ที่เหลือ{" "}
              {diff.both.length} ตัวมีเหมือนกัน
            </p>
            {notReady.map(({ pc, items }) => (
              <p key={pc.id}>
                {pc.label} มีแต่ยังใช้ไม่ได้ทันที:{" "}
                <span className="vs-bad">{items.map((x) => x.name).join(", ")}</span>
              </p>
            ))}
          </div>
          {side !== "both" && diff[side].length > 0 && (
            <Fill
              key={`${kind}${side}${a.id}${b.id}`}
              kind={kind}
              items={diff[side].map((r) => r.item)}
              from={side === "a" ? a : b}
              to={side === "a" ? b : a}
            />
          )}
        </div>
        <div className="vs-sheet">
          <div className="vs-strip" role="group" aria-label="กรองตามเครื่อง">
            {sides.map(([id, text]) => (
              <button
                key={id}
                type="button"
                className="vs-tab"
                aria-pressed={id === side}
                onClick={() => {
                  setSide(id);
                  setMax(PAGE);
                }}
              >
                {text} {diff[id].length}
              </button>
            ))}
          </div>
          {rows.length ? (
            <ul className="vs-names">
              {rows.slice(0, max).map(({ item, other }) => {
                const mine = detail(item);
                const theirs = other && detail(other);
                return (
                  <li key={item.name}>
                    <b>
                      {side === "both" ? (
                        item.name
                      ) : (
                        <mark className={side === "b" ? "g" : undefined}>{item.name}</mark>
                      )}
                    </b>
                    <small>
                      {theirs !== undefined && theirs !== mine
                        ? `${a.label}: ${mine} / ${b.label}: ${theirs}`
                        : mine}
                    </small>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="vs-empty">
              {query ? `ไม่พบ “${find.trim()}” ในรายการนี้` : "ไม่มีรายการในกลุ่มนี้"}
            </p>
          )}
          {rows.length > max && (
            <Button
              variant="outline"
              className="mb-6 ml-6 self-start"
              onClick={() => {
                setMax(rows.length);
              }}
            >
              แสดงอีก {rows.length - max} ตัว
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

/** What to run on the other computer to get the missing items. */
function Fill({ kind, items, from, to }: { kind: Kind; items: Item[]; from: Pc; to: Pc }) {
  const [copied, setCopied] = useState("");
  const { run, manual } = commands(kind, items);
  const skills = kind === "skills";
  const text = (skills ? manual : run).join("\n");
  const note = skills
    ? `สกิลที่ลงเอง ${manual.length} ตัว ให้ก๊อปโฟลเดอร์ชื่อเดียวกันจาก .claude/skills ของ ${from.label} ที่เหลือมากับปลั๊กอิน`
    : [
        run.length && `รันใน terminal ของ ${to.label} เปิดดู repo ก่อนติดตั้งทุกครั้ง`,
        manual.length && `ต้องตั้งค่าเอง: ${manual.join(", ")}`,
      ]
        .filter(Boolean)
        .join(" ");
  return (
    <div className="vs-fill">
      <h3>เติมให้ {to.label}</h3>
      <p>{note}</p>
      {text && (
        <>
          <textarea readOnly spellCheck={false} aria-label={`เติมให้ ${to.label}`} value={text} />
          <Button
            onClick={() => {
              navigator.clipboard.writeText(text).then(
                () => {
                  setCopied("คัดลอกแล้ว");
                },
                () => {
                  setCopied("คัดลอกไม่ได้ เลือกข้อความแล้วกด Ctrl+C");
                },
              );
            }}
          >
            {skills ? "คัดลอกรายชื่อ" : "คัดลอกคำสั่ง"}
          </Button>
          <span role="status" className="vs-note ml-3">
            {copied}
          </span>
        </>
      )}
    </div>
  );
}
