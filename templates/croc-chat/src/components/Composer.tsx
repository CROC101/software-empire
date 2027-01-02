import {
  AtSign,
  ArrowUp,
  AudioLines,
  Brain,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  File,
  FileSearch,
  Gauge,
  Globe,
  Mic,
  Palette,
  Plug,
  Plus,
  Square,
  Upload,
  X,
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
export function Composer({ w }: { w: Controller }) {
  const { en, tr, settings: s, open, prefs, generating, input, files } = w
  const levels = efforts[Number(en)]
  const [drag, dragging] = useState(false)
  const [sub, submenu] = useState('')
  const compact = !!w.chat
  const ready = !!(w.draft.trim() || files.length)
  useLayoutEffect(() => {
    const t = input.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = t.scrollHeight + 'px'
  }, [input, w.draft, w.artifactId])
  function back() {
    return (
      <>
        <Option icon={<ChevronLeft />} action={() => submenu('')}>
          {tr('ย้อนกลับ', 'Back')}
        </Option>
        <hr />
      </>
    )
  }
  return (
    <div className={'composer' + (drag ? ' drag' : '')}>
      <div
        className="field"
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
      >
        {files.length > 0 && <Files items={files} w={w} edit />}
        <textarea
          ref={input}
          rows={2}
          aria-label={tr('ข้อความ', 'Message')}
          placeholder={
            drag
              ? tr('วางไฟล์ที่นี่', 'Drop files here')
              : w.code
                ? tr('คุณอยากเขียนโค้ดอะไร', 'What would you like to build?')
                : compact
                  ? tr('ตอบกลับ Croc…', 'Reply to Croc…')
                  : tr('วันนี้ให้ฉันช่วยอะไรดี', 'How can I help you today?')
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
        <div className="fieldActions">
          <input
            type="file"
            ref={w.pick}
            hidden
            multiple
            accept=".txt,.md,.json,.csv,.js,.ts,.html,.css,.py,image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => {
              void w.addFiles(Array.from(e.target.files || []))
              e.target.value = ''
            }}
          />
          <Pop
            className="icon"
            label={tr('เพิ่มไฟล์ ตัวเชื่อมต่อ และอื่น ๆ', 'Add files and tools')}
            button={<Plus />}
            width={en ? 225 : 198}
            up={compact}
          >
            {(close) => (
              <>
                <Option
                  icon={<Upload />}
                  tip="Ctrl+U"
                  action={() => {
                    close()
                    w.pick.current?.click()
                  }}
                >
                  {tr('อัปโหลด', 'Upload')}
                </Option>
                <Option
                  icon={<AtSign />}
                  action={() => {
                    close()
                    w.go('library')
                  }}
                >
                  {tr('อาร์ติแฟกต์ของคุณ', 'Your artifacts')}
                </Option>
                <hr />
                <Option
                  icon={<Palette />}
                  tip={<ChevronRight />}
                  action={() => {
                    close()
                    open('styles')
                  }}
                >
                  {tr('รูปแบบการตอบ', 'Response style')}
                </Option>
                <Option
                  icon={<Plug />}
                  tip={<ChevronRight />}
                  action={() => {
                    close()
                    w.go('plugins')
                  }}
                >
                  {tr('ปลั๊กอิน', 'Plugins')}
                </Option>
                <hr />
                <Option
                  icon={<FileSearch />}
                  checked={s.search}
                  action={() => {
                    prefs({ search: !s.search })
                    close()
                  }}
                >
                  {tr('การค้นคว้า', 'Research')}
                </Option>
                <Option
                  icon={<Brain />}
                  checked={s.memory}
                  action={() => {
                    prefs({ memory: !s.memory })
                    close()
                  }}
                >
                  {tr('ความจำ', 'Memory')}
                </Option>
              </>
            )}
          </Pop>
          {s.search && (
            <button className="toolPill" onClick={() => prefs({ search: false })}>
              <Globe size={14} />
              {tr('ค้นคว้า', 'Research')}
              <X size={14} />
            </button>
          )}
          {s.style !== 'Normal' && (
            <button className="toolPill" onClick={() => prefs({ style: 'Normal' })}>
              {en ? s.style : styleLabels[styles.indexOf(s.style)]}
              <X size={13} />
            </button>
          )}
          <div className="spacer" />
          {!generating && (
            <Icon label={tr('ป้อนตามคำบอก', 'Dictate')} onClick={() => open('dictate')}>
              <Mic />
            </Icon>
          )}
          {generating ? (
            <Icon label={tr('หยุด', 'Stop')} className="send" onClick={w.stop}>
              <Square size={14} fill="currentColor" />
            </Icon>
          ) : ready ? (
            <Icon label={tr('ส่งข้อความ', 'Send message')} className="send" onClick={() => w.send()}>
              <ArrowUp />
            </Icon>
          ) : (
            <Icon label={tr('ใช้โหมดเสียง', 'Use voice mode')} onClick={() => open('voice')}>
              <AudioLines />
            </Icon>
          )}
        </div>
      </div>
      <div className="details">
        {!w.temp && (
          <Pop
            label={tr('โปรเจกต์', 'Project')}
            className="metaButton projectSelect"
            up={compact}
            button={
              <>
                <span>{w.project?.title || tr('โปรเจกต์', 'Project')}</span>
                <ChevronDown />
              </>
            }
          >
            {(close) => (
              <>
                <Option
                  action={() => {
                    w.chooseProject('')
                    close()
                  }}
                  checked={!w.project}
                >
                  {tr('ไม่มีโปรเจกต์', 'No project')}
                </Option>
                {w.data.projects.map((p) => (
                  <Option
                    key={p.id}
                    checked={w.projectId === p.id}
                    action={() => {
                      w.chooseProject(p.id)
                      close()
                    }}
                  >
                    {p.title}
                  </Option>
                ))}
                <hr />
                <Option
                  icon={<Plus />}
                  action={() => {
                    close()
                    open('newProject', 'composer')
                  }}
                >
                  {tr('โปรเจกต์ใหม่', 'New project')}
                </Option>
              </>
            )}
          </Pop>
        )}
        <div className="spacer" />
        <div
          className="modelAnchor"
          onClickCapture={(e) => {
            if ((e.target as HTMLElement).closest('.modelSelect')) submenu('')
          }}
        >
          <Pop
            className="metaButton modelSelect"
            up={compact}
            label={tr('โมเดล', 'Model') + ' ' + s.model}
            align="right"
            width={287}
            button={
              <>
                {s.model}
                <span className="effort">{levels[s.effort]}</span>
                <ChevronDown className="modelChevron" />
              </>
            }
          >
            {(close) =>
              sub === 'effort' ? (
                <>
                  {back()}
                  {levels.map((level, i) => (
                    <Option
                      key={i}
                      checked={s.effort === i}
                      action={() => {
                        prefs({ effort: i })
                        close()
                      }}
                    >
                      {level}
                    </Option>
                  ))}
                </>
              ) : (
                <>
                  {sub === 'more' && back()}
                  {models.slice(sub === 'more' ? 4 : 0, sub === 'more' ? 6 : 4).map((model, i) => (
                    <Option
                      key={model}
                      action={() => {
                        prefs({ model })
                        close()
                      }}
                      checked={s.model === model}
                    >
                      <b>{model}</b>
                      {!sub && (
                        <em>
                          {
                            (en
                              ? [
                                  'For the hardest challenges',
                                  'Everyday and complex work',
                                  'Efficient for everyday tasks',
                                  'Fast replies',
                                ]
                              : [
                                  'สำหรับความท้าทายที่ยากที่สุด',
                                  'สำหรับงานที่ซับซ้อนและงานทั่วไป',
                                  'เหมาะกับงานทั่วไปที่ต้องการความเร็ว',
                                  'คำตอบรวดเร็ว',
                                ])[i]
                          }
                        </em>
                      )}
                    </Option>
                  ))}
                  {!sub && (
                    <>
                      <hr />
                      <Option icon={<Gauge />} tip={levels[s.effort]} action={() => submenu('effort')}>
                        {tr('ความพยายาม', 'Effort')}
                      </Option>
                      <Option tip={<ChevronRight />} action={() => submenu('more')}>
                        {tr('โมเดลเพิ่มเติม', 'More models')}
                      </Option>
                    </>
                  )}
                  <hr />
                  <div className="menuLabel">
                    {tr('ตัวเลือกจำลองในเครื่อง', 'Local demo selections')}
                  </div>
                </>
              )
            }
          </Pop>
        </div>
        <Pop
          className="metaButton automatic"
          up={compact}
          label={tr('โหมดสิทธิ์', 'Permissions')}
          align="right"
          button={s.auto ? tr('อัตโนมัติ', 'Auto') : tr('ถามก่อน', 'Ask first')}
        >
          {(close) => (
            <>
              <Option
                checked={s.auto}
                action={() => {
                  prefs({ auto: true })
                  close()
                }}
              >
                {tr('อัตโนมัติ', 'Auto')}
              </Option>
              <Option
                checked={!s.auto}
                action={() => {
                  prefs({ auto: false })
                  close()
                }}
              >
                {tr('ถามก่อน', 'Ask first')}
              </Option>
              <hr />
              <div className="menuLabel">
                {tr('เปิดพรีวิวอาร์ติแฟกต์โดยอัตโนมัติ', 'Auto-open artifact previews')}
              </div>
            </>
          )}
        </Pop>
      </div>
    </div>
  )
}
