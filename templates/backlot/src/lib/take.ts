export type Kind = 'image' | 'video' | 'audio'
export type LookId = 'raw' | 'mono' | 'warm' | 'night' | 'faded'
export type Ratio = '16:9' | '1:1' | '9:16'
export type Take = {
  id: string
  no: number
  kind: Kind
  /** picture, clip or data made in this tab; empty for sound, which is made again from `seed` */
  src: string
  poster?: string
  prompt: string
  model: string
  ratio: Ratio
  seed: number
}

export const MODELS: Record<Kind, { name: string; note: string }[]> = {
  image: [
    { name: 'Lens 35', note: 'ภาพกว้าง เห็นทั้งฉาก' },
    { name: 'Lens 85', note: 'เจาะวัตถุ ฉากหลังนิ่ง' },
  ],
  video: [
    { name: 'Dolly', note: 'กล้องเลื่อนเข้าหาฉาก' },
    { name: 'Crane', note: 'กล้องลอยจากมุมสูง' },
  ],
  audio: [
    { name: 'Boom Mic', note: 'เสียงบรรยากาศ' },
    { name: 'Foley', note: 'เสียงประกอบทีละจังหวะ' },
  ],
}
export const KINDS: { id: Kind; label: string }[] = [
  { id: 'image', label: 'ภาพ' },
  { id: 'video', label: 'วิดีโอ' },
  { id: 'audio', label: 'เสียง' },
]
export const RATIOS: Ratio[] = ['16:9', '1:1', '9:16']

export type Sample = { src: string; poster?: string; title: string; words: string }
export const PICTURES: Sample[] = [
  { src: '/take/dock-night.webp', title: 'จระเข้นั่งเขียนงานบนท่าน้ำตอนกลางคืน', words: 'จระเข้ ท่าน้ำ กลางคืน โต๊ะ โคมไฟ ทะเลสาบ ดาว' },
  { src: '/take/city-dusk.webp', title: 'โคมลอยเหนือเมืองตอนพลบค่ำ', words: 'โคม เมือง พลบค่ำ เย็น แม่น้ำ เทศกาล' },
  { src: '/take/house-done.webp', title: 'บ้านรูปจระเข้ริมทะเลสาบ', words: 'บ้าน จระเข้ ทะเลสาบ ห้อง กลางวัน' },
  { src: '/take/earth-night.webp', title: 'โลกฝั่งกลางคืนมองจากอวกาศ', words: 'โลก อวกาศ กลางคืน แสงไฟ' },
  { src: '/take/streets-night.webp', title: 'ถนนทั้งเมืองเปิดไฟ มองตรงลงมา', words: 'ถนน เมือง กลางคืน มุมสูง แผนที่' },
  { src: '/take/dock-dusk.webp', title: 'โต๊ะทำงานบนท่าน้ำ ฟ้าสีชมพู', words: 'โต๊ะ ท่าน้ำ เย็น ชมพู ทะเลสาบ' },
  { src: '/take/city-day.webp', title: 'เมืองริมแม่น้ำตอนสาย', words: 'เมือง แม่น้ำ กลางวัน เช้า ต้นไม้' },
  { src: '/take/earth-day.webp', title: 'โลกฝั่งกลางวันเหนือมหาสมุทร', words: 'โลก อวกาศ กลางวัน ทะเล เมฆ' },
  { src: '/take/house-build.webp', title: 'บ้านที่กำลังสร้างทีละห้อง', words: 'บ้าน ก่อสร้าง ห้อง ทะเลสาบ' },
  { src: '/take/city-dawn.webp', title: 'โคมดวงแรกก่อนฟ้าสว่าง', words: 'โคม เมือง เช้ามืด แม่น้ำ' },
  { src: '/take/gulf-night.webp', title: 'แสงไฟรอบอ่าวไทยตอนกลางคืน', words: 'อ่าว ทะเล กลางคืน แสงไฟ เรือ' },
]
export const CLIPS: Sample[] = [
  { src: '/clip/lanterns.mp4', poster: '/take/city-night.webp', title: 'ปล่อยโคมเหนือเมือง', words: 'โคม เมือง กลางคืน เทศกาล' },
  { src: '/clip/house.mp4', poster: '/take/house-done.webp', title: 'บ้านประกอบตัวเองทีละชั้น', words: 'บ้าน จระเข้ ก่อสร้าง' },
  { src: '/clip/earth.mp4', poster: '/take/earth-day.webp', title: 'ดิ่งจากอวกาศลงมาเมืองไทย', words: 'โลก อวกาศ กลางวัน ทะเล' },
  { src: '/clip/city.mp4', poster: '/take/city-dusk.webp', title: 'บินตามแม่น้ำตอนพลบค่ำ', words: 'เมือง แม่น้ำ พลบค่ำ เย็น' },
]

