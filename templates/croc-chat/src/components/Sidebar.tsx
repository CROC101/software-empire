import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  Clock3,
  CodeXml,
  Ellipsis,
  FileDown,
  FolderInput,
  GalleryVerticalEnd,
  Keyboard,
  LibraryBig,
  MessagesSquare,
  MonitorSmartphone,
  PanelLeft,
  Pencil,
  Pin,
  PinOff,
  Plug,
  Plus,
  Search,
  Settings2,
  Trash2,
  WandSparkles,
} from 'lucide-react'
import type { Chat, Project } from '@/lib/workspace'
import type { Controller } from './useWorkspace'
import { Group, Icon, Option, Pop } from './ui'
export const navigation = [
  { key: 'projects', th: 'โปรเจกต์', label: 'Projects', icon: GalleryVerticalEnd },
  { key: 'library', th: 'คลังของคุณ', label: 'Your library', icon: LibraryBig },
  { key: 'tasks', th: 'งานตามกำหนดเวลา', label: 'Scheduled tasks', icon: Clock3 },
  { key: 'discover', th: 'สำรวจ', label: 'Discover', icon: WandSparkles },
  { key: 'plugins', th: 'ปลั๊กอิน', label: 'Plugins', icon: Plug },
] as const
export function ChatOptions({ w, c, children }: { w: Controller; c: Chat; children?: React.ReactNode }) {
  const { tr, open } = w
  return (
    <Pop
      button={children || <Ellipsis />}
      label={tr('จัดการแชต ', 'Manage chat ') + c.title}
      className={children ? 'chatTitle' : 'icon dots'}
      width={216}
    >
      {(close) => (
        <>
          <Option
            icon={c.pinned ? <PinOff /> : <Pin />}
            action={() => {
              w.updateChat(c.id, { pinned: !c.pinned })
              close()
            }}
          >
            {c.pinned ? tr('เลิกปักหมุด', 'Unpin') : tr('ปักหมุด', 'Pin')}
          </Option>
          <Option
            icon={<Pencil />}
            action={() => {
              close()
              open('renameChat', c.id)
            }}
          >
            {tr('เปลี่ยนชื่อ', 'Rename')}
          </Option>
          <Option
            icon={<FolderInput />}
            action={() => {
              close()
              open('moveChat', c.id)
            }}
          >
            {tr('ย้ายไปยังโปรเจกต์', 'Move to project')}
          </Option>
          <Option
            icon={<FileDown />}
            action={() => {
              w.exportChat(c)
              close()
            }}
          >
            {tr('ดาวน์โหลดแชต', 'Download chat')}
          </Option>
          <hr />
          <Option
            danger
            icon={<Trash2 />}
            action={() => {
              close()
              open('deleteChat', c.id)
            }}
          >
            {tr('ลบ', 'Delete')}
          </Option>
        </>
      )}
    </Pop>
  )
}
export function ProjectOptions({ w, p }: { w: Controller; p: Project }) {
  const { tr, open } = w
  return (
    <Pop
      button={<Ellipsis />}
      label={tr('จัดการโปรเจกต์ ', 'Manage project ') + p.title}
      className="icon dots"
      width={202}
    >
      {(close) => (
        <>
          <Option
            icon={p.pinned ? <PinOff /> : <Pin />}
            action={() => {
              w.saveProject({ ...p, pinned: !p.pinned })
              close()
            }}
          >
            {p.pinned ? tr('เลิกปักหมุด', 'Unpin') : tr('ปักหมุด', 'Pin')}
          </Option>
          <Option
            icon={<Pencil />}
            action={() => {
              close()
              open('editProject', p.id)
            }}
          >
            {tr('แก้ไขโปรเจกต์', 'Edit project')}
          </Option>
          <Option
            danger
            icon={<Trash2 />}
            action={() => {
              close()
              open('deleteProject', p.id)
            }}
          >
            {tr('ลบโปรเจกต์', 'Delete project')}
          </Option>
        </>
      )}
    </Pop>
  )
}
export function Sidebar({ w }: { w: Controller }) {
  const { data, settings: s, view, go, open, tr } = w
  const pins = data.projects.filter((p) => p.pinned)
  const starred = data.chats.filter((c) => c.pinned)
  const recents = data.chats.filter((c) => !c.pinned)
  function mode(code: boolean) {
    w.setCode(code)
    go('home')
  }
  const toggle = () => {
    if (innerWidth <= 760) w.setMobile(false)
    else w.prefs({ collapsed: !s.collapsed })
  }
  const row = (c: Chat) => (
    <div key={c.id} className={'row recent' + (c.id === w.active ? ' selected' : '')}>
      <button onClick={() => w.select(c)} title={c.title}>
        <span>{c.title}</span>
      </button>
      <ChatOptions w={w} c={c} />
    </div>
  )
  return (
    <>
      {w.mobile && (
        <button
          className="backdrop"
          aria-label={tr('ปิดเมนู', 'Close menu')}
          onClick={() => w.setMobile(false)}
        />
      )}
      <aside className={'sidebar' + (w.mobile ? ' mobileOpen' : '') + (s.collapsed ? ' collapsed' : '')}>
        <div className="sideContents">
          <header className="sideTop">
            <Icon label={tr('ซ่อนแถบด้านข้าง', 'Hide sidebar')} onClick={toggle}>
              <PanelLeft />
            </Icon>
            <button className="wordmark" onClick={() => mode(false)}>
              Croc Chat
            </button>
            <div className="modes">
              <Icon label={tr('แชต', 'Chat')} aria-pressed={!w.code} onClick={() => mode(false)}>
                <MessagesSquare />
              </Icon>
              <Icon label={tr('โค้ด', 'Code')} aria-pressed={w.code} onClick={() => mode(true)}>
                <CodeXml />
              </Icon>
            </div>
          </header>
          <div className="sideScroll">
            <nav>
              <button
                className={view === 'home' && !w.chat ? 'selected' : ''}
                onClick={() => go('home')}
              >
                <Plus />
                {tr('สร้างใหม่', 'New chat')}
              </button>
              <button onClick={() => open('search')}>
                <Search />
                {tr('ค้นหา', 'Search')}
                <kbd>Ctrl K</kbd>
              </button>
              {navigation.map(({ key, th, label, icon: Icon }) =>
                s.hidden.includes(key) ? null : (
                  <button
                    key={key}
                    className={
                      view === key || (view === 'project' && key === 'projects') ? 'selected' : ''
                    }
                    onClick={() => go(key)}
                  >
                    <Icon />
                    {tr(th, label)}
                    {key === 'discover' && <small className="beta">{tr('เบต้า', 'Beta')}</small>}
                  </button>
                ),
              )}
              <Pop
                label={tr('เพิ่มเติม', 'More')}
                className="more"
                button={
                  <>
                    <Ellipsis />
                    {tr('เพิ่มเติม', 'More')}
                  </>
                }
              >
                {(close) => (
                  <>
                    <Option
                      icon={<BookOpen />}
                      action={() => {
                        close()
                        go('duet')
                      }}
                    >
                      Croc Duet
                    </Option>
                    {navigation
                      .filter((n) => s.hidden.includes(n.key))
                      .map((n) => (
                        <Option
                          key={n.key}
                          icon={<n.icon />}
                          action={() => {
                            close()
                            go(n.key)
                          }}
                        >
                          {tr(n.th, n.label)}
                        </Option>
                      ))}
                    <hr />
                    <Option
                      icon={<Settings2 />}
                      action={() => {
                        close()
                        open('editNav')
                      }}
                    >
                      {tr('แก้ไขแถบด้านข้าง…', 'Edit sidebar…')}
                    </Option>
                  </>
                )}
              </Pop>
            </nav>
            {Boolean(pins.length || starred.length) && (
              <Group title={tr('ปักหมุดแล้ว', 'Pinned')}>
                {pins.map((p) => (
                  <div
                    key={p.id}
                    className={'row' + (view === 'project' && p.id === w.projectId ? ' selected' : '')}
                  >
                    <button onClick={() => go('project', p.id)}>
                      <GalleryVerticalEnd />
                      <span>{p.title}</span>
                    </button>
                    <ProjectOptions w={w} p={p} />
                  </div>
                ))}
                {starred.map(row)}
              </Group>
            )}
            <Group title={tr('รายการล่าสุด', 'Recents')}>
              {recents.slice(0, 20).map(row)}
              <button className="allChats" onClick={() => go('history')}>
                {tr('ดูทั้งหมด', 'View all')}
              </button>
            </Group>
          </div>
          <footer className="sideFoot">
            <Pop
              label={tr('เมนูโปรไฟล์', 'Profile menu')}
              className="profile"
              width={242}
              up
              button={
                <>
                  <i>{Array.from(s.name)[0]?.toUpperCase()}</i>
                  <span>{s.name}</span>
                  <small>· {tr('เดโม', 'Demo')}</small>
                  <ChevronDown size={13} />
                </>
              }
            >
              {(close) => (
                <>
                  <div className="menuLabel">{tr('เทมเพลตในเครื่อง', 'Local template')}</div>
                  <Option
                    icon={<Settings2 />}
                    action={() => {
                      close()
                      open('settings')
                    }}
                  >
                    {tr('การตั้งค่า', 'Settings')}
                  </Option>
                  <Option
                    icon={<Keyboard />}
                    tip="Ctrl /"
                    action={() => {
                      close()
                      open('shortcuts')
                    }}
                  >
                    {tr('แป้นพิมพ์ลัด', 'Keyboard shortcuts')}
                  </Option>
                  <Option
                    icon={<CircleHelp />}
                    action={() => {
                      close()
                      open('help')
                    }}
                  >
                    {tr('วิธีใช้เทมเพลต', 'Template help')}
                  </Option>
                </>
              )}
            </Pop>
            <Icon label={tr('อุปกรณ์', 'Devices')} onClick={() => open('devices')}>
              <MonitorSmartphone />
            </Icon>
          </footer>
        </div>
      </aside>
    </>
  )
}
