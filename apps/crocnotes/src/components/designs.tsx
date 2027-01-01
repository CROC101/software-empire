import { tr } from "../lib/lang";
import { CARD, DESIGN_KEYS, DESIGNS, drawCard, occasion, toCard, type Card } from "@/lib/card";

// the New Year design leads in its season (a stable sort keeps the rest as they are)
const ORDER =
  occasion() === "newyear"
    ? [...DESIGN_KEYS].sort((a, b) => Number(b === "newyear") - Number(a === "newyear"))
    : DESIGN_KEYS;

const SMALL = ORDER.map((design) => ({
  design,
  src: `data:image/svg+xml,${encodeURIComponent(drawCard(toCard({ design })).svg)}`,
}));

/** The card designs as small pictures, one of them chosen. */
export function Designs({
  value,
  count = SMALL.length,
  onChange,
}: {
  value: Card["design"];
  count?: number;
  onChange: (design: Card["design"]) => void;
}) {
  return (
    <fieldset className="gn-designs">
      <legend>{tr("แบบการ์ด", "Card designs")}</legend>
      <div>
        {SMALL.slice(0, count).map(({ design, src }) => (
          <label key={design}>
            <input
              type="radio"
              name="gn-design"
              className="sr-only"
              checked={design === value}
              onChange={() => {
                onChange(design);
              }}
            />
            <img src={src} alt="" width={CARD.width} height={CARD.height} />
            {DESIGNS[design].name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
