"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { RotateCcw } from "lucide-react";

import { step, turned, type Spot } from "@/lib/croc-lab";

/** Die-cut stickers in public/stickers and where each one starts on the lid (% of the lid, degrees). */
const STICKERS: { file: string; name: string; start: Spot }[] = [
  { file: "type", name: "จระเข้พิมพ์งาน", start: { x: 20, y: 30, r: -8 } },
  { file: "umbrella", name: "จระเข้กางร่ม", start: { x: 78, y: 28, r: 7 } },
  { file: "wave", name: "จระเข้โบกมือ", start: { x: 82, y: 74, r: -5 } },
  { file: "front", name: "จระเข้หน้าตรง", start: { x: 22, y: 76, r: 6 } },
  { file: "point", name: "จระเข้ชี้ทาง", start: { x: 51, y: 80, r: -3 } },
  { file: "top", name: "จระเข้จากด้านบน", start: { x: 50, y: 20, r: 78 } },
];

const VIEWS = 8;
const PX_PER_VIEW = 36;

function Turntable() {
  const [view, setView] = useState(0);
  const from = useRef<{ x: number; view: number } | null>(null);

  return (
    <div className="w-full max-w-sm">
      <div
        className="relative aspect-[6/5] cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = { x: e.clientX, view };
        }}
        onPointerMove={(e) => {
          const start = from.current;
          if (start) setView(turned(start.view, e.clientX - start.x, PX_PER_VIEW, VIEWS));
        }}
        onPointerUp={() => (from.current = null)}
        onPointerCancel={() => (from.current = null)}
      >
        <span
          aria-hidden
          className="absolute inset-x-[14%] bottom-[1%] h-[12%] rounded-[50%] bg-foreground/10"
        />
        {Array.from({ length: VIEWS }, (_, i) => (
          <Image
            key={i}
            src={`/mascot/turn/${String(i)}.webp`}
            alt=""
            fill
            sizes="24rem"
            draggable={false}
            className={`object-contain ${i === view ? "" : "invisible"}`}
          />
        ))}
      </div>
      <label className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
        หมุนตัว
        <input
          type="range"
          min={0}
          max={VIEWS - 1}
          value={view}
          aria-valuetext={`มุมที่ ${String(view + 1)} จาก ${String(VIEWS)}`}
          onChange={(e) => {
            setView(Number(e.target.value));
          }}
          className="h-6 flex-1 accent-[var(--em-blue-600)]"
        />
      </label>
    </div>
  );
}

function StickerLid() {
  const lid = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState(() => STICKERS.map((s) => s.start));
  // last touched lies on top, like a real pile
  const [pile, setPile] = useState(() => STICKERS.map((_, i) => i));
  const [held, setHeld] = useState<number | null>(null);
  const last = useRef({ x: 0, y: 0 });

  const move = (i: number, dx: number, dy: number) => {
    setSpots((all) => all.map((s, k) => (k === i ? step(s, dx, dy) : s)));
  };
  const raise = (i: number) => {
    setPile((p) => [...p.filter((k) => k !== i), i]);
  };
  const drag = (i: number) => (e: PointerEvent) => {
    const box = lid.current?.getBoundingClientRect();
    if (held !== i || !box) return;
    move(
      i,
      ((e.clientX - last.current.x) / box.width) * 100,
      ((e.clientY - last.current.y) / box.height) * 100,
    );
    last.current = { x: e.clientX, y: e.clientY };
  };
  const nudge = (i: number) => (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[
      e.key
    ];
    if (!by) return;
    e.preventDefault();
    raise(i);
    move(i, by[0] ?? 0, by[1] ?? 0);
  };
  const drop = () => {
    setHeld(null);
  };

  return (
    <div className="min-w-0">
      <div
        ref={lid}
        className="relative aspect-[4/3] rounded-t-xl border border-[var(--em-ink-700)] bg-[var(--em-ink-900)] sm:aspect-[16/10]"
      >
        <Image
          src="/crocwork-logo-sm.webp"
          alt=""
          width={56}
          height={64}
          className="absolute left-1/2 top-1/2 h-14 w-auto -translate-x-1/2 -translate-y-1/2 opacity-90"
        />
        {STICKERS.map(({ file, name }, i) => {
          const s = spots[i] ?? { x: 50, y: 50, r: 0 };
          return (
            <button
              key={file}
              type="button"
              aria-label={`${name} ลากหรือกดลูกศรเพื่อย้าย`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = { x: e.clientX, y: e.clientY };
                raise(i);
                setHeld(i);
              }}
              onPointerMove={drag(i)}
              onPointerUp={drop}
              onPointerCancel={drop}
              onKeyDown={nudge(i)}
              className="absolute w-[30%] cursor-grab touch-none select-none rounded-xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--em-blue-500)] active:cursor-grabbing sm:w-[23%]"
              style={{
                left: `${String(s.x)}%`,
                top: `${String(s.y)}%`,
                zIndex: pile.indexOf(i) + 1,
                transform: `translate(-50%, -50%) rotate(${String(s.r)}deg)`,
              }}
            >
              <Image
                src={`/stickers/${file}.webp`}
                alt=""
                width={436}
                height={436}
                sizes="(min-width: 640px) 12rem, 30vw"
                draggable={false}
                className={`cw-peel h-auto w-full ${held === i ? "cw-peel-held" : ""}`}
              />
            </button>
          );
        })}
      </div>
      {/* the hinge and the edge of the base */}
      <div aria-hidden className="mx-[-2%] h-3 rounded-b-xl bg-[var(--em-ink-700)]" />
      <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>ลากไปแปะตรงไหนก็ได้</p>
        <button
          type="button"
          onClick={() => {
            setSpots(STICKERS.map((s) => s.start));
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium text-foreground transition-colors hover:bg-muted"
        >
          <RotateCcw aria-hidden strokeWidth={1.5} className="size-4" />
          แปะใหม่
        </button>
      </div>
    </div>
  );
}

/** The studio crocodile to play with: turn him around, then stick him on the laptop. */
export function CrocLab() {
  return (
    <section data-tide id="croc-lab" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <h2 className="text-4xl font-black tracking-tight sm:text-6xl">
        จระเข้ประจำ<span className="cw-blue">สตูดิโอ</span>
      </h2>
      <p className="mt-4 max-w-md text-muted-foreground">
        ลองจับเขาหมุนดูรอบตัว แล้วเอาสติกเกอร์ไปแปะฝาแล็ปท็อปเล่นได้
      </p>
      <div className="mt-12 grid items-center gap-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <Turntable />
        <StickerLid />
      </div>
    </section>
  );
}
