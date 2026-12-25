import { useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { loadEditor, pickUp, useTravel, type HeldSheet } from '@/lib/handoff';
import { Link } from '@/lib/router';
import { cx } from '../base/primitives';

/// กระดาษหนึ่งแผ่นตามสัดส่วนจริง ใส่ภาพงานหรือวางอะไรไว้บนกระดาษเปล่าก็ได้ · เครื่องหมายตัดขึ้นเมื่อถูกหยิบ
export function Sheet({ src, width, height, eager, className, children }: HeldSheet & { eager?: boolean; className?: string; children?: ReactNode }) {
  return (
    <span className={cx('cv-paper cv-lift block', className)} style={{ aspectRatio: `${width} / ${height}` }}>
      {src ? (
        <img src={src} alt="" width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className="absolute inset-0 size-full rounded-[inherit] object-cover" />
      ) : (
        children
      )}
      <span aria-hidden className="cv-crop" />
    </span>
  );
}

/// ลิงก์ที่หยิบแผ่นนี้ไปเปิดในตัวแก้ไข (คลิกแบบเปิดแท็บใหม่ยังทำงานตามเบราว์เซอร์)
export function SheetLink({
  href,
  sheet,
  className,
  children,
  label,
}: {
  href: string;
  sheet: HeldSheet;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  const travel = useTravel();

  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    pickUp(event.currentTarget, sheet);
    travel(href);
  };

  return (
    <Link href={href} aria-label={label} onClick={open} onPointerEnter={() => void loadEditor()} onFocus={() => void loadEditor()} className={cx('cv-pick', className)}>
      {children}
    </Link>
  );
}

/// กำแพงแผ่นงาน: ทุกแถวสูงเท่ากัน ความกว้างเป็นไปตามสัดส่วนจริงของแต่ละแผ่น
///
/// rows = โชว์ไม่เกินกี่แถว แผ่นที่ล้นแถวซ่อนไว้และบอกผ่าน onCut (จำนวนแผ่นต่อแถวรู้ได้ตอนวางจริงเท่านั้น)
export function SheetWall({ label, children, className, rows, onCut }: { label?: string; children: ReactNode; className?: string; rows?: number; onCut?: (cut: boolean) => void }) {
  const list = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const el = list.current;

    if (!el) return;

    const fit = () => {
      const items = Array.from(el.children) as HTMLElement[];

      for (const item of items) item.hidden = false;

      const tops = items.map((item) => item.offsetTop);
      const limit = rows === undefined ? undefined : [...new Set(tops)][rows];

      if (limit !== undefined) items.forEach((item, i) => (item.hidden = (tops[i] ?? 0) >= limit));

      onCut?.(limit !== undefined);
    };
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;

      width = el.clientWidth;
      fit();
    });

    fit();
    observer.observe(el);

    return () => observer.disconnect();
  }, [rows, children, onCut]);

  return (
    <ul ref={list} aria-label={label} className={cx('cv-wall', className)}>
      {children}
    </ul>
  );
}

/// แผ่นแคบมาก (สตอรี่ ที่คั่นหนังสือ) ยังได้ช่องกว้างพอให้อ่านชื่อ
const MIN_ROOM = 0.72;

export function WallItem({ width, height, className, children, id }: { width: number; height: number; className?: string; children: ReactNode; id?: string }) {
  const ratio = width / height;
  const room = Math.max(ratio, MIN_ROOM);

  return (
    <li data-sheet={id} className={cx('group relative', className)} style={{ '--w': width, '--room': room.toFixed(3), '--fill': (ratio / room).toFixed(3) } as CSSProperties}>
      {children}
    </li>
  );
}
