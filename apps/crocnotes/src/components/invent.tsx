/** The crocodile makes up handwriting: six writers to pick from, then watch the pen write. */
import { Sparkle } from "lucide-react";
import { Button } from "@empire/ui";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { addSet, liveSets, MAX_SETS, newSet, nextName, type Hands } from "@/lib/hands";
import { LETTERS, LOOK, write } from "@/lib/ink";
import { habits, invent, newSeed, RANGE, type Writer } from "@/lib/invent";
import { tr } from "@/lib/lang";

/** The pen starts with the Thai letters, then everything else. */
const thai = (char: string) => char >= "\u0E00" && char <= "\u0E7F";
const ORDER = [...LETTERS.filter(thai), ...LETTERS.filter((char) => !thai(char))];
type Knob = keyof typeof RANGE;
const KNOBS: [Knob, string][] = [
  ["messy", tr("เรียบร้อย ไปถึง หวัด", "Neat to quick")],
  ["round", tr("เหลี่ยม ไปถึง กลม", "Square to round")],
  ["slant", tr("ความเอียง", "Slant")],
  ["weight", tr("หนักมือ", "Pressure")],
];

const six = (like?: Writer): Writer[] =>
  Array.from({ length: 6 }, () => {
    if (!like) return { seed: newSeed() };
    // most of the way toward the one that was liked
    const mate = like.mate !== undefined && (like.share ?? 0.5) > 0.5 ? like.mate : like.seed;
    return { seed: newSeed(), mate, share: 0.85 };
  });

function sampleOf(text: string, writer: Writer) {
  const svg = write(text, { ...LOOK, size: 40, paper: "blank" }, invent(writer), {
    width: 380,
    height: 215,
    left: 16,
    right: 16,
    bottom: 0,
  }).pages[0];
  return `data:image/svg+xml,${encodeURIComponent(svg ?? "")}`;
}

/** Each pen stroke appears as it is drawn, one after another. */
function Writing({ writer, state }: { writer: Writer; state: "on" | "paused" | "done" }) {
  const hand = invent(writer);
  let at = 0;
  return (
    <div className="gn-writing" data-state={state} aria-hidden>
      {ORDER.map((char) => {
        const glyph = hand[char]?.[0];
        if (!glyph) return null;
        const [left, , right] = glyph.box as [number, number, number, number];
        const wide = Math.max(right - left, 620);
        return (
          <svg key={char} viewBox={`${(left + right - wide) / 2} -950 ${wide} 1300`}>
            {glyph.d
              .split("M")
              .filter(Boolean)
              .map((stroke, i) => (
                <path
                  key={i}
                  d={`M${stroke}`}
                  pathLength={1}
                  strokeWidth={glyph.line}
                  style={{ "--at": at++ } as CSSProperties}
                />
              ))}
          </svg>
        );
      })}
    </div>
  );
}

