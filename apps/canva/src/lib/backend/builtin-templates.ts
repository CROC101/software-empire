/// เทมเพลตตั้งต้น แสดงจากโค้ดฝั่งเบราว์เซอร์ ไม่อยู่ในฐานข้อมูล
///
/// ข้อความเป็นตัวอย่างให้ผู้ใช้แก้ (เช่น "ชื่อ-นามสกุล") ไม่ใช่ข้อมูลของบุคคลจริง
/// id คงที่ เพราะงานที่สร้างแล้วและรายการติดดาวอ้างถึง

import {
  doc,
  ellipse,
  icon,
  line,
  page,
  photo,
  rect,
  shape,
  text,
  turn,
  type Json,
} from "./template-kit";

export interface BuiltinTemplate {
  id: string;
  title: string;
  description: string;
  designType: string;
  category: string;
  width: number;
  height: number;
  document: Json;
}

const INK = "rgb(22 22 20)";
const WHITE = "rgb(255 255 255)";
const PAPER = "rgb(244 239 229)";
const VERMILION = "rgb(224 62 36)";
const COBALT = "rgb(26 62 186)";
const SUN = "rgb(255 201 40)";
const FOREST = "rgb(24 66 52)";
const ROSE = "rgb(244 170 176)";
const WINE = "rgb(122 26 34)";

const templateId = (n: number) => `6f1c2a10-0d1e-4c6a-9a11-${String(n).padStart(12, "0")}`;

/// แถวหนึ่งของแผนงาน: ชื่องาน แท่งช่วงเวลา (เดือนเริ่มและจำนวนเดือน)
const planRow = (row: number, name: string, start: number, months: number, color: string) => [
  text(name, 120, 392 + row * 104, 420, 36, { font: "Anuphan" }),
  rect(560 + start * 248, 388 + row * 104, months * 248, 60, color),
];

/// แถบขั้นตอนของอินโฟกราฟิก: เลขใหญ่ หัวข้อ คำอธิบาย
const stepBand = (n: number, y: number, fill: string, title: string, detail: string) => [
  rect(0, y, 800, 400, fill),
  text(String(n), 36, y + 6, 260, 380, { font: "Bebas Neue", lineHeight: 1 }),
  text(title, 300, y + 84, 440, 50, { weight: 700, font: "Mitr", lineHeight: 1.3 }),
  text(detail, 300, y + 164, 430, 30, { font: "Mitr", lineHeight: 1.6, lines: 3 }),
];

/// กระดาษโน้ตบนไวท์บอร์ด
const note = (x: number, y: number, fill: string, value: string, angle: number) => [
  turn(rect(x, y, 380, 340, fill), angle),
  turn(text(value, x + 36, y + 40, 308, 42, { font: "Mali", lineHeight: 1.5, lines: 4 }), angle),
];

