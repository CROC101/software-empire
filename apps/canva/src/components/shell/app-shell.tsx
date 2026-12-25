import { HubSwitcher } from '@empire/ui';
import { subsystems } from '@empire/core/subsystems';
import { Ellipsis, Files, House, LayoutTemplate, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { CORE_HUB_WEB_URL } from '@/lib/backend/core-hub';
import { Link, usePathname } from '@/lib/router';
import { Dialog } from '../base/primitives';
import { LogoMark } from '../desk/tools';
import { AccountMenu, AccountPanel } from './account';
import { CreateDesignProvider, useOpenCreate } from './create-dialog';
import { HelpAssistant } from './help-assistant';
import { CanvaGuide, HubTools } from './hub-kit';

const PAGES = [
  { href: '/', label: 'หน้าหลัก' },
  { href: '/projects', label: 'โปรเจกต์' },
  { href: '/templates', label: 'เทมเพลต' },
  { href: '/trash', label: 'ถังขยะ' },
];

const isCurrent = (href: string, pathname: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <CreateDesignProvider>
      <a href="#main" className="fixed top-2 left-2 z-50 -translate-y-20 rounded-lg bg-primary px-4 py-2 text-cv-caption font-medium text-on-inverse focus:translate-y-0">
        ข้ามไปที่เนื้อหา
      </a>
      <TopBar />
      <main id="main" tabIndex={-1} className="overflow-x-clip pb-28 focus:outline-none md:pb-20">
        {children}
      </main>
      <MobileBar />
      <HelpAssistant tour />
      <CanvaGuide />
    </CreateDesignProvider>
  );
}

function TopBar() {
  const pathname = usePathname();
  const openCreate = useOpenCreate();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 bg-canvas pr-2 pl-4 md:gap-2 md:px-6">
      <Link href="/" className="mr-auto flex min-h-tap items-center gap-2.5 rounded-lg pr-2 text-cv-body font-semibold whitespace-nowrap text-ink md:mr-6">
        <LogoMark className="size-6" />
        Empire Canvas
      </Link>
      <nav aria-label="เมนูหลัก" className="mr-auto hidden items-center gap-2 md:flex">
        {PAGES.map((page) => (
          <Link key={page.href} href={page.href} aria-label={page.label} aria-current={isCurrent(page.href, pathname) ? 'page' : undefined} className="cv-nav-item">
            {page.label}
            <span aria-hidden className="cv-crop" />
          </Link>
        ))}
      </nav>
      <button
        type="button"
        aria-label="สร้าง"
        onClick={() => openCreate()}
        className="mr-2 hidden h-9 items-center gap-1.5 rounded-lg bg-primary pr-4 pl-3 text-cv-caption font-medium text-on-inverse transition-[background-color,transform] hover:bg-primary-hover active:translate-y-px md:inline-flex"
      >
        <Plus aria-hidden className="size-4" strokeWidth={1.75} />
        สร้าง
      </button>
      <HubTools />
      {/* ฤดูกาลของ hub ใช้ CSS ใน @empire/ui/styles.css ซึ่งแอปนี้ไม่ได้โหลด (ชนกับสีของกระดาษและแผ่นรองตัด) เปิดได้เมื่อ CSS ส่วนนั้นแยกไฟล์แล้ว */}
      <HubSwitcher ambience={false} hubUrl={CORE_HUB_WEB_URL} apps={subsystems} current="canva" cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} className="size-9 justify-center" iconOnly />
      <AccountMenu />
    </header>
  );
}

const barItem = 'cv-bar-item relative flex h-15 w-full flex-col items-center justify-center gap-1 text-cv-micro';

function BarLink({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const pathname = usePathname();

  return (
    <Link href={href} aria-current={isCurrent(href, pathname) ? 'page' : undefined} className={barItem}>
      <span className="relative">
        <Icon aria-hidden className="size-5" strokeWidth={1.5} />
        <span aria-hidden className="cv-crop" />
      </span>
      {label}
    </Link>
  );
}

/// มือถือ: ห้าช่องในระยะนิ้วโป้ง ของที่ใช้นาน ๆ ครั้งอยู่ใน "เพิ่มเติม"
function MobileBar() {
  const openCreate = useOpenCreate();
  const [more, setMore] = useState(false);
  const close = () => setMore(false);

  return (
    <>
      <nav aria-label="เมนูหลัก (มือถือ)" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas pb-safe md:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5 items-center">
          <li>
            <BarLink href="/" icon={House} label="หน้าหลัก" />
          </li>
          <li>
            <BarLink href="/projects" icon={Files} label="งานของคุณ" />
          </li>
          <li className="flex justify-center">
            <button type="button" aria-label="สร้าง" onClick={() => openCreate()} className="inline-flex size-12 items-center justify-center rounded-xl bg-primary text-on-inverse transition-transform active:translate-y-px">
              <Plus aria-hidden className="size-5.5" strokeWidth={1.5} />
            </button>
          </li>
          <li>
            <BarLink href="/templates" icon={LayoutTemplate} label="เทมเพลต" />
          </li>
          <li>
            <button type="button" aria-haspopup="dialog" aria-expanded={more} onClick={() => setMore(true)} className={barItem}>
              <Ellipsis aria-hidden className="size-5" strokeWidth={1.5} />
              เพิ่มเติม
            </button>
          </li>
        </ul>
      </nav>
      <Dialog open={more} onClose={close} title="เพิ่มเติม">
        <Link href="/trash" onClick={close} className="-mx-2 mb-2 flex min-h-11 items-center gap-3 rounded-lg px-2 text-cv-caption text-ink hover:bg-surface-muted">
          <Trash2 aria-hidden className="size-4.5" strokeWidth={1.5} />
          ถังขยะ
        </Link>
        <AccountPanel onDone={close} />
      </Dialog>
    </>
  );
}
