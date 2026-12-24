import { Button } from "@empire/ui";
import { Settings as Gear } from "lucide-react";
import type { ReactNode } from "react";
import type { Settings } from "@/lib/settings";
import { Choice } from "./controls";

const PEN = [
  { value: "pen", label: "ปากกาเท่านั้น" },
  { value: "finger", label: "ใช้นิ้วได้" },
] as const;

const GUIDES = [
  ["baseline", "เส้นฐาน"],
  ["xHeight", "ความสูงตัวอักษร"],
  ["ascender", "เส้นบน"],
  ["descender", "เส้นล่าง"],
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
        ตั้งค่า <Gear size={24} strokeWidth={1.5} aria-hidden />
      </h1>
      <section aria-labelledby="gn-set-pen">
        <h2 id="gn-set-pen">ทั่วไปและปากกา</h2>
        <Choice
          legend="โหมดกันฝ่ามือ"
          value={settings.penOnly ? "pen" : "finger"}
          options={PEN}
          onChange={(next) => {
            onChange({ ...settings, penOnly: next === "pen" });
          }}
        />
        {slider("smooth", "ความสมูทของเส้น")}
      </section>
      <section aria-labelledby="gn-set-guide">
        <h2 id="gn-set-guide">เส้นไกด์และลายน้ำ</h2>
        {check("center", "แสดงเส้นกึ่งกลาง")}
        {check("sample", "แสดงลายน้ำอักขระตัวอย่าง")}
        {GUIDES.map(([key, label]) => slider(key, label))}
      </section>
      <section aria-labelledby="gn-set-hand">
        <h2 id="gn-set-hand">ลายมือ</h2>
        <Button size="sm" variant="outline" onClick={onHand}>
          ลายมือของฉัน
        </Button>
      </section>
      {children}
    </div>
  );
}
