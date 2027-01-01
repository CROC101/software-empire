// Original condensed lettering for the campaign lockups, in a 100-unit cap height.
// Keep the real text in the heading for search, accessibility and copy/paste.
const glyphs = {
  S: [
    60,
    "M59 33H35V23Q35 15 30 15Q25 15 25 23Q25 30 31 34L46 45Q60 54 60 70V74Q60 100 30 100Q0 100 0 76V64H25V77Q25 85 30 85Q35 85 35 77Q35 69 29 65L13 53Q1 44 1 29V25Q1 0 31 0Q59 0 59 23Z",
  ],
  T: [56, "M0 1H56V21H41V99H15V21H0Z"],
  R: [
    61,
    "M0 1H33Q60 1 60 24V30Q60 46 47 48Q60 51 60 66V99H34V65Q34 57 27 57H26V99H0ZM26 18V41H28Q35 41 35 34V25Q35 18 28 18Z",
  ],
  E: [50, "M0 1H49V20H26V39H46V58H26V80H50V99H0Z"],
  M: [79, "M0 1H33L39 51L46 1H79V99H57V37L48 99H31L22 37V99H0Z"],
  O: [
    62,
    "M0 28Q0 0 31 0Q62 0 62 28V72Q62 100 31 100Q0 100 0 72ZM26 24V76Q26 83 31 83Q36 83 36 76V24Q36 17 31 17Q26 17 26 24Z",
  ],
  D: [
    61,
    "M0 1H32Q61 1 61 27V73Q61 99 32 99H0ZM26 18V82H28Q35 82 35 74V26Q35 18 28 18Z",
  ],
  B: [
    62,
    "M0 1H32Q60 1 60 23V30Q60 43 48 47Q62 50 62 67V76Q62 99 33 99H0ZM26 18V40H28Q35 40 35 33V25Q35 18 28 18ZM26 56V82H29Q36 82 36 74V64Q36 56 29 56Z",
  ],
  L: [47, "M0 1H26V80H47V99H0Z"],
  U: [
    62,
    "M0 1H26V76Q26 83 31 83Q36 83 36 76V1H62V74Q62 100 31 100Q0 100 0 74Z",
  ],
  H: [62, "M0 1H26V39H36V1H62V99H36V58H26V99H0Z"],
  F: [49, "M0 1H49V20H26V40H46V59H26V99H0Z"],
  Y: [62, "M0 1H25L31 39L38 1H62L44 62V99H18V62Z"],
};
function Word({ text }) {
  const letters = Array.from(text.toUpperCase());
  if (letters.some((l) => !glyphs[l])) return text;
  const width = letters.reduce((sum, l) => sum + glyphs[l][0] + 3, -3);
  let x = 0;
  const paths = letters.map((l, i) => {
    const [w, d] = glyphs[l];
    const offset = x;
    x += w + 3;
    return <path transform={"translate(" + offset + " 0)"} key={i} d={d} />;
  });
  return (
    <>
      <span className="originalWord">{text}</span>
      <svg
        className="letters"
        aria-hidden="true"
        viewBox={"0 0 " + width + " 100"}
        fill="currentColor"
        fillRule="evenodd"
      >
        {paths}
      </svg>
    </>
  );
}
export default function Lettering({ title }) {
  const [top, ...rest] = title.split(" ");
  return (
    <h1 aria-label={title}>
      <Word text={top} />
      <br />
      <span className="lastWord">
        <Word text={rest.join(" ")} />
        <svg
          className="brush"
          aria-hidden="true"
          viewBox="0 0 320 34"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            d="M1 23Q72 4 234 3L208 5 293 4 264 6 318 8 269 10 281 12Q130 15 13 33L20 29 2 29 9 26Z"
          />
        </svg>
      </span>
    </h1>
  );
}
