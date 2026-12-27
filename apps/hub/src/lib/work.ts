// The case studies: one row each on the home page (WorkSection) and one page each at /work/<slug>.
// Plain data with no imports, so scripts/og.mjs can read it too.
// every slug is an app in @empire/core subsystems; shots are real screens in public/previews

export const WORK: {
  slug: string;
  tag: string;
  title: string;
  pitch: string;
  detail: string;
  /** one shot = one centred phone; two = a fanned pair */
  shots: readonly string[];
  /** a 16:10 desktop screen */
  desktop: string;
  label: string;
  /** paper-art hue behind the phones */
  hue: number;
  /** what it is built with, from the app's package.json */
  stack: readonly string[];
}[] = [
  {
    slug: "community",
    tag: "Social",
    title: "Community",
    pitch: "โซเชียลแบบ Instagram ครบชุด ฟีด รีลส์ สตอรี่ แชต และโทรหากันได้",
    detail:
      "ทำเป็น 7 รอบ รอบละเรื่อง ทุกรอบมีเทสต์ฝั่งฐานข้อมูลก่อนค่อยทำหน้าจอ ใครบล็อกใคร ใครเห็นโพสต์ไหน ตัดสินที่ฐานข้อมูลทั้งหมด",
    shots: ["/previews/m-community.webp", "/previews/m-messages.webp"],
    desktop: "/previews/community.webp",
    label: "แชตเรียลไทม์ · โทร P2P",
    hue: 292,
    stack: ["Vite", "React", "Supabase Realtime", "TanStack Query", "WebRTC", "Cloudflare Workers"],
  },
  {
    slug: "toolboxes",
    tag: "Tools",
    title: "Toolboxes",
    pitch: "เครื่องมือ 121 ชิ้นสำหรับนักพัฒนาและคนทั่วไป ใช้ในเบราว์เซอร์ได้เลย",
    detail:
      "JSON, QR, รหัสผ่าน, ภาษี, เกรดเฉลี่ย งานหนักย้ายไปทำใน Web Worker หน้าจอเลยไม่ค้าง และข้อมูลไม่ออกจากเครื่องคุณ",
    shots: ["/previews/m-tools.webp", "/previews/m-toolboxes.webp"],
    desktop: "/previews/toolboxes.webp",
    label: "ทำงานในเครื่อง · ไม่ส่งข้อมูลออก",
    hue: 262,
    stack: ["Vite", "React", "Web Worker", "Supabase", "Cloudflare Workers"],
  },
  {
    slug: "canva",
    tag: "Design",
    title: "Empire Canvas",
    pitch: "โปรแกรมกราฟิกหลายเลเยอร์บนเว็บ ทำโพสต์ งานพิมพ์ สไลด์",
    detail:
      "ย้ายมาจากโปรเจกต์เดิมที่เคยทำ แล้วเปลี่ยนหลังบ้านมาใช้ Supabase ทั้งก้อน ไฟล์งานอยู่ในที่เก็บส่วนตัวของแต่ละคน",
    shots: ["/previews/m-canva.webp"],
    desktop: "/previews/canva.webp",
    label: "หลายเลเยอร์ · บันทึกอัตโนมัติ",
    hue: 215,
    stack: ["Vite", "React", "Zustand", "Supabase Storage", "Cloudflare Workers"],
  },
  {
    slug: "commerce",
    tag: "Market",
    title: "Commerce",
    pitch: "ตลาดจ้างฟรีแลนซ์ ผู้ซื้อโอนเข้าพร้อมเพย์ของผู้ขายโดยตรง ไม่มีคนกลางถือเงิน",
    detail:
      "คำสั่งซื้อเดินทีละขั้นผ่านฟังก์ชันในฐานข้อมูลเท่านั้น ทุกขั้นบันทึกเป็นเหตุการณ์ในไทม์ไลน์ของคำสั่งซื้อ ข้ามขั้นจากหน้าเว็บไม่ได้",
    shots: ["/previews/m-commerce.webp"],
    desktop: "/previews/home-commerce.webp",
    label: "จ่ายตรงเข้าพร้อมเพย์ · ไม่มีค่าธรรมเนียม",
    hue: 240,
    stack: ["Next.js", "Supabase RPC", "PromptPay", "Cloudflare Workers"],
  },
  {
    slug: "tarot",
    tag: "Daily",
    title: "crocwork tarot",
    pitch: "ไพ่ประจำวัน อ่านไพ่ 1 หรือ 3 ใบ เช็กอินรับเหรียญ",
    detail: "นกฮูกประจำแอปแต่งตัวตามเทศกาล ทุกครั้งที่เปิดไพ่เก็บเป็นประวัติ ย้อนกลับมาอ่านได้เสมอ",
    shots: ["/previews/m-tarot.webp"],
    desktop: "/previews/tarot.webp",
    label: "ไพ่ประจำวัน · เช็กอินรับเหรียญ",
    hue: 250,
    stack: ["Vite", "React", "Supabase", "Web Push", "Cloudflare Workers"],
  },
  {
    slug: "design",
    tag: "Registry",
    title: "Design Registry",
    pitch: "คลังคอมโพเนนต์ที่ขยับได้ ปรับค่าสด แล้วหยิบไปใช้",
    detail:
      "ทุกชิ้นในเว็บนี้มาจากคลังเดียวกัน ติดตั้งลงโปรเจกต์อื่นได้ด้วยคำสั่งเดียวผ่าน shadcn หรือคัดลอก prompt ไปให้ AI ทำต่อ",
    shots: ["/previews/m-design.webp"],
    desktop: "/previews/design.webp",
    label: "ปรับค่าสด · ติดตั้งคำสั่งเดียว",
    hue: 228,
    stack: ["Next.js", "shadcn registry", "motion", "Cloudflare Workers"],
  },
  {
    slug: "stream",
    tag: "Watch",
    title: "Stream",
    pitch: "หนัง เพลง คลิปสั้น จาก YouTube ทางการ พับจอฟังต่อได้ ดูพร้อมเพื่อนได้",
    detail:
      "เล่นผ่าน youtube-nocookie ไม่ต้องใช้ API key ห้องดูพร้อมเพื่อนซิงก์กันผ่านช่อง Realtime ส่วนตัวของห้อง",
    shots: ["/previews/m-stream.webp"],
    desktop: "/previews/home-stream.webp",
    label: "YouTube ทางการ · ดูพร้อมเพื่อน",
    hue: 205,
    stack: ["Vite", "React", "Supabase Realtime", "YouTube nocookie", "Cloudflare Workers"],
  },
];

/**
 * The phrases of a Thai sentence. It has no spaces between words, so a line looks best when it ends at
 * one of the few it has; a number stays with what it counts.
 */
export const phrases = (text: string) => text.replace(/ (?=\d)|(?<=\d) /g, "\u00a0").split(" ");

export const workBySlug = (slug: string) => WORK.find((w) => w.slug === slug);
