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
  search: boolean
  auto: boolean
  collapsed: boolean
  hidden: string[]
  personal: string
  enter: boolean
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
export type Route = { view: View; active: string; projectId: string }
const pages: View[] = ['projects', 'library', 'history', 'tasks', 'discover', 'plugins', 'duet']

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
  | 'modelInfo'
  | 'files'
  | 'styles'
  | null
export const key = 'croc-chat.workspace.v1'
export const uid = () => crypto.randomUUID()
export const defaults: Settings = {
  name: 'Alex Morgan',
  en: false,
  theme: 'dark',
  model: 'Croc Pro',
  effort: 1,
  style: 'Normal',
  memory: true,
  search: false,
  auto: true,
  collapsed: false,
  hidden: [],
  personal: '',
  enter: true,
}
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
  ],
}
export const models = ['Croc Max', 'Croc Pro', 'Croc Mini', 'Croc Nano', 'Croc Pro 1', 'Croc Max 1']
export const styles = ['Normal', 'Concise', 'Explanatory', 'Formal', 'Learning']
export const styleLabels = ['ปกติ', 'กระชับ', 'อธิบายละเอียด', 'เป็นทางการ', 'การเรียนรู้']
export const efforts = [
  ['ต่ำ', 'ปานกลาง', 'สูง', 'สูงสุด'],
  ['Low', 'Medium', 'High', 'Max'],
]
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
export function greeting(en: boolean, date: Date) {
  if (date.getMonth() === 0 && date.getDate() <= 3) return en ? 'Happy New Year,' : 'สวัสดีปีใหม่'
  const hour = date.getHours()
  return en
    ? hour < 12
      ? 'Good morning,'
      : hour < 18
        ? 'Good afternoon,'
        : 'Good evening,'
    : hour < 5
      ? 'สวัสดีตอนดึก'
      : hour < 12
        ? 'สวัสดีตอนเช้า'
        : hour < 17
          ? 'สวัสดีตอนบ่าย'
          : 'สวัสดีตอนเย็น'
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
          (m.role === 'user' ? 'You' : 'Croc Chat (demo)') +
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
