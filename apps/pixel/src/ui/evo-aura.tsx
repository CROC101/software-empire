/** the awakened (final form) aura: rising flames, a turning sigil ring and sparks; CSS only */
export function EvoAura() {
  return (
    <div className="px-evo vt-live pointer-events-none absolute inset-0" aria-hidden>
      <i className="px-evo-ring" />
      <i className="px-evo-flame" />
      <i className="px-evo-flame px-evo-flame-2" />
      {Array.from({ length: 6 }, (_, i) => (
        <i
          key={i}
          className="px-evo-spark"
          style={{ left: `${15 + i * 14}%`, animationDelay: `${i * 0.35}s` }}
        />
      ))}
    </div>
  );
}
