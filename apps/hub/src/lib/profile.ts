// The owner's résumé facts in one place: /crocbyte (for companies, timeline) and
// /crocbyte/resume read the same lists, so the page and the PDF never disagree.
import { PGTAP_TESTS } from "@/lib/facts";
import { OWNER } from "@/lib/seo";

/** Schools in order; no years, the owner did not give them. */
export const EDUCATION = [
  { level: "มัธยมศึกษาปีที่ 1–2", place: "โรงเรียนเวียงเจดีย์", now: false },
  { level: "มัธยมศึกษาปีที่ 3–6", place: "โรงเรียนราชประชานุเคราะห์ 26 จังหวัดลำพูน", now: false },
  {
    level: `ปริญญาตรี ${OWNER.major} ${OWNER.faculty}`,
    place: OWNER.school,
    now: true,
    seal: true,
    note: `กำลังเรียนปี ${String(OWNER.year)} ปีการศึกษาหน้าขึ้นปี ${String(OWNER.year + 1)}`,
  },
] as const;

export const SKILL_GROUPS = [
  { group: "หน้าเว็บ", items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Vite"] },
  { group: "หลังบ้านและข้อมูล", items: ["Supabase", "PostgreSQL", "Row Level Security", "pgTAP"] },
  { group: "ขึ้นระบบ", items: ["Cloudflare Workers", "GitHub Actions", "pnpm + Turborepo"] },
  { group: "ออกแบบ", items: ["Figma", "UX/UI", "กราฟิก โปสเตอร์ แบนเนอร์"] },
  { group: "ภาษาอื่น", items: ["Java", "Luau (Roblox)"] },
];

export const HABITS = [
  "ทุกงานผ่าน lint, typecheck, test และ build ใน CI ก่อน merge",
  `เขียนเทสต์ฐานข้อมูลไว้ ${String(PGTAP_TESTS)} ข้อ ตรวจว่าใครเห็นข้อมูลอะไร`,
  "ทำงานผ่าน branch และ pull request ทุกครั้ง แม้ทำคนเดียว",
  "เขียนคู่มือและบันทึกการเปลี่ยนแปลงทุกรอบ ให้คนถัดไปทำต่อได้",
];

export const REPO_URL = "https://github.com/CROC101/software-empire";
