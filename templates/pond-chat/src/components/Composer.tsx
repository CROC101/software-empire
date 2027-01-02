import {
  ArrowUp,
  AudioLines,
  Brain,
  ChevronDown,
  ChevronRight,
  File,
  FilePen,
  Folder,
  Globe,
  Image,
  LockKeyhole,
  Sun,
  Mic,
  MousePointer2,
  Palette,
  Paperclip,
  PanelsTopLeft,
  Plus,
  RotateCcw,
  Square,
  Telescope,
  X,
  Files as FileStack,
  PenLine,
  Terminal,
  BookOpen,
  LayoutTemplate,
} from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { efforts, models, styles, styleLabels, type FileItem } from '@/lib/workspace'
import { Icon, Option, Pop } from './ui'
import type { Controller } from './useWorkspace'
export function Files({ items, w, edit = false }: { items: FileItem[]; w: Controller; edit?: boolean }) {
  return (
    <div className="fileRow">
      {items.map((f, i) => (
        <div key={i} className="attachment">
          <button onClick={() => w.showFile(f)}>
            {f.image ? <img src={f.image} alt="" /> : <File />}
            <span>{f.name}</span>
          </button>
          {edit && (
            <Icon
              label={w.tr('นำไฟล์ออก', 'Remove file')}
              onClick={() => w.setFiles(items.filter((_, j) => j !== i))}
            >
              <X />
            </Icon>
          )}
        </div>
      ))}
    </div>
  )
}

