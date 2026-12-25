import type { LucideIcon } from "lucide-react";
import {
  Clapperboard,
  Code,
  FileText,
  Image as ImageIcon,
  Mail,
  Monitor,
  Presentation,
  Printer,
  Sheet,
  Share2,
  StickyNote,
} from "lucide-react";

/// ประเภทงานและขนาดผืนผ้าใบ (พิกเซล · กระดาษ A ใช้ 96 dpi)
///
/// `available: false` = ประเภทที่บรีฟวางไว้ในช่วงถัดไป (วิดีโอ ชีต โค้ด เว็บไซต์ อีเมล)
/// แสดงในป๊อปอัปพร้อมบอกตรง ๆ ว่ายังไม่เปิด และกดสร้างไม่ได้ — ไม่มีปุ่มหลอก

export interface DesignType {
  key: string;
  label: string;
  width: number;
  height: number;
  group: DesignGroupKey;
}

export type DesignGroupKey =
  | "presentation"
  | "social"
  | "photo"
  | "video"
  | "print"
  | "document"
  | "whiteboard"
  | "sheet"
  | "code"
  | "website"
  | "email";

export interface DesignGroup {
  key: DesignGroupKey;
  label: string;
  icon: LucideIcon;
  /// คลาสสีพื้นของไอคอน (token ของ chart palette)
  tone: string;
  available: boolean;
}

export const DESIGN_GROUPS: DesignGroup[] = [
  {
    key: "presentation",
    label: "พรีเซนเทชั่น",
    icon: Presentation,
    tone: "bg-tone-3",
    available: true,
  },
  { key: "social", label: "โซเชียลมีเดีย", icon: Share2, tone: "bg-tone-2", available: true },
  { key: "photo", label: "แต่งรูป", icon: ImageIcon, tone: "bg-tone-2", available: true },
  { key: "print", label: "งานพิมพ์", icon: Printer, tone: "bg-tone-1", available: true },
  { key: "document", label: "เอกสาร", icon: FileText, tone: "bg-tone-3", available: true },
  {
    key: "whiteboard",
    label: "ไวท์บอร์ด",
    icon: StickyNote,
    tone: "bg-tone-4",
    available: true,
  },
  { key: "video", label: "วิดีโอ", icon: Clapperboard, tone: "bg-tone-3", available: false },
  { key: "sheet", label: "ชีต", icon: Sheet, tone: "bg-tone-2", available: false },
  { key: "code", label: "โค้ดดิ้ง", icon: Code, tone: "bg-tone-2", available: false },
  { key: "website", label: "เว็บไซต์", icon: Monitor, tone: "bg-tone-2", available: false },
  { key: "email", label: "อีเมล", icon: Mail, tone: "bg-tone-2", available: false },
];

export const DESIGN_TYPES: DesignType[] = [
  {
    key: "presentation",
    label: "พรีเซนเทชั่น (16:9)",
    width: 1920,
    height: 1080,
    group: "presentation",
  },
  {
    key: "presentation-4x3",
    label: "พรีเซนเทชั่น (4:3)",
    width: 1024,
    height: 768,
    group: "presentation",
  },
  {
    key: "instagram-post",
    label: "โพสต์ Instagram (4:5)",
    width: 1080,
    height: 1350,
    group: "social",
  },
  {
    key: "social-square",
    label: "โพสต์สี่เหลี่ยมจัตุรัส",
    width: 1080,
    height: 1080,
    group: "social",
  },
  {
    key: "facebook-post",
    label: "โพสต์ Facebook (แนวนอน)",
    width: 1200,
    height: 630,
    group: "social",
  },
  { key: "story", label: "สตอรี่ (9:16)", width: 1080, height: 1920, group: "social" },
  {
    key: "youtube-thumbnail",
    label: "ภาพปกวิดีโอ YouTube",
    width: 1280,
    height: 720,
    group: "social",
  },
  { key: "photo-edit", label: "แต่งรูป (ขนาดตามรูป)", width: 1080, height: 1080, group: "photo" },
  { key: "poster", label: "โปสเตอร์ (A3 แนวตั้ง)", width: 1123, height: 1587, group: "print" },
  { key: "flyer", label: "ใบปลิว (A4 แนวตั้ง)", width: 794, height: 1123, group: "print" },
  {
    key: "certificate",
    label: "เกียรติบัตร (A4 แนวนอน)",
    width: 1123,
    height: 794,
    group: "print",
  },
  { key: "business-card", label: "นามบัตร (แนวนอน)", width: 1050, height: 600, group: "print" },
  { key: "invitation", label: "บัตรเชิญ (แนวตั้ง)", width: 1050, height: 1500, group: "print" },
  { key: "sticker", label: "สติกเกอร์ (วงกลม)", width: 1000, height: 1000, group: "print" },
  { key: "document-a4", label: "เอกสาร (A4 แนวตั้ง)", width: 794, height: 1123, group: "document" },
  { key: "report-cover", label: "ปกรายงาน (A4)", width: 794, height: 1123, group: "document" },
  { key: "resume", label: "เรซูเม่ (A4)", width: 794, height: 1123, group: "document" },
  {
    key: "infographic",
    label: "อินโฟกราฟิก (ดิจิทัล)",
    width: 800,
    height: 2000,
    group: "document",
  },
  { key: "whiteboard", label: "ไวท์บอร์ด", width: 3200, height: 2000, group: "whiteboard" },
  // เพิ่ม 8 ต.ค. 2569 — ขนาดที่เมนู "ปรับขนาด" ของ Canva มี (หน้า "เพิ่มเติม")
  { key: "mind-map", label: "Mind Map", width: 3200, height: 2000, group: "whiteboard" },
  { key: "facebook-cover", label: "ภาพปก Facebook", width: 1640, height: 624, group: "social" },
  { key: "linkedin-post", label: "โพสต์ LinkedIn", width: 1200, height: 1200, group: "social" },
  { key: "x-post", label: "โพสต์ X (Twitter)", width: 1600, height: 900, group: "social" },
  { key: "pinterest-pin", label: "Pin Pinterest", width: 1000, height: 1500, group: "social" },
  {
    key: "youtube-banner",
    label: "แบนเนอร์ช่อง YouTube",
    width: 2560,
    height: 1440,
    group: "social",
  },
  { key: "tiktok-cover", label: "ปกวิดีโอ TikTok", width: 1080, height: 1920, group: "social" },
  {
    key: "desktop-wallpaper",
    label: "วอลเปเปอร์สำหรับเดสก์ท็อป",
    width: 1920,
    height: 1080,
    group: "photo",
  },
  { key: "phone-wallpaper", label: "วอลเปเปอร์มือถือ", width: 1080, height: 2340, group: "photo" },
  {
    key: "virtual-background",
    label: "พื้นหลังประชุมออนไลน์",
    width: 1280,
    height: 720,
    group: "photo",
  },
  {
    key: "photo-collage",
    label: "คอลลาจภาพถ่าย (แนวนอน 25×20 ซม.)",
    width: 945,
    height: 756,
    group: "photo",
  },
  { key: "logo", label: "โลโก้", width: 500, height: 500, group: "photo" },
  {
    key: "infographic-print",
    label: "อินโฟกราฟิก (แนวตั้ง 9.9×21 ซม.)",
    width: 374,
    height: 794,
    group: "print",
  },
  { key: "book-cover", label: "หน้าปกหนังสือ", width: 1410, height: 2250, group: "print" },
  {
    key: "magazine-cover",
    label: "ปกนิตยสาร (A4 แนวตั้ง)",
    width: 794,
    height: 1123,
    group: "print",
  },
  { key: "menu", label: "เมนูอาหาร (A4)", width: 794, height: 1123, group: "print" },
  { key: "postcard", label: "โปสการ์ด (A6 แนวนอน)", width: 559, height: 397, group: "print" },
  { key: "bookmark", label: "ที่คั่นหนังสือ", width: 189, height: 567, group: "print" },
  { key: "letter", label: "จดหมาย (Letter)", width: 816, height: 1056, group: "document" },
  { key: "graph", label: "กราฟ", width: 1200, height: 900, group: "document" },
];

