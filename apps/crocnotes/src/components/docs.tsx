/** The documents: the home page and the tabs above the studio. */
import { Button } from "@empire/ui";
import { PenLine, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Lights } from "@/components/lights";
import { CHRISTMAS_END, countdown, DESIGN_KEYS, drawCard, toCard } from "@/lib/card";
import { MAX_TEXT, newDoc, titleOf, type Doc } from "@/lib/doc";
import { liveDocs, MAX_DOCS, type Shelf } from "@/lib/docs";
import { LETTERS, pageOf, write, type Hand } from "@/lib/ink";
import { NAME } from "@/lib/name";
import { download, toPng } from "@/lib/pen";

const when = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" });
const recent = (shelf: Shelf) => liveDocs(shelf).sort((a, b) => b.updatedAt - a.updatedAt);

const GROUPS = [
  ["พยัญชนะ", /[ก-ฮ]/],
  ["สระ", /[ฯ-็์-๎]/],
  ["วรรณยุกต์", /[่-๋]/],
] as const;

export function Home({
  shelf,
  hand,
  setName,
  name,
  onOpen,
  onAdd,
  onCard,
  onHand,
  onLibrary,
}: {
  shelf: Shelf;
  hand: Hand;
  setName: string;
  name: string | undefined;
  onOpen: (id: string) => void;
  onAdd: (doc: Doc) => void;
  onCard: () => void;
  onHand: () => void;
  onLibrary: () => void;
}) {
  const [quick, setQuick] = useState("");
  const [left] = useState(() => CHRISTMAS_END - Date.now());
  const [problem, setProblem] = useState("");
  const full = liveDocs(shelf).length >= MAX_DOCS;
  const recorded = LETTERS.filter((char) => hand[char]?.length);
  const share = Math.floor((recorded.length / LETTERS.length) * 100);
  const thumbs = useMemo(
    () =>
      DESIGN_KEYS.slice(0, 3).map((design) => ({
        design,
        svg: drawCard(toCard({ design }), undefined).svg,
      })),
    [],
  );

  async function savePng() {
    const { look } = newDoc();
    const own = Object.keys(hand).length ? hand : undefined;
    try {
      const svg = write(quick, look, own).pages[0] ?? "";
      download(await toPng(svg, pageOf(look)), `${NAME}.png`);
      setProblem("");
    } catch {
      setProblem("ส่งออกไม่สำเร็จ ลองเปิดในสตูดิโอแทน");
    }
  }

  return (
    <div className="gn-dash">
      <h1>{name ? `สวัสดี ${name}!` : "หน้าแรก"}</h1>
      <Lights />
      <section className="gn-banner" aria-label="การ์ดคริสต์มาส">
        <div>
          <h2>
            ส่งการ์ดคริสต์มาส
            <br />
            ด้วยลายมือของคุณ
          </h2>
          <p>ฟรี กี่ใบก็ได้</p>
          <Button onClick={onCard}>เลือกการ์ด</Button>
          {left > 0 && <p className="gn-note">{countdown(left)}</p>}
        </div>
        {/* safe: built-in designs drawn as paths, no typed text */}
        <div className="gn-thumbs" aria-hidden>
          {thumbs.map(({ design, svg }) => (
            <div key={design} dangerouslySetInnerHTML={{ __html: svg }} />
          ))}
        </div>
      </section>

      <form
        className="gn-box-quick"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(newDoc({ text: quick }));
        }}
      >
        <header>
          <label htmlFor="gn-quick">เขียนด่วน</label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!quick.trim()}
            onClick={() => void savePng()}
          >
            ส่งออก PNG
          </Button>
          <Button size="sm" type="submit" disabled={full || !quick.trim()}>
            เปิดในสตูดิโอ
          </Button>
        </header>
        <textarea
          id="gn-quick"
          value={quick}
          maxLength={MAX_TEXT}
          placeholder="วันนี้เขียนอะไรด้วยลายมือดี"
          onChange={(e) => {
            setQuick(e.target.value);
          }}
        />
        {problem && (
          <p role="alert" className="gn-error">
            {problem}
          </p>
        )}
      </form>

      <section aria-label="ลายมือของคุณ" className="gn-progress">
        <header>
          <h2>ลายมือของคุณ</h2>
          <strong>{share}%</strong>
        </header>
        <p>
          {recorded.length
            ? `บันทึกไว้แล้ว ${recorded.length} จาก ${LETTERS.length} ตัว`
            : "ยังไม่ได้บันทึกลายมือ"}
        </p>
        <progress value={recorded.length} max={LETTERS.length} aria-label="ความคืบหน้าลายมือ" />
        <ul>
          {GROUPS.map(([label, pattern]) => (
            <li key={label}>
              {label} {recorded.filter((c) => pattern.test(c)).length}/
              {LETTERS.filter((c) => pattern.test(c)).length}
            </li>
          ))}
        </ul>
        <p>{setName}</p>
        <Button size="sm" onClick={onHand}>
          <PenLine size={16} strokeWidth={1.5} aria-hidden />
          {recorded.length ? "เขียนต่อ" : "เริ่มเขียนลายมือ"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onLibrary}>
          จัดการชุดลายมือ
        </Button>
      </section>

      <section aria-label="เอกสารล่าสุด" className="gn-recent">
        <header>
          <h2>เอกสารล่าสุด</h2>
          <button type="button" className="gn-link" onClick={onLibrary}>
            ดูทั้งหมด
          </button>
        </header>
        <div className="gn-cards">
          <button
            type="button"
            className="gn-new"
            disabled={full}
            onClick={() => {
              onAdd(newDoc());
            }}
          >
            <Plus size={20} strokeWidth={1.5} aria-hidden />
            เอกสารใหม่
          </button>
          {recent(shelf)
            .slice(0, 3)
            .map((doc) => (
              <button
                key={doc.id}
                type="button"
                className="gn-recent-doc"
                onClick={() => {
                  onOpen(doc.id);
                }}
              >
                <span className="gn-doc-face" aria-hidden>
                  {doc.text.slice(0, 120)}
                </span>
                <span>{titleOf(doc)}</span>
                <time dateTime={new Date(doc.updatedAt).toISOString()}>
                  {when.format(doc.updatedAt)}
                </time>
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}

export function DocBar({
  shelf,
  doc,
  onOpen,
  onAdd,
  onRename,
}: {
  shelf: Shelf;
  doc: Doc;
  onOpen: (id: string) => void;
  onAdd: (doc: Doc) => void;
  onRename: (title: string) => void;
}) {
  return (
    <div className="gn-docs">
      <nav aria-label="เอกสาร">
        {liveDocs(shelf).map((d) => (
          <button
            key={d.id}
            type="button"
            aria-current={d.id === doc.id ? "true" : undefined}
            onClick={() => {
              onOpen(d.id);
            }}
          >
            {titleOf(d)}
          </button>
        ))}
        <button
          type="button"
          aria-label="เอกสารใหม่"
          disabled={liveDocs(shelf).length >= MAX_DOCS}
          onClick={() => {
            onAdd(newDoc());
          }}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </nav>
      <label>
        <span className="sr-only">ชื่อเอกสาร</span>
        <input
          value={doc.title}
          maxLength={80}
          placeholder={titleOf({ ...doc, title: "" })}
          onChange={(e) => {
            onRename(e.target.value);
          }}
        />
      </label>
    </div>
  );
}
