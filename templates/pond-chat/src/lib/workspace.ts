import type { Artifact } from './reply.ts'
export type FileItem = { name: string; content?: string; image?: string }
export type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
  artifact?: Artifact
  files?: FileItem[]
  vote?: 'up' | 'down'
  model?: string
}
export type Chat = {
  id: string
  title: string
  project?: string
  updated: number
  pinned?: boolean
  messages: Message[]
}
export type Project = {
  id: string
  title: string
  description: string
  instructions: string
  pinned: boolean
}
export type Settings = {
  name: string
  en: boolean
  theme: 'dark' | 'light' | 'system'
  model: string
  effort: number
  style: string
  memory: boolean
  auto: boolean
  collapsed: boolean
  hidden: string[]
  personal: string
  enter: boolean
  setupDone: boolean
  daybreak: boolean
}
export type Data = { settings: Settings; chats: Chat[]; projects: Project[] }
export type View =
  | 'home'
  | 'projects'
  | 'project'
  | 'library'
  | 'history'
  | 'tasks'
  | 'discover'
  | 'plugins'
  | 'duet'
  | 'dot'
  | 'business'
export type Route = { view: View; active: string; projectId: string }
const pages: View[] = [
  'projects',
  'library',
  'history',
  'tasks',
  'discover',
  'plugins',
  'duet',
  'dot',
  'business',
]

export function routeFromHash(hash: string, data: Data): Route {
  const home: Route = { view: 'home', active: '', projectId: '' }
  const [section, id] = hash.slice(1).split('/')
  if (section === 'chat') {
    const chat = data.chats.find((c) => c.id === id)
    if (chat) return { ...home, active: chat.id, projectId: chat.project || '' }
  }
  if (section === 'project' && data.projects.some((p) => p.id === id)) {
    return { ...home, view: 'project', projectId: id }
  }
  return { ...home, view: pages.find((page) => page === section) || 'home' }
}

export function hashFromRoute({ view, active, projectId }: Route, temporary = false) {
  if (temporary) return ''
  if (view === 'home') return active ? '#chat/' + active : ''
  if (view === 'project') return '#project/' + projectId
  return '#' + view
}

export type Modal =
  | 'settings'
  | 'editNav'
  | 'search'
  | 'newProject'
  | 'editProject'
  | 'renameChat'
  | 'deleteChat'
  | 'deleteProject'
  | 'moveChat'
  | 'devices'
  | 'shortcuts'
  | 'help'
  | 'share'
  | 'voice'
  | 'dictate'
  | 'poster'
  | 'sketch'
  | 'map'
  | 'fromSpace'
  | 'link'
  | 'setup'
  | 'chooseProject'
  | 'files'
  | 'styles'
  | null
