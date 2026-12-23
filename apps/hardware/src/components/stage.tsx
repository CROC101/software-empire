import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Build, Slot } from "@/lib/build";
import type { createScene, View } from "@/lib/scene";

export function Stage({
  build,
  view,
  label,
  home,
  show,
  onPick,
}: {
  build: Build;
  view: View;
  label: string;
  /** a new number sends the camera back to where it started */
  home: number;
  /** a new number above zero plays the assembly */
  show: number;
  onPick: (hit: Slot | "power") => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<ReturnType<typeof createScene>>();
  const [failed, setFailed] = useState(false);
  const pick = useEffectEvent(onPick);

  useEffect(() => {
    let gone = false;
    let made: ReturnType<typeof createScene> | undefined;
    // three.js is most of the app's weight, so the page shows before it arrives
    import("@/lib/scene")
      .then((m) => {
        if (gone || !canvas.current) return;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        made = m.createScene(canvas.current, (hit) => pick(hit), calm);
        setScene(made);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      made?.dispose();
    };
  }, []);

  useEffect(() => scene?.setView(view), [scene, view]);
  useEffect(() => scene?.setBuild(build), [scene, build]);
  useEffect(() => scene?.home(), [scene, home]);
  // after setBuild, so that it takes over the plain slide-in
  useEffect(() => {
    if (show) scene?.assemble();
  }, [scene, show]);

  return (
    <>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
      />
      {(failed || !scene) && (
        <p
          role="status"
          className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-[var(--muted-foreground)]"
        >
          {failed
            ? "เบราว์เซอร์นี้เปิดภาพ 3 มิติไม่ได้ รายการชิ้นส่วนกับตัวตรวจยังใช้ได้ครบ"
            : "กำลังเปิดโมเดล"}
        </p>
      )}
    </>
  );
}
