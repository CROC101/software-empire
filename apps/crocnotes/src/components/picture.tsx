/** Trim a picture, take its background away, or borrow its colours. */
import { Button } from "@empire/ui";
import { useState } from "react";
import { crop, paletteOf, removeBackground, type Trim } from "@/lib/cut";
import { tr } from "@/lib/lang";
import { MAX_PICTURES, place, type Item } from "@/lib/items";
import { recolour } from "@/lib/templates";

const WHOLE: Trim = { top: 0, right: 0, bottom: 0, left: 0 };
const SIDES: [keyof Trim, string][] = [
  ["top", tr("ตัดบน", "Trim top")],
  ["bottom", tr("ตัดล่าง", "Trim bottom")],
  ["left", tr("ตัดซ้าย", "Trim left")],
  ["right", tr("ตัดขวา", "Trim right")],
];

export function PictureTools({
  item,
  items,
  onItems,
}: {
  item: Item;
  items: Item[];
  onItems: (items: Item[], undoText?: string) => void;
}) {
  const [trim, setTrim] = useState(WHOLE);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [found, setFound] = useState<string[]>([]);

  async function run(job: () => Promise<void>) {
    setBusy(true);
    setNote("");
    // let "working" reach the screen before the pixels are read
    await new Promise((done) => setTimeout(done, 30));
    try {
      await job();
    } catch {
      setNote(tr("ทำกับรูปนี้ไม่ได้", "That didn't work on this picture"));
    }
    setBusy(false);
  }

  /** a new picture in place of the old one, with a way back */
  function swap(src: string, parts: Partial<Item>, done: string) {
    const used = items.reduce((sum, i) => sum + (i === item ? 0 : i.src.length), 0);
    if (used + src.length > MAX_PICTURES) {
      setNote(tr("รูปในเอกสารนี้เต็มแล้ว", "This document has no room for more pictures"));
      return;
    }
    onItems(place(items, { ...item, ...parts, src }), done);
  }

  const off = busy || item.locked;
  const cut = (how: "object" | "colour") => () =>
    void run(async () => {
      swap(await removeBackground(item.src, how), {}, tr("ลบพื้นหลังแล้ว", "Background removed"));
    });

  return (
    <div className="gn-picture">
      <img
        src={item.src}
        alt={tr("ตัวอย่างส่วนที่จะเหลือ", "What will be kept")}
        style={{ clipPath: `inset(${trim.top}% ${trim.right}% ${trim.bottom}% ${trim.left}%)` }}
      />
      {SIDES.map(([side, label]) => (
        <label key={side} className="gn-slide">
          {label}
          <input
            type="range"
            min={0}
            max={45}
            value={trim[side]}
            disabled={off}
            onChange={(e) => {
              setTrim({ ...trim, [side]: Number(e.target.value) });
            }}
          />
        </label>
      ))}
      <Button
        size="sm"
        variant="outline"
        disabled={off || Object.values(trim).every((v) => !v)}
        onClick={() =>
          void run(async () => {
            const size = {
              w: Math.round(item.w * (1 - (trim.left + trim.right) / 100)),
              h: Math.round(item.h * (1 - (trim.top + trim.bottom) / 100)),
            };
            swap(await crop(item.src, trim), size, tr("ครอปแล้ว", "Cropped"));
            setTrim(WHOLE);
          })
        }
      >
        {tr("ครอป", "Crop")}
      </Button>
      <Button size="sm" variant="outline" disabled={off} onClick={cut("object")}>
        {tr("ลบพื้นหลัง", "Remove background")}
      </Button>
      <Button size="sm" variant="outline" disabled={off} onClick={cut("colour")}>
        {tr("ลบสีพื้นเรียบ", "Remove plain backdrop")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() =>
          void run(async () => {
            setFound(await paletteOf(item.src));
          })
        }
      >
        {tr("ดูดสีจากรูป", "Colours from picture")}
      </Button>
      {found.length > 0 && (
        <span className="gn-swatches">
          {found.map((hex) => (
            <span key={hex} style={{ background: hex }} title={hex}>
              {hex}
            </span>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onItems(
                recolour(items, item.page, found, "#1f2933"),
                tr("เปลี่ยนสีแล้ว", "Recoloured"),
              );
            }}
          >
            {tr("ใช้สีนี้กับหน้า", "Use on this page")}
          </Button>
        </span>
      )}
      <p role="status">{busy ? tr("กำลังทำ…", "Working…") : note}</p>
    </div>
  );
}
