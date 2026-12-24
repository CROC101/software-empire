import { Button } from "@empire/ui";
import { useMemo, useState } from "react";
import peek from "@/art/wave.webp";
import { Designs } from "@/components/designs";
import { Lights } from "@/components/lights";
import { Legal } from "@/components/login";
import {
  CARD_KEY,
  CHRISTMAS_END,
  countdown,
  DESIGNS,
  drawCard,
  MAX_GREETING,
  stamped,
  toCard,
  type Card,
} from "@/lib/card";
import type { Hand } from "@/lib/ink";
import { useStored } from "@/lib/stored";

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
  const [card, store] = useStored(CARD_KEY, toCard);
  const setCard = (next: Card) => {
    store(stamped(next));
  };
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
