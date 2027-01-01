import { useId } from "react";
import type { useStage } from "./scene";

/** Something that stands on the cloth in the moon's way. */
export interface Caster {
  /** where it stands on the page, px */
  x: number;
  y: number;
  /** one unit of its outline in px: across, and along the ground in its shadow */
  size: number;
  length: number;
  /** half of the outline seen from the front: [out from the middle, up] */
  half: readonly (readonly [out: number, up: number])[];
  /** the dark spot where it touches the cloth: half its width and half its depth, px */
  foot: [across: number, deep: number];
  /** what is left of the shadow at its far end, 0 to 1 */
  fade?: number;
}

/** The moon's shadows: straight away from the point under the moon, as deep as things are tall. */
export function Cast({
  stage: { w, h, moon, camera },
  things,
}: {
  stage: ReturnType<typeof useStage>;
  things: Caster[];
}) {
  const id = useId();
  const outline = ({ x, y, size, length, half }: Caster) => {
    const at = (out: number, up: number): [number, number] => {
      const far = (y + up * length - camera.cy) / (y - camera.cy);
      return [moon.x + (x + out * size - moon.x) * far, y + up * length];
    };
    const round = [
      ...half.map(([o, u]) => at(o, u)),
      ...half.toReversed().map(([o, u]) => at(-o, u)),
    ];
    // through the middle of every side, bending at the corners
    const mid = (i: number) => {
      const a = round[i % round.length] ?? [0, 0];
      const b = round[(i + 1) % round.length] ?? [0, 0];
      return `${String((a[0] + b[0]) / 2)} ${String((a[1] + b[1]) / 2)}`;
    };
    return round.reduce(
      (d, [px, py], i) => `${d}Q${String(px)} ${String(py)} ${mid(i)}`,
      `M${mid(round.length - 1)}`,
    );
  };
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-1/2 -z-[1] h-px -translate-x-1/2"
      style={{ width: w }}
    >
      <svg
        width={w}
        height={h}
        className="absolute left-0 overflow-visible blur-[3px]"
        // positions count from the top of the page, above the header and its 1px border. One pixel
        // short and the window gets scrollbars, which resize the page, which removes them, for ever
        style={{ top: w < 1024 ? -57 : -65 }}
      >
        {things.map((thing, i) => (
          <g key={i}>
            <linearGradient
              id={`${id}${String(i)}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={thing.y}
              y2={thing.y + thing.length * Math.max(...thing.half.map(([, up]) => up))}
            >
              <stop stopColor="var(--tt-shade)" />
              <stop offset="1" stopColor="var(--tt-shade)" stopOpacity={thing.fade ?? 0} />
            </linearGradient>
            <path d={outline(thing)} fill={`url(#${id}${String(i)})`} />
            <ellipse
              cx={thing.x}
              cy={thing.y}
              rx={thing.foot[0]}
              ry={thing.foot[1]}
              fill="var(--tt-shade)"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
