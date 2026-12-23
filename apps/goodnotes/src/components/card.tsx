import { Button } from "@empire/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { CARD, DESIGN_KEYS, DESIGNS, drawCard, MAX_GREETING, toCard } from "@/lib/card";
import type { Hand } from "@/lib/ink";
import { download, toPng } from "@/lib/pen";
import { useStored } from "@/lib/stored";

// as images, so the letters inside never share ids with the card on the page
const SMALL = DESIGN_KEYS.map((design) => ({
  design,
  src: `data:image/svg+xml,${encodeURIComponent(drawCard({ design, text: "", seed: 1 }).svg)}`,
}));

export default function CardTab({
  hand,
  own,
  onOwn,
  onRecord,
}: {
  hand: Hand;
  own: boolean;
  onOwn: (own: boolean) => void;
  onRecord: () => void;
}) {
  const [card, setCard, failed] = useStored("goodnotes-card", toCard);
  const [error, setError] = useState("");
  const recorded = Object.keys(hand).length;
  const { svg, missing } = useMemo(() => drawCard(card, own ? hand : undefined), [card, own, hand]);
  const { name, sample } = DESIGNS[card.design];
  const paper = useRef<HTMLDivElement>(null);

  // the pen writes again for another card or another hand, not for every key typed
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const letters = [...(paper.current?.querySelectorAll("use") ?? [])];
    const step = Math.min(40, 1600 / letters.length);
    letters.forEach((letter, i) => {
      letter.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 120,
        delay: 160 + i * step,
        fill: "backwards",
      });
    });
  }, [card.design, card.seed]);

  return (
    <div className="gn-card">
      <section aria-label="ทำการ์ด">
        <div className="gn-lead">
          <h1>พิมพ์คำอวยพร แล้วส่งเป็นการ์ดลายมือ</h1>
        </div>
        <div className="gn-greeting">
          <label htmlFor="gn-greeting">คำบนการ์ด</label>
          <textarea
            id="gn-greeting"
            rows={3}
            value={card.text}
            placeholder={sample}
            maxLength={MAX_GREETING}
            spellCheck={false}
            onChange={(e) => {
              setCard({ ...card, text: e.target.value });
            }}
          />
          {missing.length > 0 && (
            <p className="gn-note">ยังไม่มีตัวเขียนของ {missing.join(" ")} จึงเว้นไว้</p>
          )}
          {failed && (
            <p role="alert" className="gn-error">
              เบราว์เซอร์ไม่ยอมให้บันทึก การ์ดนี้จะหายเมื่อปิดหน้า
            </p>
          )}
        </div>
        <fieldset className="gn-designs">
          <legend>แบบการ์ด</legend>
          <div>
            {SMALL.map(({ design, src }) => (
              <label key={design}>
                <input
                  type="radio"
                  name="gn-design"
                  className="sr-only"
                  checked={design === card.design}
                  onChange={() => {
                    setCard({ ...card, design });
                  }}
                />
                <img src={src} alt="" width={CARD.width} height={CARD.height} />
                {DESIGNS[design].name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="gn-row">
          <Button
            onClick={() => {
              setError("");
              toPng(svg, CARD).then(
                (blob) => {
                  download(blob, `card-${card.design}.png`);
                },
                () => {
                  setError("ทำไฟล์ PNG ไม่สำเร็จ ลองใหม่อีกครั้ง");
                },
              );
            }}
          >
            เก็บเป็นรูป PNG
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setCard({ ...card, seed: card.seed + 1 });
            }}
          >
            เขียนใหม่อีกแบบ
          </Button>
        </div>
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
        {recorded > 0 ? (
          <label className="gn-check">
            <input
              type="checkbox"
              checked={own}
              onChange={(e) => {
                onOwn(e.target.checked);
              }}
            />
            ใช้ลายมือของฉัน ({recorded} ตัว)
          </label>
        ) : (
          <button type="button" className="gn-link" onClick={onRecord}>
            ใช้ลายมือของฉันเอง
          </button>
        )}
      </section>
      <div className="gn-card-desk">
        {/* safe: the letters are drawn as paths, the typed text itself is never in the SVG */}
        <div
          ref={paper}
          role="img"
          aria-label={`การ์ด${name} เขียนว่า ${card.text.trim() || sample}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </div>
  );
}
