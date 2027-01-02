import { LOOKS, type LookId, type Take } from '@/lib/take'
import { asset, Card, Graded } from './ui'

export function Home({ takes, open, grade }: { takes: Take[]; open: (t: Take) => void; grade: (src: string, look?: LookId) => void }) {
  return (
    <>
      <section className="hero">
        <img className="forDark" src={asset('/take/dock-night.webp')} alt="" loading="lazy" />
        <img className="forLight" src={asset('/take/dock-dusk.webp')} alt="" loading="lazy" />
        <div>
          <h1>กองถ่ายทั้งกอง<br />อยู่บนโต๊ะตัวเดียว</h1>
          <p>พิมพ์ฉากที่อยากได้ แล้วถ่ายเป็นภาพ วิดีโอ หรือเสียง <span className="whole">ทุกเทค</span>เก็บเข้าคลังให้เอง</p>
          <div className="acts"><a className="go" href="#studio">เริ่มถ่าย</a><a className="ghost" href="#grade">ปรับสีรูปของคุณ</a></div>
        </div>
      </section>
      <section className="wrap">
        <div className="head"><h2>เทคล่าสุดในกอง</h2><a href="#library">ดูทั้งคลัง</a></div>
        {takes.length ? <div className="mosaic">{takes.slice(0, 7).map((t) => <Card key={t.id} take={t} open={open} />)}</div>
          : <p className="none">ยังไม่มีเทค เริ่มถ่ายจากสตูดิโอได้เลย</p>}
      </section>
      <section className="wrap">
        <div className="head"><h2>ฉากเดียว ห้าสี</h2><a href="#grade">เปิดโต๊ะปรับสี</a></div>
        <div className="looks">
          {LOOKS.map((l) => (
            <button key={l.id} onClick={() => grade('/take/house-done.webp', l.id)}>
              <Graded src="/take/house-done.webp" look={l.id} max={1400} /><span>{l.label}</span>
            </button>
          ))}
        </div>
      </section>
      <footer className="wrap">ภาพและคลิปเรนเดอร์โดย crocwork ส่วนผลลัพธ์ในสตูดิโอเป็นตัวอย่าง ไม่ได้ต่อ AI จริง</footer>
    </>
  )
}
