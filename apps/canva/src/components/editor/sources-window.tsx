
import { ChevronDown, ChevronUp, GripHorizontal, Maximize2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { canEditDoc, useEditor } from '@/lib/editor/store';
import { arrowDelta, useSourcesWindow, type WindowRect } from '@/lib/editor/sources-window';
import { SourceList } from './image-sources-panel';
import { ReceiveDropZone, useReceiveImport, useReceiveStatus } from './receive-import';
import { ReceiveTrayPortal } from './receive-tray';

/// หน้าต่างลอย "แหล่งภาพ" เหนือหน้าแก้ไข (ชุดเครื่องมือส่วนตัว) + ถาดรับภาพ (Picture-in-Picture)
///
/// ลากด้วยหัวหน้าต่าง · ปรับขนาดที่มุมขวาล่าง · ย่อเก็บเหลือแค่หัว · จำตำแหน่ง/ขนาด/การย่อไว้ในเบราว์เซอร์ของผู้ชม
/// คีย์บอร์ด: โฟกัสที่หัวหน้าต่างแล้วกดลูกศรเพื่อย้าย (Shift = ทีละมาก) · ที่มุมปรับขนาดกดลูกศรเพื่อปรับ · Esc = ย่อเก็บ
/// ชั้น z-40: อยู่เหนือผืนผ้าใบและแผงล่างของมือถือ (z-30) แต่อยู่ใต้เมนูลอย/แจ้งเตือน (z-50) และหน้าต่างโต้ตอบ (dialog)

export function SourcesLayer() {
  const readOnly = useEditor((s) => !canEditDoc(s));

  return (
    <>
      {!readOnly && <SourcesWindow />}
      <ReceiveTrayPortal />
    </>
  );
}

function SourcesWindow() {
  const open = useSourcesWindow((s) => s.open);
  const rect = useSourcesWindow((s) => s.rect);
  const minimized = useSourcesWindow((s) => s.minimized);

  // จอเปลี่ยนขนาด → ดึงหน้าต่างกลับเข้าจอ
  useEffect(() => {
    if (!open) return;

    const onResize = () => useSourcesWindow.getState().fit();

    window.addEventListener('resize', onResize);

    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  if (!open || !rect) return null;

  return <FloatingWindow rect={rect} minimized={minimized} />;
}

type DragMode = 'move' | 'resize';

function FloatingWindow({ rect, minimized }: { rect: WindowRect; minimized: boolean }) {
  const titleId = useId();
  const drag = useRef<{ mode: DragMode; startX: number; startY: number; rect: WindowRect } | null>(null);
  /// ลากจริง (ไม่ใช่แค่คลิก) — มุมปรับขนาดใช้แยกคลิกออกจากการลาก
  const moved = useRef(false);
  const store = useSourcesWindow.getState;

  const startDrag = (mode: DragMode, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    // ปุ่มบนหัวหน้าต่าง (ย่อ/ปิด) ไม่เริ่มลาก
    if (mode === 'move' && (event.target as HTMLElement).closest('button')) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { mode, startX: event.clientX, startY: event.clientY, rect };
    moved.current = false;
  };
  const onDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;

    if (!d) return;

    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;

    if (Math.abs(dx) + Math.abs(dy) > 3) moved.current = true;
    store().setRect(d.mode === 'move' ? { ...d.rect, x: d.rect.x + dx, y: d.rect.y + dy } : { ...d.rect, width: d.rect.width + dx, height: d.rect.height + dy });
  };
  const endDrag = () => {
    drag.current = null;
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !minimized) {
          event.stopPropagation();
          store().setMinimized(true);
        }
      }}
      style={{ left: rect.x, top: rect.y, width: rect.width, height: minimized ? undefined : rect.height }}
      className="cv-pop fixed z-40 flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-cv-lg"
    >
      <header
        tabIndex={0}
        aria-roledescription="แถบย้ายหน้าต่าง"
        aria-label="แหล่งภาพ หน้าต่างลอย กดลูกศรเพื่อย้าย"
        onPointerDown={(event) => startDrag('move', event)}
        onPointerMove={onDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;

          const delta = arrowDelta(event.key, event.shiftKey);

          if (!delta) return;
          event.preventDefault();
          store().setRect({ ...rect, x: rect.x + delta.dx, y: rect.y + delta.dy });
        }}
        className="flex min-h-13 shrink-0 cursor-move touch-none items-center gap-2 border-b border-line bg-surface-muted px-3 select-none focus-visible:outline-2 focus-visible:outline-primary"
      >
        <GripHorizontal aria-hidden className="size-4.5 shrink-0 text-muted" />
        <h2 id={titleId} className="flex-1 truncate text-cv-body font-semibold text-ink">
          แหล่งภาพ
        </h2>
        <button
          type="button"
          onClick={() => store().setMinimized(!minimized)}
          aria-label={minimized ? 'ขยายหน้าต่างแหล่งภาพ' : 'ย่อหน้าต่างแหล่งภาพ (Esc)'}
          aria-expanded={!minimized}
          title={minimized ? 'ขยาย' : 'ย่อเก็บ'}
          className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface"
        >
          {minimized ? <ChevronUp aria-hidden className="size-4.5" /> : <ChevronDown aria-hidden className="size-4.5" />}
        </button>
        <button
          type="button"
          onClick={() => store().hide()}
          aria-label="ปิดหน้าต่างแหล่งภาพ"
          title="ปิด"
          className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface"
        >
          <X aria-hidden className="size-4.5" />
        </button>
      </header>

      {!minimized && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <SourcesWindowBody />
          </div>
          <button
            type="button"
            aria-label="ปรับขนาดหน้าต่าง ลากหรือกดลูกศร กดเพื่อสลับขนาดเล็กกับใหญ่"
            title="ปรับขนาด"
            onPointerDown={(event) => startDrag('resize', event)}
            onPointerMove={onDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClick={() => {
              // คลิกหรือ Enter (ไม่ได้ลาก) = สลับระหว่างขนาดกะทัดรัดกับขนาดใหญ่
              if (moved.current) {
                moved.current = false;
                return;
              }

              const large = rect.width >= 520;

              store().setRect(large ? { ...rect, width: 360, height: 520 } : { ...rect, width: 560, height: window.innerHeight - rect.y - 16 });
            }}
            onKeyDown={(event) => {
              const delta = arrowDelta(event.key, event.shiftKey);

              if (!delta) return;
              event.preventDefault();
              store().setRect({ ...rect, width: rect.width + delta.dx, height: rect.height + delta.dy });
            }}
            className="absolute right-0 bottom-0 inline-flex size-8 cursor-nwse-resize touch-none items-center justify-center rounded-tl-lg text-muted hover:bg-surface-muted hover:text-ink"
          >
            <Maximize2 aria-hidden className="size-4 rotate-90" />
          </button>
        </>
      )}
    </section>
  );
}

function SourcesWindowBody() {
  const { fromTransfer, fromClipboard } = useReceiveImport();
  const { busy, result, run } = useReceiveStatus();
  const [over, setOver] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <ReceiveDropZone
        interactive
        over={over}
        busy={busy}
        result={result}
        onOver={setOver}
        onTransfer={(data) => void run(() => fromTransfer(data))}
        onClipboard={() => void run(fromClipboard)}
      />

      <SourceList />
    </div>
  );
}
