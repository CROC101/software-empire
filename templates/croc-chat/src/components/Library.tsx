import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Check,
  CodeXml,
  Download,
  FileText,
  GalleryVerticalEnd,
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
        : tr('คลังของคุณ', 'Your library')
  const works = data.chats.flatMap((c) =>
    c.messages.filter((m) => m.artifact && match(m.artifact.title)).map((m) => ({ c, m })),
  )
  const filtered = data.projects.filter((p) => match(p.title + ' ' + p.description))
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
              {view === 'library' ? tr('สร้างอาร์ติแฟกต์', 'New artifact') : tr('แชตใหม่', 'New chat')}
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
            placeholder={tr('ค้นหา', 'Search')}
          />
        </label>
        {view === 'projects' ? (
          <div className="folders">
            {filtered.map((p) => (
              <article key={p.id}>
                <button onClick={() => go('project', p.id)}>
                  <GalleryVerticalEnd />
                  <b>{p.title}</b>
                  <p>{p.description}</p>
                  <small>
                    {data.chats.filter((c) => c.project === p.id).length} {tr('แชต', 'chats')}
                  </small>
                </button>
                <ProjectOptions w={w} p={p} />
              </article>
            ))}
            {!filtered.length && <p className="emptyText">{tr('ไม่พบโปรเจกต์', 'No projects found')}</p>}
          </div>
        ) : view === 'library' ? (
          <div className="folders">
            {works.map(({ c, m }) => (
              <article key={m.id}>
                <button
                  onClick={() => {
                    w.select(c)
                    w.setArtifactId(m.id)
                  }}
                >
                  {m.artifact!.type === 'code' ? <CodeXml /> : <FileText />}
                  <b>{m.artifact!.title}</b>
                  <p>{c.title}</p>
                  <small>{m.artifact!.language || tr('เอกสาร', 'Document')}</small>
                </button>
              </article>
            ))}
            {!works.length && (
              <p className="emptyText">{tr('ไม่พบอาร์ติแฟกต์', 'No artifacts found')}</p>
            )}
          </div>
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

export function Modals({ w }: { w: Controller }) {
  const { tr, en, modal: m, data, settings: s, prefs, open, target, item } = w
  const p = data.projects.find((x) => x.id === target)
  const [q, setQ] = useState(
    m === 'renameChat' ? item?.title || '' : m === 'settings' ? s.name : p?.title || '',
  )
  const [desc, setDesc] = useState(p?.description || '')
  const [notes, setNotes] = useState(m === 'settings' ? s.personal : p?.instructions || '')
  const close = () => open(null)
  const frame = (title: string, body: ReactNode) => (
    <Dialog en={en} title={title} close={close}>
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
  if (m === 'settings')
    return frame(
      tr('การตั้งค่า', 'Settings'),
      <>
        <label>
          {tr('ชื่อที่แสดง', 'Display name')}
          <input data-focus value={q} maxLength={48} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label>
          {tr('ความต้องการส่วนตัว', 'Preferences')}
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={tr('ควรตอบคุณในรูปแบบไหน', 'How should replies be written?')}
          />
        </label>
        <div className="setting">
          <span>{tr('ภาษา', 'Language')}</span>
          <select
            aria-label="Language"
            value={en ? 'en' : 'th'}
            onChange={(e) => prefs({ en: e.target.value === 'en' })}
          >
            <option value="th">ไทย</option>
            <option value="en">English</option>
          </select>
        </div>
        <div className="setting">
          <span>{tr('ลักษณะที่ปรากฏ', 'Appearance')}</span>
          <select
            aria-label="Theme"
            value={s.theme}
            onChange={(e) => prefs({ theme: e.target.value as typeof s.theme })}
          >
            <option value="dark">{tr('มืด', 'Dark')}</option>
            <option value="light">{tr('สว่าง', 'Light')}</option>
            <option value="system">{tr('ระบบ', 'System')}</option>
          </select>
        </div>
        <label className="setting">
          {tr('กด Enter เพื่อส่ง', 'Enter to send')}
          <input
            type="checkbox"
            checked={s.enter}
            onChange={(e) => prefs({ enter: e.target.checked })}
          />
        </label>
        <button
          className="linkBtn"
          onClick={() => download('local-chats.json', JSON.stringify(data, null, 2))}
        >
          <Download />
          {tr('ส่งออกแชตและโปรเจกต์', 'Export chats and projects')}
        </button>
        <p className="faint">
          {tr(
            'ภาษา ธีม และปุ่ม Enter มีผลทันที ชื่อและความต้องการส่วนตัวมีผลเมื่อบันทึก',
            'Language, appearance and Enter apply immediately. Save to update name and preferences.',
          )}
        </p>
        {actions(() => {
          prefs({ name: q.trim(), personal: notes })
          close()
        })}
      </>,
    )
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
            placeholder={tr('ค้นหาชื่อหรือข้อความ', 'Find a title or message')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches[0]) w.select(matches[0])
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
                'แชตและอาร์ติแฟกต์ที่เกี่ยวข้องจะถูกลบจากอุปกรณ์นี้',
                'The chat and its artifacts will be removed from this browser.',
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
