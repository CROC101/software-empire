import { useEffect, useRef } from "react";

/** one pixelfx impact (MIT, patch-gg/pixelfx) on a small canvas; loads on first hit, stops drawing when done */
export function PixelHit({ crit }: { crit: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let dead = false;
    void Promise.all([
      import("@/vendor/pixelfx/core/index.js"),
      crit
        ? import("@/vendor/pixelfx/fx/impacts/crit-hit.js")
        : import("@/vendor/pixelfx/fx/impacts/hit-spark.js"),
    ]).then(([px, mod]) => {
      const c = ref.current;
      const ctx = c?.getContext("2d");
      if (dead || !c || !ctx) return;
      const [w, h] = mod.meta.size;
      const [x, y] = mod.meta.origin;
      c.width = w;
      c.height = h;
      const frame = px.createFrame(w, h);
      const img = new ImageData(w, h);
      const fx = px.createFx(mod, { x, y });
      let last = performance.now();
      const tick = (now: number) => {
        fx.update(Math.min(0.05, (now - last) / 1000));
        last = now;
        px.clearFrame(frame);
        fx.draw(frame);
        px.composite(frame, img.data, null);
        ctx.putImageData(img, 0, 0);
        if (!fx.done()) raf = requestAnimationFrame(tick);
        else ctx.clearRect(0, 0, w, h);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [crit]);
  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute left-1/2 top-1/2 w-40 -translate-x-1/2 -translate-y-1/2 [image-rendering:pixelated]"
    />
  );
}
