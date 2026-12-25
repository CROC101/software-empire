import type { DesignType } from '@/lib/design-types';

/// ภาพร่างดินสอของแต่ละประเภทงาน: วางผังไว้บนกระดาษสัดส่วนจริงของผืนผ้าใบ
///
/// ด้านสั้นยาว 100 หน่วยเสมอ เส้นทั้งหมดอยู่ใน path เดียวและหนาเท่ากันทุกขนาด
/// มือสั่นเล็กน้อยแบบเดิมทุกครั้ง (สุ่มจากเลขตั้งต้น) ภาพจึงไม่กระพริบเมื่อวาดใหม่

type Kind = Pick<DesignType, 'key' | 'width' | 'height' | 'group'>;

class Pen {
  d = '';
  private n: number;

  constructor(
    readonly w: number,
    readonly h: number,
    seed: string,
  ) {
    this.n = [...seed].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 2147483647 || 1;
  }

  /// ค่าที่เบี้ยวไปไม่เกินครึ่งของ by
  private off(value: number, by = 1.1) {
    this.n = (this.n * 16807) % 2147483647;

    return +(value + (this.n / 2147483647 - 0.5) * by).toFixed(1);
  }

  line(x1: number, y1: number, x2: number, y2: number) {
    this.d += `M${this.off(x1)} ${this.off(y1)}Q${this.off((x1 + x2) / 2, 2)} ${this.off((y1 + y2) / 2, 2)} ${this.off(x2)} ${this.off(y2)}`;
  }

  /// สี่เส้นที่ลากเลยมุมนิดหนึ่ง
  box(x: number, y: number, w: number, h: number) {
    this.line(x - 1, y, x + w + 1, y);
    this.line(x + w, y - 1, x + w, y + h + 1);
    this.line(x + w + 1, y + h, x - 1, y + h);
    this.line(x, y + h + 1, x, y - 1);
  }

  /// ที่วางรูป: กรอบกับเส้นทแยงสองเส้น
  photo(x: number, y: number, w: number, h: number) {
    this.box(x, y, w, h);
    this.line(x, y, x + w, y + h);
    this.line(x + w, y, x, y + h);
  }

  oval(cx: number, cy: number, rx: number, ry = rx) {
    const a = `${this.off(rx)} ${this.off(ry)} 0 0 1`;

    this.d += `M${this.off(cx - rx)} ${this.off(cy)}A${a} ${this.off(cx + rx)} ${this.off(cy)}A${a} ${this.off(cx - rx + 1.5)} ${this.off(cy + 2)}`;
  }

  /// บรรทัดข้อความ บรรทัดสุดท้ายสั้นกว่า
  text(x: number, y: number, w: number, rows: number, gap = 7) {
    for (let i = 0; i < rows; i += 1) this.line(x, y + i * gap, x + w * (i === rows - 1 && rows > 1 ? 0.58 : 0.94 + (i % 3) * 0.03), y + i * gap);
  }

  centred(cy: number, ...widths: number[]) {
    widths.forEach((w, i) => this.line((this.w - w) / 2, cy + i * 8, (this.w + w) / 2, cy + i * 8));
  }

  /// ทิวเขากับพระอาทิตย์ในกรอบ
  view(x: number, y: number, w: number, h: number) {
    this.box(x, y, w, h);
    this.oval(x + w * 0.74, y + h * 0.27, Math.min(w, h) * 0.1);
    this.line(x, y + h * 0.84, x + w * 0.34, y + h * 0.44);
    this.line(x + w * 0.34, y + h * 0.44, x + w * 0.62, y + h * 0.8);
    this.line(x + w * 0.5, y + h * 0.66, x + w * 0.7, y + h * 0.5);
    this.line(x + w * 0.7, y + h * 0.5, x + w, y + h * 0.82);
  }

  star(cx: number, cy: number, r: number) {
    for (let i = 0; i < 5; i += 1) {
      const at = (k: number): [number, number] => [cx + r * Math.sin((k * 4 * Math.PI) / 5), cy - r * Math.cos((k * 4 * Math.PI) / 5)];

      this.line(...at(i), ...at(i + 1));
    }
  }
}

