import { Button } from "@empire/ui";
import { useState } from "react";
import { builtInGlyph, isMark, LETTERS, type Glyph, type Hand } from "@/lib/ink";
import { CELL, download, LINE, MAX_SAMPLES, toGlyph, toHand, UNDER_MARK } from "@/lib/pen";
import type { Settings } from "@/lib/settings";
import { smoothStep } from "@/lib/settings";
import { Choice, FileButton, Notice, type Message } from "./controls";
import { Ink } from "./ink";

const GROUPS = [
  { value: "thai", label: "พยัญชนะ", test: /[ก-ฮ]/ },
  { value: "vowels", label: "สระและวรรณยุกต์", test: /[ฯ-ฺเ-๎]/ },
  { value: "digits", label: "ตัวเลข", test: /[0-9๐-๙]/ },
  { value: "english", label: "อังกฤษ", test: /[A-Za-z]/ },
  { value: "signs", label: "เครื่องหมาย", test: /./ },
] as const;
type Group = (typeof GROUPS)[number]["value"];
const groupOf = (char: string) => GROUPS.find(({ test }) => test.test(char))?.value;

const edge = builtInGlyph(UNDER_MARK)?.w ?? 0;

/** A letter in the recording cell. Marks sit on the letter they were recorded over. */
function Letter({ char, glyph, ghost }: { char: string; glyph: Glyph; ghost?: boolean }) {
  return (
    <path
      d={glyph.d}
      transform={isMark(char) ? `translate(${edge} 0)` : undefined}
      className={ghost ? "gn-ghost" : undefined}
      {...(glyph.line
        ? { fill: "none", stroke: "currentColor", strokeWidth: glyph.line }
        : { fill: "currentColor" })}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function MyHand({
  hand,
  onChange,
  failed,
  name,
  settings,
}: {
  hand: Hand;
  onChange: (hand: Hand) => void;
  failed: boolean;
  /** the set being written */
  name: string;
  settings: Settings;
}) {
  const [group, setGroup] = useState<Group>("thai");
  const [char, setChar] = useState("ก");
  const [lines, setLines] = useState<string[]>([]);
  const [message, setMessage] = useState<Message | null>(null);

  const letters = LETTERS.filter((letter) => groupOf(letter) === group);
  const samples = hand[char] ?? [];
  const model = builtInGlyph(char);
  const under = isMark(char) ? builtInGlyph(UNDER_MARK) : undefined;
  const done = Object.keys(hand).length;

  const pick = (letter: string) => {
    setChar(letter);
    setLines([]);
  };
  const keep = (next: string) => {
    const glyph = toGlyph(char, lines, baseY);
    if (!glyph) return;
    onChange({ ...hand, [char]: [...samples, glyph] });
    setMessage(null);
    pick(next);
  };
  const replace = (next: Hand, text: string) => {
    onChange(next);
    setMessage({
      text,
      undo: () => {
        onChange(hand);
      },
    });
  };
  const lineY = (percent: number) => Math.round(CELL[1] + (percent / 100) * CELL[3]);
  const baseY = lineY(settings.baseline);
  const nextLetter =
    letters.slice(letters.indexOf(char) + 1).find((letter) => !hand[letter]) ??
    letters.find((letter) => !hand[letter] && letter !== char) ??
    char;

  return (
    <div className="gn-hand">
      <div className="gn-lead">
        <h1>{name}</h1>
        <p>
          เขียนทีละตัวด้วยปากกา นิ้ว หรือเมาส์ ตัวที่ยังไม่เขียนจะใช้ลายมือเริ่มต้นไปก่อน
          เขียนตัวเดียวกันหลายแบบแล้วข้อความจะดูเป็นธรรมชาติขึ้น
        </p>
        <p className="gn-note">
          เขียนแล้ว {done} จาก {LETTERS.length} ตัว เก็บไว้ในเบราว์เซอร์นี้
          และในบัญชีของคุณเมื่อซิงก์
        </p>
        {failed && (
          <p role="alert" className="gn-error">
            เบราว์เซอร์ไม่ยอมให้บันทึก กดเก็บเป็นไฟล์ไว้ก่อนปิดหน้านี้
          </p>
        )}
        <Notice
          message={message}
          onClose={() => {
            setMessage(null);
          }}
        />
      </div>

      <section className="gn-cell" aria-label={`เขียนตัว ${char}`}>
        <Ink
          box={CELL}
          step={smoothStep(12, settings.smooth)}
          penOnly={settings.penOnly}
          width={LINE}
          color="currentColor"
          label={`ช่องเขียนตัว ${char}`}
          onLine={(d) => {
            setLines([...lines, d]);
          }}
        >
          <path
            className="gn-rule"
            d={[settings.baseline, settings.xHeight, settings.ascender, settings.descender]
              .map((percent) => `M${CELL[0]} ${lineY(percent)}h${CELL[2]}`)
              .join("")}
          />
          <path className="gn-red" d={`M0 ${CELL[1]}v${CELL[3]}`} />
          {settings.center && (
            <path className="gn-mid" d={`M${CELL[0] + CELL[2] / 2} ${CELL[1]}v${CELL[3]}`} />
          )}
          {settings.sample && (
            <g transform={`translate(0 ${baseY})`}>
              {under && <Letter char={UNDER_MARK} glyph={under} ghost />}
              {model && lines.length === 0 && <Letter char={char} glyph={model} ghost />}
            </g>
          )}
          {lines.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth={LINE}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Ink>
        <div className="gn-row">
          <Button
            disabled={!lines.length || samples.length >= MAX_SAMPLES}
            onClick={() => {
              keep(nextLetter);
            }}
          >
            เก็บแล้วไปตัวถัดไป
          </Button>
          <Button
            variant="outline"
            disabled={!lines.length || samples.length >= MAX_SAMPLES}
            onClick={() => {
              keep(char);
            }}
          >
            เก็บแล้วเขียนอีกแบบ
          </Button>
          <Button
            variant="ghost"
            disabled={!lines.length}
            onClick={() => {
              setLines([]);
            }}
          >
            ล้าง
          </Button>
        </div>
        <div className="gn-samples">
          {samples.map((glyph, i) => (
            <button
              key={i}
              type="button"
              aria-label={`ลบตัว ${char} แบบที่ ${i + 1}`}
              onClick={() => {
                const rest = samples.filter((_, n) => n !== i);
                const { [char]: _, ...others } = hand;
                replace(
                  rest.length ? { ...hand, [char]: rest } : others,
                  `ลบตัว ${char} แบบที่ ${i + 1} แล้ว`,
                );
              }}
            >
              <svg viewBox={CELL.join(" ")} aria-hidden>
                <Letter char={char} glyph={glyph} />
              </svg>
              ลบ
            </button>
          ))}
          <p className="gn-note">
            ตัว {char} มีแล้ว {samples.length} จาก {MAX_SAMPLES} แบบ
          </p>
        </div>
      </section>

      <section className="gn-letters" aria-label="เลือกตัวอักษร">
        <Choice
          legend="หมวด"
          value={group}
          options={GROUPS}
          onChange={(next) => {
            setGroup(next);
            pick(LETTERS.find((letter) => groupOf(letter) === next) ?? "ก");
          }}
        />
        <div className="gn-grid">
          {letters.map((letter) => {
            const recorded = hand[letter]?.[0];
            const glyph = recorded ?? builtInGlyph(letter);
            return (
              <button
                key={letter}
                type="button"
                aria-label={`${letter}${recorded ? " เขียนแล้ว" : ""}`}
                aria-pressed={letter === char}
                data-done={recorded ? "" : undefined}
                onClick={() => {
                  pick(letter);
                }}
              >
                <svg viewBox={CELL.join(" ")} aria-hidden>
                  {glyph && <Letter char={letter} glyph={glyph} />}
                </svg>
              </button>
            );
          })}
        </div>
        <div className="gn-row">
          <Button
            size="sm"
            variant="outline"
            disabled={!done}
            onClick={() => {
              download(
                new Blob([JSON.stringify(hand)], { type: "application/json" }),
                "my-hand.json",
              );
            }}
          >
            เก็บเป็นไฟล์
          </Button>
          <FileButton
            accept=".json,application/json"
            onFile={(file) => {
              void file
                .text()
                .then((text) => toHand(JSON.parse(text)))
                .catch(() => ({}))
                .then((opened: Hand) => {
                  const count = Object.keys(opened).length;
                  if (count)
                    replace({ ...hand, ...opened }, `เพิ่ม ${count} ตัวจาก ${file.name} แล้ว`);
                  else setMessage({ text: `${file.name} ไม่มีลายมือที่เปิดได้` });
                });
            }}
          >
            เปิดจากไฟล์
          </FileButton>
          <Button
            size="sm"
            variant="ghost"
            disabled={!done}
            onClick={() => {
              replace({}, "ลบลายมือทั้งหมดแล้ว");
            }}
          >
            ลบทั้งหมด
          </Button>
        </div>
      </section>
    </div>
  );
}
