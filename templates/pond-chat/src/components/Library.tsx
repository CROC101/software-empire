import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Database,
  Image as ImageIcon,
  Info,
  Settings2,
  SlidersHorizontal,
  Check,
  CodeXml,
  Download,
  FileText,
  Folder,
  MessageCircle,
  Monitor,
  Pencil,
  Plus,
  Search,
} from 'lucide-react'
import {
  download,
  searchChats,
  styles,
  styleLabels,
  uid,
  type Chat,
  type Project,
} from '@/lib/workspace'
import { ChatOptions, ProjectOptions, navigation } from './Sidebar'
import { Dialog, Option } from './ui'
import type { Controller } from './useWorkspace'

function Rows({ chats, w, simple = false }: { chats: Chat[]; w: Controller; simple?: boolean }) {
  return (
    <div className="chatRows">
      {chats.map((c) => (
        <div className="chatRow" key={c.id}>
          <button onClick={() => w.select(c)}>
            <MessageCircle />
            <span>
              {c.title}
              {!simple && <small>{c.messages[0]?.text}</small>}
            </span>
          </button>
          {simple ? <ArrowRight size={15} /> : <ChatOptions w={w} c={c} />}
        </div>
      ))}
      {!chats.length && <p className="emptyText">{w.tr('ไม่พบแชต', 'No chats found')}</p>}
    </div>
  )
}
type LibraryEntry = {
  key: string
  chat: Chat
  title: string
  type: 'canvas' | 'file'
  language?: string
  text?: string
  image?: string
  open: () => void
}

