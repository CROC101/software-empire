import { useEffect, useRef, useState } from 'react'
import { Download, FolderPlus, Upload } from 'lucide-react'
import { fileOk, LOOKS, RATIOS, type LookId, type Ratio, type Take } from '@/lib/take'
import { draw, Graded, load, saveFile, toBlob } from './ui'

type Props = { first: { src: string; look: LookId }; add: (t: Omit<Take, 'id' | 'no'>) => Take; say: (text: string) => void }
export function Grade({ first, add, say }: Props) {
  const [src, setSrc] = useState(first.src)
  const [look, setLook] = useState<LookId>(first.look)
  const [ratio, setRatio] = useState<Ratio>('16:9')
  const [x, setX] = useState(50)
  const [y, setY] = useState(50)
  const [before, setBefore] = useState(false)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [size, setSize] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let on = true
    load(src).then((i) => on && setImg(i), () => on && say('เปิดรูปนี้ไม่ได้ ลองรูปอื่น'))
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])
  useEffect(() => () => { if (src !== first.src) URL.revokeObjectURL(src) }, [src, first.src])
  useEffect(() => {
    if (!img || !canvas.current) return
    draw(canvas.current, img, { ratio, look: before ? 'raw' : look, x, y })
    setSize(`${canvas.current.width} × ${canvas.current.height}`)
  }, [img, ratio, look, before, x, y])

  const take = (f?: File) => {
    if (!f) return
    if (!fileOk(f)) return say('ใช้ได้เฉพาะรูป PNG, JPG, WebP, AVIF หรือ GIF ไม่เกิน 20 MB')
    setSrc(URL.createObjectURL(f)); setX(50); setY(50)
  }
  const label = LOOKS.find((l) => l.id === look)!.label
  // the finished picture, even while the original is being shown
  const result = () => { const c = document.createElement('canvas'); draw(c, img!, { ratio, look, x, y }); return toBlob(c) }
  const [a, b] = ratio.split(':').map(Number)
  const wide = img ? img.naturalWidth / img.naturalHeight - a / b : 0

  return (
    <div className="studio grade">
      <section className="stage" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]) }}>
        <canvas ref={canvas} role="img" aria-label={`รูปในสี${before ? 'ต้นฉบับ' : label}`} style={{ aspectRatio: `${a} / ${b}` }} />
        <p className="size">{size}</p>
      </section>
      <div className="desk">
        <h1>โต๊ะปรับสี</h1>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
        <button className="plain" onClick={() => input.current?.click()}><Upload size={16} />เปิดรูปของคุณ</button>
        <p className="hint">รูปอยู่ในเครื่องของคุณ ไม่ได้ส่งออกไปไหน</p>
        <div className="swatches" role="group" aria-label="สี">
          {LOOKS.map((l) => <button key={l.id} aria-pressed={look === l.id} onClick={() => setLook(l.id)}><Graded src={src} look={l.id} max={240} />{l.label}</button>)}
        </div>
        <div className="field">สัดส่วน
          <div className="seg" role="group" aria-label="สัดส่วนภาพ">{RATIOS.map((r) => <button key={r} aria-pressed={ratio === r} onClick={() => setRatio(r)}>{r}</button>)}</div>
        </div>
        {wide > 0.01 && <label className="field">เลื่อนซ้ายขวา<input type="range" min="0" max="100" value={x} onChange={(e) => setX(+e.target.value)} /></label>}
        {wide < -0.01 && <label className="field">เลื่อนขึ้นลง<input type="range" min="0" max="100" value={y} onChange={(e) => setY(+e.target.value)} /></label>}
        <button className="plain" aria-pressed={before} onClick={() => setBefore(!before)}>{before ? 'กลับไปดูสีที่ปรับ' : 'เทียบกับต้นฉบับ'}</button>
        <div className="acts">
          <button className="go" disabled={!img} onClick={() => result().then((f) => saveFile(f, `backlot-${look}.png`), () => say('ดาวน์โหลดไม่สำเร็จ'))}><Download size={18} />ดาวน์โหลด</button>
          <button className="ghost" disabled={!img} onClick={() => result().then((f) => {
            const t = add({ kind: 'image', src: URL.createObjectURL(f), prompt: `ปรับสี${label}`, model: 'โต๊ะปรับสี', ratio, seed: 0 })
            say(`เก็บเป็นเทค ${t.no} แล้ว`)
          }, () => say('เก็บไม่สำเร็จ'))}><FolderPlus size={18} />เก็บเข้าคลัง</button>
        </div>
      </div>
    </div>
  )
}
