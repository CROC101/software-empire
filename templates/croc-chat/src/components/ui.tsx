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

export function Spark({ size = 38 }: { size?: number }) {
  return <img width={size} height={size} src={(process.env.TEMPLATE_BASE || '') + '/mark.svg'} alt="" className="spark" />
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
}
export function Pop({
  button,
  children,
  label,
  className = '',
  align = 'left',
  up = false,
  width = 220,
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
      const rect = el.getBoundingClientRect(),
        h = box.offsetHeight
      const below = innerHeight - rect.bottom - 12,
        above = rect.top - 12
      const topSide = up ? above >= h || above > below : below < h && above > below
      const w = Math.min(width, innerWidth - 16)
      const left = Math.min(
        Math.max(8, align === 'right' ? rect.right - w : rect.left),
        innerWidth - w - 8,
      )
      setPos({
        width: w,
        left,
        top: topSide ? 'auto' : rect.bottom + 5,
        bottom: topSide ? innerHeight - rect.top + 5 : 'auto',
        maxHeight: Math.max(90, topSide ? above : below),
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
  }, [open, width, align, up])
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
          <div className="popover" ref={menu} style={pos} aria-label={label}>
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
export function Group({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="group">
      <button className="groupName" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <ChevronRight size={12} />
      </button>
      {open && children}
    </div>
  )
}
