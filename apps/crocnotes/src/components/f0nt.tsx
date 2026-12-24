import { useState } from "react";
import { Button } from "@empire/ui";
import { Type } from "lucide-react";
import { tr } from "../lib/lang";
import { Dialog, FileButton, Notice, type Message } from "./controls";

export const FONT_FILES = ".zip,.ttf,.otf,.woff,.woff2";

const SITE = "https://www.f0nt.com";
const SHOWN = 24;
const FONT_NAME = /\.(zip|ttf|otf)$/i;

interface Entry {
  i: number;
  n: string;
  s: string;
  a: number;
  t: number[];
  l: string;
  dl: string[];
  img: string;
}

const licences = (letters: string) => {
  const known = [
    letters.includes("c") && tr("ใช้เชิงพาณิชย์ได้ฟรี", "Free for commercial use"),
    letters.includes("p") && tr("ใช้ส่วนตัวฟรี", "Free for personal use"),
    letters.includes("d") && tr("ฟอนต์ตัวอย่าง (เดโม)", "Demo"),
  ].filter(Boolean);
  return known.length
    ? known.join(" · ")
    : tr("ไม่ได้ระบุ ดูที่หน้าต้นฉบับ", "Not stated, see the source page");
};

/** Newest first, matched on the Thai or English name. */
export const search = <T extends { n: string }>(fonts: T[], words: string) =>
  fonts.filter((font) => font.n.toLowerCase().includes(words.trim().toLowerCase()));

/**
 * Fonts to fill the gaps of `font` with: the same maker's, so the strokes match, most shared
 * tags first, never a demo. The catalogue does not say which letters a font has.
 */
export function companions<
  T extends { i: number; a: number; t: number[]; l: string; dl: string[] },
>(fonts: T[], font: T) {
  const shared = (other: T) => other.t.filter((tag) => font.t.includes(tag)).length;
  return fonts
    .filter(
      (other) =>
        other.a === font.a &&
        other.i !== font.i &&
        !other.l.includes("d") &&
        other.dl.some((name) => FONT_NAME.test(name)),
    )
    .sort((one, two) => shared(two) - shared(one))
    .slice(0, 2);
}

async function download(font: Entry): Promise<File> {
  const name = font.dl.find((entry) => FONT_NAME.test(entry)) ?? "";
  const response = await fetch(`/f0nt-file/${encodeURI(name)}`);
  if (!name || !response.ok) throw new Error(`${font.n}: ${response.status}`);
  return new File([await response.blob()], name.split("/").pop() ?? name);
}

