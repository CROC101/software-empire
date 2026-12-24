import {
  FolderOpen,
  Highlighter,
  Maximize2,
  Redo2,
  Replace,
  Shuffle,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";
import { tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useHistory, type Steps } from "@/lib/history";
import type { Cursor, Peer } from "@/lib/room";
import { decodeText, highlight, MAX_TEXT, swap, type Doc } from "@/lib/doc";
import { CROC, LATIN, LEADING, SIZE, VARY, vary, VARY_KEYS, withPaper, type Hand } from "@/lib/ink";
import { toPhoto } from "@/lib/settings";
import { useStored } from "@/lib/stored";
import { toHash } from "@/lib/link";
import { crocHand } from "@/lib/invent";
import {
  ALIGN_NAMES,
  CROC_NAMES,
  HANDS,
  INK_NAMES,
  MARKER_NAMES,
  PAPER_NAMES,
  VARY_NAMES,
} from "@/lib/words";
import { Choice, CopyButton, Dialog, FileButton, Notice, type Message } from "./controls";
import { Paper } from "./paper";
import { PaperPhoto } from "./paper-photo";
import { FindReplace } from "./find-replace";

export function Write({
  doc,
  hand,
  own,
  onOwn,
  onChange,
  message,
  onMessage,
  children,
  live,
}: {
  doc: Doc;
  hand: Hand;
  own: boolean;
  onOwn: (own: boolean) => void;
  /** `from` is the version the change was made on. */
  onChange: (doc: Doc, from: Doc) => void;
  message: Message | null;
  onMessage: (message: Message | null) => void;
  children: ReactNode;
  /** Set while the document is worked on together. */
  live?: { history: Steps; peers: Peer[]; point: (cursor: Cursor | null) => void };
}) {
  // the caller keys this component by document, so each one has its own history
  const [wide, setWide] = useState(false);
  // one paper picture for the device: documents only remember that they use it
  const [photo, setPhoto, photoFailed] = useStored("crocnotes-paper-photo", toPhoto);
  const [solid, setSolid] = useStored("crocnotes-paper-solid", (raw) =>
    typeof raw === "number" && raw >= 10 && raw <= 100 ? raw : 60,
  );
  const history = useHistory(
    doc,
    (was) => {
      onMessage(null);
      onChange(was, doc);
    },
    live?.history,
  );
  const save = (next: Doc) => {
    history.keep();
    onChange(next, doc);
  };
  const change = (next: Partial<Doc>) => {
    onMessage(null);
    save({ ...doc, ...next });
  };
  /** For changes that throw work away: the old work stays one click away. */
  const replace = (next: Partial<Doc>, text: string) => {
    history.keep(true);
    onChange({ ...doc, ...next }, doc);
    onMessage({
      text,
      undo: () => {
        if (live) live.history.undo();
        else onChange(doc, doc);
      },
    });
  };
  const look = (next: Partial<Doc["look"]>) => {
    change({ look: { ...doc.look, ...next } });
  };
  const box = useRef<HTMLTextAreaElement>(null);
  // somebody else's typing replaces the value, which would throw the caret to the end
  const caret = useRef({ text: doc.text, from: 0, to: 0 });
  const remember = () => {
    const { value = "", selectionStart = 0, selectionEnd = 0 } = box.current ?? {};
    caret.current = { text: value, from: selectionStart, to: selectionEnd };
  };
  useLayoutEffect(() => {
    const { text, from, to } = caret.current;
    if (text === doc.text) return;
    let head = 0;
    while (head < text.length && text[head] === doc.text[head]) head++;
    const shift = (at: number) =>
      at <= head ? at : Math.max(head, at + doc.text.length - text.length);
    caret.current = { text: doc.text, from: shift(from), to: shift(to) };
    if (document.activeElement === box.current)
      box.current?.setSelectionRange(caret.current.from, caret.current.to);
  }, [doc.text]);
  const markWords = () => {
    const { selectionStart: from = 0, selectionEnd: to = 0 } = box.current ?? {};
    const text = doc.text.slice(0, from) + highlight(doc.text.slice(from, to)) + doc.text.slice(to);
    if (text === doc.text)
      onMessage({
        text: tr(
          "ลากเลือกคำในช่องข้อความก่อน แล้วกดเน้นคำ",
          "Select words in the text box first, then press highlight",
        ),
      });
    else if (text.length <= MAX_TEXT) change({ text });
  };
  const recorded = Object.keys(hand).length;

  // on a phone the groups start closed, so the paper is near
  const [roomy] = useState(() => window.innerWidth >= 960);

  return (
    <div className="gn-write" data-wide={wide || undefined}>
      <section className="gn-panel" aria-label={tr("ข้อความและกระดาษ", "Text and paper")}>
        {children}
        <Notice
          message={message}
          onClose={() => {
            onMessage(null);
          }}
        />
        <label htmlFor="gn-text">{tr("ข้อความ", "Text")}</label>
        <textarea
          id="gn-text"
          ref={box}
          value={doc.text}
          maxLength={MAX_TEXT}
          spellCheck={false}
          onChange={(e) => {
            remember();
            change({ text: e.target.value });
          }}
          onSelect={remember}
        />
        <div className="gn-row">
          <Button size="sm" variant="outline" onClick={markWords}>
            <Highlighter size={16} aria-hidden />

            {tr("เน้นคำที่เลือก", "Highlight selection")}
          </Button>
          <FileButton
            accept=".txt,.md,text/plain,text/markdown"
            onFile={(file) => {
              file.arrayBuffer().then(
                (bytes) => {
                  const text = decodeText(bytes);
                  replace(
                    { text: text.slice(0, MAX_TEXT), strokes: [] },
                    text.length > MAX_TEXT
                      ? tr(
                          `เปิด ${file.name} แล้ว ไฟล์ยาวเกิน จึงได้แค่ ${MAX_TEXT.toLocaleString("en")} ตัวแรก`,
                          `Opened ${file.name}. The file was too long, so only the first ${MAX_TEXT.toLocaleString("en")} characters were kept`,
                        )
                      : tr(`เปิด ${file.name} แล้ว`, `Opened ${file.name}`),
                  );
                },
                () => {
                  onMessage({ text: tr(`อ่าน ${file.name} ไม่ได้`, `Couldn't read ${file.name}`) });
                },
              );
            }}
          >
            <FolderOpen size={16} aria-hidden />
            {tr("เปิดไฟล์ .txt หรือ .md", "Open a .txt or .md file")}
          </FileButton>
          <CopyButton
            text={async () =>
              `${location.origin}${location.pathname}#${await toHash({ text: doc.text, look: doc.look })}`
            }
            done={tr(
              "คัดลอกแล้ว ในลิงก์มีข้อความกับแบบกระดาษ ไม่มีเส้นปากกาและลายมือของคุณ",
              "Copied. The link holds the text and paper style, not your pen strokes or handwriting",
            )}
          >
            {tr("คัดลอกลิงก์", "Copy link")}
          </CopyButton>
        </div>
        <details className="gn-fold-set" open={roomy}>
          <summary>{tr("กระดาษ", "Paper")}</summary>
          <div>
            <Choice
              legend={tr("ลายกระดาษ", "Pattern")}
              value={doc.look.paper}
              options={PAPER_NAMES}
              onChange={(paper) => {
                look({ paper });
              }}
            />
            {doc.look.paper === "photo" && (
              <PaperPhoto
                solid={solid}
                failed={photoFailed}
                onSolid={setSolid}
                onPhoto={setPhoto}
              />
            )}
            <Choice
              legend={tr("ขนาดกระดาษ", "Paper size")}
              value={doc.look.stock}
              options={[
                { value: "a4", label: "A4" },
                { value: "a3", label: "A3" },
                { value: "a5", label: "A5" },
                { value: "a6", label: "A6" },
                { value: "b5", label: "B5" },
                { value: "letter", label: "Letter" },
                { value: "legal", label: "Legal" },
                { value: "square", label: tr("จัตุรัส 21 ซม.", "Square 21 cm") },
              ]}
              onChange={(stock) => {
                look({ stock });
              }}
            />
            <Choice
              legend={tr("แนวกระดาษ", "Orientation")}
              value={doc.look.landscape ? "wide" : "tall"}
              options={[
                { value: "tall", label: tr("แนวตั้ง", "Portrait") },
                { value: "wide", label: tr("แนวนอน", "Landscape") },
              ]}
              onChange={(value) => {
                look({ landscape: value === "wide" });
              }}
            />
          </div>
        </details>
        <details className="gn-fold-set">
          <summary>{tr("หมึกและการจัดวาง", "Ink and layout")}</summary>
          <div>
            <Choice
              legend={tr("หมึก", "Ink")}
              value={doc.look.ink}
              options={INK_NAMES}
              onChange={(ink) => {
                look({ ink });
              }}
            />
            {doc.text.includes("==") && (
              <Choice
                legend={tr("สีปากกาเน้นคำ", "Highlighter colour")}
                value={doc.look.marker}
                options={MARKER_NAMES}
                onChange={(marker) => {
                  look({ marker });
                }}
              />
            )}
            <Choice
              legend={tr("จัดบรรทัด", "Alignment")}
              value={doc.look.align}
              options={ALIGN_NAMES}
              onChange={(align) => {
                look({ align });
              }}
            />
            <label className="gn-size">
              <span>{tr("ขนาดตัว", "Text size")}</span>
              <input
                type="range"
                min={SIZE.min}
                max={SIZE.max}
                value={doc.look.size}
                onChange={(e) => {
                  look({ size: Number(e.target.value) });
                }}
              />
              <input
                type="number"
                aria-label={tr("ขนาดตัว", "Text size")}
                min={SIZE.min}
                max={SIZE.max}
                // uncontrolled until left, so a half-typed number is not clamped mid-way
                key={doc.look.size}
                defaultValue={doc.look.size}
                onBlur={(e) => {
                  const size = Number(e.target.value);
                  if (size) look({ size: Math.min(SIZE.max, Math.max(SIZE.min, size)) });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
            </label>
          </div>
        </details>
        <details className="gn-fold-set" open={roomy}>
          <summary>{tr("ลายมือ", "Handwriting")}</summary>
          <div>
            <label className="gn-size">
              <span>{tr("ลายมือจระเข้", "Crocodile hand")}</span>
              <select
                value={doc.look.croc}
                onChange={(e) => {
                  look({ croc: CROC.find((croc) => croc === e.target.value) ?? "off" });
                }}
              >
                {CROC.map((croc) => (
                  <option key={croc} value={croc}>
                    {CROC_NAMES[croc]}
                  </option>
                ))}
              </select>
            </label>
            <Choice
              legend={tr("ท่าทางการเขียน", "Writing mood")}
              value={
                HANDS.find((h) => VARY_KEYS.every((key) => h.vary[key] === doc.look[key]))?.value ??
                ""
              }
              options={HANDS}
              onChange={(value) => {
                look(HANDS.find((h) => h.value === value)?.vary ?? {});
              }}
            />
            <Dialog
              label={tr("ความเป็นธรรมชาติ", "Naturalness")}
              icon={<SlidersHorizontal size={16} aria-hidden />}
            >
              <div className="gn-vary">
                {(
                  [
                    [tr("ภาษาไทย", "Thai"), "leading", tr("ระยะบรรทัด", "Line spacing"), LEADING],
                    [
                      tr("ภาษาอังกฤษ", "English"),
                      "latin",
                      tr("ขนาดตัวอังกฤษ", "English size"),
                      LATIN,
                    ],
                  ] as const
                ).map(([group, key, name, { min, max }]) => (
                  <fieldset key={key}>
                    <legend>{group}</legend>
                    <label className="gn-size">
                      <span>{name}</span>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={doc.look[key]}
                        onChange={(e) => {
                          look({ [key]: Number(e.target.value) });
                        }}
                      />
                      <output>{doc.look[key]}%</output>
                    </label>
                  </fieldset>
                ))}
                <fieldset>
                  <legend>{tr("ท่าทางของทั้งสองภาษา", "Mood for both languages")}</legend>
                  {VARY_KEYS.map((key) => (
                    <label key={key} className="gn-size">
                      <span>{VARY_NAMES[key]}</span>
                      <input
                        type="range"
                        min={VARY[key].min}
                        max={VARY[key].max}
                        value={doc.look[key]}
                        onChange={(e) => {
                          look({ [key]: Number(e.target.value) });
                        }}
                      />
                      <output>
                        {doc.look[key]}
                        {key === "slant" ? "°" : "%"}
                      </output>
                    </label>
                  ))}
                  <label className="gn-check">
                    <input
                      type="checkbox"
                      checked={doc.look.grain}
                      onChange={(e) => {
                        look({ grain: e.target.checked });
                      }}
                    />
                    {tr("เนื้อกระดาษและหมึกไม่เรียบ", "Uneven paper and ink")}
                  </label>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      // up to three quarters of the way to either end, where the page is still readable
                      look(
                        vary((key) => {
                          const { min, max } = VARY[key];
                          return Math.round((min + Math.random() * (max - min)) * 0.75);
                        }),
                      );
                    }}
                  >
                    {tr("สุ่มท่าทาง", "Shuffle mood")}
                  </Button>
                </fieldset>
              </div>
            </Dialog>
            <div className="gn-row">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  look({ seed: doc.look.seed + 1 });
                }}
              >
                <Shuffle size={16} aria-hidden />

                {tr("เขียนใหม่อีกแบบ", "Rewrite differently")}
              </Button>
              {recorded > 0 && (
                <label className="gn-check">
                  <input
                    type="checkbox"
                    checked={own}
                    onChange={(e) => {
                      onOwn(e.target.checked);
                    }}
                  />
                  {tr("ใช้ลายมือของฉัน (", "Use my handwriting (")}
                  {recorded} {tr("ตัว)", "letters)")}
                </label>
              )}
            </div>
          </div>
        </details>
      </section>
      <Paper
        doc={doc}
        under={(svg) => (doc.look.paper === "photo" ? withPaper(svg, photo, solid) : svg)}
        hand={crocHand(doc.look.croc, doc.look.seed) ?? (own ? hand : undefined)}
        onMessage={onMessage}
        history={history}
        peers={live?.peers}
        onPoint={live?.point}
        onPages={(pages) => {
          change({ pages });
        }}
        tools={
          <>
            <Button size="sm" variant="ghost" disabled={!history.canUndo} onClick={history.undo}>
              <Undo2 size={16} aria-hidden />

              {tr("เลิกทำ", "Undo")}
            </Button>
            <Button size="sm" variant="ghost" disabled={!history.canRedo} onClick={history.redo}>
              <Redo2 size={16} aria-hidden />

              {tr("ทำซ้ำ", "Redo")}
            </Button>
          </>
        }
        view={
          <>
            <Button
              size="sm"
              variant="ghost"
              className="gn-wide"
              aria-pressed={wide}
              onClick={() => {
                setWide(!wide);
              }}
            >
              <Maximize2 size={16} aria-hidden />

              {tr("เฉพาะกระดาษ", "Paper only")}
            </Button>
          </>
        }
        file={
          <FindReplace
            icon={<Replace size={16} aria-hidden />}
            onReplace={(find, to) => {
              const next = swap(doc, find, to);
              const same =
                next.text === doc.text &&
                next.boxes.every((box, i) => box.text === doc.boxes[i]?.text);
              if (same) onMessage({ text: tr("ไม่พบคำที่ค้นหา", "Nothing matched") });
              else replace(next, tr("แทนที่คำแล้ว", "Replaced the words"));
            }}
          />
        }
        onItems={(items, undoText) => {
          if (undoText) replace({ items }, undoText);
          else change({ items });
        }}
        onArrange={({ pages, ...layers }, undoText) => {
          replace({ ...layers, pages }, undoText);
        }}
        onComments={(comments, undoText) => {
          if (undoText) replace({ comments }, undoText);
          else change({ comments });
        }}
        onNotes={(notes) => {
          change({ notes });
        }}
        onLift={(text, boxes) => {
          change({ text, boxes });
        }}
        onBoxes={(boxes, undoText) => {
          if (undoText) replace({ boxes }, undoText);
          else change({ boxes });
        }}
        onStrokes={(strokes, undoText) => {
          if (undoText) replace({ strokes }, undoText);
          else change({ strokes });
        }}
      />
    </div>
  );
}