/// ชุด "แคมเปญ" ของเมนูปรับขนาด — สร้างงานชุดเดียวหลายขนาดพร้อมกัน
export const CAMPAIGN_TYPES = ["presentation", "instagram-post", "story", "flyer"] as const;

export const CUSTOM_TYPE = "custom";

export function designTypeLabel(key: string): string {
  if (key === CUSTOM_TYPE) return "กำหนดขนาดเอง";

  return DESIGN_TYPES.find((t) => t.key === key)?.label ?? key;
}

export function designTypeGroup(key: string): DesignGroup | undefined {
  const type = DESIGN_TYPES.find((t) => t.key === key);

  return type ? DESIGN_GROUPS.find((g) => g.key === type.group) : undefined;
}

/// หมวดของเทมเพลต (เก็บเป็น key ในฐานข้อมูล)
export const TEMPLATE_CATEGORIES = [
  { key: "education", label: "การศึกษา" },
  { key: "event", label: "กิจกรรมและงานอีเวนต์" },
  { key: "career", label: "งานและอาชีพ" },
  { key: "announcement", label: "ประกาศและประชาสัมพันธ์" },
  { key: "social", label: "โซเชียลมีเดีย" },
] as const;

/// ไทล์ "เลือกดูหมวดหมู่เทมเพลต" ในหน้าแรก — สีพาสเทลและภาพประกอบตามประเภทงาน
export const BROWSE_TILES: { label: string; designType: string; tone: string }[] = [
  { label: "พรีเซนเทชั่น", designType: "presentation", tone: "bg-surface-muted" },
  { label: "โพสต์ Instagram", designType: "instagram-post", tone: "bg-surface-muted" },
  { label: "เรซูเม่", designType: "resume", tone: "bg-surface-muted" },
  { label: "บัตรเชิญ", designType: "invitation", tone: "bg-surface-muted" },
  { label: "เกียรติบัตร", designType: "certificate", tone: "bg-surface-muted" },
  { label: "โปสเตอร์", designType: "poster", tone: "bg-surface-muted" },
  { label: "เอกสาร", designType: "document-a4", tone: "bg-surface-muted" },
  { label: "ปกรายงาน", designType: "report-cover", tone: "bg-surface-muted" },
  { label: "ใบปลิว", designType: "flyer", tone: "bg-surface-muted" },
  { label: "อินโฟกราฟิก", designType: "infographic", tone: "bg-surface-muted" },
  { label: "ไวท์บอร์ด", designType: "whiteboard", tone: "bg-surface-muted" },
  { label: "นามบัตร", designType: "business-card", tone: "bg-surface-muted" },
  { label: "สตอรี่", designType: "story", tone: "bg-surface-muted" },
  { label: "ภาพปก YouTube", designType: "youtube-thumbnail", tone: "bg-surface-muted" },
];

export function designType(key: string): DesignType | undefined {
  return DESIGN_TYPES.find((t) => t.key === key);
}

export function categoryLabel(key: string): string {
  return TEMPLATE_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}