/** The f0nt.com catalogue. A font is fetched only when the person asks for it. */
export function F0nt({
  onFiles,
  message,
  onClose,
}: {
  /** one font, or a set: the first wins and the others fill the letters it lacks */
  onFiles: (files: File[]) => void;
  message: Message | null;
  onClose: () => void;
}) {
  const [fonts, setFonts] = useState<Entry[] | "failed">([]);
  const [words, setWords] = useState("");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(0);
  const [failed, setFailed] = useState(false);
  const use = (font: Entry, set: Entry[]) => {
    setBusy(font.i);
    setFailed(false);
    Promise.all([font, ...set].map(download))
      .then(onFiles)
      .catch(() => {
        setFailed(true);
      })
      .finally(() => {
        setBusy(0);
      });
  };
  const load = () => {
    if (fonts.length && fonts !== "failed") return;
    fetch("/f0nt.json")
      .then((response) => response.json() as Promise<{ fonts: Entry[] }>)
      .then((data) => {
        setFonts(data.fonts);
      })
      .catch(() => {
        setFonts("failed");
      });
  };
  const all = fonts === "failed" ? [] : fonts;
  const found = search(all, words);
  const pages = Math.max(1, Math.ceil(found.length / SHOWN));
  const turn = (to: number) => () => {
    setPage(to);
  };

  return (
    <Dialog
      label={tr("ฟอนต์จาก f0nt.com", "Fonts from f0nt.com")}
      icon={<Type size={16} aria-hidden />}
      onOpen={load}
    >
      <p
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          onFiles([...e.dataTransfer.files]);
        }}
        className="gn-drop"
      >
        {tr(
          "กด “ใช้ฟอนต์นี้” ได้เลย หรือลากไฟล์ฟอนต์มาวางตรงนี้ ถ้าฟอนต์ขาดตัวอักษร กด “ใช้เป็นเซ็ต” ให้ฟอนต์ของคนทำคนเดียวกันเติมให้ สัญญาอนุญาตเป็นของเจ้าของฟอนต์แต่ละคน",
          "Press “Use this font”, or drop a font file here. If letters are missing, “Use as a set” fills them from the same maker's fonts. Each font keeps its maker's licence",
        )}
      </p>
      <FileButton
        accept={FONT_FILES}
        onFile={(file) => {
          onFiles([file]);
        }}
      >
        {tr("นำเข้าไฟล์ฟอนต์", "Import a font file")}
      </FileButton>
      {failed && (
        <p role="alert">
          {tr(
            "ดึงฟอนต์ไม่สำเร็จ กดดาวน์โหลดแล้วนำเข้าไฟล์แทน",
            "Couldn't fetch the font. Download it and import the file instead",
          )}
        </p>
      )}
      <Notice message={message} onClose={onClose} />
      <input
        type="search"
        aria-label={tr("ค้นหาฟอนต์", "Search fonts")}
        placeholder={tr("ค้นหาชื่อฟอนต์", "Search by name")}
        value={words}
        onChange={(e) => {
          setWords(e.target.value);
          setPage(0);
        }}
      />
      <p role="status">
        {fonts === "failed"
          ? tr("โหลดรายการฟอนต์ไม่สำเร็จ", "Couldn't load the font list")
          : tr(`พบ ${found.length} ฟอนต์`, `${found.length} fonts`)}
      </p>
      <ul className="gn-fonts">
        {found.slice(page * SHOWN, (page + 1) * SHOWN).map((font) => {
          const mates = companions(all, font);
          return (
            <li key={font.i}>
              {font.img && (
                <img
                  src={`${SITE}/wp-content/uploads/${encodeURI(font.img)}`}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
              <strong>{font.n}</strong>
              <small>{licences(font.l)}</small>
              {mates.length > 0 && (
                <small>
                  {tr("เข้าชุดกันได้:", "Goes with:")} {mates.map((mate) => mate.n).join(", ")}
                </small>
              )}
              <span className="gn-row">
                {font.dl.some((name) => FONT_NAME.test(name)) && (
                  <Button
                    size="sm"
                    disabled={busy > 0}
                    onClick={() => {
                      use(font, []);
                    }}
                  >
                    {busy === font.i
                      ? tr("กำลังดึง…", "Fetching…")
                      : tr("ใช้ฟอนต์นี้", "Use this font")}
                  </Button>
                )}
                {mates.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy > 0}
                    onClick={() => {
                      use(font, mates);
                    }}
                  >
                    {tr("ใช้เป็นเซ็ต", "Use as a set")}
                  </Button>
                )}
                {font.dl.map((name) => (
                  <a
                    key={name}
                    href={`${SITE}/?dl_name=${encodeURI(name)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tr("ดาวน์โหลด", "Download")}
                  </a>
                ))}
                <a href={`${SITE}/release/${font.s}/`} target="_blank" rel="noreferrer">
                  {tr("หน้าฟอนต์", "Font page")}
                </a>
              </span>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav className="gn-row" aria-label={tr("หน้าของรายการฟอนต์", "Font list pages")}>
          <Button size="sm" variant="outline" disabled={page === 0} onClick={turn(page - 1)}>
            {tr("ก่อนหน้า", "Previous")}
          </Button>
          <span>
            {tr("หน้า", "Page")} {page + 1} / {pages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= pages - 1} onClick={turn(page + 1)}>
            {tr("ถัดไป", "Next")}
          </Button>
        </nav>
      )}
    </Dialog>
  );
}