/// บรรทัดเมนู: ชื่อ เส้นประ ราคา
const menuRow = (y: number, name: string, price: string) => [
  text(name, 84, y, 440, 26, { font: "Pridi", color: WINE }),
  text(price, 590, y, 120, 26, { font: "Pridi", color: WINE, align: "right" }),
  line(84, y + 42, 626, "rgb(122 26 34 / 0.25)", 1),
];

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: templateId(1),
    title: "สไลด์นำเสนอโครงงาน",
    description: "สามหน้า: หน้าปก ที่มาและความสำคัญ และแผนการพัฒนา เหมาะกับการสอบโครงงาน",
    designType: "presentation",
    category: "education",
    width: 1920,
    height: 1080,
    document: doc(
      page(PAPER, [
        ellipse(1060, -170, 1010, 1010, VERMILION),
        text("โครงงานปริญญาตรี", 120, 104, 700, 36, { font: "Anuphan" }),
        text("ชื่อโครงงานของคุณ\nสองบรรทัดกำลังดี", 114, 430, 1500, 138, {
          weight: 700,
          font: "Anuphan",
          lineHeight: 1.3,
        }),
        line(120, 872, 1680, INK, 3),
        text("ผู้จัดทำ\nชื่อ-นามสกุล", 120, 908, 500, 32, { font: "Anuphan", lineHeight: 1.5 }),
        text("อาจารย์ที่ปรึกษา\nชื่ออาจารย์", 700, 908, 500, 32, {
          font: "Anuphan",
          lineHeight: 1.5,
        }),
        text("วันสอบ\nวัน เดือน ปี", 1280, 908, 500, 32, { font: "Anuphan", lineHeight: 1.5 }),
      ]),
      page(PAPER, [
        text("ที่มาและ\nความสำคัญ", 120, 104, 620, 96, {
          weight: 700,
          font: "Anuphan",
          lineHeight: 1.3,
        }),
        ...[
          ["1", "ปัญหาที่พบ", "ใครได้รับผลกระทบ และเกิดขึ้นบ่อยแค่ไหน"],
          ["2", "ทำไมต้องแก้ตอนนี้", "ใช้ข้อมูลที่ตรวจสอบได้หนึ่งหรือสองข้อ"],
          ["3", "สิ่งที่โครงงานนี้ทำ", "สรุปวิธีแก้ในประโยคเดียว"],
        ].flatMap(([n, title, detail], i) => [
          line(820, 118 + i * 290, 980, INK, 3),
          text(n, 820, 130 + i * 290, 160, 170, {
            weight: 700,
            font: "Anuphan",
            color: VERMILION,
            lineHeight: 1.2,
          }),
          text(title, 1000, 150 + i * 290, 800, 52, { weight: 700, font: "Anuphan" }),
          text(detail, 1000, 234 + i * 290, 800, 36, { font: "Anuphan" }),
        ]),
      ]),
      page(PAPER, [
        text("แผนการพัฒนา", 120, 104, 1200, 96, { weight: 700, font: "Anuphan" }),
        ...["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค."].map((month, i) =>
          text(month, 560 + i * 248, 292, 240, 32, { font: "Anuphan" }),
        ),
        line(120, 352, 1680, INK, 3),
        ...planRow(0, "เก็บความต้องการ", 0, 1, INK),
        ...planRow(1, "ออกแบบระบบ", 0.5, 1.5, VERMILION),
        ...planRow(2, "พัฒนา", 1.5, 2, INK),
        ...planRow(3, "ทดสอบกับผู้ใช้", 3, 1, VERMILION),
        ...planRow(4, "เขียนเล่มและสอบ", 3.5, 1.5, INK),
        line(120, 936, 1680, INK, 3),
      ]),
    ),
  },
  {
    id: templateId(2),
    title: "ปกรายงานวิชาการ",
    description: "ปกรายงานขนาด A4 ลายผ้าทอ พร้อมช่องชื่อเรื่อง ผู้จัดทำ และรายวิชา",
    designType: "report-cover",
    category: "education",
    width: 794,
    height: 1123,
    document: doc(
      page(PAPER, [
        photo("102980", [624, 893], 0, 0, 794, 600, { zoom: 1.25 }),
        rect(64, 452, 666, 288, PAPER),
        text("ชื่อรายงาน\nของคุณอยู่ตรงนี้", 104, 492, 600, 64, {
          weight: 700,
          font: "Trirong",
          lineHeight: 1.4,
        }),
        text("ผู้จัดทำ\nชื่อ-นามสกุล\nรหัสนักศึกษา", 104, 800, 280, 21, {
          font: "Trirong",
          lineHeight: 1.7,
        }),
        text("เสนอ\nชื่ออาจารย์\nรหัสวิชา ชื่อวิชา", 420, 800, 300, 21, {
          font: "Trirong",
          lineHeight: 1.7,
        }),
        line(104, 1010, 586, INK, 1.5),
        text("ภาคเรียนที่ 1 ปีการศึกษา 2570", 104, 1030, 586, 20, { font: "Trirong" }),
      ]),
    ),
  },
  {
    id: templateId(3),
    title: "เกียรติบัตรการแข่งขัน",
    description: "เกียรติบัตรแนวนอน ขอบคู่ ตราประทับ และช่องลงนามสองช่อง",
    designType: "certificate",
    category: "event",
    width: 1123,
    height: 794,
    document: doc(
      page("rgb(251 248 240)", [
        rect(30, 30, 1063, 734, null, { stroke: FOREST, strokeWidth: 8 }),
        rect(48, 48, 1027, 698, null, { stroke: FOREST, strokeWidth: 1.5 }),
        ...[
          [36, 36],
          [1049, 36],
          [36, 720],
          [1049, 720],
        ].map(([x, y]) => shape("diamond", x, y, 38, 38, FOREST)),
        text("เกียรติบัตร", 161, 86, 801, 82, {
          font: "Chonburi",
          color: FOREST,
          align: "center",
          lineHeight: 1.5,
        }),
        text("มอบให้ไว้เพื่อแสดงว่า", 161, 210, 801, 25, { font: "Sarabun", align: "center" }),
        text("ชื่อ-นามสกุล", 161, 270, 801, 74, {
          weight: 700,
          font: "Charmonman",
          align: "center",
          lineHeight: 1.5,
          color: "rgb(168 36 30)",
        }),
        line(281, 392, 561, FOREST, 1.5),
        text(
          "ได้รับรางวัลชนะเลิศ การแข่งขันชื่อรายการ\nจัดโดย ชื่อหน่วยงาน วันที่ วัน เดือน ปี",
          161,
          414,
          801,
          26,
          { font: "Sarabun", align: "center", lineHeight: 1.6 },
        ),
        shape("triangle", 506, 618, 56, 88, "rgb(140 26 22)"),
        shape("triangle", 561, 618, 56, 88, "rgb(140 26 22)"),
        ellipse(496, 536, 131, 131, "rgb(190 42 34)"),
        ellipse(508, 548, 107, 107, null, { stroke: "rgb(251 248 240)", strokeWidth: 1.5 }),
        icon("award", 530, 570, 63, "rgb(251 248 240)"),
        line(120, 640, 280, INK, 1),
        line(723, 640, 280, INK, 1),
        text("(ชื่อผู้ลงนาม)\nประธานจัดงาน", 120, 652, 280, 20, {
          font: "Sarabun",
          align: "center",
          lineHeight: 1.5,
        }),
        text("(ชื่อผู้ลงนาม)\nคณบดี", 723, 652, 280, 20, {
          font: "Sarabun",
          align: "center",
          lineHeight: 1.5,
        }),
      ]),
    ),
  },
  {
    id: templateId(4),
    title: "โปสเตอร์ประชาสัมพันธ์กิจกรรม",
    description: "โปสเตอร์ A3 รูปทรงเรขาคณิต ชื่องานตัวใหญ่ พร้อมวันที่และสถานที่",
    designType: "poster",
    category: "announcement",
    width: 1123,
    height: 1587,
    document: doc(
      page(SUN, [
        rect(0, 0, 281, 281, COBALT),
        ellipse(0, 0, 281, 281, SUN),
        rect(281, 0, 281, 281, VERMILION),
        shape("triangle", 281, 0, 281, 281, PAPER),
        rect(562, 0, 281, 281, PAPER),
        ellipse(602, 40, 201, 201, INK),
        rect(843, 0, 280, 281, INK),
        shape("diamond", 843, 0, 280, 281, ROSE),
        shape("triangle-down", 0, 281, 281, 281, INK),
        rect(281, 281, 281, 281, ROSE),
        ellipse(281, 281, 281, 281, VERMILION),
        rect(562, 281, 561, 281, COBALT),
        ellipse(702, 281, 281, 281, PAPER),
        ellipse(772, 351, 141, 141, COBALT),
        rect(0, 562, 562, 281, VERMILION),
        ellipse(140, 422, 281, 281, SUN),
        rect(0, 422, 562, 140, null),
        rect(562, 562, 281, 281, INK),
        shape("triangle-down", 562, 562, 281, 281, SUN),
        rect(843, 562, 280, 281, ROSE),
        ellipse(883, 602, 200, 201, COBALT),
        text("CS DAY", 60, 872, 1020, 262, { font: "Anton", lineHeight: 1.1 }),
        text("เปิดบ้านวิทยาการคอมพิวเตอร์", 64, 1172, 1000, 62, { weight: 700, font: "Kanit" }),
        line(64, 1290, 995, INK, 5),
        text("วัน เดือน ปี\n09.00–16.00 น.", 64, 1316, 460, 40, {
          font: "Kanit",
          lineHeight: 1.5,
        }),
        text("ชื่ออาคาร ชั้น 1\nเข้าชมฟรี ลงทะเบียนหน้างาน", 562, 1316, 510, 40, {
          font: "Kanit",
          lineHeight: 1.5,
        }),
      ]),
    ),
  },
  {
    id: templateId(5),
    title: "เรซูเม่นักศึกษาฝึกงาน",
    description: "เรซูเม่หน้าเดียว ข้อมูลติดต่อและทักษะทางซ้าย การศึกษาและผลงานทางขวา",
    designType: "resume",
    category: "career",
    width: 794,
    height: 1123,
    document: doc(
      page(WHITE, [
        rect(0, 0, 268, 1123, "rgb(219 228 214)"),
        photo("122512", [750, 731], 44, 56, 180, 220, { frame: "arch" }),
        text("ติดต่อ", 44, 320, 200, 22, { weight: 700, font: "Bai Jamjuree", color: FOREST }),
        icon("phone", 44, 366, 18, FOREST),
        text("08x-xxx-xxxx", 72, 362, 180, 16, { font: "Bai Jamjuree" }),
        icon("mail", 44, 400, 18, FOREST),
        text("name@example.com", 72, 396, 190, 16, { font: "Bai Jamjuree" }),
        icon("mapPin", 44, 434, 18, FOREST),
        text("จังหวัดของคุณ", 72, 430, 180, 16, { font: "Bai Jamjuree" }),
        text("ทักษะ", 44, 504, 200, 22, { weight: 700, font: "Bai Jamjuree", color: FOREST }),
        ...[
          ["ออกแบบหน้าจอ", 150],
          ["React และ TypeScript", 168],
          ["ฐานข้อมูล", 118],
          ["ภาษาอังกฤษ", 134],
        ].flatMap(([name, width], i) => [
          text(String(name), 44, 546 + i * 58, 200, 16, { font: "Bai Jamjuree" }),
          rect(44, 576 + i * 58, 180, 6, "rgb(24 66 52 / 0.18)"),
          rect(44, 576 + i * 58, Number(width), 6, FOREST),
        ]),
        text("ชื่อ\nนามสกุล", 316, 48, 440, 66, {
          weight: 700,
          font: "Bai Jamjuree",
          color: FOREST,
          lineHeight: 1.3,
        }),
        text("นักศึกษาฝึกงาน ตำแหน่งที่สมัคร", 316, 232, 440, 21, { font: "Bai Jamjuree" }),
        ...[
          [
            "การศึกษา",
            "ปริญญาตรี วิทยาการคอมพิวเตอร์\nชื่อมหาวิทยาลัย ชั้นปีที่ 4\nเกรดเฉลี่ย 0.00",
          ],
          [
            "ผลงาน",
            "ชื่อโครงงาน บทบาทของคุณ\nสิ่งที่ทำ และผลที่วัดได้หนึ่งบรรทัด\nลิงก์ไปดูงานจริง",
          ],
          ["กิจกรรม", "ชื่อกิจกรรมหรือค่าย ปีที่ทำ\nหน้าที่ที่รับผิดชอบ\nสิ่งที่ได้เรียนรู้"],
        ].flatMap(([title, body], i) => [
          line(316, 312 + i * 254, 430, FOREST, 1.5),
          text(title, 316, 330 + i * 254, 430, 24, {
            weight: 700,
            font: "Bai Jamjuree",
            color: FOREST,
          }),
          text(body, 316, 376 + i * 254, 430, 18, { font: "Bai Jamjuree", lineHeight: 1.8 }),
        ]),
      ]),
    ),
  },
  {
    id: templateId(6),
    title: "อินโฟกราฟิกขั้นตอน 4 ข้อ",
    description: "อินโฟกราฟิกแนวตั้ง สี่ขั้นตอนสี่สี ตัวเลขใหญ่ อ่านจบในหน้าจอเดียว",
    designType: "infographic",
    category: "education",
    width: 800,
    height: 2000,
    document: doc(
      page(INK, [
        text("แยกขยะให้ถูก\nใน 4 ขั้นตอน", 48, 70, 700, 88, {
          weight: 700,
          font: "Mitr",
          color: PAPER,
          lineHeight: 1.35,
        }),
        ...stepBand(
          1,
          400,
          "rgb(255 143 96)",
          "เทน้ำออก",
          "เทน้ำและเศษอาหารออกจากแก้วหรือกล่องให้หมดก่อน",
        ),
        ...stepBand(
          2,
          800,
          "rgb(255 211 92)",
          "ล้างเร็ว ๆ",
          "ล้างด้วยน้ำเปล่าหนึ่งครั้ง ผึ่งให้แห้งแล้วค่อยเก็บ",
        ),
        ...stepBand(
          3,
          1200,
          "rgb(142 202 168)",
          "แยกสี่ถัง",
          "เศษอาหาร รีไซเคิล ขยะทั่วไป และขยะอันตราย",
        ),
        ...stepBand(
          4,
          1600,
          "rgb(138 184 232)",
          "ส่งต่อ",
          "นัดวันเก็บหรือพาไปจุดรับ ของสะอาดขายได้ราคากว่า",
        ),
      ]),
    ),
  },
  {
    id: templateId(7),
    title: "โพสต์ประกาศข่าวสาขา",
    description: "โพสต์แนวตั้งสำหรับแจ้งข่าว กำหนดส่ง หรือเลื่อนวันสอบ",
    designType: "instagram-post",
    category: "social",
    width: 1080,
    height: 1350,
    document: doc(
      page(COBALT, [
        text("ประกาศ", 44, -16, 1040, 300, { font: "Chonburi", color: ROSE, lineHeight: 1.5 }),
        turn(rect(100, 470, 880, 720, PAPER), -2.5),
        turn(rect(420, 430, 240, 74, "rgb(255 201 40 / 0.92)"), 1.5),
        turn(
          text("หัวข้อข่าว\nที่ต้องรู้วันนี้", 170, 560, 760, 92, {
            weight: 700,
            font: "Mitr",
            lineHeight: 1.35,
          }),
          -2.5,
        ),
        turn(
          text("บอกว่าใครต้องทำอะไร ภายในวันไหน\nและถามต่อได้ที่ใคร", 176, 838, 740, 40, {
            font: "Mitr",
            lineHeight: 1.6,
          }),
          -2.5,
        ),
        turn(
          text("วัน เดือน ปี", 184, 1030, 720, 48, { weight: 700, font: "Mitr", color: VERMILION }),
          -2.5,
        ),
        text("ชื่อสาขาหรือหน่วยงาน", 100, 1246, 880, 32, { font: "Mitr", color: PAPER }),
      ]),
    ),
  },
  {
    id: templateId(8),
    title: "สไลด์สื่อการสอนบทเรียน",
    description: "สองหน้า: เปิดบท และสิ่งที่จะได้เรียน พร้อมภาพประกอบเรื่องแสงและเงา",
    designType: "presentation",
    category: "education",
    width: 1920,
    height: 1080,
    document: doc(
      page(FOREST, [
        rect(0, 800, 1920, 280, "rgb(17 50 39)"),
        ellipse(1500, 90, 250, 250, SUN),
        ellipse(700, 846, 620, 96, "rgb(8 28 22)"),
        ellipse(1130, 500, 380, 380, "rgb(238 120 72)"),
        ellipse(1296, 556, 130, 110, "rgb(255 178 128)"),
        text("บทที่ 1", 130, 150, 600, 64, { font: "Mali", color: SUN }),
        text("แสงและเงา", 120, 256, 1100, 190, {
          weight: 700,
          font: "Mali",
          color: PAPER,
          lineHeight: 1.4,
        }),
        text("ชื่อวิชา ชั้นเรียน ชื่อผู้สอน", 130, 930, 900, 40, { font: "Mali", color: PAPER }),
      ]),
      page(PAPER, [
        rect(0, 0, 660, 1080, SUN),
        text("วันนี้เรา\nจะเรียน\nอะไรบ้าง", 90, 110, 540, 112, {
          weight: 700,
          font: "Mali",
          color: FOREST,
          lineHeight: 1.4,
        }),
        ...[
          "แสงเดินทางเป็นเส้นตรง",
          "เงามืดและเงามัวต่างกันอย่างไร",
          "ทดลองวัดความยาวเงาหน้าห้องเรียน",
        ].flatMap((value, i) => [
          ellipse(780, 176 + i * 250, 132, 132, FOREST),
          text(String(i + 1), 780, 188 + i * 250, 132, 76, {
            weight: 700,
            font: "Mali",
            color: PAPER,
            align: "center",
          }),
          text(value, 960, 206 + i * 250, 860, 50, { font: "Mali", color: FOREST }),
        ]),
      ]),
    ),
  },
  {
    id: templateId(9),
    title: "โปสเตอร์นิทรรศการศิลปะ",
    description: "โปสเตอร์ A3 ภาพเขียนเต็มหน้า ชื่อนิทรรศการตัวบางใต้ภาพ",
    designType: "poster",
    category: "event",
    width: 1123,
    height: 1587,
    document: doc(
      page("rgb(30 26 22)", [
        photo("136207", [747, 893], 70, 70, 983, 1080, { at: [0.5, 0.4] }),
        text("ดอกไม้ในแก้ว", 66, 1176, 990, 124, {
          font: "Fahkwang",
          color: "rgb(246 226 190)",
          lineHeight: 1.4,
        }),
        text("นิทรรศการภาพหุ่นนิ่ง\nชื่อหอศิลป์ ชั้น 2", 74, 1400, 520, 32, {
          font: "Fahkwang",
          color: PAPER,
          lineHeight: 1.6,
        }),
        text("วันเปิดถึงวันปิด\n10.00–18.00 น.", 600, 1400, 450, 32, {
          font: "Fahkwang",
          color: PAPER,
          align: "right",
          lineHeight: 1.6,
        }),
      ]),
    ),
  },
  {
    id: templateId(10),
    title: "สตอรีประกาศวันหยุดร้าน",
    description: "สตอรีแนวตั้ง ภาพทะเลเต็มจอ ข้อความใหญ่อ่านได้ในแวบเดียว",
    designType: "story",
    category: "social",
    width: 1080,
    height: 1920,
    document: doc(
      page("rgb(16 92 118)", [
        photo("106088", [1263, 762], 0, 900, 1080, 1020, { at: [0.7, 0.5] }),
        text("ร้านปิด\n3 วัน", 76, 130, 940, 236, {
          weight: 700,
          font: "Kanit",
          color: WHITE,
          lineHeight: 1.2,
        }),
        text("ไปดูทะเลสักหน่อย\nกลับมาเปิดวันจันทร์ 09.00 น.", 84, 712, 900, 52, {
          font: "Kanit",
          color: WHITE,
          lineHeight: 1.5,
        }),
        rect(84, 1700, 912, 108, WHITE),
        text("ชื่อร้านของคุณ", 84, 1718, 912, 48, {
          weight: 700,
          font: "Kanit",
          align: "center",
        }),
      ]),
    ),
  },
  {
    id: templateId(11),
    title: "เมนูร้านกาแฟและขนม",
    description: "เมนูหน้าเดียว รายการพร้อมราคา ภาพหุ่นนิ่งด้านล่าง",
    designType: "menu",
    category: "announcement",
    width: 794,
    height: 1123,
    document: doc(
      page("rgb(250 236 212)", [
        text("เมนูวันนี้", 78, 44, 640, 104, { font: "Chonburi", color: WINE, lineHeight: 1.5 }),
        ...menuRow(232, "กาแฟดริปเมล็ดดอย", "85"),
        ...menuRow(292, "ลาเต้นมโอ๊ต", "75"),
        ...menuRow(352, "ชาไทยใส่น้ำผึ้ง", "60"),
        ...menuRow(412, "โกโก้เย็น", "65"),
        ...menuRow(472, "เค้กกล้วยหอม", "70"),
        ...menuRow(532, "ทาร์ตมะม่วง", "95"),
        ...menuRow(592, "ขนมปังเนยน้ำตาล", "55"),
        photo("150140", [1263, 750], 0, 700, 794, 423),
      ]),
    ),
  },
  {
    id: templateId(12),
    title: "นามบัตรตัวหนังสือใหญ่",
    description: "นามบัตรแนวนอน ชื่อเด่น สีเดียวตัดกับดำ พร้อมช่องทางติดต่อ",
    designType: "business-card",
    category: "career",
    width: 1050,
    height: 600,
    document: doc(
      page("rgb(255 119 38)", [
        ellipse(640, 60, 780, 780, INK),
        ellipse(820, 240, 420, 420, "rgb(255 119 38)"),
        text("ชื่อ\nนามสกุล", 58, 36, 640, 104, { weight: 700, font: "K2D", lineHeight: 1.25 }),
        text("ตำแหน่งงาน", 64, 316, 500, 34, { font: "K2D" }),
        text("08x-xxx-xxxx\nname@example.com", 64, 460, 520, 28, { font: "K2D", lineHeight: 1.5 }),
      ]),
    ),
  },
  {
    id: templateId(13),
    title: "การ์ดเชิญงานแต่ง",
    description: "การ์ดแนวตั้ง ภาพดอกไม้บนฉากทอง ชื่อบ่าวสาวลายมือ",
    designType: "invitation",
    category: "event",
    width: 1050,
    height: 1500,
    document: doc(
      page("rgb(250 245 234)", [
        photo("153736", [900, 416], 0, 0, 1050, 760, { zoom: 1.12, at: [0.75, 0.5] }),
        text("ขอเชิญร่วมงานมงคลสมรส", 75, 812, 900, 34, { font: "Taviraj", align: "center" }),
        text("เจ้าสาว และ เจ้าบ่าว", 75, 896, 900, 96, {
          weight: 700,
          font: "Charmonman",
          align: "center",
          color: WINE,
          lineHeight: 1.6,
        }),
        line(425, 1084, 200, WINE, 2),
        text("วันเสาร์ที่ วัน เดือน ปี\nพิธีเช้า 07.09 น. เลี้ยงเย็น 18.00 น.", 75, 1124, 900, 34, {
          font: "Taviraj",
          align: "center",
          lineHeight: 1.7,
        }),
        text("ชื่อสถานที่จัดงาน", 75, 1290, 900, 34, {
          weight: 700,
          font: "Taviraj",
          align: "center",
        }),
      ]),
    ),
  },
  {
    id: templateId(14),
    title: "โพสต์แนะนำหนังสือ",
    description: "โพสต์สี่เหลี่ยม ภาพแมวกับผีเสื้อ ใช้แนะนำหนังสือหรือชวนคุย",
    designType: "social-square",
    category: "social",
    width: 1080,
    height: 1080,
    document: doc(
      page("rgb(206 226 205)", [
        photo("152829", [572, 893], 520, 0, 560, 1080, { at: [0.5, 0.6] }),
        text("สัปดาห์นี้\nอ่านอะไรดี", 56, 70, 480, 88, {
          weight: 700,
          font: "Pridi",
          color: FOREST,
          lineHeight: 1.35,
        }),
        text("ชื่อหนังสือ\nชื่อผู้เขียน", 60, 760, 430, 40, {
          font: "Pridi",
          color: FOREST,
          lineHeight: 1.5,
        }),
        line(60, 910, 400, FOREST, 3),
        text("เล่าให้ฟังหน่อยว่าชอบตรงไหน", 60, 936, 430, 28, { font: "Pridi", color: FOREST }),
      ]),
    ),
  },
  {
    id: templateId(15),
    title: "ไวท์บอร์ดระดมความคิด",
    description: "กระดานสามช่อง ทำดีแล้ว ยังติดอยู่ ลองทำต่อ พร้อมกระดาษโน้ต",
    designType: "whiteboard",
    category: "education",
    width: 3200,
    height: 2000,
    document: doc(
      page("rgb(250 250 248)", [
        ...["ทำดีแล้ว", "ยังติดอยู่", "ลองทำต่อ"].flatMap((title, i) => [
          text(title, 140 + i * 1010, 110, 900, 104, { weight: 700, font: "Mali" }),
          line(140 + i * 1010, 290, 900, INK, 6),
        ]),
        ...note(150, 380, "rgb(255 221 104)", "คุยกับผู้ใช้\nครบห้าคน", -2),
        ...note(590, 420, "rgb(255 221 104)", "ส่งงานตรงเวลา\nทุกสัปดาห์", 2),
        ...note(330, 830, "rgb(255 190 150)", "ทุกคนช่วยกัน\nทดสอบ", -1),
        ...note(1170, 400, "rgb(170 214 255)", "หน้าเว็บช้า\nบนมือถือ", 1.5),
        ...note(1600, 780, "rgb(170 214 255)", "ยังไม่มีคน\nเขียนคู่มือ", -2.5),
        ...note(2190, 390, "rgb(176 224 180)", "ย่อรูปก่อน\nอัปโหลด", -1.5),
        ...note(2640, 430, "rgb(176 224 180)", "แบ่งเวร\nตอบคำถาม", 2.5),
        ...note(2400, 850, "rgb(255 190 150)", "นัดทดสอบ\nรอบสอง", 1),
        shape("arrow", 2010, 930, 340, 60, null, { stroke: INK, strokeWidth: 8 }),
      ]),
    ),
  },
  {
    id: templateId(16),
    title: "ใบปลิวรับสมัครชมรม",
    description: "ใบปลิว A4 ลายผ้าดอกป๊อปปี้เต็มหน้า ข้อความในกรอบสีครีม",
    designType: "flyer",
    category: "announcement",
    width: 794,
    height: 1123,
    document: doc(
      page(WINE, [
        photo("108512", [750, 893], 0, 0, 794, 1123, { zoom: 1.08 }),
        rect(92, 250, 610, 620, "rgb(251 243 226)"),
        rect(108, 266, 578, 588, null, { stroke: WINE, strokeWidth: 1.5 }),
        text("รับสมัคร\nสมาชิกชมรม", 117, 306, 560, 82, {
          weight: 700,
          font: "Pridi",
          color: WINE,
          align: "center",
          lineHeight: 1.4,
        }),
        text("ไม่ต้องเก่งมาก่อน\nมาลองทำด้วยกันทุกเย็นวันพุธ", 117, 566, 560, 28, {
          font: "Pridi",
          color: WINE,
          align: "center",
          lineHeight: 1.6,
        }),
        line(297, 690, 200, WINE, 2),
        text("ห้องกิจกรรม ชั้น 1\nสมัครภายใน วัน เดือน ปี", 117, 716, 560, 24, {
          font: "Pridi",
          color: WINE,
          align: "center",
          lineHeight: 1.6,
        }),
      ]),
    ),
  },
  {
    id: templateId(17),
    title: "ปกนิยาย",
    description: "ปกหนังสือแนวตั้ง ภาพเมฆฝน ชื่อเรื่องตัวใหญ่ และชื่อผู้เขียน",
    designType: "book-cover",
    category: "career",
    width: 1410,
    height: 2250,
    document: doc(
      page("rgb(31 41 58)", [
        photo("115050", [1263, 762], 0, 760, 1410, 1490, { at: [0.4, 0.5] }),
        text("ก่อนฝน\nจะตก", 104, 96, 1240, 300, {
          font: "Srisakdi",
          weight: 700,
          color: "rgb(240 214 160)",
          lineHeight: 1.1,
        }),
        text("ชื่อผู้เขียน", 110, 2050, 1190, 74, { font: "Taviraj", color: WHITE }),
      ]),
    ),
  },
  {
    id: templateId(18),
    title: "โปสต์การ์ดจากที่ไกล",
    description: "โปสต์การ์ดแนวนอน ภาพทิวเขาเต็มใบ ข้อความลายมือมุมล่าง",
    designType: "postcard",
    category: "social",
    width: 559,
    height: 397,
    document: doc(
      page(WHITE, [
        photo("171296", [900, 492], 16, 16, 527, 365),
        text("อากาศดีมาก\nคิดถึงนะ", 36, 30, 300, 46, {
          font: "Sriracha",
          color: WHITE,
          lineHeight: 1.35,
        }),
      ]),
    ),
  },
];
