import {
  Badge,
  Bot,
  CalendarClock,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  CircleUserRound,
  Clock3,
  Ellipsis,
  FileDown,
  Files,
  Folder,
  FolderInput,
  FolderPlus,
  Images,
  Keyboard,
  LayoutGrid,
  MapPin,
  MonitorSmartphone,
  PanelLeft,
  PanelsTopLeft,
  Pencil,
  Pin,
  PinOff,
  Plug,
  Search,
  Settings2,
  SlidersHorizontal,
  SquarePen,
  Store,
  Telescope,
  Terminal,
  Trash2,
  PenTool,
} from 'lucide-react'
import type { Chat, Project } from '@/lib/workspace'
import type { Controller } from './useWorkspace'
import { Group, Icon, Option, Pop } from './ui'

export const navigation = [
  { key: 'dot', th: 'ผู้ช่วยประจำ', label: 'Helper', icon: Badge },
  { key: 'library', th: 'คลังไฟล์', label: 'Library', icon: Files },
  { key: 'plugins', th: 'ปลั๊กอิน', label: 'Plugins', icon: Plug },
  { key: 'business', th: 'ธุรกิจ', label: 'Business', icon: Store },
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
  const { data, settings: s, view, tr, go, open } = w
  const pinned = data.chats.filter((c) => c.pinned)
  const recent = data.chats.filter((c) => !c.pinned)
  const projects = [...data.projects].sort((a, b) => Number(b.pinned) - Number(a.pinned))
  const toggle = () => (innerWidth <= 760 ? w.setMobile(false) : w.prefs({ collapsed: !s.collapsed }))
  const row = (c: Chat) => (
    <div key={c.id} className={'row recent' + (w.active === c.id ? ' selected' : '')}>
      <button onClick={() => w.select(c)} title={c.title}>
        <span>{c.title}</span>
      </button>
      <ChatOptions w={w} c={c} />
    </div>
  )
  const profile = (
    <>
      <i>{Array.from(s.name)[0]?.toUpperCase()}</i>
      <span>
        {s.name}
        <small>{tr('พื้นที่สาธิต', 'Demo workspace')}</small>
      </span>
    </>
  )
  const homeTool = (tool: typeof w.tool, draft = '') => {
    w.start(draft)
    w.setTool(tool)
  }
  return (
    <>
      {w.mobile && (
        <button
          className="backdrop"
          aria-label={tr('ปิดเมนู', 'Close menu')}
          onClick={() => w.setMobile(false)}
        />
      )}
      <aside className={'sidebar' + (s.collapsed ? ' collapsed' : '') + (w.mobile ? ' mobileOpen' : '')}>
        <div className="sideContents">
          <header className="sideTop">
            <button className="wordmark" onClick={() => go('home')}>
              Pond Chat
            </button>
            <div className="spacer" />
            <Icon label={tr('ค้นหาแชต', 'Search chats')} onClick={() => open('search')}>
              <Search />
            </Icon>
            <Icon label={tr('ปิดแถบด้านข้าง', 'Close sidebar')} onClick={toggle}>
              <PanelLeft />
            </Icon>
          </header>
          <div className="sideScroll">
            <nav>
              <button
                className={view === 'home' && !w.chat ? 'selected' : ''}
                onClick={() => go('home')}
              >
                <SquarePen />
                {tr('แชตใหม่', 'New chat')}
                <kbd>Ctrl ⇧ O</kbd>
              </button>
              {navigation
                .filter((n) => !s.hidden.includes(n.key))
                .map((n) => (
                  <button
                    key={n.key}
                    className={view === n.key ? 'selected' : ''}
                    onClick={() => go(n.key)}
                  >
                    {n.key === 'dot' ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                      >
                        <path d="M5 18a4 4 0 01-2-6 4 4 0 013-6 4.5 4.5 0 016-3 4.5 4.5 0 016 3 4 4 0 013 6 4 4 0 01-2 6 4 4 0 01-7 3 4 4 0 01-7-3Z" />
                        <path d="M8 11a1.8 1.8 0 013-1m2 0a1.8 1.8 0 013 1" />
                      </svg>
                    ) : n.key === 'plugins' ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      >
                        <path d="M15 21H12a9 9 0 1 1 9-9c0 5-6 6-6 2V9a4 4 0 1 0-1 5M6 13l3-3-3-3" />
                      </svg>
                    ) : (
                      <n.icon />
                    )}
                    {tr(n.th, n.label)}
                  </button>
                ))}
              <Pop
                className="more"
                label={tr('เพิ่มเติม', 'More')}
                width={205}
                placement="side"
                button={
                  <>
                    <LayoutGrid />
                    {tr('เพิ่มเติม', 'More')}
                  </>
                }
              >
                {(close) => {
                  const act = (fn: () => void) => () => {
                    close()
                    fn()
                  }
                  return (
                    <>
                      {navigation
                        .filter((n) => s.hidden.includes(n.key))
                        .map((n) => (
                          <Option key={n.key} icon={<n.icon />} action={act(() => go(n.key))}>
                            {tr(n.th, n.label)}
                          </Option>
                        ))}
                      <Option
                        icon={<Images />}
                        action={act(() => {
                          if (view !== 'home') go('home')
                          open('poster')
                        })}
                      >
                        {tr('รูปภาพ', 'Images')}
                      </Option>
                      <Option
                        icon={<PanelsTopLeft />}
                        action={act(() =>
                          homeTool('code', tr('สร้างหน้าเว็บสำหรับ', 'Build a landing page for ')),
                        )}
                      >
                        Sites
                      </Option>
                      <Option icon={<CalendarClock />} action={act(() => go('tasks'))}>
                        {tr('ตั้งเวลาไว้', 'Scheduled')}
                      </Option>
                      <Option icon={<MapPin />} action={act(() => open('map'))}>
                        {tr('แผนที่', 'Maps')}
                      </Option>
                      <Option icon={<Bot />} action={act(() => go('discover'))}>
                        {tr('เอเจนต์', 'Agents')}
                      </Option>
                      <Option icon={<Telescope />} action={act(() => homeTool('research'))}>
                        {tr('การค้นคว้าข้อมูลเชิงลึก', 'Deep research')}
                      </Option>
                      <Option icon={<Terminal />} action={act(() => homeTool('code'))}>
                        Pond Code
                      </Option>
                      <hr />
                      <Option icon={<SlidersHorizontal />} action={act(() => open('editNav'))}>
                        {tr('ปรับแต่งแถบด้านข้าง', 'Customize sidebar')}
                      </Option>
                    </>
                  )
                }}
              </Pop>
            </nav>
            {pinned.length > 0 && <Group title={tr('ปักหมุด', 'Pinned')}>{pinned.map(row)}</Group>}
            <Group
              title={tr('โปรเจกต์', 'Projects')}
              action={
                <Icon label={tr('โปรเจกต์ใหม่', 'New project')} onClick={() => open('newProject')}>
                  <FolderPlus />
                </Icon>
              }
            >
              {projects.slice(0, 6).map((p) => (
                <div
                  className={'row' + (view === 'project' && w.projectId === p.id ? ' selected' : '')}
                  key={p.id}
                >
                  <button onClick={() => go('project', p.id)}>
                    <Folder />
                    <span>{p.title}</span>
                  </button>
                  <ProjectOptions w={w} p={p} />
                </div>
              ))}
              {!projects.length && (
                <button className="allChats" onClick={() => open('newProject')}>
                  {tr('ไม่มีโปรเจกต์', 'No projects')}
                </button>
              )}
              {projects.length > 6 && (
                <button className="allChats" onClick={() => go('projects')}>
                  {tr('ดูโปรเจกต์ทั้งหมด', 'All projects')}
                </button>
              )}
            </Group>
            <Group
              title={tr('ล่าสุด', 'Recents')}
              action={
                <Icon label={tr('ประวัติแชต', 'Chat history')} onClick={() => go('history')}>
                  <Clock3 />
                </Icon>
              }
            >
              {recent.slice(0, 40).map(row)}
              <button className="allChats" onClick={() => go('history')}>
                {tr('ดูแชตทั้งหมด', 'All chats')}
              </button>
            </Group>
          </div>
          {!s.setupDone && (
            <button className="finishSetup" onClick={() => open('setup')}>
              <i />
              {tr('ตั้งค่าเวิร์กสเปซให้เสร็จสมบูรณ์', 'Finish setting up your workspace')}
              <ChevronRight />
            </button>
          )}
          <footer className="sideFoot">
            <Pop
              label={tr('เมนูโปรไฟล์', 'Profile menu')}
              className="profile"
              button={profile}
              width={248}
              up
            >
              {(close) => {
                const act = (fn: () => void) => () => {
                  close()
                  fn()
                }
                return (
                  <>
                    <div className="menuLabel">{tr('เทมเพลตในเครื่อง', 'Local template')}</div>
                    <Option icon={<Settings2 />} action={act(() => open('settings'))}>
                      {tr('การตั้งค่า', 'Settings')}
                    </Option>
                    <Option icon={<CircleUserRound />} action={act(() => open('setup'))}>
                      {tr('ตั้งค่าเวิร์กสเปซ', 'Workspace setup')}
                    </Option>
                    <Option icon={<Folder />} action={act(() => go('projects'))}>
                      {tr('จัดการโปรเจกต์', 'Manage projects')}
                    </Option>
                    <Option icon={<PenTool />} action={act(() => go('duet'))}>
                      {tr('โต๊ะเขียนงาน', 'Writing desk')}
                    </Option>
                    <Option icon={<MonitorSmartphone />} action={act(() => open('devices'))}>
                      {tr('อุปกรณ์', 'Devices')}
                    </Option>
                    <hr />
                    <Option icon={<Keyboard />} action={act(() => open('shortcuts'))} tip="Ctrl /">
                      {tr('แป้นพิมพ์ลัด', 'Keyboard shortcuts')}
                    </Option>
                    <Option icon={<CircleHelp />} action={act(() => open('help'))}>
                      {tr('วิธีใช้', 'Help')}
                    </Option>
                  </>
                )
              }}
            </Pop>
            <Icon
              className="about"
              label={tr('เกี่ยวกับเทมเพลต', 'About this template')}
              onClick={() => open('help')}
            >
              <CircleAlert />
            </Icon>
          </footer>
        </div>
      </aside>
    </>
  )
}
