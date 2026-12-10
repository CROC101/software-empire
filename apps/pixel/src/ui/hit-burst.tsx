import type { Fx } from "@/game/tuning";

/** one hit: shockwave ring, sparks at uneven distances, a slash (crossed on big hits), embers */
export function HitBurst({ color, big, fx }: { color: string; big: boolean; fx: Fx }) {
  const n = big ? fx.sparksBig : fx.sparks;
  const r = big ? fx.radiusBig : fx.radius;
  return (
    <>
      {fx.ring && (
        <i className={big ? "px-ring px-ring-big" : "px-ring"} style={{ borderColor: color }} />
      )}
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          className={i % 3 === 0 ? "px-spark px-spark-long" : "px-spark"}
          style={
            {
              background: i % 4 === 0 ? "#ffffff" : color,
              "--a": `${(i / n) * 360 + (i % 2) * 11}deg`,
              "--r": `${r * (0.6 + ((i * 7) % 5) / 10)}px`,
              animationDelay: `${(i % 3) * 30}ms`,
            } as React.CSSProperties
          }
        />
      ))}
      {fx.slash && <i className="px-slash" style={{ background: color }} />}
      {fx.slash && big && <i className="px-slash px-slash-cross" />}
      {fx.embers &&
        big &&
        Array.from({ length: 6 }, (_, i) => (
          <i
            key={`e${i}`}
            className="px-ember"
            style={
              {
                background: color,
                "--x": `${(i - 2.5) * 14}px`,
                animationDelay: `${i * 60}ms`,
              } as React.CSSProperties
            }
          />
        ))}
    </>
  );
}