function Collection({ w, query }: { w: Controller; query: string }) {
  const { tr } = w
  const [filter, setFilter] = useState<'all' | 'canvas' | 'file'>('all')
  const items: LibraryEntry[] = []
  for (const chat of w.data.chats) {
    for (const message of chat.messages) {
      const work = message.artifact
      const key = chat.id + '-' + message.id
      if (work) {
        items.push({
          key,
          chat,
          title: work.title,
          type: 'canvas',
          language: work.language,
          text: work.content,
          open: () => {
            w.select(chat)
            w.setArtifactId(message.id)
          },
        })
      }
      message.files?.forEach((file, i) => {
        items.push({
          key: key + '-file-' + i,
          chat,
          title: file.name,
          type: 'file',
          image: file.image,
          text: file.content,
          open: () => w.showFile(file),
        })
      })
    }
  }
  const filters = [
    ['all', tr('ทั้งหมด', 'All')],
    ['canvas', tr('แคนวาส', 'Canvases')],
    ['file', tr('ไฟล์ที่อัปโหลด', 'Uploads')],
  ] as const
  const keywords = query.toLowerCase().trim().split(/\s+/)
  const matches = items.filter((entry) => {
    if (filter !== 'all' && entry.type !== filter) return false
    const fields = [entry.title, entry.language, entry.chat.title, entry.text].join(' ').toLowerCase()
    return keywords.every((k) => fields.includes(k))
  })
  return (
    <>
      <div className="shelfFilters" role="group" aria-label={tr('กรองคลัง', 'Filter library')}>
        {filters.map(([id, title]) => (
          <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {title}
          </button>
        ))}
      </div>
      <div className="folders shelf">
        {matches.map((entry) => {
          const Glyph = entry.image ? ImageIcon : entry.language ? CodeXml : FileText
          const type = entry.type === 'canvas' ? tr('แคนวาส', 'Canvas') : tr('อัปโหลด', 'Upload')
          return (
            <article key={entry.key}>
              <button onClick={entry.open} title={entry.title}>
                <span className="shelfPaper" aria-hidden="true">
                  {entry.image ? (
                    <img src={entry.image} alt="" />
                  ) : (
                    <span className={entry.language ? 'codeSnippet' : ''}>
                      {entry.text?.slice(0, 500).replace(/^#+\s*/gm, '') || entry.title}
                    </span>
                  )}
                </span>
                <span className="shelfMeta">
                  <Glyph />
                  <span>
                    <b>{entry.title}</b>
                    <small>{[type, entry.language?.toUpperCase()].filter(Boolean).join(' · ')}</small>
                  </span>
                </span>
              </button>
              <button
                className="shelfOrigin"
                onClick={() => w.select(entry.chat)}
                title={tr('เปิดแชตต้นทาง', 'Open source chat') + ' · ' + entry.chat.title}
              >
                <MessageCircle />
                <span>{entry.chat.title}</span>
                <ArrowUpRight />
              </button>
            </article>
          )
        })}
      </div>
      {!matches.length && (
        <p className="emptyText" role="status">
          {query.trim()
            ? tr('ไม่พบไฟล์หรือแคนวาสที่ตรงกับคำค้น', 'No matching files or canvases')
            : filter === 'file'
              ? tr('ไฟล์ที่แนบในแชตจะปรากฏที่นี่', 'Files you attach to chats will appear here.')
              : tr('แคนวาสที่บันทึกจากแชตจะปรากฏที่นี่', 'Canvases saved in chats will appear here.')}
        </p>
      )}
    </>
  )
}

export function Library({ w }: { w: Controller }) {
  const { tr, view, data, project, open, go } = w
  const [q, setQ] = useState('')
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase())
  const projectView = view === 'project' && project
  const title = projectView
    ? project.title
    : view === 'history'
      ? tr('แชตทั้งหมด', 'All chats')
      : view === 'projects'
        ? tr('โปรเจกต์', 'Projects')
        : tr('คลังไฟล์', 'Library')
  const filtered = data.projects.filter((p) => match(p.title + ' ' + p.description))
  const projectCounts = new Map<string, number>()
  for (const chat of data.chats) {
    if (chat.project) projectCounts.set(chat.project, (projectCounts.get(chat.project) ?? 0) + 1)
  }
  return (
    <section className="directory scroll">
      <div className="inner">
        {projectView && (
          <button className="backlink" onClick={() => go('projects')}>
            ‹ {tr('โปรเจกต์', 'Projects')}
          </button>
        )}
        <div className="pageHead">
          <h1>{title}</h1>
          {view === 'projects' ? (
            <button className="solid" onClick={() => open('newProject')}>
              <Plus />
              {tr('โปรเจกต์ใหม่', 'New project')}
            </button>
          ) : (
            <button
              className="solid"
              onClick={() =>
                w.start(
                  view === 'library' ? tr('สร้างหน้าเว็บสำหรับ', 'Build a landing page for ') : '',
                  projectView ? project.id : '',
                )
              }
            >
              <Plus />
              {view === 'library' ? tr('สร้างแคนวาส', 'New canvas') : tr('แชตใหม่', 'New chat')}
            </button>
          )}
        </div>
        {projectView && (
          <div className="summary">
            <p>{project.description}</p>
            <button className="sub" onClick={() => open('editProject', project.id)}>
              <Pencil />
              {tr('แก้ไขโปรเจกต์', 'Edit project')}
            </button>
          </div>
        )}
        <label className="searchBox">
          <Search />
          <input
            aria-label={tr('ค้นหาในหน้านี้', 'Search this view')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder={
              view === 'library'
                ? tr('ค้นหาไฟล์ แคนวาส หรือแชต', 'Search files, canvases or chats')
                : tr('ค้นหา', 'Search')
            }
          />
        </label>
        {view === 'projects' ? (
          <div className="folders">
            {filtered.map((p) => (
              <article key={p.id}>
                <button onClick={() => go('project', p.id)}>
                  <Folder />
                  <b>{p.title}</b>
                  <p>{p.description}</p>
                  <small>
                    {projectCounts.get(p.id) ?? 0}{' '}
                    {tr('แชต', projectCounts.get(p.id) === 1 ? 'chat' : 'chats')}
                  </small>
                </button>
                <ProjectOptions w={w} p={p} />
              </article>
            ))}
            {!filtered.length && <p className="emptyText">{tr('ไม่พบโปรเจกต์', 'No projects found')}</p>}
          </div>
        ) : view === 'library' ? (
          <Collection w={w} query={q} />
        ) : (
          <Rows
            w={w}
            chats={searchChats(
              projectView ? data.chats.filter((c) => c.project === project.id) : data.chats,
              q,
            )}
          />
        )}
      </div>
    </section>
  )
}

function SettingsDialog({ w }: { w: Controller }) {
  const { tr, en, settings: s, data, prefs } = w
  const [section, setSection] = useState(0)
  const [name, setName] = useState(s.name)
  const [notes, setNotes] = useState(s.personal)
  const tabs = [
    { label: tr('ทั่วไป', 'General'), Icon: Settings2 },
    { label: tr('การปรับแต่ง', 'Personalization'), Icon: SlidersHorizontal },
    { label: tr('การควบคุมข้อมูล', 'Data controls'), Icon: Database },
    { label: tr('เกี่ยวกับ', 'About'), Icon: Info },
  ]
  const close = () => w.open(null)
  const title = tr('การตั้งค่า', 'Settings')
  const save = () => {
    if (!name.trim()) return
    prefs({ name: name.trim(), personal: notes })
    close()
  }
  return (
    <Dialog className="preferences" en={en} close={close} title={title}>
      <div
        className="prefTabs"
        role="tablist"
        aria-label={title}
        aria-orientation="vertical"
        onKeyDown={(e) => {
          const move: Record<string, number> = {
            ArrowDown: 1,
            ArrowRight: 1,
            ArrowUp: -1,
            ArrowLeft: -1,
          }
          if (!Object.hasOwn(move, e.key) && e.key !== 'Home' && e.key !== 'End') return
          e.preventDefault()
          const index =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (section + move[e.key] + tabs.length) % tabs.length
          setSection(index)
          e.currentTarget.querySelectorAll<HTMLButtonElement>('button')[index]?.focus()
        }}
      >
        {tabs.map(({ Icon, label }, i) => (
          <button
            id={'settings-tab-' + i}
            key={i}
            role="tab"
            aria-selected={section === i}
            tabIndex={section === i ? 0 : -1}
            aria-controls="settings-content"
            onClick={() => setSection(i)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <section
        id="settings-content"
        className="prefPane"
        role="tabpanel"
        aria-labelledby={'settings-tab-' + section}
      >
        <h3>{tabs[section].label}</h3>
        <div className="prefBody" key={section}>
          {section === 0 && (
            <>
              <label className="setting">
                {tr('ลักษณะที่ปรากฏ', 'Appearance')}
                <select
                  aria-label="Theme"
                  value={s.theme}
                  onChange={(e) => prefs({ theme: e.target.value as typeof s.theme })}
                >
                  <option value="system">{tr('ตามระบบ', 'System')}</option>
                  <option value="dark">{tr('มืด', 'Dark')}</option>
                  <option value="light">{tr('สว่าง', 'Light')}</option>
                </select>
              </label>
              <label className="setting">
                {tr('ภาษา', 'Language')}
                <select
                  aria-label="Language"
                  value={en ? 'en' : 'th'}
                  onChange={(e) => prefs({ en: e.target.value === 'en' })}
                >
                  <option value="th">ไทย</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="setting">
                {tr('กด Enter เพื่อส่ง', 'Enter to send')}
                <input
                  type="checkbox"
                  role="switch"
                  checked={s.enter}
                  onChange={(e) => prefs({ enter: e.target.checked })}
                />
              </label>
              <label className="prefText">
                {tr('ชื่อที่แสดง', 'Display name')}
                <input
                  data-focus
                  value={name}
                  maxLength={48}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) save()
                  }}
                />
              </label>
            </>
          )}
          {section === 1 && (
            <>
              <label className="setting">
                {tr('รูปแบบการตอบ', 'Response style')}
                <select value={s.style} onChange={(e) => prefs({ style: e.target.value })}>
                  {styles.map((style, i) => (
                    <option key={style} value={style}>
                      {tr(styleLabels[i], style)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="setting">
                {tr('ใช้บริบทในแชตนี้', 'Use this chat’s context')}
                <input
                  type="checkbox"
                  role="switch"
                  checked={s.memory}
                  onChange={(e) => prefs({ memory: e.target.checked })}
                />
              </label>
              <label className="setting">
                {tr('เปิดแคนวาสอัตโนมัติ', 'Open Canvas automatically')}
                <input
                  type="checkbox"
                  role="switch"
                  checked={s.auto}
                  onChange={(e) => prefs({ auto: e.target.checked })}
                />
              </label>
              <label className="prefText">
                {tr('คำสั่งแบบกำหนดเอง', 'Custom instructions')}
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={tr(
                    'คุณอยากให้ Pond ตอบแบบไหน',
                    'How would you like Pond to respond?',
                  )}
                />
              </label>
            </>
          )}
          {section === 2 && (
            <>
              <div className="setting">
                {tr('แชตที่บันทึกไว้', 'Saved chats')}
                <span>{data.chats.length}</span>
              </div>
              <div className="setting">
                {tr('โปรเจกต์', 'Projects')}
                <span>{data.projects.length}</span>
              </div>
              <p className="faint">
                {tr(
                  'ประวัติแชตและไฟล์แนบเก็บไว้ในเบราว์เซอร์นี้ หากล้างข้อมูลเว็บไซต์ ประวัติที่บันทึกไว้จะหายไป แชตชั่วคราวจะไม่รวมอยู่ในไฟล์ส่งออก',
                  'Chat history and attachments are stored in this browser. Clearing site data removes them. Temporary chats are excluded from exports.',
                )}
              </p>
              <button
                className="sub prefExport"
                onClick={() => download('pond-chat.json', JSON.stringify(data, null, 2))}
              >
                <Download />
                {tr('ส่งออกข้อมูลเป็น JSON', 'Export data as JSON')}
              </button>
            </>
          )}
          {section === 3 && (
            <>
              <div className="setting">
                <strong>Pond Chat</strong>
                <span>1.0</span>
              </div>
              <p className="faint">
                {tr(
                  'เทมเพลตนี้ใช้คำตอบจำลองในเครื่อง ไม่มีการเชื่อมบัญชีหรือเรียกใช้โมเดลจริง',
                  'This independent template simulates replies locally. It uses no connected account and no real AI model.',
                )}
              </p>
              <p className="faint">{tr('ตัวอย่างคำสั่งที่ลองใช้ได้', 'Try a sample prompt')}</p>
              {[
                tr('สร้างหน้าเว็บสำหรับสมุดเดินทาง', 'Build a landing page for a travel journal'),
                tr('วางแผนโปรเจกต์หนึ่งสัปดาห์', 'Plan a one-week project'),
              ].map((prompt) => (
                <Option key={prompt} action={() => w.start(prompt)} icon={<ArrowRight />}>
                  {prompt}
                </Option>
              ))}
            </>
          )}
        </div>
        <div className="actions">
          <span className="prefNote">
            {name.trim()
              ? tr(
                  'บันทึกชื่อและคำสั่ง ส่วนอื่นมีผลทันที',
                  'Save your name and instructions. Other changes apply immediately.',
                )
              : tr('กรอกชื่อในแท็บทั่วไป', 'Add your name in General.')}
          </span>
          <button className="solid" disabled={!name.trim()} onClick={save}>
            {tr('บันทึก', 'Save')}
          </button>
        </div>
      </section>
    </Dialog>
  )
}

export function Modals({ w }: { w: Controller }) {
  const { tr, en, modal: m, data, settings: s, prefs, open, target, item } = w
  const p = data.projects.find((x) => x.id === target)
  const [q, setQ] = useState(m === 'renameChat' ? item?.title || '' : p?.title || '')
  const [desc, setDesc] = useState(p?.description || '')
  const [notes, setNotes] = useState(p?.instructions || '')
  const close = () => open(null)
  const frame = (title: string, body: ReactNode) => (
    <Dialog
      en={en}
      title={title}
      close={close}
      className={m === 'search' ? 'chatSearch' : m === 'files' ? 'fileDialog' : ''}
    >
      {body}
    </Dialog>
  )
  const actions = (action: () => void, label = tr('บันทึก', 'Save'), danger = false) => (
    <div className="actions">
      <button type="button" className="sub" onClick={close}>
        {tr('ยกเลิก', 'Cancel')}
      </button>
      <button
        type="button"
        className={danger ? 'destroy' : 'solid'}
        disabled={!danger && !q.trim()}
        onClick={action}
      >
        {label}
      </button>
    </div>
  )
  if (m === 'settings') return <SettingsDialog w={w} />
  if (m === 'editNav')
    return frame(
      tr('แก้ไขแถบด้านข้าง', 'Edit sidebar'),
      <>
        {navigation.map((n) => (
          <label className="setting" key={n.key}>
            {tr(n.th, n.label)}
            <input
              type="checkbox"
              checked={!s.hidden.includes(n.key)}
              onChange={() =>
                prefs({
                  hidden: s.hidden.includes(n.key)
                    ? s.hidden.filter((k) => k !== n.key)
                    : [...s.hidden, n.key],
                })
              }
            />
          </label>
        ))}
        <p className="faint">
          {tr('เมนูที่ซ่อนอยู่จะแสดงใน “เพิ่มเติม”', 'Hidden pages appear in More.')}
        </p>
      </>,
    )
  if (m === 'search') {
    const matches = searchChats(data.chats, q)
    return frame(
      tr('ค้นหาแชต', 'Search chats'),
      <>
        <label className="searchBox">
          <Search />
          <input
            data-focus
            aria-label={tr('ค้นหาชื่อหรือข้อความ', 'Find a title or message')}
            placeholder={tr('ค้นหาชื่อหรือข้อความ', 'Find a title or message')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && matches[0]) w.select(matches[0])
            }}
          />
        </label>
        <Rows w={w} chats={matches} simple />
      </>,
    )
  }
  if (m === 'newProject' || m === 'editProject') {
    function save() {
      const next: Project = {
        id: p?.id || uid(),
        title: q.trim(),
        description: desc,
        instructions: notes,
        pinned: p?.pinned || false,
      }
      w.saveProject(next)
      if (target === 'composer') w.chooseProject(next.id)
      else w.go('project', next.id)
    }
    return frame(
      m === 'newProject' ? tr('สร้างโปรเจกต์', 'Create project') : tr('แก้ไขโปรเจกต์', 'Edit project'),
      <>
        <label>
          {tr('ชื่อโปรเจกต์', 'Project name')}
          <input data-focus value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label>
          {tr('คำอธิบาย', 'Description')}
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <label>
          {tr('คำสั่งสำหรับโปรเจกต์', 'Project instructions')}
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        {actions(
          save,
          m === 'newProject' ? tr('สร้างโปรเจกต์', 'Create project') : tr('บันทึก', 'Save'),
        )}
      </>,
    )
  }
  if (m === 'deleteChat' || m === 'deleteProject')
    return frame(
      m === 'deleteChat'
        ? tr('ลบแชตนี้ไหม', 'Delete this chat?')
        : tr('ลบโปรเจกต์นี้ไหม', 'Delete this project?'),
      <>
        <p>{item?.title || p?.title}</p>
        <p className="faint">
          {m === 'deleteChat'
            ? tr(
                'แชตและแคนวาสที่เกี่ยวข้องจะถูกลบจากอุปกรณ์นี้',
                'The chat and its canvases will be removed from this browser.',
              )
            : tr(
                'แชตในโปรเจกต์นี้จะยังอยู่ในรายการแชต',
                'Chats in the project will stay in your chat history.',
              )}
        </p>
        {actions(m === 'deleteChat' ? w.deleteChat : w.deleteProject, tr('ลบ', 'Delete'), true)}
      </>,
    )
  if (m === 'renameChat' && item) {
    const save = () => {
      if (q.trim()) {
        w.updateChat(item.id, { title: q.trim() })
        close()
      }
    }
    return frame(
      tr('เปลี่ยนชื่อแชต', 'Rename chat'),
      <>
        <input
          data-focus
          aria-label={tr('ชื่อแชต', 'Chat name')}
          value={q}
          maxLength={120}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
          }}
          onChange={(e) => setQ(e.target.value)}
        />
        {actions(save)}
      </>,
    )
  }
  if (m === 'moveChat' && item)
    return frame(
      tr('ย้ายไปยังโปรเจกต์', 'Move to project'),
      <>
        {[{ id: '', title: tr('ไม่มีโปรเจกต์', 'No project') }, ...data.projects].map((a) => (
          <Option
            key={a.id}
            checked={(item.project || '') === a.id}
            action={() => {
              if (w.active === item.id) w.chooseProject(a.id)
              else w.updateChat(item.id, { project: a.id })
              close()
            }}
          >
            {a.title}
          </Option>
        ))}
      </>,
    )
  if (m === 'files' && w.attachment)
    return frame(
      w.attachment.name,
      w.attachment.image ? (
        <img className="filePreview" src={w.attachment.image} alt={w.attachment.name} />
      ) : (
        <pre>{w.attachment.content}</pre>
      ),
    )
  if (m === 'styles')
    return frame(
      tr('รูปแบบการตอบ', 'Response style'),
      <>
        {styles.map((name, i) => (
          <Option
            key={name}
            action={() => {
              prefs({ style: name })
              close()
            }}
            checked={s.style === name}
          >
            {tr(styleLabels[i], name)}
          </Option>
        ))}
      </>,
    )
  if (m === 'share' && w.chat)
    return frame(
      tr('แชร์แชต', 'Share chat'),
      <>
        <p>
          {tr(
            'ลิงก์นี้ใช้ได้เฉพาะเบราว์เซอร์ที่บันทึกแชตนี้ไว้ หากต้องการส่งต่อให้ดาวน์โหลดไฟล์',
            'This link only works in the browser that saved the chat. Download the file to share elsewhere.',
          )}
        </p>
        <input
          aria-label="URL"
          value={window.location.href}
          readOnly
          onFocus={(e) => e.target.select()}
        />
        <div className="actions">
          <button className="sub" onClick={() => w.exportChat(w.chat!)}>
            <Download />
            Markdown
          </button>
          <button
            className="solid"
            onClick={() => {
              w.copy(location.href)
              close()
            }}
          >
            {tr('คัดลอกลิงก์', 'Copy link')}
          </button>
        </div>
      </>,
    )
  if (m === 'shortcuts')
    return frame(
      tr('แป้นพิมพ์ลัด', 'Keyboard shortcuts'),
      <>
        {[
          ['Ctrl K', tr('ค้นหา', 'Search')],
          ['Ctrl Shift O', tr('แชตใหม่', 'New chat')],
          ['Ctrl U', tr('เลือกไฟล์', 'Upload')],
          ['Shift Enter', tr('ขึ้นบรรทัดใหม่', 'New line')],
          ['Ctrl Enter', tr('ส่งข้อความ', 'Send')],
          ['Esc', tr('ปิดหรือหยุด', 'Close or stop')],
        ].map(([k, v]) => (
          <div className="setting" key={k}>
            {v}
            <kbd>{k}</kbd>
          </div>
        ))}
      </>,
    )
  if (m === 'devices')
    return frame(
      tr('อุปกรณ์', 'Devices'),
      <>
        <div className="setting">
          <Monitor />
          {tr('เบราว์เซอร์นี้', 'This browser')}
          <Check />
        </div>
        <p>
          {tr(
            'ข้อมูลเก็บไว้ในอุปกรณ์นี้เท่านั้น ไม่มีการเชื่อมต่อบัญชีหรือซิงก์ข้ามอุปกรณ์',
            'Data lives in this browser. No account or device syncing is connected.',
          )}
        </p>
      </>,
    )
  return frame(
    tr('วิธีใช้เทมเพลต', 'Using this template'),
    <>
      <p>
        {tr(
          'นี่คือเทมเพลตจำลองที่ไม่ได้เชื่อมกับบริการ AI ใด โมเดลและเครื่องมือเป็นตัวอย่าง ลองเลือกข้อความต่อไปนี้แล้วกดส่ง',
          'This local template is not connected to any AI service. Models and tools are simulated. Choose an example below and press Send.',
        )}
      </p>
      {[
        tr('สร้างหน้าเว็บสำหรับสมุดเดินทาง', 'Build a landing page for a travel journal'),
        tr('เขียนบทความเรื่องสวนในเมือง', 'Write a project brief for a city garden'),
        tr('วางแผนโปรเจกต์หนึ่งสัปดาห์', 'Plan a one-week project'),
      ].map((text) => (
        <Option key={text} action={() => w.start(text)} icon={<ArrowRight />}>
          {text}
        </Option>
      ))}
      <p className="faint">
        {tr(
          'แนบรูปภาพหรือไฟล์ข้อความได้สูงสุด 5 ไฟล์ ไฟล์ละ 4 MB ตัวอย่างนี้อ่านข้อความได้สูงสุด 24,000 ตัวอักษรต่อไฟล์และไม่วิเคราะห์ภาพ',
          'Attach up to 5 images or text files of 4 MB each. Text is limited to 24,000 characters per file. Images are for preview only.',
        )}
      </p>
    </>,
  )
}
