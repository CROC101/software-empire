/** A window of the house as a small mark: lit while somebody is in the room. */
export function WindowMark({ lit }: { lit: boolean }) {
  return (
    <span
      aria-hidden
      className={`mr-2 inline-block h-3 w-2.5 rounded-[2px] ${lit ? "bg-[var(--lamp)]" : "border border-current"}`}
    />
  );
}
