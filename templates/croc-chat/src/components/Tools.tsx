'use client'

import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  CodeXml,
  FilePenLine,
  Globe,
  Lightbulb,
  Mail,
  NotebookPen,
  Pencil,
  Play,
  Plus,
  Rows2,
  Trash2,
} from 'lucide-react'
import './tools.css'

type Props = {
  section: 'tasks' | 'discover' | 'plugins' | 'duet'
  en: boolean
  start: (prompt: string) => void
}
type PageProps = Omit<Props, 'section'>
type Translator = (th: string, en: string) => string
const localize =
  (english: boolean): Translator =>
  (th, en) =>
    english ? en : th

type Task = {
  id: string
  title: string
  prompt: string
  repeat: 'daily' | 'weekdays' | 'weekly'
  day: number
  time: string
  enabled: boolean
}
type Draft = { original: string; revision: string }

function validTask(item: Task) {
  return (
    item &&
    typeof item.title === 'string' &&
    typeof item.id === 'string' &&
    typeof item.prompt === 'string' &&
    typeof item.enabled === 'boolean' &&
    ['daily', 'weekdays', 'weekly'].includes(item.repeat) &&
    Number.isInteger(item.day) &&
    item.day >= 0 &&
    item.day < 7 &&
    typeof item.time === 'string' &&
    /^\d\d:\d\d$/.test(item.time)
  )
}

function useLocal<T>(name: string, initial: T, read: (value: unknown) => T, t: Translator) {
  const key = 'croc-chat.' + name + '.v1'
  const [value, setValue] = useState(initial)
  const [error, setError] = useState(false)
  const [decode] = useState(() => read)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) setValue(decode(JSON.parse(raw)))
    } catch {
      setError(true)
    }
  }, [key, decode])
  function save(next: T) {
    setValue(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError(false)
    } catch {
      setError(true)
    }
  }
  const warning = error && (
    <p role="alert" className="tools-warning">
      {t(
        'เบราว์เซอร์บันทึกข้อมูลไม่ได้ การแก้ไขจะหายเมื่อออกจากหน้านี้',
        'Storage unavailable. Changes will be lost when you leave this page.',
      )}
    </p>
  )
  return [value, save, warning] as const
}

function Toggle({ on, label, toggle }: { on: boolean; label: string; toggle: () => void }) {
  return (
    <button
      type="button"
      className="tools-switch"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={toggle}
    >
      <span />
    </button>
  )
}

