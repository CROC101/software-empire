import { Button } from "@empire/ui";
import { useRef, type ReactNode } from "react";
import { decodeText, highlight, MAX_TEXT, type Doc } from "@/lib/doc";
import { LATIN, LEADING, SIZE, VARY, vary, VARY_KEYS, type Hand } from "@/lib/ink";
import { toHash } from "@/lib/link";
import { ALIGN_NAMES, HANDS, INK_NAMES, MARKER_NAMES, PAPER_NAMES, VARY_NAMES } from "@/lib/words";
import { Choice, CopyButton, FileButton, Notice, type Message } from "./controls";
import { Paper } from "./paper";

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
  const change = (next: Partial<Doc>) => {
    onMessage(null);
    onChange({ ...doc, ...next });
  };
  /** For changes that throw work away: the old work stays one click away. */
  const replace = (next: Partial<Doc>, text: string) => {
    onChange({ ...doc, ...next });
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
    if (text === doc.text) onMessage({ text: "ลากเลือกคำในช่องข้อความก่อน แล้วกดเน้นคำ" });
    else if (text.length <= MAX_TEXT) change({ text });
  };
  const recorded = Object.keys(hand).length;

  return (
    <div className="gn-write">
      <section className="gn-panel" aria-label="ข้อความและกระดาษ">
        {children}
        <Notice
          message={message}
          onClose={() => {
            onMessage(null);
          }}
        />
        <label htmlFor="gn-text">ข้อความ</label>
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
            เน้นคำที่เลือก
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
                      ? `เปิด ${file.name} แล้ว ไฟล์ยาวเกิน จึงได้แค่ ${MAX_TEXT.toLocaleString("en")} ตัวแรก`
                      : `เปิด ${file.name} แล้ว`,
                  );
                },
                () => {
                  onMessage({ text: `อ่าน ${file.name} ไม่ได้` });
                },
              );
            }}
          >
            เปิดไฟล์ .txt หรือ .md
          </FileButton>
          <CopyButton
            text={async () =>
              `${location.origin}${location.pathname}#${await toHash({ text: doc.text, look: doc.look })}`
            }
            done="คัดลอกแล้ว ในลิงก์มีข้อความกับแบบกระดาษ ไม่มีเส้นปากกาและลายมือของคุณ"
          >
            คัดลอกลิงก์
          </CopyButton>
        </div>
        <Choice
          legend="กระดาษ"
          value={doc.look.paper}
          options={PAPER_NAMES}
          onChange={(paper) => {
            look({ paper });
          }}
        />
        <Choice
          legend="หมึก"
          value={doc.look.ink}
          options={INK_NAMES}
          onChange={(ink) => {
            look({ ink });
          }}
        />
        {doc.text.includes("==") && (
          <Choice
            legend="สีปากกาเน้นคำ"
            value={doc.look.marker}
            options={MARKER_NAMES}
            onChange={(marker) => {
              look({ marker });
            }}
          />
        )}
        <Choice
          legend="จัดบรรทัด"
          value={doc.look.align}
          options={ALIGN_NAMES}
          onChange={(align) => {
            look({ align });
          }}
        />
        <label className="gn-size">
          <span>ขนาดตัว</span>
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
          legend="ท่าทางการเขียน"
          value={
            HANDS.find((h) => VARY_KEYS.every((key) => h.vary[key] === doc.look[key]))?.value ?? ""
          }
          options={HANDS}
          onChange={(value) => {
            look(HANDS.find((h) => h.value === value)?.vary ?? {});
          }}
        />
        <details className="gn-vary">
          <summary>ปรับเองทีละอย่าง</summary>
          {(
            [
              ["leading", "ระยะบรรทัด", LEADING],
              ["latin", "ขนาดตัวอังกฤษ", LATIN],
            ] as const
          ).map(([key, name, { min, max }]) => (
            <label key={key} className="gn-size">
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
          ))}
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
            เนื้อกระดาษและหมึกไม่เรียบ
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
            สุ่มท่าทาง
          </Button>
        </details>
        <div className="gn-row">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              look({ seed: doc.look.seed + 1 });
            }}
          >
            เขียนใหม่อีกแบบ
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
              ใช้ลายมือของฉัน ({recorded} ตัว)
            </label>
          )}
        </div>
      </section>
      <Paper
        doc={doc}
        hand={own ? hand : undefined}
        onMessage={onMessage}
        onStrokes={(strokes, undoText) => {
          if (undoText) replace({ strokes }, undoText);
          else change({ strokes });
        }}
      />
    </div>
  );
}
