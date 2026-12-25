import { useState, useSyncExternalStore, type ReactNode } from "react";
import { currentChoice, setThemeChoice, subscribeTheme } from "@empire/core/theme";
import { Button } from "@empire/ui";
import { Bot, Database, Palette, PenLine, Settings as Gear, SlidersHorizontal } from "lucide-react";
import { lang, setLang, tr } from "../lib/lang";
import { BACKDROPS, MOTIONS, SKINS, type Settings } from "@/lib/settings";
import { Choice, FileButton } from "./controls";
import { shrink } from "./look";

const PEN = [
  { value: "pen", label: tr("ปากกาเท่านั้น", "Pen only") },
  { value: "finger", label: tr("ใช้นิ้วได้", "Finger allowed") },
] as const;

const THEMES = [
  { value: "sun", label: tr("ตามเวลา", "Day and night") },
  { value: "light", label: tr("สว่าง", "Light") },
  { value: "dark", label: tr("มืด", "Dark") },
  { value: "system", label: tr("ตามเครื่อง", "System") },
] as const;

const SKIN_NAMES: Record<Settings["skin"], string> = {
  paper: tr("กระดาษเทา", "Paper"),
  cream: tr("ครีม", "Cream"),
  mint: tr("มินต์", "Mint"),
  sky: tr("ฟ้า", "Sky"),
  sakura: tr("ซากุระ", "Sakura"),
  lilac: tr("ม่วง", "Lilac"),
};
const BACKDROP_NAMES: Record<Settings["backdrop"], string> = {
  plain: tr("เรียบ", "Plain"),
  dots: tr("จุด", "Dots"),
  grid: tr("ตาราง", "Grid"),
  lines: tr("เส้นบรรทัด", "Lines"),
  photo: tr("รูปของฉัน", "My picture"),
};
const MOTION_NAMES: Record<Settings["motion"], string> = {
  full: tr("ปกติ", "Full"),
  less: tr("น้อย", "Less"),
  off: tr("ปิด", "Off"),
};
const options = <T extends string>(list: readonly T[], names: Record<T, string>) =>
  list.map((value) => ({ value, label: names[value] }));

const GUIDES = [
  ["baseline", tr("เส้นฐาน", "Baseline")],
  ["xHeight", tr("ความสูงตัวอักษร", "x-height")],
  ["ascender", tr("เส้นบน", "Top line")],
  ["descender", tr("เส้นล่าง", "Bottom line")],
] as const;

const PAGES = [
  ["general", tr("ทั่วไป", "General"), SlidersHorizontal],
  ["look", tr("หน้าตา", "Appearance"), Palette],
  ["editor", tr("ตัวแก้ไข", "Editor"), PenLine],
  ["agents", tr("Agents access", "Agents access"), Bot],
  ["data", tr("ข้อมูล", "Data"), Database],
] as const;

