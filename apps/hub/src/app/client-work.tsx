import Image from "next/image";
import Link from "next/link";

// Only work I still have pictures of; no client names, no prices. Counts are the list lengths.
// The pictures are the rooms of the house (public/house) that fit the kind of work.
const WORK = [
  {
    room: "commerce",
    alt: "จระเข้อุ้มพัสดุยืนหน้าเคาน์เตอร์ร้าน ใต้กันสาดลายขาวแดง",
    span: "lg:col-span-7",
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
    room: "design",
    alt: "จระเข้ถือไม้ฉากกับดินสอ ยืนหน้าโต๊ะเขียนแบบ",
    span: "lg:col-span-5",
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
    room: "canva",
    alt: "จระเข้ใส่หมวกเบเรต์ถือจานสี วาดรูปบนขาตั้ง",
    span: "lg:col-span-4",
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
    room: "crocbyte",
    alt: "จระเข้นั่งทำงานกับโน้ตบุ๊ก จอข้างหลังเปิดโค้ดอยู่",
    span: "lg:col-span-4",
    type: "เขียนโปรแกรมตามโจทย์",
    note: "โจทย์จากวิชาเขียนโปรแกรม",
    items: ["โจทย์ Java ชุดที่ 9", "โจทย์ Java ชุดที่ 10"],
  },
  {
    room: "versus",
    alt: "จระเข้ถือถ้วยรางวัลอยู่ระหว่างตู้เกมสองตู้",
    span: "lg:col-span-4",
    type: "งานเกม Roblox",
    note: "ทำในเกม รับค่าจ้างเป็น Robux",
    items: ["งานในเกม Roblox ตามที่ลูกค้าขอ"],
  },
] as const;

/** Client work grouped by type: what kinds of jobs, how many, never who or how much. */
export function ClientWork() {
  const total = WORK.reduce((n, w) => n + w.items.length, 0);
  return (
    <section id="clients" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <h2 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        งานที่ทำให้ลูกค้า
        <br />
        <span className="cw-blue">
          {WORK.length} ประเภท {total} งาน
        </span>
      </h2>
      <p className="mt-4 max-w-xl text-muted-foreground">
        นับเฉพาะงานที่ยังมีภาพเก็บไว้ งานเก่าหลายชิ้นไฟล์หายไปแล้ว ไม่ใส่ชื่อลูกค้าและราคา
        ภาพในส่วนนี้เป็นภาพประกอบ อยากดูงานจริงแบบไหน ทักมาขอดูได้
      </p>

      <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-12">
        {WORK.map(({ room, alt, span, type, note, items }, i) => (
          <li key={type} className={`${span} ${i === 0 ? "sm:col-span-2" : ""}`}>
            <div
              className={`relative overflow-hidden rounded-xl bg-[var(--em-ink-975)] ${
                i < 2 ? "h-64 sm:h-80 lg:h-96" : "h-64"
              }`}
            >
              {/* lazy and not displayed = never fetched, so only one of the two loads */}
              {(["day", "night"] as const).map((sky) => (
                <Image
                  key={sky}
                  src={`/house/${sky}-${room}.webp`}
                  alt={alt}
                  fill
                  sizes="(min-width: 64rem) 40rem, 100vw"
                  className={`object-cover ${sky === "day" ? "in-[.dark]:hidden" : "hidden in-[.dark]:block"}`}
                />
              ))}
            </div>
            <div className="mt-5 flex items-baseline justify-between gap-4">
              <h3 className="text-xl font-semibold">{type}</h3>
              <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
                {items.length} งาน
              </p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{note}</p>
            <ul
              className={`mt-4 grid gap-x-6 gap-y-2 border-t pt-4 text-sm ${
                i === 0 ? "sm:grid-cols-2" : ""
              }`}
            >
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </li>
        ))}
        <li className="flex flex-col gap-6 rounded-xl bg-[var(--em-ink-975)] p-6 text-[var(--em-ink-0)] sm:col-span-2 sm:flex-row sm:items-center sm:justify-between sm:p-8 lg:col-span-12">
          <div>
            <h3 className="text-xl font-semibold">งานออนไลน์แบบอื่น</h3>
            <p className="mt-1 text-sm text-[var(--em-ink-300)]">
              ไม่อยู่ในรายการก็เล่ามาได้ ส่วนใหญ่ผมทำได้ ถ้าไม่ถนัดจะบอกตรง ๆ ตั้งแต่แรก
            </p>
          </div>
          <Link
            href="#contact"
            className="cw-btn-blue inline-flex w-fit shrink-0 items-center rounded-md px-5 py-2.5 text-sm font-semibold"
          >
            เล่างานให้ฟัง
          </Link>
        </li>
      </ul>
    </section>
  );
}