function ModelPicker({ w }: { w: Controller }) {
  const { tr, settings: s, prefs } = w
  const [show, setShow] = useState(false)
  return (
    <Pop
      label={tr('เลือกโมเดล', 'Choose model')}
      className="modelSelect"
      width={280}
      up={!!w.chat}
      align="right"
      menuClass="modelPopup"
      button={
        <>
          {s.daybreak ? <Sun /> : <LockKeyhole />}
          <span>{efforts[s.effort]}</span>
        </>
      }
    >
      {(close) => (
        <>
          <div className="demoLabel">{tr('โมเดลจำลองสำหรับทดลองใช้งาน', 'Local model simulation')}</div>
          <button
            className="option"
            role="switch"
            aria-checked={s.daybreak}
            onClick={() => prefs({ daybreak: !s.daybreak })}
          >
            Daybreak
            <i className="toggleMark" />
          </button>
          <hr />
          <div className="modelSummary">
            <button aria-expanded={show} onClick={() => setShow(!show)}>
              <b>{efforts[s.effort]}</b>
              <span>
                {s.model} <ChevronRight />
              </span>
            </button>
            <Icon
              label={tr('รีเซ็ตเป็นค่าเริ่มต้น', 'Restore defaults')}
              onClick={() => {
                prefs({ model: models[0], effort: 0, daybreak: false })
                setShow(false)
              }}
            >
              <RotateCcw />
            </Icon>
          </div>
          {show &&
            models.map((model) => (
              <Option
                key={model}
                checked={s.model === model}
                action={() => {
                  prefs({ model })
                  setShow(false)
                }}
              >
                {model}
              </Option>
            ))}
          <div className="power">
            <input
              type="range"
              aria-label={tr('พลัง', 'Power')}
              aria-valuetext={efforts[s.effort]}
              min="0"
              max={efforts.length - 1}
              step="1"
              value={s.effort}
              onChange={(e) => prefs({ effort: Number(e.target.value) })}
            />
          </div>
          <div className="powerLabels">
            {efforts.map((name, i) => (
              <button
                key={i}
                aria-pressed={i === s.effort}
                onClick={() => {
                  prefs({ effort: i })
                  close()
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
    </Pop>
  )
}
function AddMenu({ w }: { w: Controller }) {
  const { tr, open, prefs, settings: s } = w
  const tools = [
    {
      title: tr('เพิ่มรูปและไฟล์', 'Add photos & files'),
      icon: Paperclip,
      desc: tr('อัปโหลดจากคอมพิวเตอร์', 'Upload from computer'),
      action: () => w.pick.current?.click(),
    },
    {
      title: tr('เพิ่มไฟล์จาก Space', 'Add from Space'),
      icon: FileStack,
      desc: tr('เรียกดูและค้นหาไฟล์ของคุณ', 'Browse your files'),
      action: () => open('fromSpace'),
    },
    {
      title: tr('สร้างรูปภาพ', 'Create image'),
      icon: Image,
      desc: tr('ทำโปสเตอร์จากแบบสำเร็จรูป', 'Make a poster from a preset'),
      color: '#39b6fc',
      action: () => open('poster'),
    },
    {
      title: tr('เพิ่มแท็บเบราว์เซอร์', 'Add browser tab'),
      icon: PanelsTopLeft,
      desc: tr('วางลิงก์ของแท็บที่เปิดอยู่', 'Paste a tab link'),
      color: '#58c3f9',
      action: () => open('link'),
    },
    {
      title: tr('ค้นหาในเว็บ', 'Web search'),
      icon: Globe,
      desc: tr('ทดลองค้นหาด้วยข้อมูลตัวอย่าง', 'Simulate a web search'),
      color: '#4bc3f5',
      action: () => w.setTool('web'),
    },
    ...(w.temp
      ? []
      : [
          {
            title: tr('ทำงานในโปรเจกต์', 'Work in a project'),
            icon: Folder,
            desc: tr('เริ่มแชตในโปรเจกต์', 'Choose your project'),
            action: () => open('chooseProject'),
          },
        ]),
    {
      title: tr('การค้นคว้าข้อมูลเชิงลึก', 'Deep research'),
      icon: Telescope,
      desc: tr('จัดโครงรายงานแบบละเอียด', 'Outline a report'),
      color: '#4c9fff',
      action: () => w.setTool('research'),
    },
    {
      title: tr('สเก็ตช์', 'Sketch'),
      icon: PenLine,
      desc: tr('วาดและแนบรูปภาพ', 'Draw and attach an image'),
      color: '#11c4ac',
      action: () => open('sketch'),
    },
    {
      title: 'Canvas',
      icon: FilePen,
      desc: tr('เขียนและแก้ไขเอกสาร', 'Write and edit a document'),
      action: () => w.setTool('canvas'),
    },
    {
      title: 'Pond Code',
      icon: Terminal,
      desc: tr('ลองโค้ดตัวอย่าง', 'Try code examples'),
      action: () => w.setTool('code'),
    },
    {
      title: tr('รูปแบบการตอบ', 'Response style'),
      icon: Palette,
      desc: tr(styleLabels[styles.indexOf(s.style)], s.style),
      action: () => open('styles'),
    },
    {
      title: tr('ความจำ', 'Memory'),
      icon: Brain,
      desc: s.memory ? tr('เปิดอยู่', 'On') : tr('ปิดอยู่', 'Off'),
      action: () => prefs({ memory: !s.memory }),
    },
    {
      title: tr('เปิดแคนวาสอัตโนมัติ', 'Open Canvas automatically'),
      icon: LayoutTemplate,
      desc: s.auto ? tr('เปิดอยู่', 'On') : tr('ปิดอยู่', 'Off'),
      action: () => prefs({ auto: !s.auto }),
    },
    {
      title: tr('เรียนรู้', 'Study and learn'),
      icon: BookOpen,
      desc: tr('ใช้รูปแบบการสอน', 'Switch to learning style'),
      action: () => prefs({ style: 'Learning' }),
    },
  ]
  return (
    <Pop
      className="icon addTool"
      menuClass="addPopup"
      placement="field"
      label={tr('เพิ่มไฟล์และอื่นๆ', 'Add files and more')}
      up={!!w.chat}
      button={<Plus />}
    >
      {(close) => (
        <>
          {tools.map(({ title, icon: Glyph, desc, color, action }) => (
            <button
              key={title}
              className="option"
              onClick={() => {
                close()
                action()
                w.focus()
              }}
            >
              <Glyph style={{ color }} />
              <span>{title}</span>
              <small>{desc}</small>
            </button>
          ))}
        </>
      )}
    </Pop>
  )
}
export function Composer({ w }: { w: Controller }) {
  const { en, tr, settings: s, input, files, open, generating } = w
  const [drag, dragging] = useState(false)
  const [expanded, expand] = useState(false)
  const ready = !!(w.draft.trim() || files.length)
  const tools = {
    code: 'Pond Code',
    canvas: 'Canvas',
    web: tr('ค้นหา', 'Search'),
    research: tr('ค้นคว้าเชิงลึก', 'Deep research'),
  }
  const ToolIcon =
    w.tool === 'code' ? Terminal : w.tool === 'canvas' ? FilePen : w.tool === 'web' ? Globe : Telescope
  const pinnedRow = files.length > 0 || !!w.tool || !!w.project || s.style !== 'Normal'
  useLayoutEffect(() => {
    const t = input.current
    if (!t) return
    const field = t.parentElement!
    function measure() {
      if (!t) return
      // Measure the single row at its actual available width before expanding it.
      const previous = field.classList.contains('multi')
      field.classList.toggle('multi', pinnedRow)
      const scrollTop = t.scrollTop
      t.style.height = '0px'
      const multi = pinnedRow || t.scrollHeight > 26
      field.classList.toggle('multi', multi)
      t.style.height = Math.max(24, t.scrollHeight) + 'px'
      t.scrollTop = scrollTop
      field.classList.toggle('multi', previous)
      expand(multi)
    }
    measure()
    let width = field.clientWidth
    const resize = new ResizeObserver(() => {
      if (width !== field.clientWidth) {
        width = field.clientWidth
        measure()
      }
    })
    resize.observe(field)
    return () => resize.disconnect()
  }, [w.draft, w.artifactId, s.effort, input, en, pinnedRow])
  const large = expanded || pinnedRow
  return (
    <div className={'composer' + (drag ? ' drag' : '')}>
      <div
        className={'field' + (large ? ' multi' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          dragging(true)
        }}
        onDragLeave={() => dragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          dragging(false)
          void w.addFiles(Array.from(e.dataTransfer.files))
        }}
        onClick={(e) => {
          if (e.currentTarget === e.target) w.focus()
        }}
      >
        {files.length > 0 && <Files items={files} w={w} edit />}
        <input
          type="file"
          ref={w.pick}
          hidden
          multiple
          accept=".txt,.md,.json,.csv,.js,.ts,.tsx,.jsx,.html,.css,.py,image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => {
            void w.addFiles(Array.from(e.target.files || []))
            e.target.value = ''
          }}
        />
        <AddMenu w={w} />
        <textarea
          ref={input}
          rows={1}
          aria-label={tr('ข้อความ', 'Message')}
          placeholder={
            drag
              ? tr('วางไฟล์ที่นี่', 'Drop files here')
              : w.tool === 'code'
                ? tr('อยากสร้างอะไร', 'What should we build?')
                : w.tool === 'research'
                  ? tr('ใส่หัวข้อที่ต้องการค้นคว้า', 'Enter a research topic')
                  : tr('ถาม Pond', 'Ask Pond')
          }
          value={w.draft}
          onChange={(e) => w.setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.nativeEvent.isComposing &&
              !e.shiftKey &&
              (s.enter || e.ctrlKey || e.metaKey)
            ) {
              e.preventDefault()
              w.send()
            }
          }}
          onPaste={(e) => {
            if (e.clipboardData.files.length) {
              e.preventDefault()
              void w.addFiles(Array.from(e.clipboardData.files))
            }
          }}
        />
        {large && (
          <div className="pills">
            {w.project && (
              <button className="toolPill" onClick={() => open('chooseProject')}>
                <Folder />
                <span>{w.project.title}</span>
                <ChevronDown />
              </button>
            )}
            {w.tool && (
              <button className="toolPill" onClick={() => w.setTool('')}>
                <ToolIcon />
                <span>{tools[w.tool]}</span>
                <X />
              </button>
            )}
            {s.style !== 'Normal' && (
              <button className="toolPill" onClick={() => w.prefs({ style: 'Normal' })}>
                <MousePointer2 />
                <span>{en ? s.style : styleLabels[styles.indexOf(s.style)]}</span>
                <X />
              </button>
            )}
          </div>
        )}
        <div className="fieldActions">
          <ModelPicker w={w} />
          {!generating && (
            <Icon label={tr('ป้อนตามคำบอก', 'Dictate')} onClick={() => open('dictate')}>
              <Mic />
            </Icon>
          )}
          {generating ? (
            <Icon className="send" label={tr('หยุด', 'Stop')} onClick={w.stop}>
              <Square fill="currentColor" />
            </Icon>
          ) : ready ? (
            <Icon label={tr('ส่งข้อความ', 'Send message')} className="send" onClick={() => w.send()}>
              <ArrowUp />
            </Icon>
          ) : (
            <Icon
              label={tr('ใช้โหมดเสียง', 'Use voice mode')}
              className="voiceTrigger"
              onClick={() => open('voice')}
            >
              <AudioLines />
            </Icon>
          )}
        </div>
      </div>
      {(w.tool === 'research' || w.tool === 'web') && (
        <p className="toolNotice">
          {tr('โหมดสาธิต ไม่มีการดึงข้อมูลจากอินเทอร์เน็ต', 'Local demo. No live web results.')}
        </p>
      )}
    </div>
  )
}
