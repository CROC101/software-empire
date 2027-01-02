import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  type ReactNode,
  type CSSProperties,
  type ButtonHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronRight, X } from 'lucide-react'

export function PrivateMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12.6c2.6-1.4 6.1-2 10-2s7.5.6 10 2M5 11.5l1.6-6.1a2.1 2.1 0 012.1-1.6h6.6c1 0 1.8.6 2.1 1.6l1.6 6.1M9.6 17a3.3 3.3 0 014.8 0" />
      <circle cx="6.3" cy="17.6" r="3.3" />
      <circle cx="17.7" cy="17.6" r="3.3" />
    </svg>
  )
}
export function Icon({
  label,
  children,
  className = '',
  ...rest
}: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={'icon ' + className} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}
export function Option({
  children,
  icon,
  tip,
  action,
  checked,
  danger = false,
}: {
  children: ReactNode
  icon?: ReactNode
  tip?: ReactNode
  action: () => void
  checked?: boolean
  danger?: boolean
}) {
  return (
    <button className={'option' + (danger ? ' danger' : '')} onClick={action}>
      {icon}
      <span>{children}</span>
      {tip && <small>{tip}</small>}
      {checked && <Check className="check" size={16} />}
    </button>
  )
}

type PopProps = {
  children: (close: () => void) => ReactNode
  button: ReactNode
  label: string
  className?: string
  align?: 'left' | 'right'
  up?: boolean
  width?: number
  placement?: 'side' | 'field'
  menuClass?: string
}
export function Pop({
  button,
  children,
  label,
  className = '',
  align = 'left',
  up = false,
  width = 220,
  placement,
  menuClass = '',
}: PopProps) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' })
  function close() {
    setOpen(false)
  }
  useLayoutEffect(() => {
    if (!open) return
    const el = anchor.current!,
      box = menu.current!
    function fit() {
      const rect = (placement === 'field' ? el.closest('.field') || el : el).getBoundingClientRect()
      const side = placement === 'side' && rect.right + width + 16 < innerWidth
      const h = box.scrollHeight + 2
      if (side) {
        setPos({
          width,
          left: rect.right + 5,
          top: Math.max(8, Math.min(innerHeight - h - 8, rect.top - 10)),
          maxHeight: innerHeight - 16,
        })
        return
      }
      const below = innerHeight - rect.bottom - 12,
        above = rect.top - 12
      const topSide =
        placement === 'field'
          ? up
            ? above > 180
            : below < 210 && above > below
          : up
            ? above >= h || above > below
            : below < h && above > below
      const w = Math.min(placement === 'field' ? rect.width : width, innerWidth - 16)
      const left = Math.min(
        Math.max(8, align === 'right' ? rect.right - w : rect.left),
        innerWidth - w - 8,
      )
      setPos({
        width: w,
        left,
        top: topSide ? 'auto' : rect.bottom + 5,
        bottom: topSide ? innerHeight - rect.top + 5 : 'auto',
        maxHeight: Math.min(
          placement === 'field' ? 378 : innerHeight - 16,
          Math.max(90, topSide ? above : below),
        ),
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    function blur(e: Event) {
      const t = e.target as Node
      if (!el.contains(t) && !box.contains(t)) close()
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
        el.focus()
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const buttons = Array.from(box.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
        if (!buttons.length) return
        e.preventDefault()
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
        buttons[
          (i + (e.key === 'ArrowDown' ? 1 : i === -1 ? 0 : -1) + buttons.length) % buttons.length
        ].focus()
      }
    }
    document.addEventListener('pointerdown', blur, true)
    document.addEventListener('keydown', key, true)
    window.addEventListener('resize', fit)
    document.addEventListener('scroll', fit, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', blur, true)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('resize', fit)
      document.removeEventListener('scroll', fit, true)
    }
  }, [open, width, align, up, placement])
  return (
    <>
      <button
        type="button"
        ref={anchor}
        className={className}
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {button}
      </button>
      {open &&
        createPortal(
          <div className={'popover ' + menuClass} ref={menu} style={pos} aria-label={label}>
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  )
}

export function Dialog({
  title,
  close,
  children,
  className = '',
  en,
}: {
  title: string
  close: () => void
  children: ReactNode
  className?: string
  en: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    ;(el.querySelector('[data-focus]') as HTMLElement | null)?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'dialog ' + className}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBox">
        <header>
          <h2>{title}</h2>
          <Icon label={en ? 'Close' : 'ปิด'} onClick={close}>
            <X />
          </Icon>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Group({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="group">
      <div className="groupTitle">
        <button className="groupName" aria-expanded={open} onClick={() => setOpen(!open)}>
          {title}
          <ChevronRight size={12} />
        </button>
        {action}
      </div>
      {open && children}
    </div>
  )
}
