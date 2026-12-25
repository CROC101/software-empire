/** Put an own picture or video behind a card, and places to find one. */
import { Button } from "@empire/ui";
import { PLACE, type Card } from "@/lib/card";
import { tr } from "@/lib/lang";

const SOURCES = [
  ["Pinterest", (q: string) => `https://www.pinterest.com/search/pins/?q=${q}`],
  ["Unsplash", (q: string) => `https://unsplash.com/s/photos/${q}`],
  ["Pexels", (q: string) => `https://www.pexels.com/search/${q}/`],
  ["Pixabay", (q: string) => `https://pixabay.com/images/search/${q}/`],
] as const;

/** Links to picture sites, and how to bring a picture back. */
export function Finder({ topic }: { topic: string }) {
  return (
    <p className="gn-note">
      {tr("หารูปสวย ๆ ได้ที่", "Find pictures on")}{" "}
      {SOURCES.map(([name, url]) => (
        <a
          key={name}
          className="gn-link"
          href={url(encodeURIComponent(topic))}
          target="_blank"
          rel="noreferrer"
        >
          {name}
        </a>
      ))}
      {". "}
      {tr(
        "คลิกขวาที่รูป เลือกคัดลอกรูปภาพ แล้วกลับมากด Ctrl+V รูปเป็นของเจ้าของ ใช้ส่วนตัวเท่านั้น",
        "Right-click a picture, copy it, come back and press Ctrl+V. Pictures belong to their owners; keep them for personal use",
      )}
    </p>
  );
}

export function Scenery({
  card,
  onChange,
  topic,
  has,
  onFile,
  onClear,
}: {
  card: Card;
  onChange: (card: Card) => void;
  /** what to search for on the picture sites */
  topic: string;
  has: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
}) {
  const sliders = [
    ["zoom", tr("ขนาดรูป", "Picture size")],
    ["x", tr("เลื่อนซ้ายขวา", "Move sideways")],
    ["y", tr("เลื่อนขึ้นลง", "Move up and down")],
    ["veil", tr("ความทึบกระดาษใต้ตัวอักษร", "Paper under the words")],
  ] as const;
  return (
    <div className="gn-scenery">
      <div className="gn-row gn-between">
        <b>{tr("พื้นหลังของฉัน", "My background")}</b>
        {has && (
          <Button size="sm" variant="ghost" onClick={onClear}>
            {tr("เอาออก", "Remove")}
          </Button>
        )}
      </div>
      <label className="gn-drop">
        {tr(
          "เลือกรูปหรือวิดีโอ ลากมาวาง หรือก๊อปรูปแล้วกด Ctrl+V",
          "Choose a picture or video, drop it here, or copy one and press Ctrl+V",
        )}
        <input
          type="file"
          accept="image/*,video/*"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </label>
      <Finder topic={topic} />
      {has && (
        <>
          <label className="gn-check">
            <input
              type="checkbox"
              checked={card.fit === "contain"}
              onChange={(e) => {
                onChange({ ...card, fit: e.target.checked ? "contain" : "cover" });
              }}
            />
            {tr("เห็นรูปทั้งใบ ไม่ตัดขอบ", "Show the whole picture, uncropped")}
          </label>
          {sliders.map(([key, label]) => (
            <label key={key} className="gn-slide">
              {label}
              <input
                type="range"
                min={PLACE[key].min}
                max={PLACE[key].max}
                value={card[key]}
                onChange={(e) => {
                  onChange({ ...card, [key]: Number(e.target.value) });
                }}
              />
            </label>
          ))}
        </>
      )}
    </div>
  );
}