export function Preferences({
  settings,
  onChange,
  onHand,
  account,
  onAccount,
  photo,
  photoFailed,
  onPhoto,
  onExport,
  onImport,
  agents,
}: {
  settings: Settings;
  onChange: (next: Settings) => void;
  onHand: () => void;
  /** the signed-in name, or nothing */
  account?: string;
  onAccount: () => void;
  photo: string;
  photoFailed: boolean;
  onPhoto: (next: string) => void;
  onExport: () => void;
  /** says what happened, for the user to read */
  onImport: (file: File) => Promise<string>;
  agents: ReactNode;
}) {
  const [page, setPage] = useState<(typeof PAGES)[number][0]>("general");
  const [note, setNote] = useState("");
  const theme = useSyncExternalStore(subscribeTheme, currentChoice);

  const slider = (key: "smooth" | (typeof GUIDES)[number][0], label: string) => (
    <label key={key} className="gn-field">
      <span>
        {label}: <b>{settings[key]}%</b>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={settings[key]}
        onChange={(e) => {
          onChange({ ...settings, [key]: Number(e.target.value) });
        }}
      />
    </label>
  );
  const check = (key: "snow" | "stroke" | "center" | "sample", label: string) => (
    <label className="gn-field">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={settings[key]}
        onChange={(e) => {
          onChange({ ...settings, [key]: e.target.checked });
        }}
      />
    </label>
  );

  return (
    <div className="gn-settings">
      <h1>
        {tr("ตั้งค่า", "Settings")} <Gear size={24} strokeWidth={1.5} aria-hidden />
      </h1>
      <div className="gn-set">
        <nav aria-label={tr("หมวดตั้งค่า", "Settings sections")}>
          {PAGES.map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              aria-current={key === page ? "page" : undefined}
              onClick={() => {
                setPage(key);
                setNote("");
              }}
            >
              <Icon size={18} strokeWidth={1.5} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        <div className="gn-set-page">
          {page === "general" && (
            <section>
              <Choice
                legend="ภาษา / Language"
                value={lang}
                options={[
                  { value: "th", label: "ไทย" },
                  { value: "en", label: "English" },
                ]}
                onChange={setLang}
              />
              <h2>{tr("บัญชี", "Account")}</h2>
              <p className="gn-note">{account ?? tr("ยังไม่ได้เข้าสู่ระบบ", "Not signed in")}</p>
              <Button size="sm" variant="outline" onClick={onAccount}>
                {account ? tr("จัดการบัญชี", "Manage account") : tr("เข้าสู่ระบบ", "Sign in")}
              </Button>
            </section>
          )}
          {page === "look" && (
            <section>
              <Choice
                legend={tr("โหมด", "Mode")}
                value={theme}
                options={THEMES}
                onChange={(next) => {
                  setThemeChoice(next, import.meta.env.VITE_COOKIE_DOMAIN);
                  // the cookie has no event of its own: draw again so the choice shows
                  setNote(next);
                }}
              />
              <Choice
                legend={tr("ธีมสี", "Colour theme")}
                value={settings.skin}
                options={options(SKINS, SKIN_NAMES)}
                onChange={(skin) => {
                  onChange({ ...settings, skin });
                }}
              />
              <Choice
                legend={tr("พื้นหลัง", "Background")}
                value={settings.backdrop}
                options={options(BACKDROPS, BACKDROP_NAMES)}
                onChange={(backdrop) => {
                  onChange({ ...settings, backdrop });
                }}
              />
              {settings.backdrop === "photo" && (
                <div className="gn-row">
                  <FileButton
                    accept="image/*"
                    onFile={(file) => {
                      shrink(file).then(onPhoto, () => {
                        setNote(tr("เปิดรูปนี้ไม่ได้", "This picture could not be opened"));
                      });
                    }}
                  >
                    {tr("เลือกรูป", "Choose a picture")}
                  </FileButton>
                  {photo && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onPhoto("");
                      }}
                    >
                      {tr("เอารูปออก", "Remove picture")}
                    </Button>
                  )}
                </div>
              )}
              {photoFailed && (
                <p role="alert" className="gn-note">
                  {tr(
                    "บันทึกรูปไม่ได้ พื้นที่ของเบราว์เซอร์เต็ม ลองใช้รูปที่เล็กลง",
                    "The picture could not be saved: browser storage is full. Try a smaller one",
                  )}
                </p>
              )}
              <Choice
                legend={tr("การเคลื่อนไหว", "Motion")}
                value={settings.motion}
                options={options(MOTIONS, MOTION_NAMES)}
                onChange={(motion) => {
                  onChange({ ...settings, motion });
                }}
              />
              {check("stroke", tr("รอยปากกาตรงเมนูที่เลือก", "Pen mark on the selected menu"))}
              {check("snow", tr("หิมะตก", "Falling snow"))}
              <p className="gn-note">
                {tr(
                  "ถ้าเครื่องตั้งลดการเคลื่อนไหวไว้ หิมะจะไม่แสดง",
                  "Snow stays hidden when the device asks for reduced motion",
                )}
              </p>
            </section>
          )}
          {page === "editor" && (
            <section>
              <h2>{tr("ปากกา", "Pen")}</h2>
              <Choice
                legend={tr("โหมดกันฝ่ามือ", "Palm rejection")}
                value={settings.penOnly ? "pen" : "finger"}
                options={PEN}
                onChange={(next) => {
                  onChange({ ...settings, penOnly: next === "pen" });
                }}
              />
              {slider("smooth", tr("ความสมูทของเส้น", "Line smoothing"))}
              <h2>{tr("เส้นไกด์และลายน้ำ", "Guides and watermark")}</h2>
              {check("center", tr("แสดงเส้นกึ่งกลาง", "Show centre line"))}
              {check("sample", tr("แสดงลายน้ำอักขระตัวอย่าง", "Show sample letter watermark"))}
              {GUIDES.map(([key, label]) => slider(key, label))}
              <h2>{tr("ลายมือ", "Handwriting")}</h2>
              <Button size="sm" variant="outline" onClick={onHand}>
                {tr("ลายมือของฉัน", "My handwriting")}
              </Button>
            </section>
          )}
          {page === "agents" && agents}
          {page === "data" && (
            <section>
              <p>
                {tr(
                  "ไฟล์สำรองมีเอกสาร ลายมือ และการ์ดของคุณ การนำเข้าจะเพิ่มเฉพาะที่ยังไม่มี ไม่ทับของเดิม",
                  "The backup holds your documents, handwriting and card. Importing only adds what is missing and replaces nothing",
                )}
              </p>
              <div className="gn-row">
                <Button size="sm" variant="outline" onClick={onExport}>
                  {tr("ส่งออกไฟล์สำรอง", "Export backup")}
                </Button>
                <FileButton
                  accept="application/json,.json"
                  onFile={(file) => {
                    void onImport(file).then(setNote);
                  }}
                >
                  {tr("นำเข้าไฟล์สำรอง", "Import backup")}
                </FileButton>
              </div>
              <p role="status" className="gn-note">
                {note}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
