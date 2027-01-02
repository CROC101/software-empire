'use client'

import { useLayoutEffect, useRef, useState, type PointerEvent as DrawEvent } from 'react'
import { Check, Download, Eraser, Paperclip, Pencil, Redo2, Trash2, Undo2 } from 'lucide-react'
import { Dialog, Icon } from './ui'
import type { Controller } from './useWorkspace'
import './studio.css'

type Context = CanvasRenderingContext2D
type Point = { x: number; y: number }
type Stroke = { color: string; size: number; points: Point[] }
type Step = Stroke | 'clear'
const penColors = ['#191a22', '#4876ed', '#118767', '#f1a624', '#d73f52', '#8856d6']

function gradient(ctx: Context, from: number, to: number, ...colors: string[]) {
  const fill = ctx.createLinearGradient(0, from, 0, to)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function disk(ctx: Context, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fill()
}

function sunset(ctx: Context) {
  ctx.fillStyle = gradient(ctx, 0, 825, '#373267', '#9460a2', '#e88483', '#ffbf77')
  ctx.fillRect(0, 0, 1080, 825)
  disk(ctx, 652, 695, 222, gradient(ctx, 470, 850, '#fff7be', '#ffd481'))
  ctx.fillStyle = gradient(ctx, 825, 1350, '#e2786b', '#753a74', '#1a2045')
  ctx.fillRect(0, 825, 1080, 525)
  for (let i = 0; i < 85; i++) {
    const y = i * 6.2 + 825
    const light = 1 - i / 85
    ctx.fillStyle = 'rgba(255,218,146,' + light * 0.83 + ')'
    const span = (0.72 + Math.sin(i * 177) * 0.28) * (375 - 2.7 * i)
    ctx.fillRect(652 + Math.sin(i * 8) * 44 - span / 2, y, span, 3.3)
    ctx.fillStyle = '#33235137'
    ctx.fillRect(190 + Math.sin(i * 5) * 192, y + 2, 90 + 74 * Math.cos(3.6 * i), 2)
  }
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#9b4471', '#5a3366', '#291e48'][i]
    ctx.beginPath()
    ctx.moveTo(-4, 648 + 221 * i)
    ctx.bezierCurveTo(156, 617 + 165 * i, 286 + i * 70, 857 + i * 151, 507 + 120 * i, 839 + 159 * i)
    ctx.lineTo(-4, 843 + 174 * i)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(1084, 726 + 202 * i)
    ctx.quadraticCurveTo(968, 792 + 209 * i, 806 - 27 * i, 826 + 194 * i)
    ctx.lineTo(1084, 839 + i * 205)
    ctx.fill()
  }
  ctx.fillStyle = '#181934'
  ctx.beginPath()
  ctx.moveTo(0, 1175)
  ctx.bezierCurveTo(538, 1460, 815, 1090, 1080, 1148)
  ctx.lineTo(1080, 1350)
  ctx.lineTo(0, 1350)
  ctx.fill()
}

function orbit(ctx: Context) {
  ctx.fillStyle = gradient(ctx, 0, 1350, '#071026', '#10204d', '#202687', '#060d22')
  ctx.fillRect(0, 0, 1080, 1350)
  for (let i = 0; i < 160; i++)
    disk(ctx, (i * 719) % 1080, 342 + ((i * i * 147) % 1021), i % 4 === 0 ? 2 : 1, '#c3ebff96')
  ctx.save()
  ctx.translate(543, 837)
  ctx.rotate(-0.46)
  const surface = ctx.createRadialGradient(-188, -211, 8, -67, -64, 478)
  ;['#f3fcf0', '#8ce1e8', '#4384ea', '#2624a7', '#060827'].forEach((color, i) =>
    surface.addColorStop(i * 0.25, color),
  )
  disk(ctx, 0, 0, 362, surface)
  for (let i = 0; i < 20; i++) {
    ctx.beginPath()
    ctx.ellipse(0, 0, 443 + i * 15, 118 + i * 5, 0, -Math.PI / 2, (3 * Math.PI) / 2)
    ctx.strokeStyle = i % 6 ? '#78d2feab' : '#ddf6ff'
    ctx.lineWidth = i % 6 ? 1.5 : 5
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 362, Math.PI, 2 * Math.PI)
  ctx.fillStyle = surface
  ctx.fill()
  disk(ctx, 456, 26, 42, gradient(ctx, -15, 65, '#f2f8ea', '#53cdf4', '#1229c9'))
  ctx.restore()
}

function bloom(ctx: Context) {
  ctx.fillStyle = '#f7ead3'
  ctx.fillRect(0, 0, 1080, 1350)
  ctx.save()
  ctx.translate(540, 832)
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12)
    ctx.fillStyle = gradient(ctx, -468, -78, '#ff753a', '#ed3a21', '#7e143f')
    ctx.beginPath()
    ctx.ellipse(0, -267, 59, 216, -0.18, 0, 2 * Math.PI)
    ctx.fill()
  }
  disk(ctx, 0, 0, 97, '#310f2c')
  disk(ctx, -6, -5, 60, gradient(ctx, -65, 55, '#fb5c29', '#faaf31'))
  ctx.restore()
}

