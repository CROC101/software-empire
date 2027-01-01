import { SiteGuide as Guide, type GuideStep } from "@empire/ui/components/site-guide";

export { GuideButton } from "@empire/ui/components/site-guide";

const STEPS: GuideStep[] = [
  {
    title: "พาดูเว็บนี้แบบเร็ว ๆ",
    body: "ผมจะพาไปดูทีละจุดว่าเว็บนี้มีอะไรและใช้ยังไง ไม่ถึงนาที กดข้ามได้ตลอด",
  },
  {
    target: [".site-nav", 'header button[aria-label="เปิดเมนู"]'],
    title: "เมนูหลัก",
    body: "กดเพื่อไปแต่ละส่วนของหน้านี้ ตั้งแต่เดินดูบ้าน ห้องทำงาน หน้าร้าน ริมคลอง ไปจนถึงใต้น้ำ",
  },
  {
    target: ["header .lgn-launch"],
    title: "ทางลัด",
    body: "เปิดทุกระบบของผมได้จากปุ่มนี้ แล้วพิมพ์ค้นหาส่วนที่อยากไป บนคอมกด Ctrl K ก็ได้",
  },
  {
    target: ["[data-guide=theme]"],
    title: "ธีมและบรรยากาศ",
    body: "สลับสว่างหรือมืด และเลือกฤดูกาลของฉาก ค่าที่เลือกใช้กับทุกระบบของผม",
  },
  {
    target: ['main a[href="#room-hall"]'],
    title: "เริ่มตรงนี้",
    body: "ปุ่มนี้พาเดินเข้าบ้าน ไปดูทุกระบบที่ผมสร้างไว้ทีละห้อง",
  },
  {
    target: ["#subsystems h2", "#subsystems"],
    title: "ผลงาน",
    body: "ระบบที่สร้างเสร็จแล้วทั้งหมด กดการ์ดเพื่อลองใช้ของจริง ล็อกอินครั้งเดียวใช้ได้ทุกระบบ",
  },
  {
    target: ["#services h2", "#services"],
    title: "รับทำอะไร",
    body: "งานที่ผมรับทำ สนใจก็ติดต่อได้จากส่วนนี้หรือท้ายหน้า",
  },
  {
    target: ['header a[href^="/login"]'],
    title: "เข้าสู่ระบบ",
    body: "บัญชีเดียวใช้ได้ทุกระบบ ไม่ต้องสมัครใหม่ในแต่ละแอป",
  },
  {
    target: ["[data-guide=help]"],
    title: "ดูวิธีใช้อีกครั้ง",
    body: "จบแล้ว อยากให้พาดูใหม่ กดปุ่มนี้ได้ทุกเมื่อ",
  },
];

// shown before the last step only on a device that looks like it will stutter
const LITE: GuideStep = {
  target: ["[data-guide=theme]"],
  title: "เครื่องนี้อาจกระตุก",
  body: "ฉากฤดูกาลกับเอฟเฟกต์บนหน้านี้กินเครื่องพอสมควร ปิดไว้ก่อนได้ อยากได้คืนเลือกใหม่ที่ปุ่มบรรยากาศ",
  lite: true,
};

/** The hub's walk through the portfolio; the guide itself is shared (@empire/ui site-guide). */
export function SiteGuide() {
  return (
    <Guide
      steps={STEPS}
      lite={LITE}
      cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN}
      auto={false}
    />
  );
}
