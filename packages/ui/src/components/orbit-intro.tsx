"use client";

import { useEffect, useRef } from "react";
import { random, smooth } from "../lib/orbit/geo";
import { ROOM, glassMask } from "../lib/orbit/room";

/** Window of the room, in pixels of the picture. */
const PANE = { x: 1264, y: 52, w: 612, h: 624 };
/** Seconds the room stays alive before it rests. */
const AWAKE = 13;

/**
 * Lies over the room picture, on the same rectangle: lanterns pass behind the glass and the lamp breathes. After a few
 * seconds everything rests; the pointer wakes it again.
 */
export function RoomLife() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current;
    const canvas = box?.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    const html = document.documentElement;
    if (!box || !canvas || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rnd = random(23);
    const lanterns = Array.from({ length: 22 }, () => {
      const near = rnd() ** 2;
      return {
        x: 60 + rnd() * 500,
        from: rnd() * 5,
        life: 6 + 2 * (1 - near),
        size: 3 + near * 8,
        top: 330 * near + 60 + rnd() * 90,
        sway: rnd() * 6.28,
      };
    });
    let mask: HTMLCanvasElement | null = null;
    let raf = 0;
    let since = 0;
    let visible = false;

    const draw = (now: number) => {
      const t = (now - since) / 1000;
      const k = canvas.width / PANE.w;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, PANE.w, PANE.h);
      if (t > AWAKE) {
        raf = 0;
        delete box.dataset.awake;
        return;
      }
      raf = requestAnimationFrame(draw);
      for (const l of lanterns) {
        const p = (t - l.from) / l.life;
        if (p <= 0 || p >= 1) continue;
        const x = l.x + 7 * Math.sin(p * 5 + l.sway) + 18 * p;
        const y = 430 - p * (430 - l.top * 0.4);
        const r = l.size * (1 - 0.35 * p);
        ctx.globalAlpha = smooth(0, 0.12, p) * smooth(1, 0.7, p);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
        glow.addColorStop(0, "rgb(255 190 105 / 0.55)");
        glow.addColorStop(1, "rgb(255 150 60 / 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
        const paper = ctx.createLinearGradient(0, y - r, 0, y + r);
        paper.addColorStop(0, "rgb(236 150 74)");
        paper.addColorStop(1, "rgb(255 232 178)");
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.roundRect(x - r * 0.62, y - r * 0.9, r * 1.24, r * 1.7, [
          r * 0.55,
          r * 0.55,
          r * 0.3,
          r * 0.3,
        ]);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-in";
      mask ??= glassMask(960);
      ctx.drawImage(mask, -PANE.x, -PANE.y, ROOM.w, ROOM.h);
    };
    const wake = () => {
      if (raf || !visible || html.classList.contains("em-intro")) return;
      const k = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * k;
      canvas.height = canvas.clientHeight * k;
      since = performance.now();
      box.dataset.awake = "";
      raf = requestAnimationFrame(draw);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) wake();
    });
    const landed = new MutationObserver(wake);
    const stage = box.closest("section");
    seen.observe(canvas);
    landed.observe(html, { attributes: true, attributeFilter: ["class"] });
    stage?.addEventListener("pointermove", wake, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      landed.disconnect();
      stage?.removeEventListener("pointermove", wake);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="em-room-life">
      <canvas
        className="absolute"
        style={{
          left: `${String((PANE.x / ROOM.w) * 100)}%`,
          top: `${String((PANE.y / ROOM.h) * 100)}%`,
          width: `${String((PANE.w / ROOM.w) * 100)}%`,
          height: `${String((PANE.h / ROOM.h) * 100)}%`,
        }}
      />
      <i />
    </div>
  );
}