const styles = [
  { th: 'แสงสุดท้าย', en: 'Afterglow', color: '#ffc182', ink: '#fff9e6', paint: sunset },
  { th: 'วงโคจร', en: 'Orbit', color: '#699efe', ink: '#dcf7ff', paint: orbit },
  { th: 'ผลิบาน', en: 'Bloom', color: '#ff5934', ink: '#350f2c', paint: bloom },
]

function posterText(ctx: Context, title: string, subtitle: string, color: string) {
  ctx.fillStyle = color
  const line = (text: string, y: number, size: number, weight: number) => {
    const font = (px: number) => weight + ' ' + px + 'px "Segoe UI",Arial,Thai,sans-serif'
    ctx.font = font(size)
    ctx.font = font(Math.min(size, (size * 928) / Math.max(1, ctx.measureText(text).width)))
    ctx.fillText(text, 76, y, 928)
  }
  line(title, 201, 132, 700)
  line(subtitle, 282, 39, 500)
}

function segment(ctx: Context, stroke: Stroke, from: Point, to: Point) {
  ctx.strokeStyle = stroke.color
  ctx.lineWidth = stroke.size
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
}

function redraw(ctx: Context, history: Step[]) {
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  for (const stroke of history.slice(history.lastIndexOf('clear') + 1)) {
    if (stroke === 'clear') continue
    const [first] = stroke.points
    disk(ctx, first.x, first.y, stroke.size / 2, stroke.color)
    for (let i = 1; i < stroke.points.length; i++)
      segment(ctx, stroke, stroke.points[i - 1], stroke.points[i])
  }
}

type Pointer = DrawEvent<HTMLCanvasElement>
function point(e: Pointer) {
  const el = e.currentTarget,
    rect = el.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) * el.width) / rect.width,
    y: ((e.clientY - rect.top) * el.height) / rect.height,
  }
}

