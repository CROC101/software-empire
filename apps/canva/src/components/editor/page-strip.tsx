
import {
  ArrowLeftRight, Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardPaste, Copy, CopyPlus, Download, Ellipsis,
  Eye, EyeOff, FilePlus, Files, Grid2x2, HelpCircle, LayoutDashboard, Link, Lock, LockOpen, Maximize, Minus,
  NotebookPen, Plus, Rows3, Ruler, Scaling, Square, Timer, Trash2, Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps, type DragEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { FloatingPanel, useAnchoredMenu } from '@/components/base/floating';
import { Button, IconButton, cx, useToast } from '@/components/base/primitives';
import { TypeArt } from '@/components/designs/type-art';
import { DESIGN_GROUPS, DESIGN_TYPES } from '@/lib/design-types';
import { exportPages } from '@/lib/editor/export';
import { removePages } from '@/lib/editor/page-actions';
import { renderPageToCanvas } from '@/lib/editor/render';
import { canEditDoc, useEditor } from '@/lib/editor/store';
import type { PagesLayout } from '@/lib/editor/page-layout';
import { pageSizeOf, type Page } from '@/lib/editor/types';
import { useEditorUi } from '@/lib/editor/ui-store';
import { zoomBy, zoomTo } from '@/lib/editor/viewport';
import { useIsMobile } from '@/lib/use-media';
import { useSlide } from '@/lib/use-slide';
import { fitView } from './stage';
import { AudioTrackBar } from './media-panel';
import { useTimer } from './timer';

type Size = { width: number; height: number };

/// ภาพที่วาดแล้วของแต่ละหน้า · หน้าที่ถูกแก้ได้ก้อนใหม่เสมอ ตัวหน้าเองจึงเป็นกุญแจ
const drawn = new WeakMap<Page, { key: string; src: string }>();

/// ภาพย่อหน้า วาดใหม่เมื่อหยุดแก้ครู่หนึ่ง ระหว่างนั้นคงภาพเดิมไว้ ไม่กะพริบขาว
export function PageThumb({ page, className }: { page: Page; className?: string }) {
  const baseWidth = useEditor((s) => s.baseWidth);
  const baseHeight = useEditor((s) => s.baseHeight);
  const { width, height } = pageSizeOf(page, { width: baseWidth, height: baseHeight });
  const key = `${width}x${height}`;
  const kept = drawn.get(page);
  const [last, setLast] = useState(kept?.src ?? null);
  const src = kept?.key === key ? kept.src : last;
  const blank = src === null;

  useEffect(() => {
    if (drawn.get(page)?.key === key) return;

    let stale = false;
    const timer = setTimeout(
      () => {
        renderPageToCanvas(page, { width, height }, Math.min(1, 320 / Math.max(width, height)), {
          background: page.background ? undefined : 'rgb(255 255 255)',
        }).then(
          (canvas) => {
            const next = canvas.toDataURL('image/png');

            drawn.set(page, { key, src: next });
            if (!stale) setLast(next);
          },
          () => undefined, // วาดไม่ได้ คงภาพเดิมไว้
        );
      },
      blank ? 0 : 250,
    );

    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [page, key, width, height, blank]);

  return (
    <span className={cx('flex items-center justify-center overflow-hidden', className)} style={{ aspectRatio: `${width} / ${height}` }}>
      {src ? <img src={src} alt="" className="size-full object-contain" draggable={false} /> : <span className="size-full bg-paper" />}
    </span>
  );
}

// ── แผ่นงานในแถบหน้าและมุมมองตาราง ─────────────────────────────────

/// ขนาดบนจอของแผ่นที่ย่อให้อยู่ในกรอบ สัดส่วนคงเดิม
export function fitSheet({ width, height }: Size, box: Size): Size {
  const scale = Math.min(box.width / width, box.height / height);

  return { width: Math.max(6, Math.round(width * scale)), height: Math.max(6, Math.round(height * scale)) };
}

/// หน้าหนึ่งแผ่น · แผ่นที่เปิดอยู่มีเครื่องหมายตัดเจียนที่มุม
function PageSheet({ page, box, open, className, ...button }: { page: Page; box: Size; open: boolean } & ComponentProps<'button'>) {
  const width = useEditor((s) => s.baseWidth);
  const height = useEditor((s) => s.baseHeight);

  return (
    <button
      type="button"
      {...button}
      aria-current={open ? 'page' : undefined}
      style={fitSheet(pageSizeOf(page, { width, height }), box)}
      className={cx('cv-paper block shrink-0 outline-offset-2', className ?? 'outline-line-strong hover:outline')}
    >
      <PageThumb page={page} className={cx('size-full', page.hidden && 'opacity-40')} />
      {open && <span aria-hidden className="cv-crop [--gap:3px] [--mark:5px]" />}
    </button>
  );
}

/// เรียงหน้าใหม่ด้วยการลาก มีเส้นบอกช่องที่จะลง · บนคีย์บอร์ด: Alt+← / Alt+→ ที่แผ่นที่โฟกัสอยู่
function usePageDrag(enabled: boolean, count: number) {
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  // สองข้างของแผ่นที่ลากอยู่คือที่เดิม ไม่ต้องบอก
  const gap = drag && drag.to !== drag.from && drag.to !== drag.from + 1 ? drag.to : null;

  return {
    from: drag?.from,
    /// เส้นตรงช่องที่จะลง away = ระยะจากขอบแผ่นถึงกลางช่องไฟ
    line: (index: number, away: number) => {
      const side = gap === index ? 'left' : gap === count && index === count - 1 ? 'right' : null;

      return side && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-accent" style={{ [side]: -away - 1 }} />;
    },
    list: {
      onDragOver: (event: DragEvent) => {
        if (drag) event.preventDefault();
      },
      onDrop: (event: DragEvent) => {
        if (!drag) return;

        event.preventDefault();
        if (gap !== null) useEditor.getState().movePage(drag.from, gap > drag.from ? gap - 1 : gap);
        setDrag(null);
      },
    },
    item: (index: number) =>
      enabled && {
        draggable: true,
        onDragStart: (event: DragEvent) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', '');
          setDrag({ from: index, to: index });
        },
        onDragOver: (event: DragEvent) => {
          if (!drag) return;

          const { left, width } = event.currentTarget.getBoundingClientRect();
          const to = event.clientX < left + width / 2 ? index : index + 1;

          if (to !== drag.to) setDrag({ ...drag, to });
        },
        onDragEnd: () => setDrag(null),
        onKeyDown: (event: KeyboardEvent) => {
          if (!event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;

          const focused = event.target as HTMLElement;

          event.preventDefault();
          event.stopPropagation();
          useEditor.getState().movePage(index, index + (event.key === 'ArrowLeft' ? -1 : 1));
          // แผ่นที่ถูกย้ายใน DOM เสียโฟกัส
          requestAnimationFrame(() => focused.focus());
        },
      },
  };
}

const pageLabel = (page: Page, index: number) => `หน้า ${index + 1}${page.name ? ` ${page.name}` : ''}${page.hidden ? ' (ซ่อนอยู่)' : ''}`;

function PageMarks({ page }: { page: Page }) {
  return (
    <>
      {page.hidden && <EyeOff aria-hidden className="size-3 shrink-0 text-muted" />}
      {page.locked && <Lock aria-hidden className="size-3 shrink-0 text-muted" />}
    </>
  );
}

// ── แถบหน้า ─────────────────────────────────────────────────────────

const STRIP_BOX = { width: 136, height: 56 };

/// แถบหน้าเหนือแถบล่าง: กดเพื่อไปหน้านั้น · ลากเพื่อเรียงใหม่ · ปล่อยชิ้นงานจากผืนผ้าใบลงมาเพื่อย้ายไปหน้านั้น
export function PageStrip() {
  const pages = useEditor((s) => s.doc.pages);
  const pageIndex = useEditor((s) => s.pageIndex);
  const width = useEditor((s) => s.baseWidth);
  const height = useEditor((s) => s.baseHeight);
  const readOnly = useEditor((s) => !canEditDoc(s));
  /// หน้าที่ชิ้นงานบนผืนผ้าใบกำลังถูกลากมาทับ
  const dropTarget = useEditorUi((s) => s.pageDropTarget);
  const drag = usePageDrag(!readOnly, pages.length);
  const list = useSlide<HTMLOListElement>(pages.map((p) => p.id).join());
  const activeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pageIndex]);

  return (
    <ol
      ref={list}
      aria-label="หน้าทั้งหมด"
      {...drag.list}
      className="cv-scroll-x relative flex h-(--ed-strip) shrink-0 gap-5 overflow-x-auto border-t border-line bg-stage px-4 pt-2.5"
    >
      {pages.map((page, index) => (
        <li
          key={page.id}
          ref={index === pageIndex ? activeRef : undefined}
          data-slide={page.id}
          {...drag.item(index)}
          className={cx('group relative flex min-w-14 shrink-0 flex-col', drag.from === index && 'opacity-40')}
        >
          {drag.line(index, 10)}
          <span className="flex h-14 items-end">
            <PageSheet
              page={page}
              box={STRIP_BOX}
              open={index === pageIndex}
              data-page-drop={index}
              onClick={() => useEditor.getState().setPageIndex(index)}
              aria-label={`ไปที่${pageLabel(page, index)}`}
              title={readOnly ? page.name : 'ลากเพื่อเรียงใหม่ หรือลากชิ้นงานมาวางเพื่อย้ายมาหน้านี้'}
              className={dropTarget === index ? cx('outline-2', page.locked ? 'outline-danger' : 'outline-accent') : undefined}
            />
          </span>
          <span className={cx('flex h-6 w-0 min-w-full items-center gap-1 text-cv-micro', index === pageIndex ? 'text-ink' : 'text-muted')}>
            <span className={cx('tabular-nums', index === pageIndex && 'font-semibold')}>{index + 1}</span>
            <span className="min-w-0 flex-1 truncate">{page.name}</span>
            <PageMarks page={page} />
            {!readOnly && (
              <span className={cx('-mr-1 shrink-0', index !== pageIndex && 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 has-aria-expanded:opacity-100')}>
                <PageMenu index={index} />
              </span>
            )}
          </span>
        </li>
      ))}
      {!readOnly && (
        <li className="flex shrink-0 flex-col items-start pr-4">
          <span className="flex h-14 items-end">
            <button
              type="button"
              onClick={() => useEditor.getState().addPage()}
              aria-label="เพิ่มหน้า (Ctrl+Enter)"
              title="เพิ่มหน้า (Ctrl+Enter)"
              style={fitSheet({ width, height }, STRIP_BOX)}
              className="inline-flex min-w-8 items-center justify-center rounded-[2px] border border-line-strong text-body transition-colors hover:bg-paper hover:text-paper-ink"
            >
              <Plus aria-hidden className="size-4" strokeWidth={1.5} />
            </button>
          </span>
          <AddPageMenu />
        </li>
      )}
    </ol>
  );
}

function MenuRow({ icon, label, shortcut, onClick, danger, disabled }: { icon: ReactNode; label: string; shortcut?: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className={cx('flex min-h-tap w-full items-center gap-3 px-3 text-left text-cv-caption hover:bg-surface-muted disabled:opacity-40', danger ? 'text-danger' : 'text-ink')}
    >
      {icon}
      <span className="flex-1">{label}</span>
      {shortcut && <span className="text-cv-micro text-muted tabular-nums">{shortcut}</span>}
    </button>
  );
}

/// บันทึกชื่อหน้าที่พิมพ์ค้างไว้ หาหน้าจาก id เพราะลำดับอาจเปลี่ยนหรือหน้าอาจถูกลบไปแล้ว
function saveName(id: string, typed: RefObject<string | null>) {
  const { doc, updatePage } = useEditor.getState();
  const index = doc.pages.findIndex((p) => p.id === id);
  const name = typed.current?.trim();

  typed.current = null;
  if (name !== undefined && index >= 0 && name !== (doc.pages[index].name ?? '')) updatePage(index, { name: name || undefined });
}

/// ช่องชื่อหน้า บันทึกเมื่อออกจากช่อง กด Enter หรือเมนูที่มีช่องนี้ปิด · Escape คืนชื่อเดิม
function PageName({ page, index, onEnter, className }: { page: Page; index: number; onEnter?: () => void; className?: string }) {
  const typed = useRef<string | null>(null);
  const { id } = page;

  useEffect(() => () => saveName(id, typed), [id]);

  return (
    <input
      // เลิกทำหรือทำซ้ำแล้วช่องต้องแสดงชื่อตามงาน
      key={page.name}
      defaultValue={page.name}
      aria-label={`ชื่อหน้า ${index + 1}`}
      placeholder="ตั้งชื่อหน้า"
      maxLength={80}
      onChange={(event) => {
        typed.current = event.target.value;
      }}
      onBlur={() => saveName(id, typed)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          typed.current = null;
          event.currentTarget.value = page.name ?? '';
        }

        if (event.key === 'Enter' || event.key === 'Escape') {
          event.currentTarget.blur();
          onEnter?.();
        }
      }}
      className={cx('min-w-0 rounded-md border border-transparent bg-transparent px-1.5 text-ink placeholder:text-muted hover:border-line-strong focus:border-ink focus:outline-none', className)}
    />
  );
}

