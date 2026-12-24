import { useState } from "react";
import { Type } from "lucide-react";
import { tr } from "../lib/lang";
import { Dialog, FileButton, Notice, type Message } from "./controls";

export const FONT_FILES = ".zip,.ttf,.otf,.woff,.woff2";

const SITE = "https://www.f0nt.com";
const SHOWN = 24;

interface Entry {
  i: number;
  n: string;
  s: string;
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
 * The f0nt.com catalogue. Fonts are downloaded from f0nt itself and then picked here:
 * the site sends no CORS header, and the licences do not let us hand the files out.
 */
export function F0nt({
  onFile,
  message,
  onClose,
}: {
  onFile: (file: File) => void;
  message: Message | null;
  onClose: () => void;
}) {
  const [fonts, setFonts] = useState<Entry[] | "failed">([]);
  const [words, setWords] = useState("");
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
  const found = fonts === "failed" ? [] : search(fonts, words);

  return (
    <Dialog
      label={tr("ฟอนต์จาก f0nt.com", "Fonts from f0nt.com")}
      icon={<Type size={16} aria-hidden />}
      onOpen={load}
    >
      <p>
        {tr(
          "1. กดดาวน์โหลด (ได้ไฟล์ .zip จาก f0nt.com)  2. กดนำเข้าไฟล์ แล้วเลือกไฟล์นั้น สัญญาอนุญาตเป็นของเจ้าของฟอนต์แต่ละคน",
          "1. Download (a .zip from f0nt.com)  2. Press import and pick that file. Each font keeps its maker's licence",
        )}
      </p>
      <FileButton accept={FONT_FILES} onFile={onFile}>
        {tr("นำเข้าไฟล์ฟอนต์", "Import a font file")}
      </FileButton>
      <Notice message={message} onClose={onClose} />
      <input
        type="search"
        aria-label={tr("ค้นหาฟอนต์", "Search fonts")}
        placeholder={tr("ค้นหาชื่อฟอนต์", "Search by name")}
        value={words}
        onChange={(e) => {
          setWords(e.target.value);
        }}
      />
      <p role="status">
        {fonts === "failed"
          ? tr("โหลดรายการฟอนต์ไม่สำเร็จ", "Couldn't load the font list")
          : tr(`พบ ${found.length} ฟอนต์`, `${found.length} fonts`)}
      </p>
      <ul className="gn-fonts">
        {found.slice(0, SHOWN).map((font) => (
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
            <span className="gn-row">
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
        ))}
      </ul>
    </Dialog>
  );
}
