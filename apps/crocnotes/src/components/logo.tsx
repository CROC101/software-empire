import { lettering } from "../lib/doodle";

const { letters, width } = lettering("CrocNotes");

/** The name in the app's own hand, with a Santa hat on the C. */
export function Logo() {
  return (
    <svg viewBox={`-80 -1180 ${String(width + 120)} 1280`} height="32" aria-hidden>
      {letters.map((letter) => (
        <path
          key={letter.x}
          d={letter.d}
          transform={`translate(${String(letter.x)} 0)`}
          fill="currentColor"
        />
      ))}
      <path d="M40 -800C90 -1120 330 -1200 450 -960L560 -830L410 -880L430 -800Z" fill="#d8453c" />
      <path
        d="M20 -800Q220 -880 450 -810"
        fill="none"
        stroke="#fff"
        strokeWidth="110"
        strokeLinecap="round"
      />
      <circle cx="560" cy="-830" r="80" fill="#fff" />
    </svg>
  );
}
