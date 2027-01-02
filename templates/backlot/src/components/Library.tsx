import { useState } from 'react'
import { Search } from 'lucide-react'
import { find, KINDS, type Kind, type Take } from '@/lib/take'
import { Card } from './ui'

export function Library({ takes, open }: { takes: Take[]; open: (t: Take) => void }) {
  const [text, setText] = useState('')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const list = find(takes, text, kind)
  return (
    <div className="wrap library">
      <div className="head">
        <h1>คลังเทค</h1>
        <label className="search"><Search size={16} /><input type="search" aria-label="ค้นหาเทค" placeholder="ค้นหา" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="seg" role="group" aria-label="ชนิดงาน">
          {[{ id: 'all' as const, label: 'ทั้งหมด' }, ...KINDS].map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
        </div>
      </div>
      {list.length ? <div className="grid">{list.map((t) => <Card key={t.id} take={t} open={open} />)}</div>
        : <p className="none">{takes.length ? 'ไม่พบเทคที่ตรงกับคำค้น' : 'คลังว่าง เริ่มถ่ายจากสตูดิโอได้เลย'}</p>}
    </div>
  )
}
