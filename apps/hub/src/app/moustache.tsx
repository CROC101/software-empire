/** The croc's moustache: the home page's one signature mark, in place of rules and underlines. */
export function Moustache({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 28" aria-hidden className={className} fill="currentColor">
      <path d="M60 9C52 0 38 0 30 8 22 16 10 15 4 5c-1 15 13 23 28 19 12-3 20-9 28-9s16 6 28 9c15 4 29-4 28-19-6 10-18 11-26 3-8-8-22-8-30 1Z" />
    </svg>
  );
}
