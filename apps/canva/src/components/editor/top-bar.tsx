
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Accessibility, BarChart3, BookOpen, Check, ChevronLeft, ChevronRight, CloudAlert, CloudCheck, Copy, Download, Eye,
  FilePlus, FolderInput, Grid3x3, HelpCircle, History, Keyboard, LayoutTemplate, Lightbulb, Link as LinkIcon,
  LoaderCircle, Menu as MenuIcon, MessageCircle, MessageSquareText, NotebookPen, Pencil, Play, Printer, Redo2, Replace,
  Ruler, Save, Scaling, Settings, Star, Timer, Trash2, Undo2, Upload, Flag, Camera, FileText, Film, Image as ImageIcon,
  Presentation, Repeat, Send, Spline, type LucideIcon,
} from 'lucide-react';
import { Link } from '@/lib/router';
import { useRouter } from '@/lib/router';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { FloatingPanel, useAnchoredMenu } from '@/components/base/floating';
import { Button, cx, errorMessage, IconButton, inputClass, Toggle, useToast } from '@/components/base/primitives';
import { copyDesignLink } from '@/components/designs/design-actions';
import { LogoMark } from '@/components/desk/tools';
import { ReportDialog } from '@/components/reports/report-dialog';
import { FEEDBACK_HREF } from '@/components/shell/account';
import { OPEN_HELP_EVENT } from '@/components/shell/help-assistant';
import { useOpenCreate } from '@/components/shell/create-dialog';
import { api } from '@/lib/backend/api';
import { useMe } from '@/lib/backend/session';
import { useCreateDesign } from '@/lib/create-design';
import { designTypeLabel } from '@/lib/design-types';
import { downloadDesign, pageFile, parsePageRange, type DownloadFormat } from '@/lib/editor/export';
import { pageSeconds, videoMimeType } from '@/lib/editor/motion-export';
import { renderPageToCanvas } from '@/lib/editor/render';
import { canEditDoc, useEditor } from '@/lib/editor/store';
import { pageSizeOf } from '@/lib/editor/types';
import { useEditorUi } from '@/lib/editor/ui-store';
import { useIsMobile } from '@/lib/use-media';
import { PresenceAvatars } from './presence-ui';
import type { Design } from '@/lib/types';
import { Segments } from './controls';
import { fitSheet, PageThumb } from './page-strip';
import { PresentButton, presentFromCurrent } from './presenter';
import { useTimer } from './timer';
import type { SaveStatus } from './use-autosave';

/// แถบบน: ชื่องาน สถานะบันทึก | ไฟล์ ปรับขนาด โหมด | ย้อนกลับ ทำซ้ำ ··· วิเคราะห์ ความคิดเห็น พรีเซนต์ แชร์
/// มือถือเหลือชื่อ บันทึก ย้อนกลับ ทำซ้ำ แชร์ ที่เหลือย้ายเข้าเมนูไฟล์ตรงมุมขวา
export function TopBar({ status, onRetry, onPublish, railed }: { status: SaveStatus; onRetry: () => void; onPublish: () => void; railed: boolean }) {
  const access = useEditor((s) => s.access);
  const title = useEditor((s) => s.title);
  const editable = useEditor((s) => canEditDoc(s));
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const commentsOpen = useEditorUi((s) => s.commentsOpen);
  const ui = useEditorUi.getState;

  return (
    <header className="flex h-(--ed-top) shrink-0 items-center gap-0.5 border-b border-line bg-surface px-2 text-ink">
      {/* จอใหญ่ตราอยู่บนแถบลิ้นชักแล้ว */}
      <Link href="/" aria-label="กลับหน้าแรก" title="กลับหน้าแรก" className={cx('inline-flex size-tap shrink-0 items-center justify-center rounded-lg hover:bg-surface-muted', railed && 'md:hidden')}>
        <LogoMark className="size-6" />
      </Link>
      {access === 'OWNER' ? <TitleField /> : <span className="min-w-0 flex-1 truncate px-2 text-cv-caption font-semibold md:flex-none">{title}</span>}
      {editable ? (
        <SaveIndicator status={status} onRetry={onRetry} />
      ) : (
        <span className="inline-flex shrink-0 items-center gap-1.5 px-2 text-cv-caption text-muted">
          <Eye aria-hidden className="size-4" strokeWidth={1.5} /> {access === 'COMMENT' ? 'แสดงความคิดเห็นได้' : access === 'VIEW' ? 'ดูอย่างเดียว' : 'โหมดดู'}
        </span>
      )}
      <BarSeparator />
      <FileMenu onPublish={onPublish} />
      {(access === 'OWNER' || access === 'EDIT') && (
        <BarText label="ปรับขนาดดีไซน์" onClick={() => ui().set({ overlay: 'resize' })} icon={<Scaling aria-hidden className="size-4" strokeWidth={1.5} />} className="hidden md:inline-flex">
          <span className="hidden lg:inline">ปรับขนาด</span>
        </BarText>
      )}
      <ModeMenu />
      {editable && (
        <>
          <BarSeparator />
          <BarIcon label="ย้อนกลับ (Ctrl+Z)" disabled={!canUndo} onClick={() => useEditor.getState().undo()}>
            <Undo2 aria-hidden className="size-4.5" strokeWidth={1.5} />
          </BarIcon>
          <BarIcon label="ทำซ้ำ (Ctrl+Shift+Z)" disabled={!canRedo} onClick={() => useEditor.getState().redo()}>
            <Redo2 aria-hidden className="size-4.5" strokeWidth={1.5} />
          </BarIcon>
        </>
      )}
      <div className="flex shrink-0 items-center gap-1 md:ml-auto">
        <PresenceAvatars />
        {access === 'OWNER' && (
          <BarIcon label="การวิเคราะห์" className="hidden md:inline-flex" onClick={() => ui().set({ overlay: 'analytics' })}>
            <BarChart3 aria-hidden className="size-4.5" strokeWidth={1.5} />
          </BarIcon>
        )}
        <BarIcon label="ความคิดเห็น" className="hidden md:inline-flex" active={commentsOpen} onClick={() => ui().set({ commentsOpen: !commentsOpen })}>
          <MessageCircle aria-hidden className="size-4.5" strokeWidth={1.5} />
        </BarIcon>
        <PresentButton />
        <ShareMenu />
      </div>
    </header>
  );
}

