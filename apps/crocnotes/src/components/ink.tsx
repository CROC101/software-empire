import { useRef, type PointerEvent, type ReactNode } from "react";
import { sample, smooth, type Point } from "@/lib/pen";

/** A surface to draw on. The line under the pen skips React, so it keeps up with the hand. */
export function Ink({
  box,
  step,
  width,
  color,
  label,
  className,
  onLine,
  penOnly,
  children,
}: {
  box: readonly [left: number, top: number, width: number, height: number];
  step: number;
  width: number;
  color: string;
  label: string;
  className?: string;
  /** without it the surface only shows its children */
  onLine?: ((d: string, press: number[]) => void) | undefined;
  /** fingers and the side of the hand draw nothing */
  penOnly?: boolean;
  children: ReactNode;
}) {
  const live = useRef<SVGPathElement>(null);
  const points = useRef<Point[] | null>(null);
  // only a real pen reports force: a mouse says 0.5 all the time
  const press = useRef<number[]>([]);

  const add = (e: PointerEvent<SVGSVGElement>) => {
    const line = points.current;
    if (!line) return;
    const area = e.currentTarget.getBoundingClientRect();
    const scale = box[2] / area.width;
    // Safari before 18.2 does not have it
    const all = "getCoalescedEvents" in e.nativeEvent ? e.nativeEvent.getCoalescedEvents() : [];
    for (const { clientX, clientY, pressure, pointerType } of all.length ? all : [e.nativeEvent]) {
      if (pointerType === "pen" && pressure > 0) press.current.push(pressure);
      line.push([box[0] + (clientX - area.left) * scale, box[1] + (clientY - area.top) * scale]);
    }
    live.current?.setAttribute("d", smooth(line, step));
  };
  const end = () => {
    const line = points.current;
    points.current = null;
    live.current?.removeAttribute("d");
    if (line?.length) onLine?.(smooth(line, step), sample(press.current));
  };

  return (
    <svg
      viewBox={box.join(" ")}
      role="img"
      aria-label={label}
      className={className}
      data-on={onLine ? "" : undefined}
      data-pen={penOnly ? "" : undefined}
      onPointerDown={(e) => {
        if (!onLine || e.button !== 0 || points.current) return;
        if (penOnly && e.pointerType === "touch") return;
        e.currentTarget.setPointerCapture(e.pointerId);
        points.current = [];
        press.current = [];
        add(e);
      }}
      onPointerMove={add}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {children}
      <path
        ref={live}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
