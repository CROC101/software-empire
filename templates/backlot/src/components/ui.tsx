'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { cropBox, paint, type LookId, type Ratio, type Take } from '@/lib/take'
import { peaks, soundName, synth, wav } from '@/lib/sound'

export const asset = (p: string) => (p.startsWith('blob:') ? p : (process.env.TEMPLATE_BASE || '') + p)

export async function load(src: string) {
  const img = new Image()
  img.crossOrigin = 'anonymous' // the template site runs in a sandbox, where its own files count as foreign
  img.src = asset(src)
  await img.decode()
  return img
}
export type Cut = { ratio: Ratio; look: LookId; x?: number; y?: number }
export function draw(canvas: HTMLCanvasElement, img: HTMLImageElement, cut: Cut, max = 1920) {
  const box = cropBox(img.naturalWidth, img.naturalHeight, cut.ratio, cut.x, cut.y)
  const scale = Math.min(1, max / Math.max(box.w, box.h))
  canvas.width = Math.round(box.w * scale)
  canvas.height = Math.round(box.h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, canvas.width, canvas.height)
  if (cut.look === 'raw') return
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height)
  paint(px.data, cut.look)
  ctx.putImageData(px, 0, 0)
}
// canvas.toBlob waits for an idle moment in Chrome, a second or more, so encode at once
export const toBlob = async (c: HTMLCanvasElement) => (await fetch(c.toDataURL('image/png'))).blob()

export function saveFile(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
const soundOf = (t: Take) => synth(soundName(t.model, t.prompt, t.seed), t.seed)
export async function download(t: Take) {
  const name = `backlot-take-${t.no}`
  if (t.kind === 'audio') return saveFile(new Blob([wav(soundOf(t))], { type: 'audio/wav' }), name + '.wav')
  if (t.kind === 'video') {
    const res = await fetch(asset(t.src))
    if (!res.ok) throw new Error(String(res.status))
    return saveFile(await res.blob(), name + '.mp4')
  }
  const c = document.createElement('canvas')
  draw(c, await load(t.src), { ratio: t.ratio, look: 'raw' })
  saveFile(await toBlob(c), name + '.png')
}

export const Tape = ({ children }: { children: React.ReactNode }) => <span className="tape">{children}</span>

/** A picture drawn with a look, used where the look itself is the point */
export function Graded({ src, look, max = 900 }: { src: string; look: LookId; max?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let on = true
    load(src).then((img) => on && ref.current && draw(ref.current, img, { ratio: '16:9', look }, max), () => {})
    return () => { on = false }
  }, [src, look, max])
  return <canvas ref={ref} aria-hidden="true" />
}

function Sound({ take }: { take: Take }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [url, setUrl] = useState('')
  const [on, setOn] = useState(false)
  const [at, setAt] = useState(0)
  const data = useMemo(() => soundOf(take), [take])
  const bars = useMemo(() => peaks(data, 64), [data])
  useEffect(() => {
    const u = URL.createObjectURL(new Blob([wav(data)], { type: 'audio/wav' }))
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [data])
  return (
    <div className="sound">
      <button className="play" aria-label={on ? 'หยุด' : 'เล่นเสียง'} onClick={() => (on ? audio.current?.pause() : audio.current?.play().catch(() => setOn(false)))}>
        {on ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <Wave bars={bars} at={at} />
      <audio ref={audio} src={url || undefined} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setAt(0)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} />
    </div>
  )
}
const Wave = ({ bars, at = 0 }: { bars: number[]; at?: number }) => (
  <svg className="wave" viewBox="0 0 256 60" preserveAspectRatio="none" aria-hidden="true">
    {bars.map((b, i) => {
      const h = Math.max(2, b * 56)
      return <rect key={i} x={i * 4 + 0.5} width="2.4" y={30 - h / 2} height={h} className={i / bars.length < at ? 'done' : ''} />
    })}
  </svg>
)

/** The take itself: big with controls, or small for a card */
export function Media({ take, small }: { take: Take; small?: boolean }) {
  const wave = useMemo(() => (take.kind === 'audio' && small ? peaks(soundOf(take), 64) : null), [take, small])
  if (wave) return <div className="sound still"><Wave bars={wave} /></div>
  if (take.kind === 'audio') return <Sound key={take.id} take={take} />
  const style = { aspectRatio: take.ratio.replace(':', ' / ') }
  if (take.kind === 'image') return <img src={asset(take.src)} alt={take.prompt} style={small ? undefined : style} loading={small ? 'lazy' : undefined} />
  if (small) return <img src={asset(take.poster!)} alt={take.prompt} loading="lazy" />
  return <video key={take.id} src={asset(take.src)} poster={asset(take.poster!)} controls muted loop playsInline aria-label={take.prompt} style={style} />
}

export function Card({ take, open }: { take: Take; open: (t: Take) => void }) {
  const [live, setLive] = useState(false)
  const clip = take.kind === 'video'
  return (
    <button className="card" onClick={() => open(take)} onPointerEnter={(e) => e.pointerType === 'mouse' && setLive(true)} onPointerLeave={() => setLive(false)}>
      <span className="pic">
        <Media take={take} small />
        {clip && live && <video src={asset(take.src)} autoPlay muted loop playsInline aria-hidden="true" />}
        {clip && <span className="kind"><Play size={14} />วิดีโอ</span>}
        <Tape>เทค {take.no}</Tape>
      </span>
      <span className="cap"><b>{take.prompt}</b><small>{take.model}</small></span>
    </button>
  )
}
