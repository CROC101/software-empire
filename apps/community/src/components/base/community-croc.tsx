import { CrocAssistant } from "@empire/ui";
import { useVoiceRoom } from "@/components/base/voice-room-provider";
import { CROC_FACTS } from "@/lib/croc-facts";
import { env } from "@/lib/env";
import { usePathname } from "@/lib/router";

/// จระเข้ผู้ช่วยมุมซ้ายล่าง เหนือแถบล่างของมือถือ ข้างแถบไอคอนบนจอกว้าง
/// จอ ≥ 79rem แถบกางถาวร 15.5rem (globals.css) จึงขยับตาม
/// แถบไอคอนที่กางออกตอนชี้เมาส์ (z-40) ต้องบังจระเข้ได้ จึงลดเป็น z-30 บนจอกว้าง
/// หน้าห้องกับข้อความมีรายชื่อชิดซ้ายจนสุดจอ ส่วนแผงห้องเสียงลอยมุมเดียวกัน จึงหลบให้
export function CommunityCroc() {
  const voice = useVoiceRoom();
  const pathname = usePathname();
  if (voice.status !== "idle" || pathname.startsWith("/chat") || pathname.startsWith("/messages"))
    return null;

  return (
    <CrocAssistant
      facts={CROC_FACTS}
      greeting="สวัสดีครับ ผมเป็นจระเข้ประจำชุมชน ถามได้ว่าอะไรอยู่ตรงไหน เดี๋ยวผมพาไป"
      unknown="เรื่องนี้ผมยังไม่รู้ครับ ลองกดวิธีใช้เว็บนี้ในเมนู หรือบอกเจ้าของเว็บได้เลย"
      contactHref={`${env.hubUrl}/#contact`}
      more="เปิด"
      className="bottom-[calc(3.75rem+env(safe-area-inset-bottom))] left-3 sm:left-3 lg:bottom-6 lg:left-[5.25rem] lg:z-30 min-[79rem]:left-[16.25rem]"
    />
  );
}
