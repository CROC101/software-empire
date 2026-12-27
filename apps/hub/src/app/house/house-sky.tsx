/** An even scatter without a random number, so server and browser draw the same sky. */
const stars = (from: number, count: number) =>
  Array.from({ length: count }, (_, n) => {
    const i = from + n;
    const x = (i * 0.754877) % 1;
    const y = ((i * 0.56984) % 1) ** 1.4;
    return `M${(x * 1440).toFixed(1)} ${(y * 640).toFixed(1)}h0`;
  }).join("");

const STARS = [
  { d: stars(1, 90), width: 1.4 },
  { d: stars(91, 34), width: 2.2 },
  { d: stars(125, 9), width: 3.2 },
];

/** What stands behind the house: stars and a moon, or a sun and clouds. house.css picks by the hour. */
export function HouseSky() {
  return (
    <>
      <svg
        className="house-stars"
        viewBox="0 0 1440 836"
        preserveAspectRatio="xMidYMin slice"
        aria-hidden
      >
        {STARS.map(({ d, width }) => (
          <path key={width} d={d} strokeWidth={width} />
        ))}
      </svg>
      <svg className="house-moon" viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r="28" />
        <path d="M32 4a28 28 0 0 1 0 56a34 34 0 0 0 0-56" />
        <circle cx="24" cy="24" r="4.5" />
        <circle cx="35" cy="41" r="3" />
        <circle cx="20" cy="39" r="2" />
      </svg>
      <svg className="house-clouds" viewBox="0 0 1440 400" aria-hidden>
        <path d="M96 150a26 26 0 0 1 6-51a44 44 0 0 1 82-19a34 34 0 0 1 52 21a25 25 0 0 1 4 49z" />
        <path d="M452 74a17 17 0 0 1 3-34a30 30 0 0 1 56-11a22 22 0 0 1 34 13a16 16 0 0 1 3 32z" />
        <path d="M1250 200a24 24 0 0 1 5-47a40 40 0 0 1 75-18a31 31 0 0 1 48 20a23 23 0 0 1 4 45z" />
      </svg>
    </>
  );
}
