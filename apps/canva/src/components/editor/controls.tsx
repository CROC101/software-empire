
import { ArrowLeft, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { FloatingPanel, useAnchoredMenu } from '@/components/base/floating';
import { cx } from '@/components/base/primitives';
import { useEditor } from '@/lib/editor/store';

/// ตัวควบคุมย่อยของแถบเครื่องมือและแผงด้านข้างในหน้าแก้ไข (แบบ Canva)

/// ปุ่มบนแถบเครื่องมือลอย — มีข้อความ หรือไอคอน (ต้องมี label เสมอ)
export function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
  wide = false,
  buttonRef,
  expanded,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  wide?: boolean;
  buttonRef?: React.Ref<HTMLButtonElement>;
  expanded?: boolean;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={wide ? undefined : label}
      title={label}
      aria-pressed={expanded === undefined ? active : undefined}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-tap shrink-0 items-center justify-center gap-1.5 rounded-lg text-cv-caption font-medium whitespace-nowrap text-ink transition-colors disabled:opacity-40',
        wide ? 'px-3' : 'min-w-10 px-2',
        active || expanded ? 'bg-primary-soft text-primary' : 'hover:bg-surface-muted',
      )}
    >
      {children}
    </button>
  );
}

export function ToolbarDivider() {
  return <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-line" />;
}

/// ปุ่มที่เปิดกล่องลอยใต้ปุ่ม (เส้นขอบ ขอบมน ความโปร่งใส ระยะห่าง ฯลฯ)
export function PopoverButton({
  label,
  trigger,
  wide = false,
  active,
  children,
  panelClassName = 'w-80',
}: {
  label: string;
  trigger: ReactNode;
  wide?: boolean;
  active?: boolean;
  children: ReactNode | ((close: () => void) => ReactNode);
  panelClassName?: string;
}) {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('start');

  return (
    <>
      <ToolbarButton label={label} wide={wide} active={active} expanded={open} buttonRef={anchorRef} onClick={() => setOpen((v) => !v)}>
        {trigger}
      </ToolbarButton>
      <FloatingPanel open={open} menuRef={menuRef} role="dialog" label={label} className={cx('rounded-xl border border-line bg-surface p-4 shadow-cv-lg', panelClassName)}>
        {typeof children === 'function' ? children(() => setOpen(false)) : children}
      </FloatingPanel>
    </>
  );
}

/// แถบเลื่อน + ช่องตัวเลข — การลากรวมเป็นหนึ่งขั้นของ undo
export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
  trackClassName,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
  /// พื้นหลังแถบแบบไล่สี (อุณหภูมิ เฉดสี)
  trackClassName?: string;
}) {
  const rangeId = useId();
  const numberId = useId();
  const clampValue = (v: number) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : 0));
  const shown = step < 1 ? Math.round(value * 100) / 100 : Math.round(value);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={rangeId} className="text-cv-caption text-ink">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={rangeId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={() => useEditor.getState().beginGesture()}
          onPointerUp={() => useEditor.getState().endGesture()}
          onChange={(event) => onChange(clampValue(Number(event.target.value)))}
          className={cx('min-w-0 flex-1 accent-accent', trackClassName)}
        />
        <label htmlFor={numberId} className="sr-only">{`ค่า${label}`}</label>
        <span className="relative">
          <input
            id={numberId}
            type="number"
            min={min}
            max={max}
            step={step}
            value={shown}
            onChange={(event) => onChange(clampValue(Number(event.target.value)))}
            className={cx(
              'min-h-tap w-16 rounded-lg border border-line-strong bg-surface text-center text-cv-caption text-ink tabular-nums focus:border-primary focus:outline-none',
              suffix && 'pr-4',
            )}
          />
          {suffix && <span aria-hidden className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-cv-caption text-muted">{suffix}</span>}
        </span>
      </div>
    </div>
  );
}

/// หัวแผงด้านข้าง: ย้อนกลับ (ถ้ามี) ชื่อ ปิด
export function PanelHeader({ title, onBack, onClose }: { title: string; onBack?: () => void; onClose: () => void }) {
  return (
    <div className={cx('flex h-(--ed-tools) shrink-0 items-center gap-1 border-b border-line pr-1.5', onBack ? 'pl-1.5' : 'pl-4')}>
      {onBack && (
        <button type="button" onClick={onBack} aria-label="ย้อนกลับ" className="inline-flex size-tap items-center justify-center rounded-lg text-ink hover:bg-surface-muted">
          <ArrowLeft aria-hidden className="size-4.5" strokeWidth={1.5} />
        </button>
      )}
      <h2 className="min-w-0 flex-1 truncate text-cv-caption font-semibold text-ink">{title}</h2>
      <button type="button" onClick={onClose} aria-label={`ปิด${title}`} className="inline-flex size-tap items-center justify-center rounded-lg text-ink hover:bg-surface-muted">
        <X aria-hidden className="size-4.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}

/// แท็บแบบขีดเส้นใต้ (ฟอนต์/สไตล์ข้อความ · จัดวาง/เลเยอร์)
export function UnderlineTabs<T extends string>({ value, onChange, tabs, label }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex shrink-0 border-b border-line px-4">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={value === tab.key}
          onClick={() => onChange(tab.key)}
          className={cx(
            '-mb-px min-h-tap flex-1 border-b-2 text-cv-caption transition-colors',
            value === tab.key ? 'border-primary font-semibold text-ink' : 'border-transparent text-body hover:text-ink',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/// เลือกหนึ่งอย่างจากไม่กี่อย่าง เป็น radio จริง ปุ่มลูกศรจึงใช้ได้
export function Segments<T extends string | number | boolean>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  const name = useId();

  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg bg-surface-muted p-0.5">
      {options.map(([key, text]) => (
        <label
          key={String(key)}
          className="relative flex min-h-9 cursor-pointer items-center justify-center rounded-md px-1.5 text-center text-cv-caption text-body transition-colors not-has-checked:hover:text-ink has-checked:bg-primary has-checked:text-on-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus pointer-coarse:min-h-11"
        >
          <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
          {text}
        </label>
      ))}
    </div>
  );
}

/// กล่องเลือกแบบการ์ดมีภาพตัวอย่าง (เอฟเฟกต์ แอนิเมชัน ฟิลเตอร์)
export function PresetTile({ label, selected, onClick, children }: { label: string; selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className="group flex w-full flex-col items-center gap-1.5 text-cv-caption text-ink">
      <span
        className={cx(
          'flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-surface-muted outline-offset-2 transition-[outline-color]',
          selected ? 'outline-2 outline-accent' : 'outline outline-transparent group-hover:outline-line-strong',
        )}
      >
        {children}
      </span>
      <span className={cx('leading-tight', selected && 'font-semibold')}>{label}</span>
    </button>
  );
}