function BarSeparator() {
  return <span aria-hidden className="mx-1.5 hidden h-5 w-px shrink-0 bg-line-strong md:block" />;
}

export function BarIcon({
  label,
  disabled,
  onClick,
  children,
  active,
  className = 'inline-flex',
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cx('size-tap shrink-0 items-center justify-center rounded-lg transition-[background-color,transform] active:translate-y-px disabled:opacity-35', active ? 'bg-primary-soft' : 'enabled:hover:bg-surface-muted', className)}
    >
      {children}
    </button>
  );
}

function BarText({
  label,
  onClick,
  icon,
  children,
  buttonRef,
  expanded,
  className = 'inline-flex',
}: {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
  buttonRef?: React.Ref<HTMLButtonElement>;
  expanded?: boolean;
  className?: string;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      onClick={onClick}
      className={cx('min-h-tap shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-cv-caption font-medium transition-[background-color,transform] active:translate-y-px', expanded ? 'bg-primary-soft' : 'hover:bg-surface-muted', className)}
    >
      {icon}
      {children}
    </button>
  );
}

function TitleField() {
  const title = useEditor((s) => s.title);
  const designId = useEditor((s) => s.designId);
  const [value, setValue] = useState(title);
  const [syncedTitle, setSyncedTitle] = useState(title);
  const toast = useToast();
  const queryClient = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);

  // ชื่อเปลี่ยนจากที่อื่น (โหลดงาน · บันทึกสำเร็จ) — ปรับช่องให้ตรงระหว่าง render ไม่ใช้ effect
  if (syncedTitle !== title) {
    setSyncedTitle(title);
    setValue(title);
  }

  const rename = useMutation({
    mutationFn: (next: string) => api.patch(`/designs/${designId}`, { title: next }),
    onSuccess: (_data, next) => {
      useEditor.getState().setTitle(next);
      void queryClient.invalidateQueries({ queryKey: ['designs'] });
    },
    onError: (error) => {
      setValue(title);
      toast(errorMessage(error), 'error');
    },
  });

  const commit = () => {
    const next = value.trim();

    if (!next) setValue(title);
    else if (next !== title) rename.mutate(next.slice(0, 120));
  };

  return (
    <>
      <label htmlFor="design-title" className="sr-only">ชื่องาน</label>
      <input
        id="design-title"
        ref={ref}
        value={value}
        maxLength={120}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') ref.current?.blur();
          if (e.key === 'Escape') {
            setValue(title);
            ref.current?.blur();
          }
        }}
        className="min-h-tap min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-2 text-cv-body font-semibold text-ink hover:border-line-strong focus:border-ink focus:outline-none md:field-sizing-content md:max-w-56 md:min-w-20 md:flex-initial md:text-cv-caption lg:max-w-80"
      />
    </>
  );
}

function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status === 'error') {
    return (
      <button type="button" onClick={onRetry} className="inline-flex min-h-tap shrink-0 items-center gap-1.5 rounded-lg bg-danger-bg px-2.5 text-cv-caption font-medium text-danger hover:underline">
        <CloudAlert aria-hidden className="size-4" strokeWidth={1.5} /> <span className="hidden sm:inline">บันทึกไม่สำเร็จ</span> ลองอีกครั้ง
      </button>
    );
  }

  return (
    <span role="status" title={status === 'saved' ? 'บันทึกการเปลี่ยนแปลงทั้งหมดแล้ว' : 'กำลังบันทึก'} className="inline-flex shrink-0 items-center gap-1.5 px-1.5 text-cv-caption text-muted">
      {status === 'saved' ? <CloudCheck aria-hidden className="size-4" strokeWidth={1.5} /> : <LoaderCircle aria-hidden className="size-4 animate-spin" strokeWidth={1.5} />}
      <span className="sr-only lg:not-sr-only">{status === 'saved' ? 'บันทึกแล้ว' : 'กำลังบันทึก'}</span>
    </span>
  );
}

// ── เมนูไฟล์ ────────────────────────────────────────────────────────

interface FileItem {
  label: string;
  icon: ReactNode;
  hint?: string;
  shortcut?: string;
  checked?: boolean;
  danger?: boolean;
  onSelect?: () => void;
  submenu?: FileItem[];
}