function Tasks({ en, start }: PageProps) {
  const t = localize(en)
  const [tasks, save, warning] = useLocal<Task[]>(
    'tasks',
    [],
    (x) => (Array.isArray(x) ? x.filter(validTask) : []),
    t,
  )
  const [editing, edit] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState('')
  const repeat = {
    daily: t('ทุกวัน', 'Every day'),
    weekdays: t('จันทร์ถึงศุกร์', 'Weekdays'),
    weekly: t('ทุกสัปดาห์', 'Weekly'),
  }
  const days = en
    ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    : ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์']
  const empty: Task = {
    id: '',
    title: '',
    prompt: '',
    repeat: 'daily',
    day: 0,
    time: '09:00',
    enabled: true,
  }
  const examples: Task[] = [
    {
      ...empty,
      title: t('วางแผนสัปดาห์', 'Plan the week'),
      repeat: 'weekly',
      prompt: t(
        'วางแผนอ่านหนังสือหนึ่งสัปดาห์ วันละ 30 นาที',
        'Plan a week of reading for 30 minutes per day',
      ),
    },
    {
      ...empty,
      title: t('อีเมลสรุปงาน', 'End-of-day email'),
      repeat: 'weekdays',
      time: '17:00',
      prompt: t(
        'ร่างอีเมลถึงทีมเพื่อขอความคิดเห็นเกี่ยวกับงานวันนี้',
        'Draft an email asking my team for feedback on today’s work',
      ),
    },
  ]
  const title = t('งานตามกำหนดเวลา', 'Scheduled tasks')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!editing || !editing.title.trim() || !editing.prompt.trim()) return
    const next = { ...editing, title: editing.title.trim(), prompt: editing.prompt.trim() }
    save(
      next.id
        ? tasks.map((item) => (item.id === next.id ? next : item))
        : [{ ...next, id: crypto.randomUUID() }, ...tasks],
    )
    edit(null)
  }
  function begin(task: Task) {
    setDeleting('')
    edit(task)
  }
  return (
    <>
      <header className="tools-heading">
        <h1>{title}</h1>
        {!editing && (
          <button className="tools-btn tools-primary" onClick={() => begin(empty)}>
            <Plus size={16} />
            {t('สร้างงาน', 'New task')}
          </button>
        )}
      </header>
      <p className="tools-intro">
        {t(
          'บันทึกตารางไว้ในเบราว์เซอร์นี้ กดเริ่มแชตเมื่อต้องการใช้คำสั่ง ไม่มีการรันอัตโนมัติ',
          'Schedules are saved in this browser. Start each chat manually. No tasks run in the background.',
        )}
      </p>
      {warning}
      {editing ? (
        <form className="tools-panel tools-form" onSubmit={submit}>
          <h2>{editing.id ? t('แก้ไขงาน', 'Edit task') : t('สร้างงาน', 'New task')}</h2>
          <label>
            {t('ชื่องาน', 'Task name')}
            <input
              autoFocus
              required
              maxLength={100}
              value={editing.title}
              onChange={(e) => edit({ ...editing, title: e.target.value })}
            />
          </label>
          <label>
            {t('คำสั่ง', 'Prompt')}
            <textarea
              required
              rows={4}
              maxLength={8000}
              value={editing.prompt}
              onChange={(e) => edit({ ...editing, prompt: e.target.value })}
            />
          </label>
          <div className="tools-fields">
            <label>
              {t('ทำซ้ำ', 'Repeat')}
              <select
                value={editing.repeat}
                onChange={(e) => edit({ ...editing, repeat: e.target.value as Task['repeat'] })}
              >
                {Object.entries(repeat).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {editing.repeat === 'weekly' && (
              <label>
                {t('วัน', 'Day')}
                <select
                  value={editing.day}
                  onChange={(e) => edit({ ...editing, day: Number(e.target.value) })}
                >
                  {days.map((day, i) => (
                    <option key={day} value={i}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {t('เวลาท้องถิ่น', 'Local time')}
              <input
                required
                type="time"
                value={editing.time}
                onChange={(e) => edit({ ...editing, time: e.target.value })}
              />
            </label>
          </div>
          <div className="tools-actions">
            <button type="button" className="tools-btn" onClick={() => edit(null)}>
              {t('ยกเลิก', 'Cancel')}
            </button>
            <button
              className="tools-btn tools-primary"
              disabled={!editing.title.trim() || !editing.prompt.trim()}
            >
              {t('บันทึก', 'Save')}
            </button>
          </div>
        </form>
      ) : tasks.length ? (
        <div className="tools-list">
          {tasks.map((item) => (
            <article key={item.id} className="tools-panel tools-task">
              <header>
                <CalendarClock size={19} />
                <h2>{item.title}</h2>
                <Toggle
                  label={item.title}
                  on={item.enabled}
                  toggle={() =>
                    save(
                      tasks.map((task) =>
                        task.id === item.id ? { ...task, enabled: !task.enabled } : task,
                      ),
                    )
                  }
                />
              </header>
              <small>
                {item.enabled ? '' : t('หยุดไว้ · ', 'Paused · ')}
                {item.repeat === 'weekly'
                  ? (en ? 'Every ' : 'ทุกวัน') + days[item.day]
                  : repeat[item.repeat]}{' '}
                · {item.time}
              </small>
              <p>{item.prompt}</p>
              {deleting === item.id ? (
                <div className="tools-actions">
                  <span>{t('ลบงานนี้ใช่ไหม', 'Delete this task?')}</span>
                  <button className="tools-btn" onClick={() => setDeleting('')}>
                    {t('ยกเลิก', 'Cancel')}
                  </button>
                  <button
                    className="tools-btn tools-danger"
                    onClick={() => {
                      save(tasks.filter((task) => task.id !== item.id))
                      setDeleting('')
                    }}
                  >
                    {t('ลบงาน', 'Delete')}
                  </button>
                </div>
              ) : (
                <div className="tools-actions">
                  <button className="tools-btn" onClick={() => begin(item)}>
                    <Pencil size={15} />
                    {t('แก้ไข', 'Edit')}
                  </button>
                  <button className="tools-btn" onClick={() => setDeleting(item.id)}>
                    <Trash2 size={15} />
                    {t('ลบ', 'Delete')}
                  </button>
                  <button
                    className="tools-btn tools-primary"
                    disabled={!item.enabled}
                    onClick={() => start(item.prompt)}
                  >
                    <Play size={15} />
                    {t('เริ่มแชต', 'Run now')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <>
          <h2>{t('ลองเริ่มจากตัวอย่าง', 'Start with a template')}</h2>
          <div className="tools-grid">
            {examples.map((task) => (
              <button key={task.title} className="tools-card tools-panel" onClick={() => begin(task)}>
                <CalendarClock size={21} />
                <strong>{task.title}</strong>
                <small>
                  {repeat[task.repeat]} · {task.time}
                </small>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}

function Discover({ en, start }: PageProps) {
  const t = localize(en)
  const [filter, setFilter] = useState(0)
  const filters = [
    t('ทั้งหมด', 'All'),
    t('การเขียน', 'Writing'),
    t('การทำงาน', 'Productivity'),
    t('โค้ด', 'Code'),
  ]
  const ideas = [
    {
      group: 1,
      icon: FilePenLine,
      title: t('เริ่มต้นบทความ', 'Outline an article'),
      prompt: t(
        'เขียนบทความเรื่องการอ่านหนังสือวันละสิบนาที',
        'Write an article about reading for ten minutes a day',
      ),
    },
    {
      group: 2,
      icon: ClipboardList,
      title: t('จัดเวลาให้โปรเจกต์', 'Make time for a project'),
      prompt: t(
        'วางแผนทำโปรเจกต์ส่วนตัวให้เสร็จในหนึ่งสัปดาห์',
        'Plan a week for my first personal project',
      ),
    },
    {
      group: 3,
      icon: Globe,
      title: t('สร้างเว็บไซต์', 'Build a website'),
      prompt: t('สร้างหน้าเว็บสำหรับสมุดบันทึกการเดินทาง', 'Build a landing page for a travel journal'),
    },
    {
      group: 1,
      icon: Lightbulb,
      title: t('คิดหัวข้อใหม่', 'Find a fresh angle'),
      prompt: t(
        'คิดไอเดียเรื่องการลองทำสวนครัวครั้งแรก',
        'Brainstorm ideas for a first-time gardening story',
      ),
    },
    {
      group: 2,
      icon: Mail,
      title: t('เขียนถึงทีม', 'Message your team'),
      prompt: t(
        'ร่างอีเมลขอความคิดเห็นเกี่ยวกับงานฉบับแรก',
        'Draft an email to request feedback on my first draft',
      ),
    },
    {
      group: 3,
      icon: CodeXml,
      title: t('ทดลองใช้ Python', 'Try Python'),
      prompt: t(
        'เขียนโค้ด Python นับคำที่ปรากฏบ่อยที่สุดในประโยคภาษาอังกฤษ',
        'Write Python code to count the most frequent words in English text',
      ),
    },
  ]
  return (
    <>
      <h1>{t('สำรวจ', 'Discover')}</h1>
      <p className="tools-intro">
        {t(
          'เลือกตัวอย่าง แล้วปรับคำสั่งในแชตได้ก่อนส่ง',
          'Pick a prompt and make it your own before sending.',
        )}
      </p>
      <div className="tools-tabs">
        {filters.map((name, i) => (
          <button
            key={name}
            className="tools-btn"
            aria-pressed={filter === i}
            onClick={() => setFilter(i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="tools-grid">
        {ideas
          .filter((x) => !filter || x.group === filter)
          .map(({ icon: Icon, title, prompt }) => (
            <button key={title} className="tools-card tools-panel" onClick={() => start(prompt)}>
              <Icon size={22} />
              <strong>{title}</strong>
              <small>{prompt}</small>
              <ArrowRight size={17} />
            </button>
          ))}
      </div>
    </>
  )
}

function Plugins({ en, start }: PageProps) {
  const t = localize(en)
  const [active, save, warning] = useLocal<string[]>(
    'plugins',
    [],
    (x) => (Array.isArray(x) ? x.filter((id) => typeof id === 'string') : []),
    t,
  )
  const [entry, setEntry] = useState<Record<string, string>>({})
  const options = [
    {
      id: 'notes',
      icon: NotebookPen,
      title: t('คัดประเด็น', 'Note excerpts'),
      desc: t('คัดประโยคสำคัญจากข้อความสั้น ๆ', 'Extract sentences from your notes.'),
      placeholder: t('วางบันทึกไว้ที่นี่', 'Paste notes here'),
      prefix: t('สรุปข้อความต่อไปนี้\n', 'Summarize the following text\n'),
    },
    {
      id: 'web',
      icon: Globe,
      title: t('เว็บหน้าเดียว', 'Page starter'),
      desc: t('เริ่มร่างไฟล์ HTML จากชื่อโปรเจกต์', 'Start a single HTML file with a project title.'),
      placeholder: t('ชื่อเว็บไซต์', 'Site title'),
      prefix: t('สร้างหน้าเว็บสำหรับ', 'Build a landing page for '),
    },
    {
      id: 'plan',
      icon: CalendarClock,
      title: t('แผนประจำสัปดาห์', 'Weekly planner'),
      desc: t('แบ่งเป้าหมายออกเป็นกิจกรรมในเจ็ดวัน', 'Turn a goal into a seven-day plan.'),
      placeholder: t('เป้าหมายของคุณ', 'Your goal'),
      prefix: t('วางแผน', 'Plan '),
    },
  ]
  return (
    <>
      <h1>{t('ปลั๊กอิน', 'Plugins')}</h1>
      <p className="tools-intro">
        {t(
          'เครื่องมือจำลองในเครื่องสำหรับเตรียมคำสั่ง ไม่เชื่อมต่อบริการภายนอก',
          'Local prompt helpers for this demo. No external services are connected.',
        )}
      </p>
      {warning}
      <div className="tools-list">
        {options.map(({ id, icon: Icon, title, desc, placeholder, prefix }) => {
          const enabled = active.includes(id)
          const value = entry[id] || ''
          return (
            <article className="tools-panel tools-plugin" key={id}>
              <header>
                <Icon size={21} />
                <div>
                  <h2>{title}</h2>
                  <small>{desc}</small>
                </div>
                <Toggle
                  on={enabled}
                  label={title}
                  toggle={() => save(enabled ? active.filter((k) => k !== id) : [...active, id])}
                />
              </header>
              {enabled && (
                <form
                  className="tools-plugin-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (value.trim()) start(prefix + value.trim())
                  }}
                >
                  <textarea
                    aria-label={placeholder}
                    placeholder={placeholder}
                    rows={id === 'notes' ? 4 : 1}
                    maxLength={id === 'notes' ? 8000 : 150}
                    value={value}
                    onChange={(e) => setEntry({ ...entry, [id]: e.target.value })}
                  />
                  <button className="tools-btn tools-primary" disabled={!value.trim()}>
                    {t('เปิดในแชต', 'Open in chat')}
                    <ArrowRight size={15} />
                  </button>
                </form>
              )}
            </article>
          )
        })}
      </div>
    </>
  )
}

function Duet({ en, start }: PageProps) {
  const t = localize(en)
  const empty = { original: '', revision: '' }
  const [draft, save, warning] = useLocal<Draft>(
    'duet',
    empty,
    (x) => {
      const stored = x as Draft
      return typeof stored?.original === 'string' && typeof stored.revision === 'string' ? stored : empty
    },
    t,
  )
  const source = draft.revision.trim() || draft.original.trim()
  return (
    <>
      <h1>Croc Duet</h1>
      <p className="tools-intro">
        {t(
          'วางต้นฉบับแล้วเขียนฉบับใหม่ข้างกัน ข้อความจะบันทึกในเบราว์เซอร์นี้',
          'Write two drafts side by side. Your text is saved in this browser.',
        )}
      </p>
      {warning}
      <div className="tools-grid tools-desk">
        {(['original', 'revision'] as const).map((key, i) => (
          <label className="tools-panel" key={key}>
            {i ? t('ฉบับแก้ไข', 'Revision') : t('ต้นฉบับ', 'Original')}
            <textarea
              placeholder={
                i
                  ? t('เขียนฉบับใหม่ที่นี่', 'Start a revision')
                  : t('วางต้นฉบับที่นี่', 'Paste your first draft')
              }
              value={draft[key]}
              maxLength={16000}
              onChange={(e) => save({ ...draft, [key]: e.target.value })}
            />
            <small>
              {draft[key].length.toLocaleString('en-US')} {t('ตัวอักษร', 'characters')}
            </small>
          </label>
        ))}
      </div>
      <div className="tools-actions">
        <button
          className="tools-btn"
          disabled={!draft.original || !!draft.revision}
          onClick={() => save({ ...draft, revision: draft.original })}
        >
          <Rows2 size={15} />
          {t('คัดลอกต้นฉบับ', 'Copy to revision')}
        </button>
        <button
          className="tools-btn tools-primary"
          disabled={!source}
          onClick={() => start(t('สรุปข้อความต่อไปนี้\n', 'Summarize the following text\n') + source)}
        >
          {draft.revision.trim()
            ? t('สรุปฉบับแก้ไขในแชต', 'Summarize revision')
            : t('สรุปต้นฉบับในแชต', 'Summarize original')}
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  )
}

export function Tools({ section, en, start }: Props) {
  const Page = { tasks: Tasks, discover: Discover, plugins: Plugins, duet: Duet }[section]
  return (
    <div className="tools-scroll">
      <div className="tools-wrap">
        <Page en={en} start={start} />
      </div>
    </div>
  )
}
