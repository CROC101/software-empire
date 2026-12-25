import type { CSSProperties } from 'react';
import { cx } from '../base/primitives';

/// ตราของแอป: กระดาษหนึ่งแผ่นกับเครื่องหมายตัดสี่มุม
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cx('size-6 shrink-0', className)}>
      <path d="M7 5.5h10v13H7z" fill="currentColor" />
      <path d="M7 0v3M0 5.5h4.5M17 0v3M24 5.5h-4.5M7 24v-3M0 18.5h4.5M17 24v-3M24 18.5h-4.5" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

const HUNDREDS = Array.from({ length: 32 }, (_, i) => (i + 1) * 100);

/// กรอบที่พิมพ์บนแผ่นรองตัด: ตารางช่องละ 20 px เลขทุก 100 px และเส้นมุม 45 กับ 60 องศา
export function MatPrint() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-clip text-[12px] leading-none text-mat-note tabular-nums select-none">
      <div className="cv-mat-grid">
        <svg className="absolute bottom-0 left-0 size-full overflow-hidden" preserveAspectRatio="xMinYMax slice" viewBox="0 0 1200 600">
          <path d="M0 600 600 0M0 600 346 0" stroke="var(--cv-mat-line-strong)" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      {HUNDREDS.map((n) => (
        <span key={n} className="absolute top-2 -translate-x-1/2" style={{ left: `calc(var(--frame, 28px) + ${n}px)` }}>
          {n}
        </span>
      ))}
      {HUNDREDS.slice(0, 14).map((n) => (
        <span key={n} className="absolute left-0 hidden w-(--frame,28px) -translate-y-1/2 text-center md:block" style={{ top: `calc(var(--frame, 28px) + ${n}px)` }}>
          {n}
        </span>
      ))}
    </div>
  );
}

const MAX = 13500;
const ticks = (step: number, skip: number, length: number) => {
  let d = '';

  for (let x = 0; x <= MAX; x += step) if (!skip || x % skip) d += `M${x} 0v${length}`;

  return d;
};
const TICKS = ticks(50, 100, 7) + ticks(100, 500, 11) + ticks(500, 0, 18);

/// ไม้บรรทัดเหล็ก หน่วยเป็นพิกเซลของงาน · --u คือขนาดบนจอของหนึ่งพิกเซล
///
/// value = ความกว้างของแผ่นที่กำลังวัด (แถบสีฟ้ากับตัวเลขที่ปลาย)
export function SteelRuler({ value, className, style }: { value: number; className?: string; style?: CSSProperties }) {
  return (
    <div aria-hidden className={cx('cv-row-ruler pointer-events-none relative select-none', className)} style={style}>
      <div className="absolute inset-0">
        <div className="cv-steel absolute inset-y-0 right-0 -left-9 rounded-l-[3px] shadow-[-6px_9px_14px_-4px_rgb(0_0_0/0.55)]">
          <span className="absolute top-1/2 left-2.5 size-3 -translate-y-1/2 rounded-full bg-mat shadow-[inset_-1px_1px_1px_rgb(0_0_0/0.8),0_0_0_1px_rgb(0_0_0/0.18)]" />
        </div>
        <svg className="absolute top-0 left-0 h-5" style={{ width: `calc(var(--u) * ${MAX})` }} viewBox={`0 0 ${MAX} 20`} preserveAspectRatio="none">
          <path d={TICKS} stroke="var(--em-ink-900)" vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
        </svg>
        {Array.from({ length: MAX / 500 }, (_, i) => (
          <span key={i} className="absolute top-[16px] text-[12px] leading-none font-medium text-(--em-ink-900) tabular-nums" style={{ left: `calc(var(--u) * ${i * 500} + 4px)` }}>
            {i * 500}
          </span>
        ))}
        <span className="cv-reading-bar absolute top-0 left-0 h-[3px] origin-left bg-(--em-blue-600)" style={{ width: 'calc(var(--u) * 1000)', transform: `scaleX(${value / 1000})` }} />
        <span className="cv-reading-end absolute top-0 left-0 flex" style={{ transform: `translateX(calc(var(--u) * ${value}))` }}>
          <span className="h-12.5 w-px bg-(--em-blue-600)" />
          <span className="mt-7.5 h-5 bg-(--em-blue-600) px-1.5 text-[12px] leading-5 font-medium whitespace-nowrap text-(--em-ink-0) tabular-nums">{value} พิกเซล</span>
        </span>
      </div>
    </div>
  );
}

/// คัตเตอร์ใบมีดหักบ่า ด้ามเหล็ก แสงมาจากขวาบน
export function Knife({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 34" aria-hidden className={cx('pointer-events-none overflow-visible', className)}>
      <defs>
        <linearGradient id="cv-knife-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--em-ink-0)" />
          <stop offset="0.16" stopColor="var(--em-ink-200)" />
          <stop offset="0.55" stopColor="var(--em-ink-400)" />
          <stop offset="0.86" stopColor="var(--em-ink-600)" />
          <stop offset="1" stopColor="var(--em-ink-800)" />
        </linearGradient>
        <linearGradient id="cv-knife-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--em-ink-100)" />
          <stop offset="0.5" stopColor="var(--em-ink-300)" />
          <stop offset="0.52" stopColor="var(--em-ink-0)" />
          <stop offset="1" stopColor="var(--em-ink-400)" />
        </linearGradient>
      </defs>
      <path d="M-6 40C40 30 220 34 288 42" stroke="rgb(0 0 0 / 0.5)" strokeWidth="9" strokeLinecap="round" style={{ filter: 'blur(5px)' }} fill="none" />
      {/* ใบมีดกับรอยบากสำหรับหัก */}
      <path d="M2 27 22 9h44v18z" fill="url(#cv-knife-blade)" />
      <path d="M2 27h64" stroke="var(--em-ink-0)" strokeWidth="1.2" />
      <path d="M33 9 21 27M48 9 36 27M63 9 51 27" stroke="var(--em-ink-600)" strokeWidth="0.8" />
      {/* ปลอกปลาย */}
      <path d="M58 7h26v22H54z" fill="url(#cv-knife-body)" />
      <path d="M58 7h26v22H54z" fill="rgb(0 0 0 / 0.16)" />
      {/* ด้าม */}
      <path d="M82 4h196c10 0 16 5 16 13s-6 13-16 13H82z" fill="url(#cv-knife-body)" />
      <path d="M92 13.5h150v7H92z" fill="var(--em-ink-900)" />
      <path d="M92 20.5h150" stroke="rgb(255 255 255 / 0.4)" strokeWidth="0.8" />
      {/* ปุ่มเลื่อนใบมีด */}
      <rect x="112" y="8" width="38" height="18" rx="3" fill="var(--em-ink-800)" />
      <path d="M118 10v14M123 10v14M128 10v14M133 10v14M138 10v14M143 10v14" stroke="var(--em-ink-500)" strokeWidth="1.4" />
      <path d="M113 9h36" stroke="rgb(255 255 255 / 0.35)" strokeWidth="1" />
      <circle cx="280" cy="17" r="4.6" fill="var(--em-ink-900)" />
      <path d="M277 13.6a4.6 4.6 0 0 1 6.4 1" stroke="rgb(255 255 255 / 0.5)" strokeWidth="0.8" fill="none" />
      <path d="M160 25.5h70M168 27h40" stroke="rgb(0 0 0 / 0.14)" strokeWidth="0.6" />
    </svg>
  );
}
