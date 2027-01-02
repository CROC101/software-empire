'use client'

import { useState, type ReactNode } from 'react'
import {
  Check,
  ChevronRight,
  Circle,
  Coffee,
  Files,
  FileText,
  Folder,
  FolderPlus,
  Image as Picture,
  Landmark,
  Link2,
  MessageCircle,
  Paperclip,
  Search,
  Store,
  Trees,
  UserRound,
} from 'lucide-react'
import type { FileItem } from '@/lib/workspace'
import type { Controller } from './useWorkspace'
import { Dialog, Option } from './ui'
import './extras.css'

type Props = { w: Controller }

function insert(w: Controller, value: string) {
  if (w.view !== 'home') {
    w.start(value)
    return
  }
  w.setDraft((previous) => (previous.trim() ? previous.trimEnd() + '\n' + value : value))
  w.open(null)
  w.focus()
}

function ProjectPicker({ w }: Props) {
  const { tr } = w
  function choose(id: string) {
    w.chooseProject(id)
    w.open(null)
    w.focus()
  }
  return (
    <>
      <div className="extra-projects">
        <Option icon={<MessageCircle />} action={() => choose('')} checked={!w.projectId}>
          {tr('ไม่เลือกโปรเจกต์', 'No project')}
        </Option>
        {w.data.projects.map((p) => (
          <Option
            key={p.id}
            icon={<Folder />}
            action={() => choose(p.id)}
            checked={p.id === w.projectId}
          >
            {p.title}
          </Option>
        ))}
      </div>
      <Option icon={<FolderPlus />} action={() => w.open('newProject', 'composer')}>
        {tr('สร้างโปรเจกต์ใหม่', 'New project')}
      </Option>
    </>
  )
}

function SpacePicker({ w }: Props) {
  const { tr } = w
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Record<string, FileItem>>({})
  const rows = w.data.chats.flatMap((chat) =>
    chat.messages.flatMap((message) => {
      const files = (message.files || []).map((file, index) => ({
        id: [chat.id, message.id, index].join('-'),
        source: chat.title,
        file,
        canvas: false,
      }))
      const canvas = message.artifact
      if (canvas)
        files.push({
          id: [chat.id, message.id, 'canvas'].join('-'),
          source: chat.title,
          file: { name: canvas.title, content: canvas.content.slice(0, 24000) },
          canvas: true,
        })
      return files
    }),
  )
  const search = query.trim().toLowerCase()
  const matches = rows.filter((row) => (row.file.name + ' ' + row.source).toLowerCase().includes(search))
  const count = Object.keys(selected).length
  const available = 5 - w.files.length
  function toggle(id: string, file: FileItem) {
    const next = { ...selected }
    if (next[id]) delete next[id]
    else if (count < available) next[id] = file
    setSelected(next)
  }
  function attach() {
    w.setFiles((old) => [...old, ...Object.values(selected)].slice(0, 5))
    w.open(null)
    w.focus()
  }
  return (
    <>
      {rows.length > 0 && (
        <label className="searchBox">
          <Search />
          <input
            data-focus
            type="search"
            aria-label={tr('ค้นหาใน Space', 'Search Space')}
            placeholder={tr('ค้นหาไฟล์หรือแชต', 'Search files or chats')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      <div className="extra-files">
        {matches.length === 0 && (
          <div className="extra-empty">
            <Files size={26} />
            <p>
              {rows.length
                ? tr('ไม่พบไฟล์ที่ค้นหา', 'No matches found.')
                : tr(
                    'ยังไม่มีไฟล์ในคลัง อัปโหลดไฟล์จากอุปกรณ์เพื่อเริ่มแชตได้เลย',
                    'Your library is empty. Upload a file from this device to start a chat.',
                  )}
            </p>
          </div>
        )}
        {matches.map(({ id, source, file, canvas }) => {
          const checked = !!selected[id]
          const FileIcon = canvas ? FileText : file.image ? Picture : Paperclip
          return (
            <button
              key={id}
              aria-pressed={checked}
              disabled={!checked && count >= available}
              onClick={() => toggle(id, file)}
            >
              <FileIcon size={18} />
              <span>
                {file.name}
                <small>
                  {canvas ? 'Canvas · ' : ''}
                  {source}
                </small>
              </span>
              <i>{checked && <Check size={14} />}</i>
            </button>
          )
        })}
      </div>
      <p className="faint" role="status">
        {available === 0
          ? tr(
              'แนบครบ 5 ไฟล์แล้ว นำไฟล์ออกก่อนเพิ่มไฟล์ใหม่',
              'You already have 5 attachments. Remove one to add another.',
            )
          : tr('ไฟล์แนบในแชต', 'Chat attachments') + ' · ' + (count + w.files.length) + '/5'}
      </p>
      <div className="actions">
        <button
          className="sub"
          disabled={!available}
          onClick={() => {
            w.open(null)
            w.pick.current?.click()
          }}
        >
          {tr('อัปโหลด', 'Upload')}
        </button>
        {rows.length > 0 && (
          <button className="solid" disabled={!count || count > available} onClick={attach}>
            {tr('แนบไฟล์', 'Attach files')}
          </button>
        )}
      </div>
    </>
  )
}

function LinkPicker({ w }: Props) {
  const { tr } = w
  const [value, setValue] = useState('')
  const text = value.trim()
  function valid() {
    try {
      const url = new URL(text)
      return /^https?:\/\//i.test(text) && !url.username && !url.password && !/\s/.test(text)
    } catch {
      return false
    }
  }
  const ready = valid()
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) insert(w, text)
      }}
    >
      <label className="searchBox">
        <Link2 />
        <input
          data-focus
          type="url"
          inputMode="url"
          required
          aria-label="URL"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://example.com"
          maxLength={4096}
        />
      </label>
      <p className="faint" role="status">
        {text && !ready
          ? tr(
              'ใส่ URL ที่ขึ้นต้นด้วย https:// หรือ http:// โดยไม่มีข้อมูลเข้าสู่ระบบ',
              'Enter an https:// or http:// address without login details.',
            )
          : tr(
              'วางลิงก์ในช่องแชตเท่านั้น เดโมนี้ไม่อ่านแท็บหรือเปิดเว็บไซต์',
              'This demo inserts the URL as text. It does not read your tabs or open the site.',
            )}
      </p>
      <div className="actions">
        <button type="button" className="sub" onClick={() => w.open(null)}>
          {tr('ยกเลิก', 'Cancel')}
        </button>
        <button className="solid" disabled={!ready}>
          {tr('เพิ่มลิงก์', 'Add link')}
        </button>
      </div>
    </form>
  )
}

