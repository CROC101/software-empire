import { useReducedMotionAfterMount } from "@empire/ui";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import croc from "@/assets/croc-umbrella.webp";

const NAMES =
  "ก ไก่|ข ไข่|ฃ ขวด|ค ควาย|ฅ คน|ฆ ระฆัง|ง งู|จ จาน|ฉ ฉิ่ง|ช ช้าง|ซ โซ่|ฌ เฌอ|ญ หญิง|ฎ ชฎา|ฏ ปฏัก|ฐ ฐาน|ฑ มณโฑ|ฒ ผู้เฒ่า|ณ เณร|ด เด็ก|ต เต่า|ถ ถุง|ท ทหาร|ธ ธง|น หนู|บ ใบไม้|ป ปลา|ผ ผึ้ง|ฝ ฝา|พ พาน|ฟ ฟัน|ภ สำเภา|ม ม้า|ย ยักษ์|ร เรือ|ล ลิง|ว แหวน|ศ ศาลา|ษ ฤๅษี|ส เสือ|ห หีบ|ฬ จุฬา|อ อ่าง|ฮ นกฮูก".split(
    "|",
  );

// three nested arches with square shoulders, so the headline fits underneath; ก starts bottom left
// and ฮ ends bottom right. Percent of the stage, the crocodile uses the same numbers.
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

/** The 44 Thai consonants float over the headline; a crocodile under an umbrella visits each one. */
export function Flock() {
  const still = useReducedMotionAfterMount();
  const [paused, setPaused] = useState(false);
  const [{ at, from, flying }, setCroc] = useState({ at: HOME, from: HOME, flying: false });
  const stage = useRef<HTMLDivElement>(null);
  const seen = useRef(true);
  const fly = (to: (at: number) => number) => {
    setCroc((last) => {
      const next = to(last.at);
      return next === last.at ? last : { at: next, from: last.at, flying: !still };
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
      setCroc((last) => ({ at: (last.at + 1) % LETTERS.length, from: last.at, flying: true }));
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
              if (e.target === e.currentTarget) setCroc((last) => ({ ...last, flying: false }));
            }}
          >
            <div
              className="vs-croc"
              data-flying={flying || undefined}
              style={{ "--lean": lean } as CSSProperties}
            >
              <img src={croc} alt="" width={278} height={300} />
              <span className="vs-say" data-side={spot.x > 70 ? "left" : "right"} hidden={flying}>
                {spot.name}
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
          {paused ? "ให้จระเข้บินต่อ" : "หยุดตัวอักษร"}
        </button>
      )}
    </>
  );
}
