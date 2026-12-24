import { tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { useRef, useState, type ReactNode } from "react";
import { decodeText, highlight, MAX_TEXT, type Doc } from "@/lib/doc";
import { LATIN, LEADING, SIZE, VARY, vary, VARY_KEYS, withPaper, type Hand } from "@/lib/ink";
import { toPhoto } from "@/lib/settings";
import { useStored } from "@/lib/stored";
import { toHash } from "@/lib/link";
import { ALIGN_NAMES, HANDS, INK_NAMES, MARKER_NAMES, PAPER_NAMES, VARY_NAMES } from "@/lib/words";
import { Choice, CopyButton, Dialog, FileButton, Notice, type Message } from "./controls";
import { Paper } from "./paper";
import { PaperPhoto } from "./paper-photo";

export function Write({
  doc,
  hand,
  own,
  onOwn,
  onChange,
  message,
  onMessage,
  children,
}: {
  doc: Doc;
  hand: Hand;
  own: boolean;
  onOwn: (own: boolean) => void;
  onChange: (doc: Doc) => void;
  message: Message | null;
  onMessage: (message: Message | null) => void;
  children: ReactNode;
}) {
  // the caller keys this component by document, so each one has its own history
  const [history, setHistory] = useState<{ past: Doc[]; future: Doc[] }>({ past: [], future: [] });
  const [wide, setWide] = useState(false);
  // one paper picture for the device: documents only remember that they use it
  const [photo, setPhoto, photoFailed] = useStored("crocnotes-paper-photo", toPhoto);
  const [solid, setSolid] = useStored("crocnotes-paper-solid", (raw) =>
    typeof raw === "number" && raw >= 10 && raw <= 100 ? raw : 60,
  );
  const last = useRef(0);
  const save = (next: Doc) => {
    // one burst of typing is one step back
    const now = Date.now();
    const joined = now - last.current < 600 && history.past.length > 0;
    last.current = now;
    setHistory({ past: joined ? history.past : [...history.past.slice(-49), doc], future: [] });
    onChange(next);
  };
  const step = (back: boolean) => {
    const [from, to] = back ? [history.past, history.future] : [history.future, history.past];
    const target = from.at(-1);
    if (!target) return;
    last.current = 0;
    const rest = from.slice(0, -1);
    const kept = [...to, doc];
    setHistory(back ? { past: rest, future: kept } : { past: kept, future: rest });
    onMessage(null);
    onChange(target);
  };
  const change = (next: Partial<Doc>) => {
    onMessage(null);
    save({ ...doc, ...next });
  };
  /** For changes that throw work away: the old work stays one click away. */
  const replace = (next: Partial<Doc>, text: string) => {
    last.current = 0;
    save({ ...doc, ...next });
    onMessage({
      text,
      undo: () => {
        onChange(doc);
      },
    });
  };
  const look = (next: Partial<Doc["look"]>) => {
    change({ look: { ...doc.look, ...next } });
  };
  const box = useRef<HTMLTextAreaElement>(null);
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
            change({ text: e.target.value });
          }}
        />
        <div className="gn-row">
          <Button size="sm" variant="outline" onClick={markWords}>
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
        <Choice
          legend={tr("กระดาษ", "Paper")}
          value={doc.look.paper}
          options={PAPER_NAMES}
          onChange={(paper) => {
            look({ paper });
          }}
        />
        {doc.look.paper === "photo" && (
          <PaperPhoto solid={solid} failed={photoFailed} onSolid={setSolid} onPhoto={setPhoto} />
        )}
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
          <output>{doc.look.size}</output>
        </label>
        <Choice
          legend={tr("ท่าทางการเขียน", "Writing mood")}
          value={
            HANDS.find((h) => VARY_KEYS.every((key) => h.vary[key] === doc.look[key]))?.value ?? ""
          }
          options={HANDS}
          onChange={(value) => {
            look(HANDS.find((h) => h.value === value)?.vary ?? {});
          }}
        />
        <Dialog label={tr("ความเป็นธรรมชาติ", "Naturalness")}>
          <div className="gn-vary">
            {(
              [
                [tr("ภาษาไทย", "Thai"), "leading", tr("ระยะบรรทัด", "Line spacing"), LEADING],
                [tr("ภาษาอังกฤษ", "English"), "latin", tr("ขนาดตัวอังกฤษ", "English size"), LATIN],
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
      </section>
      <Paper
        doc={doc}
        under={(svg) => (doc.look.paper === "photo" ? withPaper(svg, photo, solid) : svg)}
        hand={own ? hand : undefined}
        onMessage={onMessage}
        tools={
          <>
            <Button
              size="sm"
              variant="ghost"
              disabled={!history.past.length}
              onClick={() => {
                step(true);
              }}
            >
              {tr("เลิกทำ", "Undo")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!history.future.length}
              onClick={() => {
                step(false);
              }}
            >
              {tr("ทำซ้ำ", "Redo")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="gn-wide"
              aria-pressed={wide}
              onClick={() => {
                setWide(!wide);
              }}
            >
              {tr("เฉพาะกระดาษ", "Paper only")}
            </Button>
          </>
        }
        onItems={(items, undoText) => {
          if (undoText) replace({ items }, undoText);
          else change({ items });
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
