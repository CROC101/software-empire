import type { CoreRole } from "./session";

/// ใครได้สิทธิ์ดูแลในระบบนี้: ผู้ดูแลระบบเท่านั้น (community.profiles.role = ADMIN ซึ่ง RLS ตรวจซ้ำ)
/// แยกไฟล์จาก session.tsx เพื่อให้เทสต์ที่ mock session ทั้งโมดูลไม่ต้อง mock ตัวนี้ด้วย
export function isStaffLike(role: CoreRole): boolean {
  return role === "admin";
}
