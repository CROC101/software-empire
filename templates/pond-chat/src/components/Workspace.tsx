'use client'
import { useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  CodeXml,
  Copy,
  FileText,
  Search,
  SquarePen,
  Menu,
  PanelLeft,
  Pencil,
  RotateCw,
  Share,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { useWorkspace, type Controller } from './useWorkspace'
import { PrivateMark, Icon } from './ui'
import { ChatOptions, Sidebar } from './Sidebar'
import { Composer, Files } from './Composer'
import { Markdown } from './Markdown'
import { ArtifactPanel } from './ArtifactPanel'
import { Voice } from './Voice'
import { Library, Modals } from './Library'
import { Tools } from './Tools'
import { Starters } from './Starters'
import { Extras } from './Extras'
import { Studio } from './Studio'

function Conversation({ w }: { w: Controller }) {
  const [edit, setEdit] = useState('')
  const [text, setText] = useState('')
  const [bottom, setBottom] = useState(true)
  const { tr, chat } = w
  if (!chat) return null
  return (
    <>
      <div
        className="conversation"
        ref={w.scroll}
        onScroll={(e) => {
          const el = e.currentTarget
          w.follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 70
          setBottom(w.follow.current)
        }}
      >
        <div className="thread">
          {chat.messages.map((m, i) => {
            const mine = m.role === 'user'
            const loading = w.generating && i === chat.messages.length - 1
            return (
              <article className={mine ? 'userLine' : 'botLine'} key={m.id}>
                {m.files?.length ? <Files items={m.files} w={w} /> : null}
                {edit === m.id ? (
                  <div className="editMsg">
                    <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} />
                    <div className="actions">
                      <button className="sub" onClick={() => setEdit('')}>
                        {tr('ยกเลิก', 'Cancel')}
                      </button>
                      <button
                        className="solid"
                        disabled={!text.trim()}
                        onClick={() => {
                          setEdit('')
                          w.send(text, m.files || [], chat.messages.slice(0, i), true)
                        }}
                      >
                        {w.temp ? tr('ส่งอีกครั้ง', 'Resend') : tr('ส่งในแชตใหม่', 'Send in new chat')}
                      </button>
                    </div>
                  </div>
                ) : mine ? (
                  m.text && <div className="bubble">{m.text}</div>
                ) : (
                  <div className="answer">
                    <Markdown text={m.text} />
                  </div>
                )}
                {m.artifact && (
                  <button className="artifactCard" onClick={() => w.setArtifactId(m.id)}>
                    {m.artifact.type === 'code' ? <CodeXml /> : <FileText />}
                    <span>
                      {m.artifact.title}
                      <small>{m.artifact.language?.toUpperCase() || tr('เอกสาร', 'Document')}</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                )}
                {loading ? (
                  <div className="working" role="status">
                    <i className="generatingDot" />
                    <span>{tr('กำลังตอบ…', 'Responding…')}</span>
                  </div>
                ) : (
                  edit !== m.id && (
                    <div className="msgActions">
                      <Icon label={tr('คัดลอก', 'Copy')} onClick={() => w.copy(m.text)}>
                        <Copy />
                      </Icon>
                      {mine ? (
                        <Icon
                          disabled={w.generating}
                          label={tr('แก้ไขข้อความ', 'Edit message')}
                          onClick={() => {
                            setText(m.text)
                            setEdit(m.id)
                          }}
                        >
                          <Pencil />
                        </Icon>
                      ) : (
                        <>
                          <Icon
                            label={tr('ถูกใจ', 'Like')}
                            aria-pressed={m.vote === 'up'}
                            onClick={() =>
                              w.patchMessage(m.id, { vote: m.vote === 'up' ? undefined : 'up' })
                            }
                          >
                            <ThumbsUp />
                          </Icon>
                          <Icon
                            label={tr('ไม่ถูกใจ', 'Dislike')}
                            aria-pressed={m.vote === 'down'}
                            onClick={() =>
                              w.patchMessage(m.id, { vote: m.vote === 'down' ? undefined : 'down' })
                            }
                          >
                            <ThumbsDown />
                          </Icon>
                          {i === chat.messages.length - 1 && (
                            <Icon
                              disabled={w.generating}
                              label={tr('ลองอีกครั้ง', 'Retry')}
                              onClick={() => w.retry(i)}
                            >
                              <RotateCw />
                            </Icon>
                          )}
                          {m.model && <small>{m.model}</small>}
                        </>
                      )}
                    </div>
                  )
                )}
              </article>
            )
          })}
        </div>
      </div>
      <div className="composerDock">
        {!bottom && (
          <Icon
            className="toBottom"
            label={tr('ไปด้านล่าง', 'Scroll to bottom')}
            onClick={() => {
              if (w.scroll.current) w.scroll.current.scrollTop = w.scroll.current.scrollHeight
            }}
          >
            <ArrowDown />
          </Icon>
        )}
        <Composer w={w} />
        <p>
          {tr('Pond อาจทำผิดพลาดได้ · คำตอบจำลองในเครื่อง', 'Local template with simulated replies')}
        </p>
      </div>
    </>
  )
}

