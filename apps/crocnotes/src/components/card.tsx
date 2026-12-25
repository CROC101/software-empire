import { Download, PenLine, Redo2, Shuffle, Undo2 } from "lucide-react";
import { tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { Designs } from "@/components/designs";
import { Lights } from "@/components/lights";
import { useHistory } from "@/lib/history";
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
import { download } from "@/lib/pen";
import { exportSvg, FORMATS, type Format } from "@/lib/export";
import { frameOf, recordCard } from "@/lib/video";
import { Formats } from "@/components/formats";
import { Scenery } from "@/components/scenery";
import { shrink } from "@/components/look";
import { toPhoto } from "@/lib/settings";
import { useStored } from "@/lib/stored";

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
    history.keep();
    store(stamped(next));
    onSaved();
  };
  const [error, setError] = useState("");
  const [format, setFormat] = useState<Format>("png");
  const recorded = Object.keys(hand).length;
  const [photo, setPhoto, photoFailed] = useStored("crocnotes-card-photo", toPhoto);
  // a video is too big to keep in browser storage: it lasts until the page closes
  const [video, setVideo] = useState("");
  const film = useRef<HTMLVideoElement>(null);
  // a pasted picture takes the card's place, so card, picture and video step back together
  const history = useHistory({ card, photo, video }, (was) => {
    store(stamped(was.card));
    setPhoto(was.photo);
    setVideo(was.video);
    if (!was.video && format === "video") setFormat("png");
    onSaved();
  });
  const [busy, setBusy] = useState(false);
  const written = own ? hand : undefined;
  const { svg, missing } = useMemo(
    () => drawCard(card, written, video ? "clear" : photo),
    [card, written, photo, video],
  );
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

  const still = () =>
    video && film.current ? drawCard(card, written, frameOf(film.current)).svg : svg;

  async function take(file: File) {
    setError("");
    try {
      if (file.type.startsWith("video/")) {
        history.keep(true);
        setPhoto("");
        const url = URL.createObjectURL(file);
        videos.current.push(url);
        setVideo(url);
      } else {
        const picture = await shrink(file);
        history.keep(true);
        setPhoto(picture);
        setVideo("");
      }
    } catch {
      setError(
        tr("เปิดไฟล์นี้ไม่ได้ ลองเป็น JPG หรือ PNG", "Can't open this file. Try a JPG or PNG"),
      );
    }
  }
  // undo may bring a video back, so none is released until the card page closes
  const videos = useRef<string[]>([]);
  useEffect(() => () => videos.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => /^(image|video)\//.test(f.type));
      if (!file) return;
      e.preventDefault();
      void take(file);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });

  async function save() {
    setError("");
    setBusy(true);
    try {
      const name = `card-${card.design}`;
      if (format === "video" && film.current) {
        const clip = await recordCard(film.current, svg, card);
        download(clip.blob, `${name}.${clip.ext}`);
      } else if (format !== "video" && format !== "txt" && format !== "md")
        await exportSvg([still()], CARD, format, name);
    } catch (reason) {
      if ((reason as Error).name !== "AbortError")
        setError(tr("ทำไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง", "Couldn't make the file. Please try again"));
    }
    setBusy(false);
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
        <div
          className={video ? "gn-video" : undefined}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) void take(file);
          }}
        >
          {video && (
            <video
              ref={film}
              // a blob address passes through unchanged; anything else could not carry markup
              src={encodeURI(video)}
              muted
              loop
              playsInline
              autoPlay={(document.documentElement.dataset.motion ?? "full") === "full"}
              style={{
                objectFit: card.fit,
                transform: `translate(${card.x}%, ${card.y}%) scale(${card.zoom / 100})`,
              }}
            />
          )}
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
      </div>
      <section aria-label={tr("ทำการ์ด", "Make a card")}>
        <h1>{tr("เขียนการ์ด", "Write a card")}</h1>
        <div className="gn-row">
          <Button variant="ghost" disabled={!history.canUndo} onClick={history.undo}>
            <Undo2 size={16} aria-hidden />

            {tr("เลิกทำ", "Undo")}
          </Button>
          <Button variant="ghost" disabled={!history.canRedo} onClick={history.redo}>
            <Redo2 size={16} aria-hidden />

            {tr("ทำซ้ำ", "Redo")}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setCard({ ...card, seed: card.seed + 1 });
            }}
          >
            <Shuffle size={16} aria-hidden />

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
            <PenLine size={16} strokeWidth={1.5} aria-hidden />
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
        <Scenery
          card={card}
          onChange={setCard}
          topic={`${card.design} background wallpaper`}
          has={Boolean(photo || video)}
          onFile={(file) => void take(file)}
          onClear={() => {
            history.keep(true);
            setPhoto("");
            setVideo("");
            if (format === "video") setFormat("png");
          }}
        />
        {photoFailed && (
          <p role="alert" className="gn-error">
            {tr(
              "รูปใหญ่เกินกว่าจะจำไว้ได้ บันทึกไฟล์ก่อนปิดหน้า",
              "Too big to remember. Save the file before closing",
            )}
          </p>
        )}
        <Formats
          value={format}
          choices={FORMATS.filter(
            (key) => key !== "txt" && key !== "md" && (key !== "video" || video),
          )}
          onChange={setFormat}
        />
        <Button disabled={busy} onClick={() => void save()}>
          <Download size={16} aria-hidden />

          {busy ? tr("กำลังทำไฟล์", "Making the file") : tr("บันทึก", "Save")}
        </Button>
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