type Sketch = (p: Pen) => void;

const paragraphs: Sketch = (p) => {
  p.text(12, p.h * 0.34, p.w - 24, 5);
  p.text(12, p.h * 0.34 + 45, p.w - 24, 4);
};

const post: Sketch = (p) => {
  p.view(10, p.h * 0.36, p.w - 20, p.h * 0.42);
  p.text(10, p.h * 0.87, p.w * 0.5, 1);
};

const SKETCHES: Record<string, Sketch> = {
  presentation: (p) => {
    p.photo(p.w * 0.54, p.h * 0.22, p.w * 0.38, p.h * 0.62);
    p.text(12, p.h * 0.5, p.w * 0.34, 4, 9);
  },
  poster: (p) => {
    p.oval(p.w * 0.58, p.h * 0.52, 30);
    p.line(p.w * 0.12, p.h * 0.78, p.w * 0.88, p.h * 0.78);
    p.text(12, p.h * 0.85, 42, 2);
  },
  story: (p) => {
    p.view(10, p.h * 0.26, 80, p.h * 0.46);
    p.text(10, p.h * 0.79, 66, 2);
    p.box(28, p.h * 0.89, 44, 10);
  },
  certificate: (p) => {
    p.box(6, 6, p.w - 12, p.h - 12);
    p.centred(p.h * 0.46, 74, 52);
    p.oval(p.w * 0.5, p.h * 0.78, 8);
    p.line(p.w * 0.47, p.h * 0.85, p.w * 0.45, p.h * 0.95);
    p.line(p.w * 0.53, p.h * 0.85, p.w * 0.55, p.h * 0.95);
  },
  'business-card': (p) => {
    p.oval(p.w - 26, 27, 12);
    p.text(12, p.h * 0.7, 62, 2, 11);
  },
  invitation: (p) => {
    p.oval(50, p.h * 0.5, 33, 45);
    p.centred(p.h * 0.45, 34, 46, 26);
    p.centred(p.h * 0.9, 40);
  },
  resume: (p) => {
    p.line(36, p.h * 0.28, 36, p.h * 0.94);
    p.oval(21, p.h * 0.36, 9);
    p.text(12, p.h * 0.5, 18, 4, 9);
    p.text(44, p.h * 0.34, 46, 4);
    p.text(44, p.h * 0.62, 46, 5);
  },
  infographic: (p) => {
    const step = (p.h * 0.72) / 4;

    for (let i = 0; i < 4; i += 1) {
      const y = p.h * 0.24 + step * i;

      p.oval(22, y, 9);
      p.text(40, y - 4, 48, 2, 8);
      if (i < 3) p.line(22, y + 11, 22, y + step - 11);
    }
  },
  whiteboard: (p) => {
    p.box(18, 40, 24, 22);
    p.box(60, 58, 24, 22);
    p.box(104, 34, 24, 22);
    p.line(43, 52, 59, 66);
    p.line(85, 66, 103, 48);
    p.text(63, 65, 16, 2, 6);
  },
  'mind-map': (p) => {
    p.oval(p.w / 2, 56, 22, 12);
    for (const [x, y] of [[24, 34], [26, 80], [134, 32], [136, 78]] as const) {
      p.line(p.w / 2 + Math.sign(x - 80) * 21, 56, x - Math.sign(x - 80) * 12, y);
      p.oval(x, y, 12, 7);
    }
  },
  menu: (p) => {
    for (const x of [12, 55]) {
      for (let i = 0; i < 6; i += 1) {
        p.line(x, p.h * 0.32 + i * 13, x + 21, p.h * 0.32 + i * 13);
        p.line(x + 27, p.h * 0.32 + i * 13, x + 33, p.h * 0.32 + i * 13);
      }
    }
  },
  postcard: (p) => {
    p.line(p.w / 2, 16, p.w / 2, 88);
    p.box(p.w - 30, 12, 18, 22);
    p.text(p.w / 2 + 10, 52, p.w / 2 - 22, 3, 11);
    p.text(12, 46, p.w / 2 - 24, 4, 9);
  },
  bookmark: (p) => {
    p.oval(50, 24, 7);
    p.oval(50, p.h * 0.55, 28, 60);
    p.centred(p.h * 0.88, 50, 34);
  },
  graph: (p) => {
    p.line(16, 34, 16, 86);
    p.line(14, 86, p.w - 12, 86);
    [22, 36, 28, 46, 38].forEach((bar, i) => p.box(26 + i * 19, 86 - bar, 11, bar));
  },
  letter: (p) => {
    p.text(12, 36, 34, 3, 6);
    p.text(12, 64, 76, 6);
    p.d += 'M58 115c4-9 8-9 7 0s8-8 10-3 5 3 12 0';
  },
  logo: (p) => {
    p.oval(50, 56, 25);
    p.line(50, 26, 50, 88);
    p.line(18, 56, 82, 56);
    p.box(33, 39, 34, 34);
  },
  'book-cover': (p) => {
    p.line(9, 0, 9, p.h);
    p.oval(54, p.h * 0.58, 26);
    p.oval(54, p.h * 0.58, 15);
    p.line(30, p.h * 0.9, 78, p.h * 0.9);
  },
  'magazine-cover': (p) => {
    p.oval(58, p.h * 0.46, 15, 19);
    p.d += `M28 ${p.h * 0.96}C30 ${p.h * 0.7} 44 ${p.h * 0.64} 58 ${p.h * 0.64}S88 ${p.h * 0.72} 90 ${p.h * 0.96}`;
    p.text(10, p.h * 0.42, 20, 4, 8);
  },
  'photo-collage': (p) => {
    p.photo(8, 26, p.w * 0.52, 66);
    p.photo(p.w * 0.62, 26, p.w * 0.31, 30);
    p.photo(p.w * 0.62, 62, p.w * 0.31, 30);
  },
  'photo-edit': (p) => p.view(8, p.h * 0.28, p.w - 16, p.h * 0.62),
  sticker: (p) => {
    p.oval(50, 58, 31);
    p.star(50, 58, 19);
  },
  'report-cover': (p) => {
    p.centred(p.h * 0.36, 56, 40);
    p.oval(50, p.h * 0.58, 13);
    p.centred(p.h * 0.82, 44, 54, 30);
  },
};