function MapPicker({ w }: Props) {
  const { tr } = w
  const places = [
    {
      x: 22,
      y: 27,
      icon: Trees,
      name: tr('สวนร่มไทร', 'Banyan Park'),
      info: tr(
        'สวนเล็ก ๆ ที่มีทางเดินเลียบคลองและม้านั่งใต้ต้นไทร',
        'A canal path with quiet benches under the banyans.',
      ),
    },
    {
      x: 74,
      y: 27,
      icon: Landmark,
      name: tr('หอศิลป์บ้านช่าง', 'Artisans’ Gallery'),
      info: tr(
        'นิทรรศการภาพถ่ายในอาคารเก่าริมลานหิน',
        'A photography show in a historic courtyard building.',
      ),
    },
    {
      x: 53,
      y: 63,
      icon: Coffee,
      name: tr('ร้านกาแฟท่าเรือ', 'Pier Coffee'),
      info: tr(
        'แวะพักชิมกาแฟคั่วอ่อนที่โต๊ะริมหน้าต่าง',
        'A window seat and a cup of light-roast coffee.',
      ),
    },
    {
      x: 82,
      y: 76,
      icon: Store,
      name: tr('ตลาดประตูใต้', 'South Gate Market'),
      info: tr('ตลาดเย็นที่มีขนมท้องถิ่นและงานฝีมือ', 'An evening market with local snacks and crafts.'),
    },
  ]
  const [active, setActive] = useState(0)
  const place = places[active]
  return (
    <>
      <div className="extra-map">
        <svg viewBox="0 0 400 204" preserveAspectRatio="none" aria-hidden="true">
          <g fill="var(--block)">
            <rect x="0" y="0" width="129" height="95" rx="16" fill="var(--park)" />
            <rect x="139" y="0" width="88" height="95" rx="9" />
            <rect x="237" y="0" width="104" height="95" rx="9" />
            <rect x="350" y="0" width="66" height="95" rx="9" />
            <rect x="0" y="106" width="129" height="60" rx="9" />
            <rect x="0" y="176" width="129" height="46" rx="9" />
            <rect x="139" y="106" width="125" height="60" rx="9" />
            <rect x="139" y="176" width="125" height="46" rx="9" />
            <rect x="274" y="106" width="150" height="117" rx="9" />
          </g>
          <g fill="none">
            <path d="M0 65Q50 26 129 41M45 0Q78 60 36 95" stroke="var(--road)" strokeWidth="3" />
            <path
              d="M-10 135 C60 124 72 191 138 133 S132 41 206 -8"
              stroke="var(--water)"
              strokeWidth="26"
            />
            <path
              d="M0 100H400M232 0V100M134 100V208M0 171H269M269 100V218"
              stroke="var(--road)"
              strokeWidth="8"
            />
            <path
              d="M292 109V150H410M334 147V210M292 2V96M140 139H260"
              stroke="var(--road)"
              strokeWidth="4"
            />
          </g>
        </svg>
        {places.map(({ x, y, icon: Icon, name }, index) => (
          <button
            key={index}
            aria-label={name}
            title={name}
            aria-pressed={active === index}
            onClick={() => setActive(index)}
            style={{ left: x + '%', top: y + '%' }}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
      <div className="extra-place" aria-live="polite">
        <strong>{place.name}</strong>
        <p>{place.info}</p>
      </div>
      <p className="faint">
        {tr(
          'สถานที่สมมติสำหรับทดลองวางแผน ไม่ใช้ตำแหน่งจริงของคุณ',
          'Fictional places for trip planning. Your location is never used.',
        )}
      </p>
      <div className="actions">
        <button
          className="solid"
          onClick={() =>
            insert(
              w,
              tr('ช่วยวางแผนเที่ยวครึ่งวัน เริ่มที่', 'Plan a half-day walk starting at ') +
                place.name +
                ': ' +
                place.info,
            )
          }
        >
          {tr('ใช้ในแชต', 'Use in chat')}
        </button>
      </div>
    </>
  )
}

function Setup({ w }: Props) {
  const { tr } = w
  const steps = [
    {
      label: tr('ดูการตั้งค่าโปรไฟล์', 'Review your profile'),
      Icon: UserRound,
      action: () => w.open('settings'),
    },
    { label: tr('สำรวจไฟล์ใน Space', 'Browse Space'), Icon: Files, action: () => w.go('library') },
    {
      label: tr('ลองสร้างโปรเจกต์', 'Try creating a project'),
      Icon: FolderPlus,
      action: () => w.open('newProject'),
    },
  ]
  const key = 'pond-chat.setup.v1'
  const [visited] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) || 0
    } catch {
      return 0
    }
  })
  return (
    <>
      <p>
        {tr(
          'เลือกขั้นตอนที่อยากลอง แล้วกลับมาที่นี่เพื่อทำข้ออื่นได้ทุกเมื่อ',
          'Pick a step to explore. Come back here whenever you’re ready for the next one.',
        )}
      </p>
      <div className="extra-steps">
        {steps.map(({ label, Icon, action }, i) => {
          const done = !!(visited & (1 << i))
          return (
            <button
              key={i}
              onClick={() => {
                try {
                  localStorage.setItem(key, String(visited | (1 << i)))
                } catch {
                  /* Checklist progress is optional. */
                }
                action()
              }}
            >
              <Icon size={18} />
              <span>
                {label}
                {done && <small>{tr('เปิดแล้ว', 'Visited')}</small>}
              </span>
              {done ? <Check size={17} /> : <Circle size={17} />}
              <ChevronRight size={16} />
            </button>
          )
        })}
      </div>
      <div className="actions">
        <button className="sub" onClick={() => w.open(null)}>
          {tr('ไว้ภายหลัง', 'Later')}
        </button>
        <button
          className="solid"
          onClick={() => {
            w.prefs({ setupDone: true })
            w.open(null)
          }}
        >
          {tr('เสร็จสิ้น', 'Finish setup')}
        </button>
      </div>
    </>
  )
}

export function Extras({ w }: Props) {
  const { tr } = w
  const show = (title: string, body: ReactNode) => (
    <Dialog title={title} en={w.en} close={() => w.open(null)} className="extras">
      {body}
    </Dialog>
  )
  switch (w.modal) {
    case 'chooseProject':
      return show(tr('ทำงานในโปรเจกต์', 'Work in a project'), <ProjectPicker w={w} />)
    case 'fromSpace':
      return show(tr('เพิ่มไฟล์จาก Space', 'Add files from Space'), <SpacePicker w={w} />)
    case 'link':
      return show(tr('เพิ่มแท็บเบราว์เซอร์', 'Add a browser tab'), <LinkPicker w={w} />)
    case 'map':
      return show(tr('แผนที่', 'Maps'), <MapPicker w={w} />)
    case 'setup':
      return show(tr('ตั้งค่าเวิร์กสเปซ', 'Set up your workspace'), <Setup w={w} />)
    default:
      return null
  }
}