export function Studio({ w }: { w: Controller }) {
  const { en, tr } = w
  const isPoster = w.modal === 'poster'
  const canvas = useRef<HTMLCanvasElement>(null)
  const pen = useRef<{ id: number; stroke: Stroke } | null>(null)
  const [color, setColor] = useState(penColors[0])
  const [size, setSize] = useState(9)
  const [erase, setErase] = useState(false)
  const [steps, setSteps] = useState<Step[]>([])
  const [position, setPosition] = useState(0)
  const [index, setIndex] = useState(0)
  const [heading, setHeading] = useState(w.draft.trim().slice(0, 48) || tr('ปลายฤดูร้อน', 'Late summer'))
  const [caption, setCaption] = useState(tr('บันทึกการเดินทาง', 'A travel journal'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = isPoster ? tr('สร้างภาพโปสเตอร์', 'Create a poster') : tr('วาดภาพ', 'Sketch')
  const hasInk = position > 0 && steps[position - 1] !== 'clear'
  const full = w.files.length >= 5
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    if (isPoster) {
      styles[index].paint(ctx)
      posterText(ctx, heading, caption, styles[index].ink)
    } else redraw(ctx, steps.slice(0, position))
  }, [isPoster, index, heading, caption, steps, position])
  function add(step: Step) {
    setSteps([...steps.slice(0, position), step])
    setPosition(position + 1)
  }
  function seek(delta: number) {
    if (!pen.current) setPosition((i) => Math.min(steps.length, Math.max(0, i + delta)))
  }
  function start(e: Pointer) {
    if (isPoster || pen.current || e.button !== 0 || busy) return
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const initial = point(e)
    const stroke = { color: erase ? '#ffffff' : color, size: erase ? size * 3 : size, points: [initial] }
    pen.current = { id: e.pointerId, stroke }
    disk(ctx, initial.x, initial.y, stroke.size / 2, stroke.color)
  }
  function move(e: Pointer) {
    if (pen.current?.id !== e.pointerId) return
    const ctx = e.currentTarget.getContext('2d')
    if (!ctx) return
    const { stroke } = pen.current
    const next = point(e)
    segment(ctx, stroke, stroke.points[stroke.points.length - 1], next)
    stroke.points.push(next)
  }
  function finish(e: Pointer) {
    if (pen.current?.id !== e.pointerId) return
    add(pen.current.stroke)
    pen.current = null
  }
  function output(attach: boolean) {
    const el = canvas.current
    if (!el || busy || (attach && full)) return
    setBusy(true)
    setError('')
    el.toBlob(async (blob) => {
      if (!el.isConnected) return
      try {
        if (!blob) throw new Error()
        const name = isPoster ? 'poster.png' : 'sketch.png'
        if (attach) {
          if (blob.size > 4000000) {
            setError(
              tr(
                'ภาพมีขนาดเกิน 4 MB กรุณาดาวน์โหลดแทน',
                'This image exceeds 4 MB. Please download it instead.',
              ),
            )
            return
          }
          if (w.view !== 'home') w.go('home')
          await w.addFiles([new File([blob], name, { type: 'image/png' })])
          if (el.isConnected) w.open(null)
        } else {
          const link = document.createElement('a')
          link.download = name
          link.href = URL.createObjectURL(blob)
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 1000)
        }
      } catch {
        setError(tr('บันทึกภาพไม่ได้ ลองใหม่อีกครั้ง', 'Could not save the image. Try again.'))
      } finally {
        setBusy(false)
      }
    }, 'image/png')
  }
  return (
    <Dialog
      className={'studioDialog ' + (isPoster ? 'studioPoster' : 'studioSketch')}
      en={en}
      title={title}
      close={() => w.open(null)}
    >
      <div
        className="studioContent"
        onKeyDown={(e) => {
          if (isPoster || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return
          e.preventDefault()
          seek(e.shiftKey ? 1 : -1)
        }}
      >
        {isPoster ? (
          <div className="studioOptions">
            <label>
              {tr('ข้อความหลัก', 'Title')}
              <input maxLength={48} value={heading} onChange={(e) => setHeading(e.target.value)} />
            </label>
            <label>
              {tr('ข้อความรอง', 'Subtitle')}
              <input maxLength={72} value={caption} onChange={(e) => setCaption(e.target.value)} />
            </label>
            <div className="studioChoices" role="group" aria-label={tr('สไตล์', 'Style')}>
              {styles.map((s, i) => (
                <button key={s.en} aria-pressed={i === index} onClick={() => setIndex(i)}>
                  <i style={{ background: s.color }} />
                  {en ? s.en : s.th}
                  {i === index && <Check />}
                </button>
              ))}
            </div>
            <p className="faint">
              {tr(
                'เลือกแบบและแก้ข้อความได้ในเครื่อง ภาพนี้สร้างจากแม่แบบโดยไม่ใช้ AI',
                'Edit the text and choose a local preset. This preview uses no AI.',
              )}
            </p>
          </div>
        ) : (
          <div className="studioBrush">
            <div className="studioRow">
              <Icon label={tr('ปากกา', 'Pen')} aria-pressed={!erase} onClick={() => setErase(false)}>
                <Pencil />
              </Icon>
              <Icon label={tr('ยางลบ', 'Eraser')} aria-pressed={erase} onClick={() => setErase(true)}>
                <Eraser />
              </Icon>
              <input
                aria-label={tr('ขนาดเส้น', 'Brush size')}
                type="range"
                min="2"
                max="40"
                value={size}
                onChange={(e) => setSize(+e.target.value)}
              />
            </div>
            <div className="studioRow">
              {penColors.map((c, i) => {
                const name = tr(
                  ['ดำ', 'น้ำเงิน', 'เขียว', 'ส้ม', 'แดง', 'ม่วง'][i],
                  ['Black', 'Blue', 'Green', 'Orange', 'Red', 'Purple'][i],
                )
                return (
                  <button
                    className="studioColor"
                    key={c}
                    aria-label={name}
                    title={name}
                    aria-pressed={!erase && c === color}
                    onClick={() => {
                      setColor(c)
                      setErase(false)
                    }}
                  >
                    <i style={{ background: c }} />
                  </button>
                )
              })}
            </div>
            <div className="studioRow">
              <Icon label={tr('เลิกทำ', 'Undo')} disabled={!position} onClick={() => seek(-1)}>
                <Undo2 />
              </Icon>
              <Icon
                label={tr('ทำซ้ำ', 'Redo')}
                disabled={position >= steps.length}
                onClick={() => seek(1)}
              >
                <Redo2 />
              </Icon>
              <Icon label={tr('ล้างภาพ', 'Clear')} disabled={!hasInk} onClick={() => add('clear')}>
                <Trash2 />
              </Icon>
            </div>
          </div>
        )}
        <canvas
          className="studioCanvas"
          ref={canvas}
          tabIndex={isPoster ? -1 : 0}
          aria-label={isPoster ? heading || title : title}
          width={isPoster ? 1080 : 1440}
          height={isPoster ? 1350 : 900}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
      </div>
      {(full || error) && (
        <p className="faint" role="status">
          {error ||
            tr(
              'แนบครบ 5 ไฟล์แล้ว กรุณานำไฟล์ออกก่อนแนบภาพ',
              'Remove a file before attaching another image. The limit is five.',
            )}
        </p>
      )}
      <div className="actions">
        <button className="sub" disabled={busy || (!isPoster && !hasInk)} onClick={() => output(false)}>
          <Download />
          PNG
        </button>
        <button
          className="solid studioAttach"
          disabled={busy || full || (!isPoster && !hasInk)}
          onClick={() => output(true)}
        >
          <Paperclip />
          {tr('แนบในแชต', 'Attach to chat')}
        </button>
      </div>
    </Dialog>
  )
}