export function Invent({ hands, onHands }: { hands: Hands; onHands: (next: Hands) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(tr("สวัสดี นี่คือลายมือของฉัน", "Hello, this is my writing"));
  const [writers, setWriters] = useState<Writer[]>([]);
  const [knobs, setKnobs] = useState<Partial<Writer>>({});
  const [picked, setPicked] = useState<Writer | null>(null);
  const [mixing, setMixing] = useState<Writer | null>(null);
  const [state, setState] = useState<"on" | "paused" | "done">("on");
  const full = liveSets(hands).length >= MAX_SETS;

  const slow = useDeferredValue({ text, knobs });
  const samples = useMemo(
    () => writers.map((writer) => sampleOf(slow.text, { ...writer, ...slow.knobs })),
    [writers, slow],
  );
  const deal = (like?: Writer) => {
    setWriters(six(like));
    setPicked(null);
    setMixing(null);
  };
  const choose = (writer: Writer) => {
    setPicked(writer);
    setState("on");
  };
  const mix = (writer: Writer) => {
    if (!mixing) setMixing(writer);
    else if (mixing.seed === writer.seed) setMixing(null);
    else {
      choose({ seed: writer.seed, mate: mixing.seed, share: 0.5 });
      setMixing(null);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        className="gn-new"
        onClick={() => {
          setOpen(true);
          if (!writers.length) deal();
        }}
      >
        <Sparkle size={18} strokeWidth={1.5} aria-hidden />
        {tr("ให้จระเข้คิดลายมือ", "Let the crocodile invent a hand")}
      </button>
    );
  }
  const chosen = picked && { ...picked, ...knobs };

  return (
    <section
      className="gn-invent"
      aria-label={tr("ให้จระเข้คิดลายมือ", "Let the crocodile invent a hand")}
    >
      <div className="gn-invent-controls">
        <label>
          {tr("ประโยคตัวอย่าง", "Sample sentence")}
          <input
            type="text"
            value={text}
            maxLength={60}
            onChange={(e) => {
              setText(e.target.value);
            }}
          />
        </label>
        {KNOBS.map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="range"
              min={RANGE[key][0]}
              max={RANGE[key][1]}
              step={(RANGE[key][1] - RANGE[key][0]) / 20}
              value={knobs[key] ?? habits(picked ?? writers[0] ?? { seed: 1 })[key]}
              onChange={(e) => {
                setKnobs({ ...knobs, [key]: Number(e.target.value) });
              }}
            />
          </label>
        ))}
        <div className="gn-row">
          <Button
            size="sm"
            onClick={() => {
              deal();
            }}
          >
            {tr("สุ่มใหม่ 6 แบบ", "Six new ones")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!Object.keys(knobs).length}
            onClick={() => {
              setKnobs({});
            }}
          >
            {tr("คืนค่าตัวปรับ", "Reset sliders")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setOpen(false);
            }}
          >
            {tr("ปิด", "Close")}
          </Button>
        </div>
      </div>

      <ul className="gn-variants">
        {writers.map((writer, i) => (
          <li key={writer.seed} data-picked={picked?.seed === writer.seed || undefined}>
            <button
              type="button"
              aria-label={tr(`เลือกแบบที่ ${i + 1}`, `Choose hand ${i + 1}`)}
              aria-pressed={picked?.seed === writer.seed}
              onClick={() => {
                choose(writer);
              }}
            >
              <img src={samples[i]} alt="" />
            </button>
            <div className="gn-row">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  deal(writer);
                }}
              >
                {tr("คล้ายแบบนี้อีก", "More like this")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-pressed={mixing?.seed === writer.seed}
                onClick={() => {
                  mix(writer);
                }}
              >
                {mixing?.seed === writer.seed
                  ? tr("เลือกอีกแบบมาผสม", "Now pick the other")
                  : tr("ผสม", "Mix")}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {chosen && (
        <div className="gn-chosen">
          <img src={sampleOf(slow.text, chosen)} alt={slow.text} />
          <div className="gn-row">
            <Button
              size="sm"
              disabled={full}
              onClick={() => {
                onHands(addSet(hands, { ...newSet(nextName(hands)), writer: chosen }));
                setOpen(false);
              }}
            >
              {tr("ใช้ลายมือนี้เลย", "Use this handwriting")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={state === "done"}
              onClick={() => {
                setState(state === "on" ? "paused" : "on");
              }}
            >
              {state === "paused" ? tr("เขียนต่อ", "Resume") : tr("หยุด", "Pause")}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={state === "done"}
              onClick={() => {
                setState("done");
              }}
            >
              {tr("ข้าม", "Skip")}
            </Button>
          </div>
          {full && (
            <p className="gn-note">
              {tr(
                `มีครบ ${MAX_SETS} ชุดแล้ว ลบชุดเก่าก่อน`,
                `You have ${MAX_SETS} sets. Delete one first`,
              )}
            </p>
          )}
          <Writing key={JSON.stringify(chosen)} writer={chosen} state={state} />
        </div>
      )}
    </section>
  );
}
