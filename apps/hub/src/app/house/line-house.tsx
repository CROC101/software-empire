import { RATIO, ROOMS } from "@/lib/house";

const TEETH = `M12.4 28.4${"l2.625 3.8 2.625-3.8".repeat(12)}`;
const WAVES = `M5 70.4${"c2-1.4 4-1.4 6 0s4 1.4 6 0".repeat(7)}`;

/**
 * The house as a small line drawing, traced from the picture: twelve windows, the lit one is where
 * you are. With `rooms` every window is a link; without it the drawing is only a sign.
 */
export function LineHouse({
  lit,
  rooms,
}: {
  /** true: light in every room */
  lit?: string | true;
  rooms?: Partial<Record<string, { name: string; href: string }>>;
}) {
  return (
    <svg viewBox="4 0 96 73" className="line-house" aria-hidden={rooms ? undefined : true}>
      <g aria-hidden>
        <path d="M9.4 28.4C8.4 21 13 15 20.2 12.8 18.8 6 22.6 2 27.2 2c4.6 0 7.6 3 7.8 7 6-1.5 12.2-1.5 18 0 .2-4 3.2-7 7.8-7 4.6 0 8.2 4 6.8 10.8 7.2 2.2 11.8 8.2 10.8 15.6z" />
        <path d={TEETH} />
        <path d="M12.4 28.4V65.4h63V28.4" />
        <path d="M75.4 60c8.6 1 14.6-4 14-14-.4-8-2.8-17 2.6-19 3.6-1.2 5 1.6 4.2 4.4" />
        <path d={WAVES} />
        <circle cx="27.06" cy="7.2" r="3.4" />
        <circle cx="60.7" cy="7.2" r="3.4" />
        <path d="M27.06 5.4v3.6M60.7 5.4v3.6" />
        <circle cx="96.2" cy="33.8" r="1.6" className="line-lamp" />
      </g>
      {ROOMS.map(({ slug, floor, opening: [left, top, width, height] }) => {
        const room = rooms?.[slug];
        const shape = (
          <rect
            key={slug}
            x={left + 1}
            y={top * RATIO + 1}
            width={width - 2}
            height={height * RATIO - 2}
            rx={floor === 3 ? 4.5 : 1}
            className="line-window"
            data-lit={lit === true || slug === lit || undefined}
          />
        );
        return room ? (
          <a key={slug} href={room.href} aria-current={slug === lit ? "location" : undefined}>
            <title>{room.name}</title>
            {shape}
          </a>
        ) : (
          shape
        );
      })}
    </svg>
  );
}
