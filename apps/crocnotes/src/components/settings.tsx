import { lang, setLang, tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { Settings as Gear } from "lucide-react";
import type { ReactNode } from "react";
import type { Settings } from "@/lib/settings";
import { Choice } from "./controls";

const PEN = [
  { value: "pen", label: tr("ปากกาเท่านั้น", "Pen only") },
  { value: "finger", label: tr("ใช้นิ้วได้", "Finger allowed") },
] as const;

const GUIDES = [
  ["baseline", tr("เส้นฐาน", "Baseline")],
  ["xHeight", tr("ความสูงตัวอักษร", "x-height")],
  ["ascender", tr("เส้นบน", "Top line")],
  ["descender", tr("เส้นล่าง", "Bottom line")],
] as const;

export function Preferences({
  settings,
  onChange,
  onHand,
  children,
}: {
  settings: Settings;
  onChange: (next: Settings) => void;
  onHand: () => void;
  children: ReactNode;
}) {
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
  const check = (key: "center" | "sample", label: string) => (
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
      <section aria-labelledby="gn-set-pen">
        <h2 id="gn-set-pen">{tr("ทั่วไปและปากกา", "General and pen")}</h2>
        <Choice
          legend="ภาษา / Language"
          value={lang}
          options={[
            { value: "th", label: "ไทย" },
            { value: "en", label: "English" },
          ]}
          onChange={setLang}
        />
        <Choice
          legend={tr("โหมดกันฝ่ามือ", "Palm rejection")}
          value={settings.penOnly ? "pen" : "finger"}
          options={PEN}
          onChange={(next) => {
            onChange({ ...settings, penOnly: next === "pen" });
          }}
        />
        {slider("smooth", tr("ความสมูทของเส้น", "Line smoothing"))}
      </section>
      <section aria-labelledby="gn-set-guide">
        <h2 id="gn-set-guide">{tr("เส้นไกด์และลายน้ำ", "Guides and watermark")}</h2>
        {check("center", tr("แสดงเส้นกึ่งกลาง", "Show centre line"))}
        {check("sample", tr("แสดงลายน้ำอักขระตัวอย่าง", "Show sample letter watermark"))}
        {GUIDES.map(([key, label]) => slider(key, label))}
      </section>
      <section aria-labelledby="gn-set-hand">
        <h2 id="gn-set-hand">{tr("ลายมือ", "Handwriting")}</h2>
        <Button size="sm" variant="outline" onClick={onHand}>
          {tr("ลายมือของฉัน", "My handwriting")}
        </Button>
      </section>
      {children}
    </div>
  );
}
