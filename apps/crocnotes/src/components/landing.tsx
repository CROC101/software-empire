import { Button } from "@empire/ui";
import { useMemo, useState } from "react";
import peek from "@/art/wave.webp";
import { Designs } from "@/components/designs";
import { Lights } from "@/components/lights";
import { Legal } from "@/components/login";
import { DESIGNS, drawCard, MAX_GREETING, toCard } from "@/lib/card";
import type { Hand } from "@/lib/ink";
import { useStored } from "@/lib/stored";

/** The end of 25 December 2026 in Thailand. */
const CHRISTMAS_END = Date.parse("2026-12-26T00:00:00+07:00");

function countdown(left: number) {
  const hours = Math.ceil(left / 3_600_000);
  const [days, rest] = [Math.floor(hours / 24), hours % 24];
  return `คริสต์มาสปีนี้เหลืออีก ${days ? `${days} วัน ` : ""}${rest} ชั่วโมง`;
}

export default function Landing({
  hand,
  own,
  onEdit,
  onRecord,
}: {
  hand: Hand;
  own: boolean;
  onEdit: () => void;
  onRecord: () => void;
}) {
  const [card, setCard] = useStored("goodnotes-card", toCard);
  const svg = useMemo(() => drawCard(card, own ? hand : undefined).svg, [card, own, hand]);
  const { name, sample } = DESIGNS[card.design];
  const [left] = useState(() => CHRISTMAS_END - Date.now());

  return (
    <div className="gn-home">
      <Lights />
      <section>
        <h1>
          การ์ดคริสต์มาส
          <br />
          ในลายมือคุณ
        </h1>
        <label className="gn-try">
          ลองพิมพ์
          <input
            value={card.text}
            placeholder={sample}
            maxLength={MAX_GREETING}
            spellCheck={false}
            onChange={(e) => {
              setCard({ ...card, text: e.target.value });
            }}
          />
        </label>
        <Designs
          value={card.design}
          count={6}
          onChange={(design) => {
            setCard({ ...card, design });
          }}
        />
        <div className="gn-row">
          <Button onClick={onEdit}>แต่งการ์ดใบนี้</Button>
          <Button variant="outline" onClick={onRecord}>
            ใช้ลายมือของฉัน
          </Button>
        </div>
        {left > 0 && <p className="gn-note">{countdown(left)}</p>}
      </section>
      <div className="gn-hero">
        <img className="gn-peek" src={peek} alt="" />
        {/* safe: the letters are drawn as paths, the typed text itself is never in the SVG */}
        <div
          role="img"
          aria-label={`การ์ด${name} เขียนว่า ${card.text.trim() || sample}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <Legal />
    </div>
  );
}