/// เมนูของหน้า: ชื่อ ขนาด ลำดับ และคำสั่งทั้งหมดของหน้านั้น
function PageMenu({ index }: { index: number }) {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('start');
  const page = useEditor((s) => s.doc.pages[index]);
  const pageCount = useEditor((s) => s.doc.pages.length);
  const hasClipboard = useEditor((s) => Boolean(s.pageClipboard));
  const baseWidth = useEditor((s) => s.baseWidth);
  const baseHeight = useEditor((s) => s.baseHeight);
  const toast = useToast();
  const [resizing, setResizing] = useState(false);
  const state = useEditor.getState;
  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  if (!page) return null;

  const size = pageSizeOf(page, { width: baseWidth, height: baseHeight });

  const saveImage = () => {
    const s = state();

    exportPages(s.doc, { width: s.baseWidth, height: s.baseHeight }, `${s.title}-หน้า${index + 1}`, {
      format: 'png',
      scale: 1,
      transparent: false,
      quality: 1,
      pageIndexes: [index],
    }).catch(() => toast('ดาวน์โหลดไม่สำเร็จ', 'error'));
  };

  const copyLink = () => {
    const url = new URL(window.location.href);

    url.searchParams.set('page', String(index + 1));
    navigator.clipboard.writeText(url.toString()).then(
      () => toast('คัดลอกลิงก์ของหน้านี้แล้ว เปิดได้ด้วยบัญชีของคุณ'),
      () => toast('คัดลอกไม่สำเร็จ', 'error'),
    );
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-label={`ตัวเลือกของหน้า ${index + 1}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setResizing(false);
          setOpen((v) => !v);
        }}
        className="inline-flex size-6 items-center justify-center rounded-md text-ink hover:bg-line aria-expanded:bg-line"
      >
        <Ellipsis aria-hidden className="size-4" strokeWidth={1.5} />
      </button>
      <FloatingPanel open={open} menuRef={menuRef} role="dialog" label={`ตัวเลือกของหน้า ${index + 1}`} className="max-h-popover w-64 overflow-y-auto rounded-xl border border-line bg-surface py-1.5 shadow-cv-lg">
        {resizing ? (
          <ResizeForm
            initial={size}
            onCancel={() => setResizing(false)}
            onApply={(next) =>
              run(() => {
                state().resizePage(index, next.width === baseWidth && next.height === baseHeight ? null : next);
                toast(`ปรับขนาดหน้า ${index + 1} แล้ว`);
              })()
            }
          />
        ) : (
          <>
            <div className="flex items-center gap-1 border-b border-line px-1.5 pb-1.5">
              <PageName page={page} index={index} onEnter={() => setOpen(false)} className="h-9 flex-1 text-cv-caption font-semibold" />
              <span className="shrink-0 pr-1.5 text-cv-micro text-muted tabular-nums">
                {size.width} × {size.height}
              </span>
            </div>
            <div role="menu" aria-label={`คำสั่งของหน้า ${index + 1}`} className="pt-1.5">
              <MenuRow icon={<Copy aria-hidden className="size-4" strokeWidth={1.5} />} label="คัดลอกหน้านี้" onClick={run(() => { state().copyPage(index); toast('คัดลอกหน้าแล้ว'); })} />
              <MenuRow icon={<ClipboardPaste aria-hidden className="size-4" strokeWidth={1.5} />} label="วางหน้าต่อจากนี้" disabled={!hasClipboard} onClick={run(() => state().pastePage(index))} />
              <MenuRow icon={<CopyPlus aria-hidden className="size-4" strokeWidth={1.5} />} label="ทำซ้ำหน้านี้" onClick={run(() => state().duplicatePage(index))} />
              <MenuRow icon={<FilePlus aria-hidden className="size-4" strokeWidth={1.5} />} label="เพิ่มหน้าต่อจากนี้" shortcut="Ctrl+Enter" onClick={run(() => { state().setPageIndex(index); state().addPage(); })} />
              <div className="flex min-h-tap items-center gap-3 pr-1.5 pl-3 text-cv-caption text-ink">
                <ArrowLeftRight aria-hidden className="size-4" strokeWidth={1.5} />
                <span className="flex-1">ย้ายลำดับ</span>
                <IconButton label="สลับกับหน้าก่อน" disabled={index === 0} onClick={() => state().movePage(index, index - 1)}>
                  <ChevronLeft aria-hidden className="size-4" strokeWidth={1.5} />
                </IconButton>
                <IconButton label="สลับกับหน้าถัดไป" disabled={index === pageCount - 1} onClick={() => state().movePage(index, index + 1)}>
                  <ChevronRight aria-hidden className="size-4" strokeWidth={1.5} />
                </IconButton>
              </div>
              <div role="separator" className="my-1.5 h-px bg-line" />
              <MenuRow
                icon={page.hidden ? <Eye aria-hidden className="size-4" strokeWidth={1.5} /> : <EyeOff aria-hidden className="size-4" strokeWidth={1.5} />}
                label={page.hidden ? 'แสดงตอนพรีเซนต์' : 'ซ่อนตอนพรีเซนต์'}
                onClick={run(() => state().updatePage(index, { hidden: !page.hidden }))}
              />
              <MenuRow
                icon={page.locked ? <LockOpen aria-hidden className="size-4" strokeWidth={1.5} /> : <Lock aria-hidden className="size-4" strokeWidth={1.5} />}
                label={page.locked ? 'ปลดล็อกหน้านี้' : 'ล็อกหน้านี้'}
                onClick={run(() => state().updatePage(index, { locked: !page.locked }))}
              />
              <MenuRow icon={<Scaling aria-hidden className="size-4" strokeWidth={1.5} />} label="ปรับขนาดหน้านี้" onClick={() => setResizing(true)} />
              <MenuRow icon={<NotebookPen aria-hidden className="size-4" strokeWidth={1.5} />} label="โน้ตของหน้านี้" onClick={run(() => { state().setPageIndex(index); useEditorUi.getState().setPanel('notes'); })} />
              <div role="separator" className="my-1.5 h-px bg-line" />
              <MenuRow icon={<Download aria-hidden className="size-4" strokeWidth={1.5} />} label="ดาวน์โหลดหน้านี้" shortcut="PNG" onClick={run(saveImage)} />
              <MenuRow icon={<Link aria-hidden className="size-4" strokeWidth={1.5} />} label="คัดลอกลิงก์ของหน้านี้" onClick={run(copyLink)} />
              <div role="separator" className="my-1.5 h-px bg-line" />
              <MenuRow icon={<Trash2 aria-hidden className="size-4" strokeWidth={1.5} />} label="ลบหน้านี้" danger disabled={pageCount <= 1} onClick={run(() => removePages([index]))} />
            </div>
          </>
        )}
      </FloatingPanel>
    </>
  );
}

const UNITS = { px: 1, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 } as const;

/// ฟอร์มกำหนดขนาดเอง (กว้าง × ยาว + หน่วย + ล็อกสัดส่วน) ใช้ทั้ง "ปรับขนาดหน้า" และ "เพิ่มหน้า > กำหนดขนาดเอง"
function ResizeForm({ initial, onApply, onCancel, submitLabel = 'ปรับขนาด' }: { initial: { width: number; height: number }; onApply: (size: { width: number; height: number }) => void; onCancel: () => void; submitLabel?: string }) {
  const [unit, setUnit] = useState<keyof typeof UNITS>('px');
  const [w, setW] = useState(String(initial.width));
  const [h, setH] = useState(String(initial.height));
  const [lock, setLock] = useState(false);
  const ratio = initial.width / initial.height;
  const toPx = (v: string) => Math.round(Number(v) * UNITS[unit]);
  const fromPx = (px: number, u: keyof typeof UNITS) => String(Math.round((px / UNITS[u]) * 100) / 100);
  const valid = toPx(w) >= 16 && toPx(h) >= 16 && toPx(w) <= 8000 && toPx(h) <= 8000;

  return (
    <form
      className="flex flex-col gap-3 px-3 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply({ width: toPx(w), height: toPx(h) });
      }}
    >
      <div className="flex items-center gap-1">
        <button type="button" onClick={onCancel} aria-label="ย้อนกลับ" className="inline-flex size-9 items-center justify-center rounded-lg text-ink hover:bg-surface-muted">
          <ChevronLeft aria-hidden className="size-4.5" />
        </button>
        <span className="text-cv-body font-semibold text-ink">กำหนดขนาดเอง</span>
      </div>
      <div className="flex items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-cv-caption text-ink">
          ความกว้าง
          <input
            type="number"
            value={w}
            onChange={(e) => {
              setW(e.target.value);
              if (lock) setH(fromPx(toPx(e.target.value) / ratio, unit));
            }}
            className="min-h-tap rounded-lg border border-line-strong bg-surface px-2 text-cv-caption text-ink focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-cv-caption text-ink">
          ความยาว
          <input
            type="number"
            value={h}
            onChange={(e) => {
              setH(e.target.value);
              if (lock) setW(fromPx(toPx(e.target.value) * ratio, unit));
            }}
            className="min-h-tap rounded-lg border border-line-strong bg-surface px-2 text-cv-caption text-ink focus:border-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-cv-caption text-ink">
          หน่วย
          <select
            value={unit}
            onChange={(e) => {
              const next = e.target.value as keyof typeof UNITS;

              setW(fromPx(toPx(w), next));
              setH(fromPx(toPx(h), next));
              setUnit(next);
            }}
            className="min-h-tap rounded-lg border border-line-strong bg-surface px-1 text-cv-caption text-ink"
          >
            {Object.keys(UNITS).map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-label={lock ? 'ปลดล็อกสัดส่วน' : 'ล็อกสัดส่วน'}
          aria-pressed={lock}
          onClick={() => setLock((v) => !v)}
          className={cx('inline-flex size-10 items-center justify-center rounded-lg', lock ? 'bg-primary-soft text-primary' : 'text-ink hover:bg-surface-muted')}
        >
          {lock ? <Lock aria-hidden className="size-4" /> : <LockOpen aria-hidden className="size-4" />}
        </button>
      </div>
      <button type="submit" disabled={!valid} className="min-h-tap rounded-lg bg-primary text-cv-caption font-semibold text-on-inverse hover:bg-primary-hover disabled:opacity-40">
        {submitLabel}
      </button>
      {!valid && <p className="text-cv-caption text-danger">ขนาดต้องอยู่ระหว่าง 16–8000 พิกเซล</p>}
    </form>
  );
}

/// ปุ่ม ⌄ ข้างปุ่มเพิ่มหน้า: เลือกชนิด/ขนาดของหน้าใหม่ (ภาพบรีฟ 80, 83, 84)
/// "ขนาดอื่น" ใต้แผ่นว่างท้ายแถบ: หน้าใหม่ที่ขนาดไม่เหมือนหน้าอื่น
function AddPageMenu() {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('end');
  const [view, setView] = useState<'groups' | 'custom' | string>('groups');
  const baseWidth = useEditor((s) => s.baseWidth);
  const baseHeight = useEditor((s) => s.baseHeight);
  const groups = DESIGN_GROUPS.filter((g) => g.available && DESIGN_TYPES.some((t) => t.group === g.key));
  const tile = 'cv-pick flex flex-col items-center gap-2 rounded-lg px-1 pt-2 pb-2.5 text-cv-caption text-ink';
  const add = (size: Size) => {
    setOpen(false);
    useEditor.getState().addPageWithSize(size.width !== baseWidth || size.height !== baseHeight ? size : null);
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setView('groups');
          setOpen((v) => !v);
        }}
        className="inline-flex h-6 items-center gap-1 text-cv-micro whitespace-nowrap text-muted hover:text-ink aria-expanded:text-ink"
      >
        ขนาดอื่น
        <ChevronDown aria-hidden className={cx('size-3 transition-transform duration-(--cv-duration-base)', open && 'rotate-180')} />
      </button>
      <FloatingPanel open={open} menuRef={menuRef} role="dialog" label="เพิ่มหน้าขนาดอื่น" className="max-h-popover w-80 overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-cv-lg">
        {view === 'custom' ? (
          <ResizeForm initial={{ width: baseWidth, height: baseHeight }} onCancel={() => setView('groups')} onApply={add} submitLabel="สร้างหน้าใหม่" />
        ) : view !== 'groups' ? (
          <div className="-mx-1.5 flex flex-col">
            <button type="button" onClick={() => setView('groups')} className="mb-1 flex min-h-tap items-center gap-2 rounded-lg px-1.5 text-cv-caption font-semibold text-ink hover:bg-surface-muted">
              <ChevronLeft aria-hidden className="size-4.5" strokeWidth={1.5} /> {groups.find((g) => g.key === view)?.label}
            </button>
            {DESIGN_TYPES.filter((t) => t.group === view).map((type) => (
              <button key={type.key} type="button" onClick={() => add(type)} className="flex min-h-tap items-center gap-3 rounded-lg px-1.5 text-left text-cv-caption text-ink hover:bg-surface-muted">
                <span className="flex size-6 shrink-0 items-center justify-center">
                  <span className="cv-paper block" style={fitSheet(type, { width: 24, height: 24 })} />
                </span>
                <span className="flex-1">{type.label}</span>
                <span className="text-cv-micro text-muted tabular-nums">
                  {type.width} × {type.height}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <h2 className="px-1 pb-2 text-cv-caption font-semibold text-ink">หน้าใหม่ขนาดอื่น</h2>
            <div className="grid grid-cols-3 gap-1">
              {groups.map((group) => {
                const type = DESIGN_TYPES.find((t) => t.group === group.key)!;

                return (
                  <button key={group.key} type="button" onClick={() => setView(group.key)} className={tile}>
                    <span className="flex h-13 items-center">
                      <span className="cv-paper block" style={fitSheet(type, { width: 64, height: 52 })}>
                        <TypeArt type={type} className="absolute inset-0 size-full" />
                      </span>
                    </span>
                    {group.label}
                  </button>
                );
              })}
              <button type="button" onClick={() => setView('custom')} className={tile}>
                <span className="flex h-13 items-center">
                  <Ruler aria-hidden className="size-6" strokeWidth={1.25} />
                </span>
                กำหนดขนาดเอง
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  useEditor.getState().addPage();
                  useEditorUi.getState().setPanel('uploads');
                }}
                className={tile}
              >
                <span className="flex h-13 items-center">
                  <Upload aria-hidden className="size-6" strokeWidth={1.25} />
                </span>
                หน้าจากอัปโหลด
              </button>
            </div>
          </>
        )}
      </FloatingPanel>
    </>
  );
}

// ── มุมมองตาราง ────────────────────────────────────────────────────

/// มุมมองตาราง: ทุกแผ่นวางบนโต๊ะพร้อมกัน เลือกหลายหน้าแล้วทำสำเนา ซ่อน ลบ · ลากเรียงใหม่ · ตั้งชื่อใต้แผ่น
export function PagesGrid() {
  const pages = useEditor((s) => s.doc.pages);
  const pageIndex = useEditor((s) => s.pageIndex);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const drag = usePageDrag(true, pages.length);
  const list = useSlide<HTMLOListElement>(pages.map((p) => p.id).join());
  const phone = useIsMobile();
  const state = useEditor.getState;
  const indexes = pages.flatMap((page, index) => (picked.has(page.id) ? [index] : []));
  const none = indexes.length === 0;
  const all = indexes.length === pages.length;
  const box = phone ? { width: 150, height: 150 } : { width: 232, height: 190 };

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-stage">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 border-b border-line bg-surface px-4 py-1">
        <label className="flex min-h-tap items-center gap-2 text-cv-caption text-ink">
          <input type="checkbox" checked={all} onChange={() => setPicked(all ? new Set() : new Set(pages.map((p) => p.id)))} className="size-4 accent-accent" />
          เลือกทั้งหมด
        </label>
        {!none && <span className="text-cv-caption text-muted tabular-nums">เลือกไว้ {indexes.length} หน้า</span>}
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton label="เพิ่มหน้า" onClick={() => state().addPage()}>
            <Plus aria-hidden className="size-4.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton label="ทำสำเนาหน้าที่เลือก" disabled={none} onClick={() => { state().duplicatePages(indexes); setPicked(new Set()); }}>
            <CopyPlus aria-hidden className="size-4.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            label="ซ่อนหรือแสดงหน้าที่เลือก"
            disabled={none}
            onClick={() => {
              const hide = !indexes.every((i) => pages[i].hidden);

              for (const i of indexes) state().updatePage(i, { hidden: hide });
            }}
          >
            <EyeOff aria-hidden className="size-4.5" strokeWidth={1.5} />
          </IconButton>
          <IconButton label="ลบหน้าที่เลือก" disabled={none || all} onClick={() => removePages(indexes)} className="text-danger">
            <Trash2 aria-hidden className="size-4.5" strokeWidth={1.5} />
          </IconButton>
          <Button variant="primary" onClick={() => useEditorUi.getState().setPagesView('strip')} className="ml-2">
            กลับไปแก้ไข
          </Button>
        </div>
      </div>
      <ol ref={list} {...drag.list} className="relative flex min-h-0 flex-1 flex-wrap content-start items-end gap-x-8 gap-y-7 overflow-y-auto px-6 py-7 max-md:gap-x-5">
        {pages.map((page, index) => (
          <li
            key={page.id}
            data-slide={page.id}
            {...drag.item(index)}
            className={cx('group relative flex min-w-32 flex-col', drag.from === index && 'opacity-40')}
          >
            {drag.line(index, phone ? 10 : 16)}
            <span className="relative self-start">
              <PageSheet
                page={page}
                box={box}
                open={index === pageIndex}
                onClick={() => {
                  state().setPageIndex(index);
                  useEditorUi.getState().setPagesView('strip');
                }}
                aria-label={`เปิด${pageLabel(page, index)}`}
                className={picked.has(page.id) ? 'outline-2 outline-accent' : undefined}
              />
              <label className={cx('absolute top-0 left-0 flex p-2.5', none && 'opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100')}>
                <input
                  type="checkbox"
                  aria-label={`เลือกหน้า ${index + 1}`}
                  checked={picked.has(page.id)}
                  onChange={() => {
                    const next = new Set(picked);

                    if (!next.delete(page.id)) next.add(page.id);
                    setPicked(next);
                  }}
                  className="size-4.5 accent-accent"
                />
              </label>
            </span>
            <div className="mt-1.5 flex w-0 min-w-full items-center gap-1 text-cv-caption">
              <span className={cx('tabular-nums', index === pageIndex ? 'font-semibold text-ink' : 'text-muted')}>{index + 1}</span>
              <PageName page={page} index={index} className="h-8 flex-1" />
              <PageMarks page={page} />
              <PageMenu index={index} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ── แถบล่าง ────────────────────────────────────────────────────────

/// แถบล่างของหน้าแก้ไข (แบบ Canva): สมุดโน้ต · ตัวจับเวลา | ซูม · หน้า · 1/6 · ตาราง · เต็มจอ · ช่วยเหลือ
export function BottomBar({ onPresent, readOnly = false }: { onPresent: () => void; readOnly?: boolean }) {
  const zoom = useEditor((s) => s.zoom);
  const pageIndex = useEditor((s) => s.pageIndex);
  const pageCount = useEditor((s) => s.doc.pages.length);
  const panel = useEditorUi((s) => s.panel);
  const pagesView = useEditorUi((s) => s.pagesView);
  const stripOpen = useEditorUi((s) => s.stripOpen);
  const setStripOpen = (open: boolean) => useEditorUi.getState().set({ stripOpen: open });
  const timer = useTimer();

  return (
    <>
      {stripOpen && pagesView === 'strip' && <PageStrip />}
      {/* เสียงประกอบของหน้าปัจจุบัน แสดงเป็นแถบใต้แถบภาพย่อหน้า (แบบ Canva) */}
      {pagesView === 'strip' && <AudioTrackBar />}
      {/* แถบแคบลงเมื่อเปิดลิ้นชัก จึงวัดจากความกว้างของแถบเอง ไม่ใช่ของจอ */}
      <div className="@container shrink-0 border-t border-line bg-surface">
      <div className="flex h-(--ed-bottom) items-center justify-between gap-2 px-1.5">
        {/* มือถือ: สมุดโน้ตกับตัวจับเวลาอยู่ในเมนูไฟล์ */}
        <div className="hidden items-center gap-0.5 md:flex">
          {!readOnly && (
            <BarToggle quiet active={panel === 'notes'} onClick={() => useEditorUi.getState().togglePanel('notes')} icon={<NotebookPen aria-hidden className="size-4" strokeWidth={1.5} />} label="สมุดโน้ต" />
          )}
          <BarToggle
            quiet
            active={timer.visible}
            onClick={() => timer.toggle()}
            icon={<Timer aria-hidden className="size-4" strokeWidth={1.5} />}
            label={timer.running ? timer.label : 'ตัวจับเวลา'}
          />
        </div>
        <div className="flex flex-1 items-center gap-0.5 md:flex-none">
          <BarToggle
            active={stripOpen && pagesView === 'strip'}
            onClick={() => {
              useEditorUi.getState().setPagesView('strip');
              setStripOpen(!stripOpen);
            }}
            icon={<Files aria-hidden className="size-4" strokeWidth={1.5} />}
            label={`หน้า ${pageIndex + 1} / ${pageCount}`}
          />
          <PagesLayoutMenu />
          <IconButton label="มุมมองตาราง" active={pagesView === 'grid'} onClick={() => useEditorUi.getState().setPagesView(pagesView === 'grid' ? 'strip' : 'grid')}>
            <Grid2x2 aria-hidden className="size-4" strokeWidth={1.5} />
          </IconButton>
          <span aria-hidden className="mx-1.5 hidden h-5 w-px bg-line-strong md:block" />
          <ZoomRule zoom={zoom} />
          <IconButton label="ซูมออก" onClick={() => zoomBy(1 / 1.2)} className="ml-auto @min-[760px]:hidden md:@max-[512px]:hidden">
            <Minus aria-hidden className="size-4" strokeWidth={1.5} />
          </IconButton>
          <button type="button" onClick={() => fitView()} title="พอดีจอ" aria-label={`ซูม ${Math.round(zoom * 100)}% กดเพื่อพอดีจอ`} className="min-h-tap min-w-13 rounded-lg px-1 text-cv-caption font-medium text-ink tabular-nums hover:bg-surface-muted">
            {Math.round(zoom * 100)}%
          </button>
          <IconButton label="ซูมเข้า" onClick={() => zoomBy(1.2)} className="@min-[760px]:hidden md:@max-[512px]:hidden">
            <Plus aria-hidden className="size-4" strokeWidth={1.5} />
          </IconButton>
          <span className="hidden items-center @min-[512px]:flex">
            <IconButton label="เต็มหน้าจอ (Ctrl+Alt+P)" onClick={onPresent}>
              <Maximize aria-hidden className="size-4" strokeWidth={1.5} />
            </IconButton>
            <IconButton label="คีย์ลัด (Ctrl+/)" onClick={() => useEditorUi.getState().set({ overlay: 'shortcuts' })}>
              <HelpCircle aria-hidden className="size-4" strokeWidth={1.5} />
            </IconButton>
          </span>
        </div>
      </div>
      </div>
    </>
  );
}

const ZOOM_STOPS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400];
const zoomToRule = (percent: number) => Math.log(percent / 10) / Math.log(40);

/// ซูมเป็นสเกลลอการิทึมแบบสไลด์รูล 10 ถึง 400% ระยะลากเท่ากัน = ขยายเท่ากันทุกช่วง ขีดยาวคือ 50 และ 100 ขึ้นไป
function ZoomRule({ zoom }: { zoom: number }) {
  return (
    <span className="cv-scale relative hidden h-7 w-34 shrink-0 @min-[760px]:block">
      <svg aria-hidden className="absolute top-1.5 left-[5.5px] h-2.5 w-[calc(100%-11px)] overflow-visible text-muted">
        {ZOOM_STOPS.map((stop) => {
          const x = `${zoomToRule(stop) * 100}%`;

          return <line key={stop} x1={x} x2={x} y1={10} y2={stop === 100 ? 0 : stop > 100 || stop === 50 || stop === 10 ? 3 : 6} stroke="currentColor" />;
        })}
      </svg>
      <label htmlFor="zoom-slider" className="sr-only">ระดับการซูม</label>
      <input
        id="zoom-slider"
        type="range"
        min={0}
        max={1}
        step={0.005}
        value={zoomToRule(zoom * 100)}
        aria-valuetext={`${Math.round(zoom * 100)}%`}
        onChange={(event) => zoomTo((10 * 40 ** Number(event.target.value)) / 100, undefined, { animate: false })}
      />
    </span>
  );
}

const LAYOUTS: { key: PagesLayout; label: string; hint: string }[] = [
  { key: 'single', label: 'ทีละหน้า', hint: 'แสดงเฉพาะหน้าที่เลือก' },
  { key: 'scroll', label: 'เลื่อนดู', hint: 'ทุกหน้าเรียงต่อกัน เลื่อนดูและลากชิ้นงานข้ามหน้าได้' },
  { key: 'board', label: 'บอร์ด', hint: 'วางหน้าอิสระ ลากป้ายชื่อหน้าเพื่อย้าย ลำดับยังตามรายการหน้า' },
];

function layoutIcon(layout: PagesLayout) {
  if (layout === 'scroll') return <Rows3 aria-hidden className="size-4" />;
  if (layout === 'board') return <LayoutDashboard aria-hidden className="size-4" />;

  return <Square aria-hidden className="size-4" />;
}

/// ปุ่มเลือกการจัดวางหน้าบนผืนผ้าใบ (แถบล่าง): ทีละหน้า · เลื่อนดู · บอร์ด
function PagesLayoutMenu() {
  const layout = useEditorUi((s) => s.pagesLayout);
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('end');
  const current = LAYOUTS.find((item) => item.key === layout) ?? LAYOUTS[0];

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`การจัดวางหน้า: ${current.label}`}
        title="การจัดวางหน้า"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-tap items-center gap-1.5 rounded-lg px-2.5 text-cv-caption font-medium text-ink hover:bg-surface-muted"
      >
        {layoutIcon(layout)}
        <span className="hidden @min-[760px]:inline">{current.label}</span>
      </button>
      <FloatingPanel open={open} menuRef={menuRef} label="การจัดวางหน้า" className="w-80 rounded-lg border border-line bg-surface py-1.5 shadow-cv-lg">
        {LAYOUTS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="menuitemradio"
            aria-checked={layout === item.key}
            onClick={() => {
              setOpen(false);
              useEditorUi.getState().setPagesLayout(item.key);
              if (item.key === 'board') fitView();
            }}
            className="flex min-h-tap w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-surface-muted"
          >
            <span className="text-ink">{layoutIcon(item.key)}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-cv-caption font-medium text-ink">{item.label}</span>
              <span className="text-cv-caption text-muted">{item.hint}</span>
            </span>
            {layout === item.key && <Check aria-hidden className="size-4 text-primary" />}
          </button>
        ))}
      </FloatingPanel>
    </>
  );
}

/// quiet = เหลือแค่ไอคอนเมื่อแถบแคบ
function BarToggle({ active, onClick, icon, label, quiet = false }: { active: boolean; onClick: () => void; icon: ReactNode; label: string; quiet?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-tap items-center gap-1.5 rounded-lg px-2.5 text-cv-caption font-medium tabular-nums',
        active ? 'bg-primary-soft text-ink' : 'text-ink hover:bg-surface-muted',
      )}
    >
      {icon}
      <span className={quiet ? 'hidden @min-[760px]:inline' : 'whitespace-nowrap'}>{label}</span>
    </button>
  );
}
