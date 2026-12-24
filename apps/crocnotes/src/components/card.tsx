import { tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { Designs } from "@/components/designs";
import { Lights } from "@/components/lights";
import {
  CARD,
  DESIGNS,
  drawCard,
  GAP,
  MAX_GREETING,
  MAX_NAME,
  ROUGH,
  toCard,
  WISHES,
  CARD_KEY,
  stamped,
  type Card,
} from "@/lib/card";
import type { Hand } from "@/lib/ink";
import { download, toPdf, toPng } from "@/lib/pen";
import { useStored } from "@/lib/stored";

// as images, so the letters inside never share ids with the card on the page
const FORMATS = [
  ["png", "PNG"],
  ["pdf", "PDF"],
  ["goodnotes", "Goodnotes"],
] as const;
type Format = (typeof FORMATS)[number][0];

export default function CardTab({
  hand,
  own,
  onOwn,
  onRecord,
  onSaved,
}: {
  hand: Hand;
  own: boolean;
  onOwn: (own: boolean) => void;
  onRecord: () => void;
  onSaved: () => void;
}) {
  const [card, store, failed] = useStored(CARD_KEY, toCard);
  const setCard = (next: Card) => {
    store(stamped(next));
    onSaved();
  };
  const [error, setError] = useState("");
  const [format, setFormat] = useState<Format>("png");
  const recorded = Object.keys(hand).length;
  const { svg, missing } = useMemo(() => drawCard(card, own ? hand : undefined), [card, own, hand]);
  const { name, sample } = DESIGNS[card.design];
  const paper = useRef<HTMLDivElement>(null);

  // the pen writes again for another card or another hand, not for every key typed
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (document.documentElement.dataset.motion ?? "full") !== "full"
    )
      return;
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

  async function save() {
    setError("");
    try {
      const make = format === "png" ? toPng : toPdf;
      const blob = await make(svg, CARD);
      const name = `card-${card.design}.${format === "png" ? "png" : "pdf"}`;
      const files = [new File([blob], name, { type: blob.type })];
      // Goodnotes takes a PDF from the share sheet; a computer without one gets the file
      if (format === "goodnotes" && "canShare" in navigator && navigator.canShare({ files }))
        await navigator.share({ files });
      else download(blob, name);
    } catch (reason) {
      if ((reason as Error).name !== "AbortError")
        setError(tr("ทำไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง", "Couldn't make the file. Please try again"));
    }
  }

  return (
    <div className="gn-card">
      <Designs
        value={card.design}
        onChange={(design) => {
          setCard({ ...card, design });
        }}
      />
      <div className="gn-card-desk">
        <Lights />
        {/* safe: the letters are drawn as paths, the typed text itself is never in the SVG */}
        <div
          ref={paper}
          role="img"
          aria-label={tr(
            `การ์ด${name} เขียนว่า ${card.text.trim() || sample}`,
            `${name} card that says ${card.text.trim() || sample}`,
          )}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <section aria-label={tr("ทำการ์ด", "Make a card")}>
        <div className="gn-row gn-between">
          <h1>{tr("เขียนการ์ด", "Write a card")}</h1>
          <Button
            variant="outline"
            onClick={() => {
              setCard({ ...card, seed: card.seed + 1 });
            }}
          >
            {tr("สุ่มลายมือ", "Shuffle handwriting")}
          </Button>
        </div>
        {(["to", "from"] as const).map((key) => (
          <label key={key} className="gn-name">
            {key === "to" ? tr("ถึง", "To") : tr("จาก", "From")}
            <input
              value={card[key]}
              maxLength={MAX_NAME}
              onChange={(e) => {
                setCard({ ...card, [key]: e.target.value });
              }}
            />
          </label>
        ))}
        <div className="gn-greeting">
          <div className="gn-row gn-between">
            <label htmlFor="gn-greeting">{tr("คำบนการ์ด", "Card message")}</label>
            <button
              type="button"
              className="gn-link"
              onClick={() => {
                const rest = WISHES.filter((wish) => wish !== card.text);
                setCard({ ...card, text: rest[Math.floor(Math.random() * rest.length)] ?? "" });
              }}
            >
              {tr("ช่วยคิดให้", "Suggest one")}
            </button>
          </div>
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
        </div>
        {missing.length > 0 && (
          <div className="gn-missing">
            <p>
              {tr("ยังไม่มีตัวเขียนของ", "No handwriting yet for")} {missing.join(" ")}{" "}
              {tr("จึงเว้นไว้", "so it was left out")}
            </p>
            <Button variant="outline" onClick={onRecord}>
              {tr("เขียนเพิ่ม", "Write it")}
            </Button>
          </div>
        )}
        {failed && (
          <p role="alert" className="gn-error">
            {tr(
              "เบราว์เซอร์ไม่ยอมให้บันทึก การ์ดนี้จะหายเมื่อปิดหน้า",
              "Your browser won't save. This card is lost when you close the page",
            )}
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
            {tr("ใช้ลายมือของฉัน (", "Use my handwriting (")}
            {recorded} {tr("ตัว)", "letters)")}
          </label>
        ) : (
          <button type="button" className="gn-link" onClick={onRecord}>
            {tr("ใช้ลายมือของฉันเอง", "Use my own handwriting")}
          </button>
        )}
        {(
          [
            ["rough", tr("ความหยาบ", "Roughness"), ROUGH],
            ["gap", tr("ระยะห่าง", "Spacing"), GAP],
          ] as const
        ).map(([key, label, range]) => (
          <label key={key} className="gn-slide">
            {label}
            <input
              type="range"
              min={range.min}
              max={range.max}
              value={card[key]}
              onChange={(e) => {
                setCard({ ...card, [key]: Number(e.target.value) });
              }}
            />
          </label>
        ))}
        <fieldset className="gn-formats">
          <legend>{tr("ไฟล์", "File")}</legend>
          {FORMATS.map(([key, label]) => (
            <label key={key}>
              <input
                type="radio"
                name="gn-format"
                className="sr-only"
                checked={format === key}
                onChange={() => {
                  setFormat(key);
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <Button onClick={() => void save()}>{tr("บันทึก", "Save")}</Button>
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