function FileMenu({ onPublish }: { onPublish: () => void }) {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('start');
  const [flyout, setFlyout] = useState<number | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const me = useMe();
  const toast = useToast();
  const router = useRouter();
  const openCreate = useOpenCreate();
  const create = useCreateDesign();
  const queryClient = useQueryClient();
  const designId = useEditor((s) => s.designId);
  const title = useEditor((s) => s.title);
  const designType = useEditor((s) => s.designType);
  const access = useEditor((s) => s.access);
  const baseWidth = useEditor((s) => s.baseWidth);
  const baseHeight = useEditor((s) => s.baseHeight);
  const ui = useEditorUi();
  const mobile = useIsMobile();
  const modes = useModes();
  const timer = useTimer();
  const owner = access === 'OWNER';
  const canEdit = access === 'OWNER' || access === 'EDIT';
  const design = useQuery({
    queryKey: ['design-meta', designId],
    queryFn: () => api.get<Design>(`/designs/${designId}`),
    enabled: open && owner,
  });
  const close = () => {
    setOpen(false);
    setFlyout(null);
  };
  const run = (fn: () => void) => () => {
    close();
    fn();
  };
  const patchDesign = async (body: Record<string, unknown>, done: string) => {
    try {
      await api.patch(`/designs/${designId}`, body);
      void queryClient.invalidateQueries({ queryKey: ['designs'] });
      void queryClient.invalidateQueries({ queryKey: ['design-meta', designId] });
      toast(done);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const items: (FileItem | 'divider')[] = [
    // มือถือ: ของที่จอใหญ่วางไว้บนแถบบนและแถบล่าง
    ...(mobile
      ? [
          { label: 'พรีเซนต์', icon: <Play aria-hidden className="size-4" />, onSelect: () => presentFromCurrent() },
          { label: 'ความคิดเห็น', icon: <MessageCircle aria-hidden className="size-4" />, onSelect: () => ui.set({ commentsOpen: !ui.commentsOpen }) },
          ...(canEdit
            ? [
                { label: 'ปรับขนาด', icon: <Scaling aria-hidden className="size-4" />, onSelect: () => ui.set({ overlay: 'resize' as const }) },
                { label: 'สมุดโน้ต', icon: <NotebookPen aria-hidden className="size-4" />, onSelect: () => ui.togglePanel('notes') },
              ]
            : []),
          { label: 'ตัวจับเวลา', icon: <Timer aria-hidden className="size-4" />, onSelect: () => timer.toggle() },
          {
            label: 'โหมด',
            icon: <modes.current.icon aria-hidden className="size-4" />,
            hint: modes.current.label,
            submenu: modes.options.map((m) => ({ label: m.label, icon: <span />, checked: m === modes.current, onSelect: () => modes.pick(m.key) })),
          },
          'divider' as const,
        ]
      : []),
    { label: 'สร้างดีไซน์ใหม่', icon: <FilePlus aria-hidden className="size-4" />, onSelect: () => openCreate() },
    ...(canEdit ? [{ label: 'อัปโหลดไฟล์', icon: <Upload aria-hidden className="size-4" />, onSelect: () => ui.setPanel('uploads') }] : []),
    {
      label: 'ทำสำเนา',
      icon: <Copy aria-hidden className="size-4" />,
      onSelect: () => create.mutate({ title: `สำเนาของ ${title}`.slice(0, 120), copyFromDesignId: designId }, { onError: (error) => toast(errorMessage(error), 'error') }),
    },
    'divider',
    {
      label: 'การดูเพจ',
      icon: <Grid3x3 aria-hidden className="size-4" />,
      hint: ui.pagesView === 'grid' ? 'ตาราง' : ui.stripOpen ? 'ภาพย่อ' : 'หน้าเดียว',
      submenu: [
        { label: 'หน้าเดียว', icon: <span />, checked: ui.pagesView === 'strip' && !ui.stripOpen, onSelect: () => { ui.setPagesView('strip'); ui.set({ stripOpen: false }); } },
        { label: 'ภาพย่อ', icon: <span />, checked: ui.pagesView === 'strip' && ui.stripOpen, onSelect: () => { ui.setPagesView('strip'); ui.set({ stripOpen: true }); } },
        { label: 'ตาราง', icon: <span />, checked: ui.pagesView === 'grid', onSelect: () => ui.setPagesView('grid') },
      ],
    },
    {
      label: 'ไม้บรรทัดและเส้นแนวทาง',
      icon: <Ruler aria-hidden className="size-4" />,
      submenu: [
        { label: 'แสดงไม้บรรทัดและเส้นไกด์', icon: <span />, shortcut: 'Shift+R', checked: ui.rulers, onSelect: () => ui.toggleRulers() },
        { label: 'ลบเส้นไกด์ทั้งหมด', icon: <span />, onSelect: () => useEditorUi.setState({ guideLines: [] }) },
        { label: 'แสดงขอบหน้ากระดาษ', icon: <span />, checked: ui.margins, onSelect: () => ui.set({ margins: !ui.margins }) },
        // ล็อกลงกริด — ลากแล้วชิ้นงานดูดลงช่องตาราง (Ctrl/⌘ ค้าง = ปิดชั่วคราว)
        ...[8, 16, 24, 48].map((size) => ({
          label: `ล็อกลงกริด ${size} px`,
          icon: <span />,
          checked: ui.gridSnap === size,
          onSelect: () => ui.set({ gridSnap: ui.gridSnap === size ? null : size }),
        })),
        { label: 'แสดงระยะตัดตกสำหรับงานพิมพ์', icon: <span />, checked: ui.bleed, onSelect: () => ui.set({ bleed: !ui.bleed }) },
        { label: 'เล่น GIF เคลื่อนไหวขณะแก้ไข', icon: <span />, checked: ui.gifPlaying, onSelect: () => ui.set({ gifPlaying: !ui.gifPlaying }) },
      ],
    },
    'divider',
    ...(canEdit
      ? [
          {
            label: 'บันทึก',
            icon: <Save aria-hidden className="size-4" />,
            hint: 'เก็บเป็นเวอร์ชันใหม่ทันที',
            onSelect: () => void api.post(`/designs/${designId}/versions`).then(() => toast('บันทึกเวอร์ชันนี้แล้ว ดูได้ในประวัติเวอร์ชัน'), (error: unknown) => toast(errorMessage(error), 'error')),
          },
        ]
      : []),
    ...(owner
      ? [
          {
            label: design.data?.starred ? 'เลิกติดดาว' : 'ติดดาว',
            icon: <Star aria-hidden className={cx('size-4', design.data?.starred && 'fill-current')} />,
            onSelect: () => void patchDesign({ starred: !design.data?.starred }, design.data?.starred ? 'เลิกติดดาวแล้ว' : 'ติดดาวแล้ว ดูได้ในแผงติดดาว'),
          },
          { label: 'ย้ายโฟลเดอร์', icon: <FolderInput aria-hidden className="size-4" />, onSelect: () => ui.set({ overlay: 'move' }) },
        ]
      : []),
    { label: 'ดาวน์โหลด', icon: <Download aria-hidden className="size-4" />, onSelect: () => window.dispatchEvent(new CustomEvent('csc-open-download')) },
    {
      label: 'พิมพ์',
      icon: <Printer aria-hidden className="size-4" />,
      submenu: [{ label: 'ใช้เครื่องพิมพ์ของฉัน', icon: <Printer aria-hidden className="size-4" />, shortcut: 'Ctrl+P', onSelect: () => void printDesign().catch(() => toast('เตรียมหน้าพิมพ์ไม่สำเร็จ', 'error')) }],
    },
    ...(canEdit ? [{ label: 'ประวัติเวอร์ชัน', icon: <History aria-hidden className="size-4" />, onSelect: () => ui.set({ overlay: 'versions' }) }] : []),
    ...(me.subsystemRole === 'EDITOR' || me.subsystemRole === 'ADMIN' ? [{ label: 'เผยแพร่เป็นเทมเพลต', icon: <LayoutTemplate aria-hidden className="size-4" />, onSelect: onPublish }] : []),
    ...(owner
      ? [
          {
            label: 'ย้ายไปที่ถังขยะ',
            icon: <Trash2 aria-hidden className="size-4" />,
            danger: true,
            onSelect: () => {
              void api.patch(`/designs/${designId}`, { trashed: true }).then(
                () => {
                  router.push('/trash');
                  toast('ย้ายไปถังขยะแล้ว กดกู้คืนได้จากหน้านี้');
                },
                (error: unknown) => toast(errorMessage(error), 'error'),
              );
            },
          },
        ]
      : []),
    'divider',
    {
      label: 'การตั้งค่า',
      icon: <Settings aria-hidden className="size-4" />,
      submenu: [{ label: 'แสดงแนวคอมเมนต์', icon: <span />, checked: ui.commentPins, onSelect: () => ui.set({ commentPins: !ui.commentPins }) }],
    },
    {
      label: 'การเข้าถึง',
      icon: <Accessibility aria-hidden className="size-4" />,
      submenu: [
        { label: 'ตรวจสอบการเข้าถึงดีไซน์', icon: <span />, onSelect: () => ui.set({ overlay: 'accessibility' }) },
        {
          label: 'ลดการเคลื่อนไหว',
          icon: <span />,
          checked: reduceMotion,
          onSelect: () => {
            const next = !reduceMotion;

            setReduceMotion(next);
            if (next) document.documentElement.setAttribute('data-motion', 'reduce');
            else document.documentElement.removeAttribute('data-motion');
          },
        },
      ],
    },
    ...(canEdit ? [{ label: 'ค้นหาและแทนที่ข้อความ', icon: <Replace aria-hidden className="size-4" />, shortcut: 'Ctrl+F', onSelect: () => ui.set({ overlay: 'find' }) }] : []),
    'divider',
    {
      label: 'ความช่วยเหลือ',
      icon: <HelpCircle aria-hidden className="size-4" />,
      submenu: [
        { label: 'คู่มือการใช้งาน', icon: <BookOpen aria-hidden className="size-4" />, onSelect: () => window.dispatchEvent(new Event(OPEN_HELP_EVENT)) },
        { label: 'เครื่องมือทั้งหมด', icon: <Grid3x3 aria-hidden className="size-4" />, shortcut: '/', onSelect: () => useEditorUi.getState().set({ overlay: 'tools-hub' }) },
        { label: 'คีย์ลัด', icon: <Keyboard aria-hidden className="size-4" />, shortcut: 'Ctrl+/', onSelect: () => useEditorUi.getState().set({ overlay: 'shortcuts' }) },
        { label: 'แนะนำการปรับปรุง', icon: <Lightbulb aria-hidden className="size-4" />, onSelect: () => window.location.assign(FEEDBACK_HREF) },
        // รายงานได้เฉพาะงานที่คนอื่นแชร์มา (งานของตัวเองไม่ต้องรายงาน)
        ...(!owner && designId ? [{ label: 'รายงานดีไซน์', icon: <Flag aria-hidden className="size-4" />, onSelect: () => setReporting(true) }] : []),
      ],
    },
  ];

  return (
    <>
      <BarText label="เมนูไฟล์" buttonRef={anchorRef} expanded={open} onClick={() => setOpen((v) => !v)} className="order-last inline-flex md:order-none">
        <MenuIcon aria-hidden className="size-4.5 md:hidden" strokeWidth={1.5} />
        <span className="sr-only md:not-sr-only">ไฟล์</span>
      </BarText>
      <FloatingPanel open={open} menuRef={menuRef} label="เมนูไฟล์" className="w-80 rounded-xl border border-line bg-surface py-2 text-ink shadow-cv-lg">
        <div className="border-b border-line px-4 pt-1 pb-3">
          <p className="line-clamp-2 text-cv-caption font-semibold">{title}</p>
          <p className="mt-0.5 text-cv-caption text-muted tabular-nums">
            {designTypeLabel(designType).replace(/\s*\(.*\)$/, '')} {baseWidth} × {baseHeight} px{!owner && ' งานที่แชร์กับคุณ'}
          </p>
        </div>
        <div className="max-h-popover overflow-y-auto">
          {items.map((item, index) =>
            item === 'divider' ? (
              <div key={`d${index}`} role="separator" className="my-1 h-px bg-line" />
            ) : (
              <div key={item.label} className="relative" onMouseEnter={() => setFlyout(item.submenu ? index : null)}>
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup={item.submenu ? 'menu' : undefined}
                  aria-expanded={item.submenu ? flyout === index : undefined}
                  onClick={item.submenu ? () => setFlyout(flyout === index ? null : index) : run(item.onSelect ?? (() => undefined))}
                  className={cx('flex min-h-tap w-full items-center gap-3 px-4 text-left text-cv-caption hover:bg-surface-muted', item.danger && 'text-danger')}
                >
                  {item.icon}
                  <span className="flex-1">{item.label}</span>
                  {item.hint && <span className="max-w-32 truncate text-muted">{item.hint}</span>}
                  {item.shortcut && <span className="text-muted">{item.shortcut}</span>}
                  {item.submenu && <ChevronRight aria-hidden className="size-4" />}
                </button>
                {item.submenu && flyout === index && (
                  <div role="menu" aria-label={item.label} className="mt-0.5 mb-1 ml-8 rounded-lg border border-line bg-surface py-1 shadow-cv-md">
                    {item.submenu.map((sub) => (
                      <button
                        key={sub.label}
                        type="button"
                        role={sub.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                        aria-checked={sub.checked}
                        onClick={run(sub.onSelect ?? (() => undefined))}
                        className="flex min-h-tap w-full items-center gap-3 px-3 text-left text-cv-caption text-ink hover:bg-surface-muted"
                      >
                        <span className="flex-1">{sub.label}</span>
                        {sub.shortcut && <span className="text-muted">{sub.shortcut}</span>}
                        {sub.checked && <Check aria-hidden className="size-4" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
        </div>
      </FloatingPanel>
      {reporting && designId && <ReportDialog target={{ kind: 'DESIGN', id: designId, label: title }} onClose={() => setReporting(false)} />}
    </>
  );
}

/// พิมพ์ทุกหน้าที่ไม่ได้ซ่อน: วาดเป็นภาพความละเอียดสูง แล้วสั่งพิมพ์จาก iframe (ขนาดกระดาษตามหน้า)
export async function printDesign() {
  const state = useEditor.getState();
  const base = { width: state.baseWidth, height: state.baseHeight };
  const pages = state.doc.pages.filter((p) => !p.hidden);
  const images: { src: string; w: number; h: number }[] = [];

  for (const page of pages) {
    const size = pageSizeOf(page, base);
    const canvas = await renderPageToCanvas(page, size, Math.min(2, 4000 / Math.max(size.width, size.height)), { background: page.background ? undefined : 'rgb(255 255 255)' });

    images.push({ src: canvas.toDataURL('image/jpeg', 0.92), w: size.width, h: size.height });
  }

  const frame = document.createElement('iframe');

  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  const first = images[0];
  const loaded = new Promise((resolve) => {
    frame.onload = resolve;
  });

  frame.srcdoc = `<!doctype html><html><head><title>${state.title.replace(/</g, '')}</title><style>@page{size:${first.w * 0.75}pt ${first.h * 0.75}pt;margin:0}body{margin:0}img{display:block;width:100vw;height:100vh;object-fit:contain;page-break-after:always}</style></head><body>${images
    .map((img) => `<img src="${img.src}">`)
    .join('')}</body></html>`;
  document.body.appendChild(frame);
  await loaded;
  await new Promise((resolve) => setTimeout(resolve, 300));
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  setTimeout(() => frame.remove(), 60_000);
}

// ── โหมด ───────────────────────────────────────────────────────────

const MODES = [
  { key: 'edit', label: 'การแก้ไข', hint: 'ทำการเปลี่ยนแปลง', icon: Pencil },
  { key: 'comment', label: 'แสดงความคิดเห็น', hint: 'เพิ่มฟีดแบ็ก', icon: MessageSquareText },
  { key: 'view', label: 'ดู', hint: 'อ่านอย่างเดียว', icon: Eye },
] as const;

function useModes() {
  const viewMode = useEditor((s) => s.viewMode);
  const access = useEditor((s) => s.access);
  const canEdit = access === 'OWNER' || access === 'EDIT';
  const key = canEdit ? viewMode : access === 'COMMENT' && viewMode !== 'view' ? 'comment' : 'view';

  return {
    current: MODES.find((m) => m.key === key)!,
    options: MODES.filter((m) => (m.key === 'edit' ? canEdit : m.key === 'comment' ? access !== 'VIEW' : true)),
    pick(next: (typeof MODES)[number]['key']) {
      useEditor.getState().setViewMode(next);
      if (next === 'comment') useEditorUi.getState().set({ commentsOpen: true });
    },
  };
}

function ModeMenu() {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('start');
  const { current, options, pick } = useModes();

  return (
    <>
      <BarText label={`โหมด: ${current.label}`} buttonRef={anchorRef} expanded={open} onClick={() => setOpen((v) => !v)} icon={<current.icon aria-hidden className="size-4" strokeWidth={1.5} />} className="hidden md:inline-flex">
        <span className="hidden lg:inline">{current.label}</span>
      </BarText>
      <FloatingPanel open={open} menuRef={menuRef} label="เลือกโหมด" className="w-64 rounded-lg border border-line bg-surface py-1 shadow-cv-lg">
        {options.map((m) => (
          <button
            key={m.key}
            type="button"
            role="menuitemradio"
            aria-checked={current.key === m.key}
            onClick={() => {
              pick(m.key);
              setOpen(false);
            }}
            className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-muted"
          >
            <m.icon aria-hidden className="size-4.5 text-ink" strokeWidth={1.5} />
            <span className="flex-1">
              <span className="block text-cv-caption font-medium text-ink">{m.label}</span>
              <span className="block text-cv-caption text-muted">{m.hint}</span>
            </span>
            {current.key === m.key && <Check aria-hidden className="size-4.5 text-ink" strokeWidth={1.5} />}
          </button>
        ))}
      </FloatingPanel>
    </>
  );
}

// ── แชร์ + ดาวน์โหลด ───────────────────────────────────────────────

function ShareMenu() {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('end');
  const [view, setView] = useState<'main' | 'download'>('main');
  const access = useEditor((s) => s.access);

  // เปิดแผงดาวน์โหลดจากที่อื่น (เมนูไฟล์ → ดาวน์โหลด)
  useWindowEvent('csc-open-download', () => {
    setView('download');
    setOpen(true);
  });

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-expanded={open}
        onClick={() => {
          setView('main');
          setOpen((v) => !v);
        }}
        className="inline-flex min-h-tap shrink-0 items-center gap-2 rounded-lg bg-primary px-3.5 text-cv-caption font-medium text-on-inverse transition-[background-color,transform] hover:bg-primary-hover active:translate-y-px"
      >
        {access === 'OWNER' ? 'ส่งออก' : <><Download aria-hidden className="size-4" /> <span className="hidden sm:inline">ดาวน์โหลด</span></>}
      </button>
      <FloatingPanel open={open} menuRef={menuRef} role="dialog" label={view === 'download' ? 'ดาวน์โหลด' : 'ส่งออก'} className="w-96 max-w-full rounded-xl border border-line bg-surface shadow-cv-lg">
        {view === 'download' || access !== 'OWNER' ? (
          <DownloadPanel onBack={access === 'OWNER' ? () => setView('main') : undefined} onDone={() => setOpen(false)} />
        ) : (
          <ShareMain onDownload={() => setView('download')} onClose={() => setOpen(false)} />
        )}
      </FloatingPanel>
    </>
  );
}

function useWindowEvent(name: string, handler: () => void) {
  const ref = useRef(handler);

  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => {
    const listener = () => ref.current();

    window.addEventListener(name, listener);

    return () => window.removeEventListener(name, listener);
  }, [name]);
}

/// เมนูแชร์ของเครื่องรับไฟล์รูปได้หรือไม่ (มือถือ และเบราว์เซอร์บนคอมบางตัว)
const canSendFile = () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] });

/// งานอยู่ในบัญชีของเจ้าของคนเดียว ส่งต่อได้ด้วยไฟล์ รูป และการนำเสนอ
function ShareMain({ onDownload, onClose }: { onDownload: () => void; onClose: () => void }) {
  const toast = useToast();
  const title = useEditor((s) => s.title);
  const designId = useEditor((s) => s.designId);
  const page = useEditor((s) => s.doc.pages[s.pageIndex]);
  const count = useEditor((s) => s.doc.pages.length);
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);

    try {
      await navigator.share({ files: [await pageFile(page, { width, height }, title)] });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) toast('ส่งรูปไม่สำเร็จ ลองดาวน์โหลดแล้วส่งเอง', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-6 p-6">
        <span className="cv-paper block shrink-0" style={fitSheet({ width, height }, { width: 128, height: 88 })}>
          <PageThumb page={page} className="size-full" />
          <span aria-hidden className="cv-crop [--gap:4px] [--mark:7px]" />
        </span>
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-cv-body font-semibold text-ink">{title || 'ดีไซน์ไม่มีชื่อ'}</h2>
          <p className="mt-1 text-cv-caption text-muted tabular-nums">
            {width} × {height} px
          </p>
          <p className="text-cv-caption text-muted tabular-nums">{count} หน้า</p>
        </div>
      </div>
      <div className="px-4 pb-3">
        <Button className="w-full" onClick={onDownload}>
          <Download aria-hidden className="size-4.5" strokeWidth={1.5} /> ดาวน์โหลดเป็นไฟล์
        </Button>
      </div>
      <div className="border-t border-line py-1.5">
        {canSendFile() && <SendRow icon={sending ? LoaderCircle : Send} spin={sending} label="ส่งรูปหน้านี้ไปแอปอื่น" onClick={() => void send()} />}
        <SendRow
          icon={Play}
          label="พรีเซนต์"
          onClick={() => {
            onClose();
            presentFromCurrent();
          }}
        />
        <SendRow
          icon={LinkIcon}
          label="คัดลอกลิงก์"
          note="เปิดได้เฉพาะบัญชีของคุณ"
          onClick={() =>
            void copyDesignLink(designId).then(
              () => toast('คัดลอกลิงก์แล้ว'),
              () => toast('คัดลอกไม่สำเร็จ', 'error'),
            )
          }
        />
        <SendRow
          icon={History}
          label="ประวัติเวอร์ชัน"
          onClick={() => {
            onClose();
            useEditorUi.getState().set({ overlay: 'versions' });
          }}
        />
      </div>
    </>
  );
}

function SendRow({ icon: Icon, spin, label, note, onClick }: { icon: LucideIcon; spin?: boolean; label: string; note?: string; onClick: () => void }) {
  return (
    <button type="button" disabled={spin} onClick={onClick} className="flex min-h-tap w-full items-center gap-3 px-4 text-left text-cv-caption text-ink hover:bg-surface-muted">
      <Icon aria-hidden className={cx('size-4.5', spin && 'animate-spin')} strokeWidth={1.5} />
      <span className="flex-1">{label}</span>
      {note && <span className="text-cv-micro text-muted">{note}</span>}
    </button>
  );
}

const FORMATS: { key: DownloadFormat; label: string; hint: string; icon: LucideIcon }[] = [
  { key: 'png', label: 'PNG', hint: 'รูปคมชัด ทำพื้นหลังโปร่งใสได้', icon: ImageIcon },
  { key: 'jpeg', label: 'JPG', hint: 'รูปไฟล์เล็ก เหมาะส่งต่อ', icon: Camera },
  { key: 'pdf', label: 'PDF', hint: 'เอกสารหลายหน้า ส่งครูหรือส่งพิมพ์', icon: FileText },
  { key: 'svg', label: 'SVG', hint: 'ลายเส้น แก้ต่อในโปรแกรมอื่นได้', icon: Spline },
  { key: 'video', label: 'วิดีโอ', hint: 'เล่นแอนิเมชันครบทุกหน้า', icon: Film },
  { key: 'gif', label: 'GIF', hint: 'ภาพเคลื่อนไหวสั้น ไม่มีเสียง', icon: Repeat },
  { key: 'pptx', label: 'PPTX', hint: 'เปิดใน PowerPoint, Keynote และ Google Slides', icon: Presentation },
];

const VIDEO_HEIGHTS = [480, 720, 1080] as const;

export function DownloadPanel({ onBack, onDone }: { onBack?: () => void; onDone: () => void }) {
  const pages = useEditor((s) => s.doc.pages);
  const pageIndex = useEditor((s) => s.pageIndex);
  const baseWidth = useEditor((s) => s.baseWidth);
  const baseHeight = useEditor((s) => s.baseHeight);
  const toast = useToast();
  const [format, setFormat] = useState<DownloadFormat>('png');
  const [scale, setScale] = useState(1);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(80);
  const [print, setPrint] = useState(false);
  const [separate, setSeparate] = useState(false);
  const [withNotes, setWithNotes] = useState(false);
  const [which, setWhich] = useState<'all' | 'current' | 'custom'>('all');
  const [range, setRange] = useState(`1-${pages.length}`);
  const [busy, setBusy] = useState(false);
  const [gifScale, setGifScale] = useState(0.5);
  const [videoHeight, setVideoHeight] = useState<(typeof VIDEO_HEIGHTS)[number]>(720);
  const [progress, setProgress] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const videoType = format === 'video' ? videoMimeType() : null;
  const visible = pages.map((p, i) => (p.hidden ? -1 : i)).filter((i) => i >= 0);
  const chosen = which === 'all' ? visible : which === 'current' ? [pageIndex] : parsePageRange(range, pages.length);
  const toggle = (index: number) => {
    const set = new Set(chosen);

    if (set.has(index)) set.delete(index);
    else set.add(index);
    setWhich('custom');
    setRange(compactRange([...set].sort((a, b) => a - b)));
  };

  const seconds = chosen.reduce((sum, i) => sum + (pages[i] ? pageSeconds(pages[i]) : 0), 0);

  const run = async () => {
    setBusy(true);
    abortRef.current = new AbortController();
    if (format === 'gif' || format === 'video') setProgress(0);

    try {
      const state = useEditor.getState();
      const file = await downloadDesign(state.doc, { width: baseWidth, height: baseHeight }, state.title, {
        format,
        scale: format === 'pdf' ? (print ? 2 : 1) : format === 'gif' ? gifScale : format === 'pptx' ? 1 : scale,
        transparent,
        quality: quality / 100,
        pageIndexes: chosen,
        separate,
        withNotes,
        videoHeight,
        onProgress: setProgress,
        signal: abortRef.current.signal,
      });

      toast(`ดาวน์โหลด ${file} แล้ว`);
      onDone();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') toast('ยกเลิกการสร้างวิดีโอแล้ว');
      else toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const picked = FORMATS.find((f) => f.key === format) ?? FORMATS[0];
  const images = format === 'png' || format === 'jpeg';
  const zipped = chosen.length > 1 && (images || format === 'svg' || (format === 'pdf' && separate));
  const ready = chosen.length > 0 && (format !== 'video' || videoType !== null);

  return (
    <div className="flex max-h-popover flex-col">
      <div className="flex items-center gap-1 px-3 pt-3">
        {onBack && (
          <IconButton label="ย้อนกลับ" onClick={onBack}>
            <ChevronLeft aria-hidden className="size-4.5" strokeWidth={1.5} />
          </IconButton>
        )}
        <h2 className="pl-1 text-cv-body font-semibold text-ink">ดาวน์โหลด</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-2 pb-4">
        <div>
          <div role="radiogroup" aria-label="ประเภทไฟล์" className="grid grid-cols-4 gap-1">
            {FORMATS.map(({ key, label, icon: Icon }) => (
              <label
                key={key}
                className="relative flex h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-cv-micro text-body transition-colors not-has-checked:hover:bg-surface-muted not-has-checked:hover:text-ink has-checked:bg-primary has-checked:text-on-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
              >
                <input type="radio" name="file-format" checked={format === key} onChange={() => setFormat(key)} className="sr-only" />
                <Icon aria-hidden className="size-4.5" strokeWidth={1.5} />
                {label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-cv-caption text-muted">{picked.hint}</p>
        </div>
        {images && (
          <SizeRule label="ขนาด" min={0.5} max={3} step={0.25} value={scale} onChange={setScale} read={`${Math.round(baseWidth * scale)} × ${Math.round(baseHeight * scale)} px`} />
        )}
        {format === 'jpeg' && <SizeRule label="คุณภาพ" min={30} max={100} step={1} value={quality} onChange={setQuality} read={`${quality}%`} />}
        {format === 'png' && <Toggle label="พื้นหลังโปร่งใส" checked={transparent} onChange={setTransparent} />}
        {format === 'gif' && (
          <SizeRule label="ขนาด" min={0.25} max={1} step={0.05} value={gifScale} onChange={setGifScale} read={`${Math.round(baseWidth * gifScale)} × ${Math.round(baseHeight * gifScale)} px, ${seconds.toFixed(1)} วินาที`} />
        )}
        {format === 'video' && (
          <div className="flex flex-col gap-2">
            <Segments label="คุณภาพวิดีโอ" value={videoHeight} onChange={setVideoHeight} options={VIDEO_HEIGHTS.map((h) => [h, `${h}p`] as const)} />
            <p className="text-cv-caption text-muted">
              {videoType
                ? `ไฟล์ ${videoType.ext.toUpperCase()} ยาว ${seconds.toFixed(1)} วินาที ระบบเล่นงานจริงแล้วอัด จึงใช้เวลาเท่าความยาววิดีโอ`
                : 'เบราว์เซอร์นี้อัดวิดีโอไม่ได้ ลองใช้ Chrome หรือ Edge รุ่นล่าสุด'}
            </p>
          </div>
        )}
        {format === 'pptx' && (
          <div>
            <Toggle label="ใส่สมุดโน้ตเป็นโน้ตผู้บรรยาย" checked={withNotes} onChange={setWithNotes} />
            <p className="text-cv-caption text-muted">แต่ละหน้าเป็นรูปเต็มสไลด์ แก้ข้อความใน PowerPoint ไม่ได้</p>
          </div>
        )}
        {format === 'pdf' && (
          <div>
            <Segments
              label="ความละเอียด"
              value={print}
              onChange={setPrint}
              options={[
                [false, 'ดูบนจอ'],
                [true, 'งานพิมพ์'],
              ]}
            />
            <div className="mt-2">
              <Toggle label="แยกไฟล์ทีละหน้า" checked={separate} onChange={setSeparate} />
              <Toggle label="ต่อท้ายด้วยสมุดโน้ต" checked={withNotes} onChange={setWithNotes} />
            </div>
          </div>
        )}
        {pages.length > 1 && (
          <div>
            <Segments
              label="เลือกหน้า"
              value={which}
              onChange={setWhich}
              options={[
                ['all', `ทั้งหมด ${visible.length} หน้า`],
                ['current', `หน้า ${pageIndex + 1}`],
                ['custom', 'เลือกเอง'],
              ]}
            />
            {which === 'custom' && (
              <>
                <div className="mt-3 flex items-center gap-2">
                  <input aria-label="ช่วงหน้า" value={range} onChange={(e) => setRange(e.target.value)} placeholder="เช่น 1-3, 5" className={cx(inputClass, 'min-w-0 flex-1 tabular-nums')} />
                  <Button variant="ghost" onClick={() => setRange('')}>
                    ล้าง
                  </Button>
                </div>
                <ul className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3 pl-1">
                  {pages.map((page, index) => (
                    <li key={page.id}>
                      <button type="button" aria-pressed={chosen.includes(index)} aria-label={`หน้า ${index + 1}`} onClick={() => toggle(index)} className="group flex flex-col items-center gap-2 text-cv-micro text-muted aria-pressed:text-ink">
                        <span className="cv-paper block opacity-55 transition-opacity group-hover:opacity-100 group-aria-pressed:opacity-100" style={fitSheet(pageSizeOf(page, { width: baseWidth, height: baseHeight }), { width: 88, height: 72 })}>
                          <PageThumb page={page} className="size-full" />
                          {chosen.includes(index) && <span aria-hidden className="cv-crop [--gap:3px] [--mark:5px]" />}
                        </span>
                        {index + 1}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {which === 'all' && visible.length < pages.length && <p className="mt-2 text-cv-caption text-muted">หน้าที่ซ่อนไว้ไม่รวมในไฟล์</p>}
          </div>
        )}
      </div>
      <div className="border-t border-line p-4">
        {progress !== null && (
          <span role="progressbar" aria-label="ความคืบหน้า" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="cv-gauge mb-3" style={{ '--value': progress } as CSSProperties} />
        )}
        <div className="flex gap-2">
          <Button className="flex-1" loading={busy} disabled={!ready} onClick={() => void run()}>
            {busy ? (progress !== null ? `กำลังสร้างไฟล์ ${Math.round(progress * 100)}%` : 'กำลังเตรียมไฟล์') : `ดาวน์โหลด ${picked.label}`}
          </Button>
          {busy && format === 'video' && (
            <Button variant="secondary" onClick={() => abortRef.current?.abort()}>
              ยกเลิก
            </Button>
          )}
        </div>
        {zipped && <p className="mt-2 text-center text-cv-micro text-muted">{chosen.length} ไฟล์ รวมมาใน ZIP เดียว</p>}
        {chosen.length === 0 && <p className="mt-2 text-center text-cv-micro text-muted">เลือกอย่างน้อยหนึ่งหน้า</p>}
      </div>
    </div>
  );
}

function SizeRule({ label, value, read, onChange, ...range }: { label: string; value: number; read: string; onChange: (value: number) => void; min: number; max: number; step: number }) {
  return (
    <label className="flex flex-col gap-1 text-cv-caption text-ink">
      <span className="flex justify-between gap-3">
        {label}
        <span className="text-muted tabular-nums">{read}</span>
      </span>
      <input type="range" {...range} value={value} aria-valuetext={read} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function compactRange(list: number[]): string {
  const parts: string[] = [];
  let start = -1;
  let prev = -2;

  for (const i of [...list, -10]) {
    if (i === prev + 1) {
      prev = i;
      continue;
    }

    if (start >= 0) parts.push(start === prev ? `${start + 1}` : `${start + 1}-${prev + 1}`);
    start = i;
    prev = i;
  }

  return parts.join(', ');
}

