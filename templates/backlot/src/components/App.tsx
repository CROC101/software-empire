'use client'
import { useEffect, useRef, useState } from 'react'
import { Download, Moon, SlidersHorizontal, Sun, Trash2, X } from 'lucide-react'
import { FIRST, keep, type LookId, type Take } from '@/lib/take'
import { asset, download, Media, Tape } from './ui'
import { Home } from './Home'
import { Studio } from './Studio'
import { Grade } from './Grade'
import { Library } from './Library'

const VIEWS = [['', 'หน้าแรก'], ['studio', 'สตูดิโอ'], ['grade', 'ปรับสี'], ['library', 'คลังเทค']] as const
const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* private window or sandbox: kept in this tab only */ } }

export function App() {
  const [view, setView] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [takes, setTakes] = useState<Take[]>(FIRST)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState<Take | null>(null)
  const [desk, setDesk] = useState<{ src: string; look: LookId }>({ src: '/take/city-dusk.webp', look: 'warm' })
  const [note, setNote] = useState<{ text: string; undo?: () => void } | null>(null)
  const box = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const go = () => { setView(location.hash.slice(1)); scrollTo(0, 0) }
    go()
    const t = stored('backlot.theme')
    setTheme(t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    try {
      const old = JSON.parse(stored('backlot.takes') ?? 'null')
      if (Array.isArray(old)) setTakes(old)
    } catch { /* unreadable list: start from the samples */ }
    setReady(true)
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])
  useEffect(() => {
    if (!ready) return
    document.documentElement.dataset.theme = theme
    store('backlot.theme', theme)
  }, [theme, ready])
  useEffect(() => { if (ready) store('backlot.takes', JSON.stringify(keep(takes))) }, [takes, ready])
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 6000)
    return () => clearTimeout(t)
  }, [note])

  const open = (t: Take) => { setShown(t); box.current?.showModal() }
  const add = (t: Omit<Take, 'id' | 'no'>) => {
    const take = { ...t, id: crypto.randomUUID(), no: Math.max(0, ...takes.map((x) => x.no)) + 1 }
    setTakes((all) => [take, ...all])
    return take
  }
  const remove = (t: Take) => {
    const at = takes.indexOf(t)
    setTakes((all) => all.filter((x) => x.id !== t.id))
    box.current?.close()
    setNote({ text: `ลบเทค ${t.no} แล้ว`, undo: () => { setTakes((all) => [...all.slice(0, at), t, ...all.slice(at)]); setNote(null) } })
  }
  const grade = (src: string, look: LookId = 'warm') => { setDesk({ src, look }); box.current?.close(); location.hash = 'grade' }
  const save = (t: Take) => download(t).catch(() => setNote({ text: 'ดาวน์โหลดไม่สำเร็จ ลองอีกครั้ง' }))
  const page = VIEWS.some(([id]) => id === view) ? view : ''

  return (
    <>
      <header className="top">
        <a className="brand" href="#"><img src={asset('/mark.svg')} alt="" width="28" height="28" />Backlot</a>
        <nav aria-label="เมนูหลัก">
          {VIEWS.map(([id, label]) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>{label}</a>)}
        </nav>
        <button className="icon" aria-label={theme === 'dark' ? 'ใช้ธีมสว่าง' : 'ใช้ธีมมืด'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <main>
        {page === '' && <Home takes={takes} open={open} grade={grade} />}
        {page === 'studio' && <Studio takes={takes} add={add} open={open} grade={grade} save={save} />}
        {page === 'grade' && <Grade key={desk.src + desk.look} first={desk} add={add} say={(text) => setNote({ text })} />}
        {page === 'library' && <Library takes={takes} open={open} />}
      </main>
      <dialog ref={box} className="viewer" aria-label="ดูเทค" onClose={() => setShown(null)} onClick={(e) => e.target === e.currentTarget && box.current?.close()}>
        {shown && (
          <div>
            <div className="stage"><Media take={shown} /></div>
            <div className="bar">
              <div className="what"><Tape>เทค {shown.no}</Tape><p>{shown.prompt}</p></div>
              {shown.kind === 'image' && <button onClick={() => grade(shown.src)}><SlidersHorizontal size={16} />ปรับสี</button>}
              <button onClick={() => save(shown)}><Download size={16} />ดาวน์โหลด</button>
              <button onClick={() => remove(shown)}><Trash2 size={16} />ลบ</button>
              <button onClick={() => box.current?.close()}><X size={16} />ปิด</button>
            </div>
          </div>
        )}
      </dialog>
      <div className="note" role="status">{note && <p>{note.text}{note.undo && <button onClick={note.undo}>เอากลับมา</button>}</p>}</div>
    </>
  )
}
