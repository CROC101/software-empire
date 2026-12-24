import { lang, tr } from "../lib/lang";
/** The documents: the home page and the tabs above the studio. */
import { Button } from "@empire/ui";
import { Files, ImageDown, PenLine, Plus } from "lucide-react";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { Lights } from "@/components/lights";
import { Strip } from "@/components/strip";
import { CHRISTMAS_END, countdown, DESIGN_KEYS, drawCard, toCard } from "@/lib/card";
import { MAX_TEXT, newDoc, titleOf, type Doc } from "@/lib/doc";
import { liveDocs, MAX_DOCS, type Shelf } from "@/lib/docs";
import { LETTERS, pageOf, write, type Hand } from "@/lib/ink";
import { NAME } from "@/lib/name";
import { download, toPng } from "@/lib/pen";

const when = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
});
const recent = (shelf: Shelf) => liveDocs(shelf).sort((a, b) => b.updatedAt - a.updatedAt);

const GROUPS = [
  [tr("พยัญชนะ", "Consonants"), /[ก-ฮ]/],
  [tr("สระ", "Vowels"), /[ฯ-็์-๎]/],
  [tr("วรรณยุกต์", "Tone marks"), /[่-๋]/],
] as const;

export function Home({
  shelf,
  hand,
  setName,
  onOpen,
  onAdd,
  onCard,
  onHand,
  onLibrary,
}: {
  shelf: Shelf;
  hand: Hand;
  setName: string;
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
      DESIGN_KEYS.slice(0, 5).map((design) => ({
        design,
        svg: drawCard(toCard({ design }), undefined).svg,
      })),
    [],
  );

  const [{ look }] = useState(() => newDoc());
  const ask = tr("วันนี้เขียนอะไรด้วยลายมือดี", "What will you handwrite today?");
  const typed = useDeferredValue(quick);
  const sheet = useMemo(() => ({ text: typed.trim() ? typed : ask, look }), [typed, ask, look]);

  async function savePng() {
    const own = Object.keys(hand).length ? hand : undefined;
    try {
      const svg = write(quick, look, own).pages[0] ?? "";
      download(await toPng(svg, pageOf(look)), `${NAME}.png`);
      setProblem("");
    } catch {
      setProblem(
        tr("ส่งออกไม่สำเร็จ ลองเปิดในสตูดิโอแทน", "Export failed. Try opening it in the studio"),
      );
    }
  }

  return (
    <div className="gn-dash">
      <h1>{tr("หน้าแรก", "Home")}</h1>
      <Lights />
      <section className="gn-banner" aria-label={tr("การ์ดคริสต์มาส", "Christmas cards")}>
        <div>
          <h2>
            {tr("ส่งการ์ดคริสต์มาส", "Send a Christmas card")}
            <br />
            {tr("ด้วยลายมือของคุณ", "in your handwriting")}
          </h2>
          <p>{tr("ฟรี กี่ใบก็ได้", "Free, as many as you like")}</p>
          <Button onClick={onCard}>{tr("เลือกการ์ด", "Pick a card")}</Button>
          {left > 0 && <p className="gn-note">{countdown(left)}</p>}
        </div>
        {/* safe: built-in designs drawn as paths, no typed text */}
        <div className="gn-fan" aria-hidden>
          {thumbs.map(({ design, svg }, i) => (
            <div
              key={design}
              style={{ "--i": i } as CSSProperties}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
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
          <label htmlFor="gn-quick">{tr("เขียนด่วน", "Quick write")}</label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!quick.trim()}
            onClick={() => void savePng()}
          >
            <ImageDown size={16} strokeWidth={1.5} aria-hidden />
            {tr("ส่งออก PNG", "Export PNG")}
          </Button>
          <Button size="sm" type="submit" disabled={full || !quick.trim()}>
            {tr("เปิดในสตูดิโอ", "Open in studio")}
          </Button>
        </header>
        <div className="gn-quick">
          <textarea
            id="gn-quick"
            value={quick}
            maxLength={MAX_TEXT}
            placeholder={ask}
            onChange={(e) => {
              setQuick(e.target.value);
            }}
          />
          <Strip doc={sheet} hand={hand} height={340} faint={!typed.trim()} />
        </div>
        {problem && (
          <p role="alert" className="gn-error">
            {problem}
          </p>
        )}
      </form>

      <section aria-label={tr("ลายมือของคุณ", "Your handwriting")} className="gn-progress">
        <header>
          <h2>{tr("ลายมือของคุณ", "Your handwriting")}</h2>
          <strong>{share}%</strong>
        </header>
        <p>
          {recorded.length
            ? tr(
                `บันทึกไว้แล้ว ${recorded.length} จาก ${LETTERS.length} ตัว`,
                `${recorded.length} of ${LETTERS.length} letters saved`,
              )
            : tr("ยังไม่ได้บันทึกลายมือ", "No handwriting saved yet")}
        </p>
        <progress
          value={recorded.length}
          max={LETTERS.length}
          aria-label={tr("ความคืบหน้าลายมือ", "Handwriting progress")}
        />
        <ul>
          {GROUPS.map(([label, pattern]) => (
            <li key={label}>
              <span>{label}</span>
              <span>
                {recorded.filter((c) => pattern.test(c)).length}/
                {LETTERS.filter((c) => pattern.test(c)).length}
              </span>
            </li>
          ))}
        </ul>
        <p>{setName}</p>
        <Button size="sm" onClick={onHand}>
          <PenLine size={16} strokeWidth={1.5} aria-hidden />
          {recorded.length
            ? tr("เขียนต่อ", "Keep writing")
            : tr("เริ่มเขียนลายมือ", "Start writing")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onLibrary}>
          <Files size={16} strokeWidth={1.5} aria-hidden />
          {tr("จัดการชุดลายมือ", "Manage handwriting sets")}
        </Button>
      </section>

      <section aria-label={tr("เอกสารล่าสุด", "Recent documents")} className="gn-recent">
        <header>
          <h2>{tr("เอกสารล่าสุด", "Recent documents")}</h2>
          <button type="button" className="gn-link" onClick={onLibrary}>
            {tr("ดูทั้งหมด", "See all")}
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
            {tr("เอกสารใหม่", "New document")}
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
                <Strip doc={doc} hand={hand} />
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
      <nav aria-label={tr("เอกสาร", "Document")}>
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
          aria-label={tr("เอกสารใหม่", "New document")}
          disabled={liveDocs(shelf).length >= MAX_DOCS}
          onClick={() => {
            onAdd(newDoc());
          }}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </nav>
      <label>
        <span className="sr-only">{tr("ชื่อเอกสาร", "Document name")}</span>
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