function Main({ w }: { w: Controller }) {
  const { tr, view, settings: s, chat, temp } = w
  const header = (
    <header className="topRow">
      <Icon className="mobileToggle" label={tr('เปิดเมนู', 'Menu')} onClick={() => w.setMobile(true)}>
        <Menu />
      </Icon>
      {s.collapsed && (
        <>
          <Icon
            className="desktopToggle"
            label={tr('แสดงแถบด้านข้าง', 'Show sidebar')}
            onClick={() => w.prefs({ collapsed: false })}
          >
            <PanelLeft />
          </Icon>
          <Icon
            className="desktopToggle"
            label={tr('ค้นหาแชต', 'Search chats')}
            onClick={() => w.open('search')}
          >
            <Search />
          </Icon>
          <Icon className="desktopToggle" label={tr('แชตใหม่', 'New chat')} onClick={() => w.go('home')}>
            <SquarePen />
          </Icon>
        </>
      )}
      {!chat && !temp && (
        <button className={'topBrand' + (s.collapsed ? ' show' : '')} onClick={() => w.go('home')}>
          Pond Chat
        </button>
      )}
      {chat && !temp && (
        <ChatOptions w={w} c={chat}>
          <span>{chat.title}</span>
          <ChevronDown size={14} />
        </ChatOptions>
      )}
      {temp && <span className="incogLabel">{tr('แชตชั่วคราว', 'Temporary chat')}</span>}
      <div className="spacer" />
      {chat && !temp ? (
        <button className="share" onClick={() => w.open('share')}>
          <Share size={15} />
          {tr('แชร์', 'Share')}
        </button>
      ) : (
        view === 'home' && (
          <Icon
            label={
              temp ? tr('ออกจากแชตชั่วคราว', 'Exit temporary chat') : tr('แชตชั่วคราว', 'Temporary chat')
            }
            aria-pressed={temp}
            onClick={w.togglePrivate}
          >
            <PrivateMark />
          </Icon>
        )
      )}
    </header>
  )
  return (
    <main className={'main' + (chat ? ' inChat' : '') + (w.artifact ? ' split' : '')}>
      {header}
      {view === 'home' ? (
        chat ? (
          <Conversation w={w} key={chat.id} />
        ) : (
          <div className="welcome">
            <div className="start">
              <h1>
                {temp
                  ? tr('แชตชั่วคราว', 'Temporary chat')
                  : w.project?.title ||
                    (w.tool === 'code'
                      ? tr('อยากเขียนโค้ดอะไรวันนี้', 'What would you like to build?')
                      : w.tool === 'research'
                        ? tr('อยากค้นคว้าเรื่องอะไร', 'What would you like to research?')
                        : w.tool === 'canvas'
                          ? tr('เริ่มต้นบนแคนวาส', 'Start with a canvas')
                          : tr('พร้อมเมื่อคุณพร้อม', 'Ready when you are.'))}
              </h1>
              <Composer w={w} />
              {temp ? (
                <p className="temporary">
                  {tr(
                    'แชตนี้จะไม่ปรากฏในประวัติ เมื่อออกจากแชต ข้อความและไฟล์แนบจะหายไป',
                    'This chat won’t appear in history. Messages and attachments disappear when you leave.',
                  )}
                </p>
              ) : (
                !w.draft && !w.tool && !w.files.length && !w.project && <Starters w={w} />
              )}
            </div>
            <p className="disclaimer">{tr('Pond อาจทำผิดพลาดได้', 'Pond can make mistakes.')}</p>
          </div>
        )
      ) : view === 'dot' ||
        view === 'business' ||
        view === 'tasks' ||
        view === 'discover' ||
        view === 'plugins' ||
        view === 'duet' ? (
        <Tools section={view} en={w.en} key={view} start={w.start} />
      ) : (
        <Library key={view} w={w} />
      )}
    </main>
  )
}

export function Workspace() {
  const w = useWorkspace()
  return (
    <div className="workspace" data-ready={w.ready}>
      <Sidebar w={w} />
      <Main w={w} />
      {w.artifact && (
        <ArtifactPanel
          key={w.artifactId}
          artifact={w.artifact}
          en={w.en}
          onClose={() => w.setArtifactId('')}
          onSave={w.saveArtifact}
        />
      )}
      {w.modal === 'voice' || w.modal === 'dictate' ? (
        <Voice w={w} />
      ) : w.modal === 'poster' || w.modal === 'sketch' ? (
        <Studio w={w} key={w.modal} />
      ) : w.modal && ['fromSpace', 'link', 'map', 'setup', 'chooseProject'].includes(w.modal) ? (
        <Extras key={w.modal} w={w} />
      ) : (
        w.modal && <Modals key={w.modal} w={w} />
      )}
      {(w.error || w.notice) && (
        <div role="status" className="toast">
          {w.error
            ? w.tr(
                'บันทึกข้อมูลในเบราว์เซอร์ไม่ได้ ข้อมูลใหม่อาจหายเมื่อรีเฟรช',
                'Could not persist changes in this browser',
              )
            : w.notice}
        </div>
      )}
    </div>
  )
}