/** FNV-1a: the same words always give the same number */
export function seedOf(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/** The samples that share most words with the prompt, then one by seed; never the one just shown. */
export function pick(samples: Sample[], prompt: string, seed: number, previous?: string) {
  const left = samples.filter((s) => s.src !== previous)
  const score = (s: Sample) => s.words.split(' ').filter((w) => prompt.includes(w)).length
  const top = Math.max(...left.map(score))
  const best = left.filter((s) => score(s) === top)
  return best[seed % best.length]
}

export const fileOk = (f: { type: string; size: number }) =>
  /^image\/(png|jpeg|webp|avif|gif)$/.test(f.type) && f.size > 0 && f.size <= 20 * 1024 * 1024

/** The largest box of the ratio inside w × h; x and y are 0 to 100. */
export function cropBox(w: number, h: number, ratio: Ratio, x = 50, y = 50) {
  const [a, b] = ratio.split(':').map(Number)
  const cw = Math.min(w, (h * a) / b)
  const ch = (cw * b) / a
  return { x: ((w - cw) * x) / 100, y: ((h - ch) * y) / 100, w: cw, h: ch }
}

/** Each row: red, green, blue, lift. Own pixels, since ctx.filter is missing in some Safari versions. */
export const LOOKS: { id: LookId; label: string; m: number[] | null }[] = [
  { id: 'raw', label: 'ต้นฉบับ', m: null },
  { id: 'mono', label: 'ขาวดำ', m: [0.25, 0.82, 0.08, -14, 0.25, 0.82, 0.08, -14, 0.25, 0.82, 0.08, -14] },
  { id: 'warm', label: 'แดดบ่าย', m: [1.12, 0.14, 0, 6, 0.06, 0.98, 0.02, 2, 0, 0.12, 0.72, 0] },
  { id: 'night', label: 'กลางคืน', m: [0.5, 0.12, 0.02, -6, 0.04, 0.66, 0.1, -4, 0.04, 0.24, 0.92, 8] },
  { id: 'faded', label: 'ฟิล์มซีด', m: [0.74, 0.1, 0.02, 38, 0.06, 0.74, 0.04, 36, 0.06, 0.12, 0.64, 44] },
]
export function paint(px: Uint8ClampedArray, id: LookId) {
  const m = LOOKS.find((l) => l.id === id)?.m
  if (!m) return
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2]
    for (let c = 0; c < 3; c++) px[i + c] = m[c * 4] * r + m[c * 4 + 1] * g + m[c * 4 + 2] * b + m[c * 4 + 3]
  }
}

export const find = (takes: Take[], text: string, kind: Kind | 'all') => {
  const q = text.trim().toLowerCase()
  return takes.filter((t) => (kind === 'all' || t.kind === kind) && `${t.prompt} ${t.model} เทค ${t.no}`.toLowerCase().includes(q))
}

/** Pictures made in this tab (blob:) are gone after a reload, so they are not written to storage. */
export const keep = (takes: Take[]) => takes.filter((t) => !t.src.startsWith('blob:'))

export const FIRST: Take[] = [
  { k: 'image', s: PICTURES[0] },
  { k: 'video', s: CLIPS[0] },
  { k: 'image', s: PICTURES[2] },
  { k: 'audio', s: { src: '', title: 'ฝนตกบนหลังคาสังกะสี', words: '' } },
  { k: 'image', s: PICTURES[4] },
  { k: 'video', s: CLIPS[2] },
  { k: 'image', s: PICTURES[5] },
  { k: 'image', s: PICTURES[3] },
].map(({ k, s }, i) => ({
  id: `first-${i}`,
  no: 8 - i,
  kind: k as Kind,
  src: s.src,
  poster: s.poster,
  prompt: s.title,
  model: MODELS[k as Kind][i % 2 ? 0 : 1].name,
  ratio: '16:9',
  seed: seedOf(s.title),
}))
