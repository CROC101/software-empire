
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/components/base/primitives';
import { Sheet } from '@/components/desk/sheet';
import { useEditor } from '@/lib/editor/store';
import { Link } from '@/lib/router';

/// ชิ้นส่วนที่แผงด้านซ้ายใช้ร่วมกัน (panels.tsx · elements-panel.tsx · media-panel.tsx)

/// ส่วนหัวของแผงอยู่กับที่ เนื้อหาเลื่อนได้
export function PanelFrame({ header, tabs, children }: { header?: ReactNode; tabs?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header && <div className="flex shrink-0 flex-col gap-2.5 px-4 pt-3">{header}</div>}
      {tabs && <div className="mt-2 shrink-0">{tabs}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-6">{children}</div>
    </div>
  );
}

export function BackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onBack} aria-label="ย้อนกลับ" className="-ml-2 inline-flex size-tap items-center justify-center rounded-lg text-ink hover:bg-surface-muted">
        <ArrowLeft aria-hidden className="size-4.5" />
      </button>
      <h2 className="text-cv-body font-semibold text-ink">{title}</h2>
    </div>
  );
}

export function usePageSize() {
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);

  return { width, height };
}

/// ช่องค้นหาบนสุดของแผง
export function PanelSearch({
  id,
  label,
  value,
  onChange,
  onSubmit,
  trailing,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  trailing?: ReactNode;
}) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
      className="relative"
    >
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className={cx(
          'min-h-10 w-full rounded-lg border border-line-strong bg-surface pl-9 text-cv-body text-ink placeholder:text-muted focus:border-ink focus:outline-none md:text-cv-caption',
          trailing ? 'pr-12' : 'pr-3',
        )}
      />
      {trailing && <div className="absolute top-1/2 right-0.5 -translate-y-1/2">{trailing}</div>}
    </form>
  );
}

export function SectionHeading({ children, onSeeAll, seeAllLabel = 'ดูทั้งหมด' }: { children: ReactNode; onSeeAll?: () => void; seeAllLabel?: string }) {
  return (
    <div className="mb-2 flex min-h-8 items-center justify-between">
      <h3 className="text-cv-caption font-semibold text-ink">{children}</h3>
      {onSeeAll && (
        <button type="button" onClick={onSeeAll} className="min-h-tap px-2 text-cv-caption text-muted hover:text-ink hover:underline">
          {seeAllLabel}
        </button>
      )}
    </div>
  );
}

interface GridItem {
  id: string;
  title: string;
  thumbnail: string | null;
  width: number;
  height: number;
}

/// แผ่นงานสองคอลัมน์ตามสัดส่วนจริง แผ่นถัดไปลงคอลัมน์ที่สั้นกว่า · href = เปิดงานนั้น ไม่มี = กดแล้วทำ onPick
export function SheetGrid<T extends GridItem>({
  items,
  label,
  note,
  onPick,
  href,
}: {
  items: T[];
  label: (item: T) => string;
  /// มี = แสดงชื่อและข้อความนี้ใต้แผ่น
  note?: (item: T) => string;
  onPick?: (item: T) => void;
  href?: (item: T) => string;
}) {
  const columns: T[][] = [[], []];
  const heights = [0, 0];

  for (const item of items) {
    const to = heights[1] < heights[0] ? 1 : 0;

    columns[to].push(item);
    heights[to] += item.height / item.width + (note ? 0.45 : 0.12);
  }

  return (
    <div className="flex items-start gap-4">
      {columns.map((column, index) => (
        <ul key={index} className="flex min-w-0 flex-1 flex-col gap-4">
          {column.map((item) => {
            const props = { 'aria-label': label(item), title: item.title, className: 'cv-pick cv-pick-sm block w-full text-left' };
            const face = (
              <>
                <Sheet eager src={item.thumbnail} width={item.width} height={item.height} />
                {note && (
                  <>
                    <span className="mt-2 block truncate text-cv-caption text-ink">{item.title}</span>
                    <span className="block truncate text-cv-micro text-muted">{note(item)}</span>
                  </>
                )}
              </>
            );

            return (
              <li key={item.id}>
                {href ? (
                  <Link href={href(item)} {...props}>
                    {face}
                  </Link>
                ) : (
                  <button type="button" onClick={() => onPick?.(item)} {...props}>
                    {face}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

/// โหลดไฟล์รายการของคลังกราฟิกในระบบครั้งเดียวต่อการเปิดหน้า
export function useLibrary<T>(key: string, loader: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey: ['library', key], queryFn: loader, staleTime: Infinity, gcTime: Infinity, enabled });
}
