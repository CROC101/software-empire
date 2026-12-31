"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { pen, type Point } from "./shape";
import { copy } from "./show";
import { INK, type Stage } from "./stage";
import type { Sound } from "./sound";

/** Draws with a sparkler; shortly after the last line the drawing goes up. */
export function Pad({
  stage,
  sound,
  sent,
}: {
  stage: Stage;
  sound: RefObject<Sound | null>;
  sent: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useRef<Point[][]>([]);
  const timer = useRef(0);
  const spark = useRef(0);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const k = Math.min(2, devicePixelRatio);
      c.width = c.clientWidth * k;
      c.height = c.clientHeight * k;
      pen(c).setTransform(k, 0, 0, k, 0, 0);
    };
    fit();
    addEventListener("resize", fit);
    return () => {
      removeEventListener("resize", fit);
      clearTimeout(timer.current);
    };
  }, []);

  const add = (e: PointerEvent, first = false) => {
    const p = stage.where(e.clientX, e.clientY),
      line = lines.current.at(-1);
    if (first || !line) lines.current.push([p]);
    else line.push(p);
    if (e.timeStamp - spark.current < 45) return;
    spark.current = e.timeStamp;
    stage.fire({
      kind: "crackle",
      x: p[0],
      y: p[1],
      size: 0.05,
      rise: 0,
      quiet: true,
      a: INK.gold,
      b: INK.silver,
    });
    sound.current?.sizzle();
  };
  const trail = (e: PointerEvent<HTMLCanvasElement>, from: readonly [number, number]) => {
    const c = pen(e.currentTarget);
    c.lineCap = "round";
    for (const [width, colour] of [
      [9, "rgb(255 45 120 / .22)"],
      [2.6, "#ffe9d6"],
    ] as const) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(e.clientX, e.clientY);
      c.stroke();
    }
  };
  const send = () => {
    const drawn = lines.current;
    lines.current = [];
    if (canvas.current) pen(canvas.current).clearRect(0, 0, innerWidth, innerHeight);
    if (drawn.flat().length < 6) return;
    copy(stage, drawn);
    sent();
  };

  return (
    <canvas
      ref={canvas}
      className="pad"
      aria-hidden="true"
      onPointerDown={(e) => {
        clearTimeout(timer.current);
        e.currentTarget.setPointerCapture(e.pointerId);
        add(e, true);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        trail(e, [e.clientX - e.movementX, e.clientY - e.movementY]);
        add(e);
      }}
      onPointerUp={() => (timer.current = window.setTimeout(send, 650))}
      onPointerCancel={() => (timer.current = window.setTimeout(send, 650))}
    />
  );
}
