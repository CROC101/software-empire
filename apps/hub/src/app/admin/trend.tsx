const dayLabel = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/**
 * One measure over the last 30 days as thin bars from a shared baseline (one hue, one axis).
 * Each bar says its day and value on hover and to screen readers; only the ends and middle are
 * labelled so 30 days stay readable on a phone.
 */
export function Trend({
  title,
  total,
  points,
  format,
}: {
  title: string;
  total: string;
  points: { day: string; value: number }[];
  format: (v: number) => string;
}) {
  const top = Math.max(1, ...points.map((p) => p.value));
  const mid = Math.floor(points.length / 2);
  return (
    <figure className="cw-glass flex flex-col gap-3 rounded-xl p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-bold">{title}</span>
        <span className="font-mono text-sm tabular-nums text-muted-foreground">{total}</span>
      </figcaption>
      <ol className="flex h-32 items-end gap-0.5 border-b border-border">
        {points.map((p) => {
          const label = `${dayLabel.format(new Date(p.day))}: ${format(p.value)}`;
          return (
            <li
              key={p.day}
              aria-label={label}
              title={label}
              className="group flex h-full min-w-0 flex-1 items-end"
            >
              <span
                className="w-full rounded-t-sm bg-primary transition-opacity group-hover:opacity-70"
                style={{ height: `${(p.value / top) * 100}%`, minHeight: p.value ? 4 : 0 }}
              />
            </li>
          );
        })}
      </ol>
      <div
        aria-hidden
        className="flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground"
      >
        {[0, mid, points.length - 1].map((i) =>
          points[i] ? <span key={i}>{dayLabel.format(new Date(points[i].day))}</span> : null,
        )}
      </div>
    </figure>
  );
}
