import { useReducedMotionAfterMount } from "@empire/ui";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const NAMES =
  "ก ไก่|ข ไข่|ฃ ขวด|ค ควาย|ฅ คน|ฆ ระฆัง|ง งู|จ จาน|ฉ ฉิ่ง|ช ช้าง|ซ โซ่|ฌ เฌอ|ญ หญิง|ฎ ชฎา|ฏ ปฏัก|ฐ ฐาน|ฑ มณโฑ|ฒ ผู้เฒ่า|ณ เณร|ด เด็ก|ต เต่า|ถ ถุง|ท ทหาร|ธ ธง|น หนู|บ ใบไม้|ป ปลา|ผ ผึ้ง|ฝ ฝา|พ พาน|ฟ ฟัน|ภ สำเภา|ม ม้า|ย ยักษ์|ร เรือ|ล ลิง|ว แหวน|ศ ศาลา|ษ ฤๅษี|ส เสือ|ห หีบ|ฬ จุฬา|อ อ่าง|ฮ นกฮูก".split(
    "|",
  );

// three nested arches with square shoulders, so the headline fits underneath; ก starts bottom left
// and ฮ ends bottom right. Percent of the stage, the owl uses the same numbers.
const ARCH = [
  [36, 50],
  [41, 61],
  [46, 74],
] as const;
const bend = (n: number) => Math.sign(n) * Math.abs(n) ** 0.6;
// equal steps of angle bunch up at the feet and leave a hole on top, so walk the curve by length
const walk = Array.from({ length: 721 }, (_, i) => {
  const angle = (Math.PI * i) / 720;
  return { x: -bend(Math.cos(angle)), y: bend(Math.sin(angle)), far: 0 };
});
walk.forEach((p, i) => {
  const last = walk[i - 1];
  if (last) p.far = last.far + Math.hypot(p.x - last.x, p.y - last.y);
});
const length = walk.at(-1)?.far ?? 1;
export const LETTERS = NAMES.map((name, i) => {
  const [rx, ry] = ARCH[i % 3] ?? ARCH[0];
  const goal = (length * i) / (NAMES.length - 1);
  const p = walk.find((w) => w.far >= goal - 1e-9) ?? { x: 0, y: 0 };
  return { name, x: 50 + rx * p.x, y: 90 - ry * p.y };
});
const HOME = LETTERS.length - 1;
const HOP_MS = 2600;

/** The 44 Thai consonants float over the headline while an owl visits them in order. */
export function Flock() {
  const still = useReducedMotionAfterMount();
  const [paused, setPaused] = useState(false);
  const [{ at, from, flying }, setOwl] = useState({ at: HOME, from: HOME, flying: false });
  const stage = useRef<HTMLDivElement>(null);
  const seen = useRef(true);
  const fly = (to: (at: number) => number) => {
    setOwl((owl) => {
      const next = to(owl.at);
      return next === owl.at ? owl : { at: next, from: owl.at, flying: !still };
    });
  };

  useEffect(() => {
    const el = stage.current;
    if (!el || still || paused) return;
    const watch = new IntersectionObserver(([entry]) => {
      seen.current = entry?.isIntersecting ?? true;
    });
    watch.observe(el);
    const timer = setInterval(() => {
      if (document.hidden || !seen.current) return;
      setOwl((owl) => ({ at: (owl.at + 1) % LETTERS.length, from: owl.at, flying: true }));
    }, HOP_MS);
    return () => {
      watch.disconnect();
      clearInterval(timer);
    };
  }, [still, paused]);

  const spot = LETTERS[at];
  const lean = (spot?.x ?? 0) < (LETTERS[from]?.x ?? 0) ? -1 : 1;

  return (
    <>
      <div
        ref={stage}
        aria-hidden
        className="vs-stage vt-live"
        data-paused={paused || undefined}
        onPointerDown={(e) => {
          const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
          if (hit) fly(() => Number(hit.dataset.i));
        }}
      >
        {LETTERS.map(({ name, x, y }, i) => (
          <span
            key={name}
            data-i={i}
            data-on={(i === at && !flying) || undefined}
            className="vs-letter"
            style={{ left: `${x}%`, top: `${y}%`, "--i": i } as CSSProperties}
          >
            <span>{name.charAt(0)}</span>
          </span>
        ))}
        {spot && (
          <div
            className="vs-flight"
            style={{ transform: `translate(${spot.x}%, ${spot.y}%)` }}
            onTransitionEnd={(e) => {
              if (e.target === e.currentTarget) setOwl((owl) => ({ ...owl, flying: false }));
            }}
          >
            <div
              className="vs-owl"
              data-flying={flying || undefined}
              style={{ "--lean": lean } as CSSProperties}
            >
              <Owl />
              <span className="vs-say" data-side={spot.x > 70 ? "left" : "right"} hidden={flying}>
                {at === HOME ? "ฮ นกฮูก ฉันเอง" : spot.name}
              </span>
            </div>
          </div>
        )}
      </div>
      {!still && (
        <button
          type="button"
          className="vs-pause"
          onClick={() => {
            setPaused((p) => !p);
          }}
        >
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          {paused ? "ให้นกฮูกบินต่อ" : "หยุดตัวอักษร"}
        </button>
      )}
    </>
  );
}

function Owl() {
  return (
    <svg viewBox="0 0 120 112" className="vs-owl-art">
      <path
        className="wing l"
        d="M34 52C14 50 4 64 3 88c10-2 14-7 17-7 2 6 6 8 10 7 4-10 6-22 4-36Z"
      />
      <path
        className="wing r"
        d="M86 52c20-2 30 12 31 36-10-2-14-7-17-7-2 6-6 8-10 7-4-10-6-22-4-36Z"
      />
      <path
        className="body"
        d="M28 10c8 6 18 7 32 7s24-1 32-7c4 12 3 22 2 32 3 36-8 62-34 62S23 78 26 42c-1-10-2-20 2-32Z"
      />
      <path
        className="belly"
        d="M60 60c14 0 21 8 21 20 0 14-9 21-21 21s-21-7-21-21c0-12 7-20 21-20Z"
      />
      <path
        className="mark"
        d="M50 74q4 5 8 0M62 74q4 5 8 0M44 84q4 5 8 0M56 84q4 5 8 0M68 84q4 5 8 0M54 93q6 5 12 0"
      />
      <circle className="ring" cx="44" cy="40" r="16" />
      <circle className="ring" cx="76" cy="40" r="16" />
      <g className="eyes">
        <circle className="iris" cx="44" cy="40" r="11" />
        <circle className="iris" cx="76" cy="40" r="11" />
        <circle className="pupil" cx="45" cy="41" r="6" />
        <circle className="pupil" cx="75" cy="41" r="6" />
        <circle className="glint" cx="47" cy="38" r="2" />
        <circle className="glint" cx="77" cy="38" r="2" />
      </g>
      <path className="beak" d="M55 47h10l-5 11Z" />
      <path className="beak" d="M47 102v7M53 102v7M67 102v7M73 102v7" />
    </svg>
  );
}
