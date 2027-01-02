import { useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, ImagePlus, Maximize2, SlidersHorizontal, X } from 'lucide-react'
import { CLIPS, fileOk, KINDS, LOOKS, MODELS, pick, PICTURES, RATIOS, seedOf, type Kind, type Ratio, type Take } from '@/lib/take'
import { draw, Graded, load, Media, Tape, toBlob } from './ui'

const IDEAS: Record<Kind, string[]> = {
  image: ['โคมลอยเหนือเมืองตอนพลบค่ำ', 'บ้านจระเข้ริมทะเลสาบ', 'โลกมองจากอวกาศ'],
  video: ['ปล่อยโคมกลางคืน', 'บ้านประกอบตัวเอง', 'ดิ่งจากอวกาศลงมา'],
  audio: ['คลื่นกระทบฝั่ง', 'ฝนบนหลังคา', 'ระฆังลมหน้าบ้าน'],
}
type Props = { takes: Take[]; add: (t: Omit<Take, 'id' | 'no'>) => Take; open: (t: Take) => void; grade: (src: string) => void; save: (t: Take) => void }

export function Studio({ takes, add, open, grade, save }: Props) {
  const [kind, setKind] = useState<Kind>('image')
  const [model, setModel] = useState(MODELS.image[0].name)
  const [ratio, setRatio] = useState<Ratio>('16:9')
  const [prompt, setPrompt] = useState('')
  const [ref, setRef] = useState<{ url: string; name: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [id, setId] = useState('')
  const timer = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const take = takes.find((t) => t.id === id) ?? takes[0]
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => () => { if (ref) URL.revokeObjectURL(ref.url) }, [ref])

  const change = (k: Kind) => { setKind(k); setModel(MODELS[k][0].name); setError('') }
  const attach = (f?: File) => {
    if (!f) return
    if (!fileOk(f)) return setError('ใช้ได้เฉพาะรูป PNG, JPG, WebP, AVIF หรือ GIF ไม่เกิน 20 MB')
    setError('')
    setRef({ url: URL.createObjectURL(f), name: f.name })
  }
  const shoot = () => {
    const text = prompt.trim()
    const own = kind === 'image' ? ref : null
    if (busy) return
    if (!text && !own) return setError('พิมพ์ฉากที่อยากได้ก่อน')
    setError('')
    setBusy(true)
    // shortcut: takes are samples picked by words; put the call to a real model here
    timer.current = window.setTimeout(async () => {
      try {
        const seed = seedOf(`${model} ${text} ${takes.length}`)
        const base = { kind, model, prompt: text || own!.name, ratio: kind === 'image' ? ratio : ('16:9' as Ratio), seed }
        let src = '', poster: string | undefined
        if (own) {
          const c = document.createElement('canvas')
          draw(c, await load(own.url), { ratio, look: LOOKS[1 + (seed % (LOOKS.length - 1))].id })
          src = URL.createObjectURL(await toBlob(c))
        } else if (kind !== 'audio') ({ src, poster } = pick(kind === 'image' ? PICTURES : CLIPS, text, seed, take?.src))
        setId(add({ ...base, src, poster }).id)
      } catch {
        setError('เปิดรูปอ้างอิงไม่ได้ ลองรูปอื่น')
      }
      setBusy(false)
    }, 700)
  }

  return (
    <div className="studio">
      <section className="stage" aria-busy={busy} aria-live="polite">
        {take ? <><Media take={take} /><Tape>เทค {take.no}</Tape></> : <p className="none">ยังไม่มีเทค พิมพ์ฉากแรกแล้วกดถ่าย</p>}
        {busy && <p className="rolling">กำลังถ่าย</p>}
        {take && !busy && (
          <div className="tools">
            {take.kind === 'image' && <button className="icon" aria-label="ปรับสีเทคนี้" onClick={() => grade(take.src)}><SlidersHorizontal size={18} /></button>}
            <button className="icon" aria-label="ดาวน์โหลดเทคนี้" onClick={() => save(take)}><Download size={18} /></button>
            <button className="icon" aria-label="ขยายเทคนี้" onClick={() => open(take)}><Maximize2 size={18} /></button>
          </div>
        )}
      </section>

      <form className="desk" onSubmit={(e) => { e.preventDefault(); shoot() }}>
        <h1>ถ่ายเทคใหม่</h1>
        <div className="seg" role="group" aria-label="ชนิดงาน">
          {KINDS.map((k) => <button type="button" key={k.id} aria-pressed={kind === k.id} onClick={() => change(k.id)}>{k.label}</button>)}
        </div>
        <label className="field">ฉาก
          <textarea rows={4} maxLength={400} value={prompt} placeholder={IDEAS[kind][0]} onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); shoot() } }} />
        </label>
        <div className="ideas">{IDEAS[kind].map((i) => <button type="button" key={i} onClick={() => setPrompt(i)}>{i}</button>)}</div>
        <fieldset><legend>{kind === 'audio' ? 'ไมค์' : 'กล้อง'}</legend>
          {MODELS[kind].map((m) => (
            <label key={m.name} className="pickOne"><input type="radio" name="model" checked={model === m.name} onChange={() => setModel(m.name)} /><b>{m.name}</b><small>{m.note}</small></label>
          ))}
        </fieldset>
        {kind === 'image' && (
          <>
            <div className="field">สัดส่วน
              <div className="seg" role="group" aria-label="สัดส่วนภาพ">{RATIOS.map((r) => <button type="button" key={r} aria-pressed={ratio === r} onClick={() => setRatio(r)}>{r}</button>)}</div>
            </div>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" hidden onChange={(e) => { attach(e.target.files?.[0]); e.target.value = '' }} />
            {ref ? <div className="refPic"><Graded src={ref.url} look="raw" max={128} /><span>{ref.name}</span><button type="button" className="icon" aria-label="เอารูปอ้างอิงออก" onClick={() => setRef(null)}><X size={16} /></button></div>
              : <button type="button" className="plain" onClick={() => input.current?.click()}><ImagePlus size={16} />ใช้รูปของคุณเป็นฉาก</button>}
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="go" disabled={busy}><Clapperboard size={18} />{busy ? 'กำลังถ่าย' : 'ถ่าย'}<kbd>Ctrl Enter</kbd></button>
      </form>

      <section className="reel" aria-label="เทคก่อนหน้า">
        {takes.slice(0, 12).map((t) => (
          <button key={t.id} aria-pressed={t.id === take?.id} aria-label={`เทค ${t.no} ${t.prompt}`} onClick={() => setId(t.id)}><Media take={t} small /><small>{t.no}</small></button>
        ))}
      </section>
    </div>
  )
}