const BY_GROUP: Record<string, Sketch> = {
  presentation: SKETCHES.presentation,
  document: paragraphs,
  print: paragraphs,
  whiteboard: SKETCHES.whiteboard,
};

const SAME: Record<string, string> = {
  'presentation-4x3': 'presentation',
  'tiktok-cover': 'story',
  'phone-wallpaper': 'photo-edit',
  'desktop-wallpaper': 'photo-edit',
  'virtual-background': 'photo-edit',
  'infographic-print': 'infographic',
  flyer: 'poster',
};

/// หัวเรื่องหนาสองบรรทัดที่มุมซ้ายบน (แผ่นที่พิมพ์ชื่อจริงไว้แล้วไม่ต้องร่างซ้ำ)
const heading: Sketch = (p) => {
  const w = Math.min(p.w * 0.5, 74);

  for (const y of [13, 14.6, 23, 24.6]) p.line(12, y, 12 + (y > 20 ? w * 0.62 : w), y);
};

export function TypeArt({ type, className, untitled = false }: { type: Kind; className?: string; untitled?: boolean }) {
  const short = Math.min(type.width, type.height) / 100;
  const pen = new Pen(type.width / short, type.height / short, type.key);

  if (!untitled && type.key !== 'certificate') heading(pen);
  (SKETCHES[SAME[type.key] ?? type.key] ?? BY_GROUP[type.group] ?? post)(pen);

  return (
    <svg viewBox={`0 0 ${pen.w} ${pen.h}`} aria-hidden className={className}>
      <path d={pen.d} fill="none" stroke="var(--cv-pencil)" strokeWidth="1.25" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
