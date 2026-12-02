import { Code2, Gamepad2, Globe, MessageCircle, Palette, PenTool } from "lucide-react";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

// Only work I still have pictures of; no client names, no prices. Counts are the list lengths.
const WORK = [
  {
    icon: Globe,
    type: "เว็บไซต์และเว็บแอป",
    note: "ร้านค้า เว็บลูกค้า ระบบหลังบ้าน",
    items: [
      "แอปร้านค้าออนไลน์ มีตะกร้าและหน้าสินค้า",
      "เว็บร้านขายเกม",
      "เว็บร้านคอมพิวเตอร์ มีโหมดสว่างและมืด",
      "เว็บเกี่ยวกับเกมมือถือ ทำให้ลูกค้า",
      "เว็บที่เจ้าของแก้เนื้อหาเองได้แบบ WYSIWYG",
    ],
  },
  {
    icon: PenTool,
    type: "UX/UI ใน Figma",
    note: "วางหน้าจอก่อนเขียนโค้ด",
    items: [
      "แอปโน้ตดนตรี",
      "หน้าจอเกมแนว RPG",
      "แอปจัดการไฟล์ดาวน์โหลด",
      "ผังการไหลของแอปทั้งระบบ",
      "งานออกแบบตามโจทย์วิชา",
    ],
  },
  {
    icon: Palette,
    type: "กราฟิก",
    note: "โปสเตอร์ แบนเนอร์ การ์ด เวกเตอร์",
    items: [
      "การ์ดคริสต์มาส",
      "โปสเตอร์รถยนต์",
      "แบนเนอร์นีออนร้านค้าออนไลน์",
      "งานเวกเตอร์ตามสั่ง",
    ],
  },
  {
    icon: Code2,
    type: "เขียนโปรแกรมตามโจทย์",
    note: "โจทย์จากวิชาเขียนโปรแกรม",
    items: ["โจทย์ Java ชุดที่ 9", "โจทย์ Java ชุดที่ 10"],
  },
  {
    icon: Gamepad2,
    type: "งานเกม Roblox",
    note: "ทำในเกม รับค่าจ้างเป็น Robux",
    items: ["งานในเกม Roblox ตามที่ลูกค้าขอ"],
  },
] as const;

/** Work tally: client work grouped by type: what kinds of jobs, how many, never who or how much. */
export default function WorkTally() {
  const total = WORK.reduce((n, w) => n + w.items.length, 0);
  return (
    <section className="bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <div>
          <p className={`${EYEBROW} text-primary`}>client work</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
            งานที่ทำให้ลูกค้า
            <br />
            <span className="text-primary">
              {WORK.length} ประเภท {total} งาน
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-muted-foreground">
            นับเฉพาะงานที่ยังมีภาพเก็บไว้ งานเก่าหลายชิ้นไฟล์หายไปแล้ว ไม่ใส่ชื่อลูกค้าและราคา
            อยากดูงานแบบไหนเพิ่ม ทักมาขอดูได้
          </p>
        </div>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WORK.map(({ icon: Icon, type, note, items }) => (
            <li
              key={type}
              className="border bg-card text-card-foreground flex flex-col gap-4 rounded-xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-11 place-items-center rounded-lg bg-[var(--em-blue-600)] text-[var(--em-ink-0)]">
                  <Icon aria-hidden className="size-5" strokeWidth={2.2} />
                </span>
                <p className="text-right">
                  <span className="text-4xl font-black tabular-nums">{items.length}</span>
                  <span className="ml-1 text-sm font-semibold text-muted-foreground">งาน</span>
                </p>
              </div>
              <div>
                <h3 className="text-xl font-black">{type}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{note}</p>
              </div>
              <ul className="flex flex-col gap-1.5 border-t pt-4 text-sm">
                {items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden className="text-[var(--em-blue-500)]">
                      →
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </li>
          ))}
          <li className="flex flex-col justify-between gap-6 rounded-xl bg-[var(--em-ink-975)] p-6 text-[var(--em-ink-0)]">
            <MessageCircle aria-hidden className="size-8 text-[var(--em-blue-500)]" />
            <div>
              <h3 className="text-xl font-black">งานออนไลน์แบบอื่น</h3>
              <p className="mt-1 text-sm text-[var(--em-ink-300)]">
                ไม่อยู่ในรายการก็เล่ามาได้ ส่วนใหญ่ผมทำได้ ถ้าไม่ถนัดจะบอกตรง ๆ ตั้งแต่แรก
              </p>
            </div>
            <a
              href="#contact"
              className="bg-primary text-primary-foreground hover:opacity-90 inline-flex w-fit items-center rounded-md px-5 py-2.5 text-sm font-bold"
            >
              เล่างานให้ฟัง
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
