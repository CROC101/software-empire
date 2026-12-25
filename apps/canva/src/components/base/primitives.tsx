
import { CircleAlert, LoaderCircle, X } from 'lucide-react';
import { FloatingPanel, useAnchoredMenu } from './floating';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';

/// ชิ้นส่วนหน้าจอพื้นฐานของ Empire Canvas ใช้ token ล้วน (styles.css)

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-inverse hover:bg-primary-hover active:bg-primary-active',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-muted',
  ghost: 'text-ink hover:bg-primary-soft active:bg-primary-soft-hover',
  danger: 'bg-danger text-on-inverse hover:opacity-90',
};

export function Button({
  variant = 'secondary',
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cx(
        'inline-flex min-h-tap items-center justify-center gap-2 rounded-lg px-4 py-1.5 text-cv-caption font-medium transition-[background-color,color,transform] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
    >
      {loading && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/// ปุ่มไอคอนต้องมี label เสมอ (เป็นทั้ง aria-label และ tooltip)
export function IconButton({
  label,
  active = false,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={rest['aria-pressed']}
      {...rest}
      className={cx(
        'inline-flex size-tap shrink-0 items-center justify-center rounded-lg text-ink transition-[background-color,color,transform] hover:bg-primary-soft active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40',
        active && 'bg-primary-soft text-primary',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function FormField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-cv-caption font-medium text-ink">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-cv-caption text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-cv-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'min-h-tap w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-cv-body text-ink transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none';

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();

  return (
    <div className={cx('flex justify-between gap-4 py-2', description ? 'items-start' : 'items-center')}>
      <div>
        <label htmlFor={id} className="text-cv-caption text-ink">
          {label}
        </label>
        {description && <p className="text-cv-caption text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
          checked ? 'bg-primary' : 'bg-line-strong',
        )}
      >
        <span
          className={cx(
            'inline-block size-4 rounded-full bg-surface transition-transform',
            checked ? 'translate-x-5' : 'translate-x-1',
          )}
        />
      </button>
    </div>
  );
}

export function Spinner({ label = 'กำลังโหลด…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-cv-caption text-muted">
      <LoaderCircle aria-hidden className="size-4.5 animate-spin" />
      {label}
    </div>
  );
}

/// ยังไม่มีของ: แผ่นเปล่าสองแผ่นกับรอยตัด แล้วบอกทางไปต่อหนึ่งทาง
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
      <svg aria-hidden viewBox="0 0 120 84" className="mb-3 h-21 w-30 text-tone-4" fill="none" stroke="currentColor">
        <rect x="44" y="14" width="46" height="58" rx="1" transform="rotate(9 67 43)" className="fill-surface-muted" />
        <rect x="32" y="16" width="46" height="58" rx="1" className="fill-surface" />
        <path d="M22 16h7M32 6v7M88 16h-7M78 6v7M22 74h7M32 84v-7M88 74h-7M78 84v-7" className="stroke-ink" />
      </svg>
      <p className="text-cv-body font-semibold text-ink">{title}</p>
      {description && <p className="max-w-md text-cv-caption text-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-1 px-6 py-10 text-center">
      <CircleAlert aria-hidden className="mb-2 size-4.5 text-danger" />
      <p className="text-cv-body font-semibold text-ink">โหลดข้อมูลไม่สำเร็จ</p>
      <p className="max-w-md text-cv-caption text-body">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-3">
          ลองอีกครั้ง
        </Button>
      )}
    </div>
  );
}

/// ป๊อปอัปบน <dialog> ของเบราว์เซอร์ — ได้ focus trap, Esc และ backdrop มาฟรี
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  bare = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
  /// ไม่มีแถบหัว — เนื้อหาจัดหัวข้อเอง (หน้าต่างสร้างดีไซน์แบบ Canva) · ปุ่มปิดลอยมุมขวาบน
  bare?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      aria-labelledby={bare ? undefined : titleId}
      aria-label={bare ? title : undefined}
      className={cx(
        'cv-dialog m-auto w-11/12 overflow-visible rounded-xl bg-surface p-0 text-body shadow-cv-lg',
        size === 'md' && 'max-w-lg',
        size === 'lg' && 'max-w-3xl',
        size === 'xl' && 'max-w-6xl',
      )}
    >
      {open &&
        (bare ? (
          <div className="relative flex max-h-dialog flex-col overflow-hidden rounded-xl">
            <IconButton label="ปิด" onClick={onClose} className="absolute top-3 right-3 z-10 rounded-full">
              <X aria-hidden className="size-4.5" />
            </IconButton>
            {children}
          </div>
        ) : (
          <div className="flex max-h-dialog flex-col overflow-hidden rounded-xl">
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
              <h2 id={titleId} className="text-cv-h3 font-semibold text-ink">
                {title}
              </h2>
              <IconButton label="ปิด" onClick={onClose}>
                <X aria-hidden className="size-4.5" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
          </div>
        ))}
    </dialog>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────

interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'error';
}

const ToastContext = createContext<((message: string, tone?: ToastItem['tone']) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.random();

    setItems((current) => [...current.slice(-2), { id, message, tone }]);
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="cv-toasts pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((item) => (
          <div
            key={item.id}
            role={item.tone === 'error' ? 'alert' : 'status'}
            className={cx(
              'cv-fade-in pointer-events-auto max-w-md rounded-lg px-4 py-2.5 text-cv-caption shadow-cv-lg',
              item.tone === 'error' ? 'bg-danger text-on-inverse' : 'bg-inverse text-on-inverse',
            )}
          >
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const push = useContext(ToastContext);

  if (!push) throw new Error('useToast ต้องอยู่ใต้ <ToastProvider>');

  return push;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'เกิดข้อผิดพลาดที่ไม่คาดคิด';
}

// ── เมนูแบบป๊อปโอเวอร์ ─────────────────────────────────────────────────

export interface MenuItem {
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

/// ปุ่มเปิดเมนู + รายการ · ปิดเมื่อคลิกข้างนอกหรือกด Esc (ฟัง keydown ที่ document
/// เพราะ focus อาจไม่อยู่ในเมนู — บทเรียนจากเทสต์ที่ผ่านบ้างตกบ้างของ nexus)
export function Menu({
  label,
  trigger,
  items,
  align = 'right',
  triggerClassName,
}: {
  label: string;
  trigger: ReactNode;
  items: MenuItem[];
  align?: 'left' | 'right';
  triggerClassName?: string;
}) {
  // เมนูวาดที่ <body> ด้วยตำแหน่ง fixed — ไม่โดนแผ่นเนื้อหาตัดขอบหรือแถบรองทับ
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu(align === 'right' ? 'end' : 'start');

  return (
    <div className="relative">
      <button
        ref={anchorRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((v) => !v);
        }}
        className={cx(
          'inline-flex size-tap items-center justify-center rounded-lg bg-surface text-ink hover:bg-surface-muted',
          triggerClassName,
        )}
      >
        {trigger}
      </button>
      <FloatingPanel open={open} menuRef={menuRef} label={label} className="min-w-52 rounded-xl border border-line bg-surface p-1 shadow-cv-lg">
        <ul role="none">
          {items.map((item) => (
            <li key={item.label} role="none">
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                  item.onSelect();
                }}
                className={cx(
                  'flex min-h-tap w-full items-center gap-3 rounded-lg px-3 text-left text-cv-caption hover:bg-surface-muted disabled:opacity-40',
                  item.danger ? 'text-danger' : 'text-ink',
                )}
              >
                {item.icon}
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </FloatingPanel>
    </div>
  );
}

// ── โครงระหว่างรอข้อมูล ───────────────────────────────────────────────

/// ชิ้นโครงสีจางที่กระพริบเบา ๆ ระหว่างรอข้อมูล
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cx('block animate-pulse rounded-sm bg-primary-soft motion-reduce:animate-none', className)} />;
}

/// แถวแผ่นงานโครง: ความกว้างต่างกันเหมือนของจริงที่กำลังจะมา
export function CardGridSkeleton({ count = 10 }: { count?: number }) {
  const widths = ['w-64', 'w-28', 'w-36', 'w-52', 'w-32'];

  return (
    <div role="status" aria-label="กำลังโหลด" className="flex flex-wrap gap-x-5 gap-y-8 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cx('max-w-full', widths[i % widths.length])}>
          <Bone className="h-36 w-full" />
          <Bone className="mt-3 h-3.5 w-3/4" />
        </div>
      ))}
    </div>
  );
}

/// ระหว่างตรวจตัวตน: แถบบนกับแผ่นรองตัดเปล่า ตำแหน่งเดียวกับหน้าที่กำลังจะมา
export function ShellSkeleton() {
  return (
    <div role="status" aria-label="กำลังตรวจสอบตัวตน" className="min-h-dvh bg-canvas">
      <div className="flex h-14 items-center gap-6 px-4 md:px-6">
        <Bone className="h-5 w-32" />
        <Bone className="ml-auto size-8" />
        <Bone className="size-8 rounded-full" />
      </div>
      <div className="cv-mat h-120 md:mx-4 md:rounded-xl" />
      <span className="sr-only">กำลังตรวจสอบตัวตน…</span>
    </div>
  );
}
