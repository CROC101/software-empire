"use client";

import { useState } from "react";

const W = 12;
const H = 12;
const START =
  "............ ....aaaa.... ...abbbba... ...abccba... ...abbbba... ....aaaa.... ...dddddd... ..dddddddd.. ..dd.dd.dd.. ....d..d.... ....e..e.... ...ee..ee...".split(
    " ",
  );
const PAL: Record<string, string> = {
  a: "var(--em-ink-800)",
  b: "var(--em-gold-300)",
  c: "var(--em-ink-975)",
  d: "var(--em-blue-600)",
  e: "var(--em-ink-700)",
};
const COLORS = [
  "var(--em-coral-500)",
  "var(--em-blue-500)",
  "var(--em-croc-400)",
  "var(--em-gold-400)",
  "var(--em-ink-975)",
];

/** A tiny sprite editor from the Pixel game studio: paint with a pen, erase, mirror left to right. */
export default function PixelStudio() {
  const [grid, setGrid] = useState<(string | null)[][]>(() =>
    START.map((r) => Array.from(r).map((ch) => PAL[ch] ?? null)),
  );
  const [color, setColor] = useState(COLORS[0] ?? "");
  const [erase, setErase] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [down, setDown] = useState(false);

  const paint = (x: number, y: number) =>
    setGrid((g) =>
      g.map((r, j) =>
        j !== y
          ? r
          : r.map((c, i) => (i === x || (mirror && i === W - 1 - x) ? (erase ? null : color) : c)),
      ),
    );

  return (
    <div className="flex w-full max-w-md flex-wrap gap-3 p-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        shapeRendering="crispEdges"
        className="size-56 touch-none select-none bg-(--em-ink-950)"
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
        role="img"
        aria-label="ผืนวาดสไปรต์"
      >
        {grid.map((r, y) =>
          r.map((c, x) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={c ?? "transparent"}
              stroke="rgb(255 255 255 / 0.06)"
              strokeWidth={0.04}
              onPointerDown={(e) => {
                const el = e.target as Element;
                if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
                setDown(true);
                paint(x, y);
              }}
              onPointerEnter={() => down && paint(x, y)}
            />
          )),
        )}
      </svg>
      <div className="flex flex-col gap-2 text-sm">
        <div className="flex gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`สี ${c}`}
              aria-pressed={!erase && color === c}
              onClick={() => {
                setColor(c);
                setErase(false);
              }}
              className="size-7 border-2 border-(--em-ink-975) aria-pressed:outline-2 aria-pressed:outline-(--em-gold-400)"
              style={{ background: c }}
            />
          ))}
        </div>
        <button
          type="button"
          aria-pressed={erase}
          onClick={() => setErase((v) => !v)}
          className="border px-2 py-1 aria-pressed:bg-(--em-ink-800) aria-pressed:text-white"
        >
          ยางลบ
        </button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
          สมมาตรซ้ายขวา
        </label>
      </div>
    </div>
  );
}