export const key = 'pond-chat.workspace.v1'
export const uid = () => crypto.randomUUID()
export const defaults: Settings = {
  name: 'Alex Morgan',
  en: false,
  theme: 'dark',
  model: 'Pond Deep',
  effort: 0,
  style: 'Normal',
  memory: true,
  auto: true,
  collapsed: false,
  hidden: [],
  personal: '',
  enter: true,
  setupDone: false,
  daybreak: false,
}
const samples = [
  [
    'ไอเดียโปรเจกต์เกมแรก',
    'ขอไอเดียเกมเล็ก ๆ ที่ทำเสร็จในวันเดียว',
    'ลองทำเกมส่งจดหมายในหมู่บ้าน มีแผนที่เล็ก ๆ กับบ้าน 5 หลัง ให้ผู้เล่นอ่านคำใบ้จากหน้าซองแล้วเลือกบ้านที่ถูกต้อง',
  ],
  [
    'แก้ปัญหาฟอนต์ไทยใน Next.js',
    'ทำไมวรรณยุกต์ในหัวเรื่องโดนตัด',
    'ลองเพิ่ม line-height เป็น 1.5 แล้วตรวจว่าองค์ประกอบด้านนอกใช้ overflow: hidden ร่วมกับความสูงตายตัวหรือเปล่า',
  ],
  [
    'วางทริปเชียงใหม่สามวัน',
    'จัดทริปแบบไม่เร่งรีบ เน้นเดินเล่น',
    'วันแรกเริ่มจากเมืองเก่า วันที่สองเดินเส้นทางธรรมชาติ ส่วนวันสุดท้ายแวะตลาดเช้าแล้วเผื่อเวลาเดินทางกลับ',
  ],
  [
    'ชื่อร้านกาแฟย่านเมืองเก่า',
    'ช่วยคิดชื่อร้านกาแฟในตึกแถวเก่า',
    'ลองใช้ชื่อ ช่องแสง, หลังบ้าน หรือ บานเฟี้ยม เลือกจากมุมที่อยากให้ลูกค้าจดจำ',
  ],
  [
    'ร่างอีเมลนัดคุยงาน',
    'ช่วยเขียนนัดคุยแบบสั้น ๆ',
    'สวัสดีครับ ผมอยากนัดคุยเรื่องตัวอย่างงานรอบแรก วันพุธนี้ช่วงบ่ายสะดวกไหมครับ',
  ],
  [
    'เช็กลิสต์ก่อนเปิดร้าน',
    'เปิดร้านวันแรกต้องเช็กอะไรบ้าง',
    'เตรียมป้ายราคา ตรวจสต็อก ทดลองชำระเงิน และให้ทีมลองทำรายการเหมือนลูกค้าจริงก่อนเปิดประตู',
  ],
  [
    'จัดตารางอ่านภาษาอังกฤษ',
    'มีเวลา 20 นาทีต่อวัน',
    'แบ่งเป็นอ่านเรื่องสั้น 10 นาที จดคำใหม่พร้อมประโยค 5 นาที แล้วเล่าเรื่องให้ตัวเองฟังอีก 5 นาที',
  ],
  [
    'ทำเว็บพอร์ตโฟลิโอ',
    'เลือกงานกี่ชิ้นดี',
    'เริ่มจาก 3 ชิ้นที่แสดงทักษะต่างกัน เล่าเป้าหมายและสิ่งที่คุณตัดสินใจในแต่ละงาน',
  ],
  [
    'สรุปประชุมทีมออกแบบ',
    'ขอโครงสำหรับบันทึกประชุม',
    'แบ่งเป็นสิ่งที่ตกลงกัน งานที่ต้องทำต่อ ผู้รับผิดชอบ และกำหนดส่ง',
  ],
  [
    'ไอเดียถ่ายภาพกลางคืน',
    'อยากฝึกถ่ายภาพหลังฝนตก',
    'ลองก้มกล้องลงต่ำเพื่อเก็บไฟสะท้อนบนทางเท้า แล้วรอให้คนเดินเข้ามาอยู่ในเฟรม',
  ],
]
export const startData: Data = {
  settings: defaults,
  projects: [
    {
      id: 'studio',
      title: 'Orbit Studio',
      description: 'A place for design notes and product experiments.',
      instructions: '',
      pinned: true,
    },
  ],
  chats: [
    {
      id: 'pin',
      updated: 4,
      pinned: true,
      title: 'โน้ตสำหรับทีมออกแบบ',
      messages: [
        { id: 'pin-q', role: 'user', text: 'ช่วยจัดลำดับการรีวิวงานออกแบบรอบแรก' },
        {
          id: 'pin-a',
          role: 'assistant',
          text: 'เริ่มจากโจทย์ของผู้ใช้ ให้ทีมทดลองทำงานหลักหนึ่งอย่าง แล้วจดจุดที่ต้องหยุดคิดก่อนเลือกสิ่งที่จะแก้ในรอบถัดไป',
        },
      ],
    },
    {
      id: 'notes',
      updated: 2,
      title: 'วางแผนเปิดตัวเว็บไซต์ใหม่',
      messages: [
        { id: 'notes1', role: 'user', text: 'ช่วยวางแผนเปิดตัวเว็บไซต์ใหม่ใน 3 วัน' },
        {
          id: 'notes2',
          role: 'assistant',
          text: 'แบ่งงานเป็น 3 วันตามลำดับนี้ได้เลยครับ\n\n1. **วันแรก** ตรวจเนื้อหา รูปภาพ และลิงก์หลักให้ครบ\n2. **วันที่สอง** ทดสอบบนมือถือกับคอมพิวเตอร์ และลองให้เพื่อนเปิดเว็บจากลิงก์จริง\n3. **วันเปิดตัว** เผยแพร่ เก็บข้อเสนอแนะ และแก้จุดที่ทำให้ผู้ใช้ติดขัด',
          artifact: {
            title: 'แผนเปิดตัวเว็บไซต์',
            type: 'document',
            content:
              '# แผนเปิดตัวเว็บไซต์\n\n## วันแรก\n- ตรวจคำและภาพประกอบ\n- ตรวจลิงก์หลัก\n\n## วันที่สอง\n- ทดสอบบนมือถือและคอมพิวเตอร์\n- ให้เพื่อนทดลองใช้งาน\n\n## วันเปิดตัว\n- เปิดหน้าเว็บจริง\n- เก็บข้อเสนอแนะและปรับปรุง',
          },
        },
      ],
    },
    {
      id: 'system',
      updated: 1,
      title: 'Building a design system',
      project: 'studio',
      messages: [
        { id: 'system1', role: 'user', text: 'Show me a small palette for a reading app.' },
        {
          id: 'system2',
          role: 'assistant',
          text: 'A warm paper color and a single clay accent work well for long reading sessions. Here’s a small example you can edit.',
          artifact: {
            title: 'Reading palette',
            type: 'code',
            language: 'html',
            content:
              '<style>body{background:#faf9f6;color:#2c2927;font:20px Georgia;padding:12%}div{display:flex;gap:8px}i{height:140px;flex:1;border-radius:12px}</style><h1>Paper & ink</h1><div><i style="background:#e7e1d7"></i><i style="background:#bf694c"></i><i style="background:#35332f"></i></div><p>A palette for unhurried reading.</p>',
          },
        },
      ],
    },
    ...samples.map(
      ([title, q, a], i): Chat => ({
        id: 'sample-' + i,
        updated: 0,
        title,
        messages: [
          { id: 'q-' + i, role: 'user', text: q },
          { id: 'a-' + i, role: 'assistant', text: a },
        ],
      }),
    ),
  ],
}
export const models = ['Pond Deep', 'Pond Clear', 'Pond Mini', 'Pond Classic']
export const styles = ['Normal', 'Concise', 'Explanatory', 'Formal', 'Learning']
export const styleLabels = ['ปกติ', 'กระชับ', 'อธิบายละเอียด', 'เป็นทางการ', 'การเรียนรู้']
export const efforts = ['Instant', 'Light', 'Standard', 'Extended', 'Pro']
export function unpack(raw: string | null): Data {
  if (!raw) return startData
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data.chats) || !Array.isArray(data.projects) || !data.settings) return startData
    const settings = { ...defaults, ...data.settings }
    if (typeof settings.name !== 'string' || !Array.isArray(settings.hidden)) return startData
    const projects = data.projects.filter(
      (p: Project) =>
        typeof p?.id === 'string' &&
        typeof p.title === 'string' &&
        typeof p.description === 'string' &&
        typeof p.instructions === 'string',
    )
    const chats = data.chats.filter(
      (c: Chat) =>
        typeof c?.id === 'string' &&
        typeof c.title === 'string' &&
        Array.isArray(c.messages) &&
        c.messages.every(
          (m) =>
            typeof m?.text === 'string' &&
            (!m.files || Array.isArray(m.files)) &&
            (!m.artifact ||
              (typeof m.artifact.title === 'string' && typeof m.artifact.content === 'string')),
        ),
    )
    return { settings, projects, chats }
  } catch {
    return startData
  }
}
export function searchChats(chats: Chat[], query: string) {
  const tokens = query.toLowerCase().trim().split(/\s+/)
  return chats.filter((c) => {
    const text = [
      c.title,
      ...c.messages.flatMap((m) => [m.text, m.artifact?.title, ...(m.files || []).map((f) => f.name)]),
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((t) => text.includes(t))
  })
}
export function withoutProject(data: Data, id: string) {
  return {
    ...data,
    projects: data.projects.filter((p) => p.id !== id),
    chats: data.chats.map((c) => (c.project === id ? { ...c, project: undefined } : c)),
  }
}
export function titleOf(text: string, files: FileItem[]) {
  const s = (text.trim() || files[0]?.name || 'Chat').replace(/\s+/g, ' ')
  return s.length > 60 ? s.slice(0, 59) + '…' : s
}
export function chatFile(chat: Chat) {
  return (
    '# ' +
    chat.title +
    '\n\n' +
    chat.messages
      .map(
        (m) =>
          '## ' +
          (m.role === 'user' ? 'You' : 'Pond (demo)') +
          '\n\n' +
          m.text +
          (m.artifact ? '\n\n### ' + m.artifact.title + '\n\n' + m.artifact.content : ''),
      )
      .join('\n\n')
  )
}
export function download(name: string, content: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
