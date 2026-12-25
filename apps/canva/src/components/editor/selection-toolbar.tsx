
import { Copy, Ellipsis, Lock, LockOpen, Trash2 } from 'lucide-react';
import { selectionBox, currentPage, useEditor } from '@/lib/editor/store';
import { useEditorUi } from '@/lib/editor/ui-store';
import { stageSize } from '@/lib/editor/viewport';

/// แถบลอยใต้ชิ้นงานที่เลือก (ล็อก · ทำสำเนา · ลบ · อื่น ๆ) ถ้าไม่มีที่ข้างล่างขึ้นไปอยู่เหนือกรอบ
/// ระหว่างลากหรือปรับขนาดจะหลบไป ให้เห็นงานกับตัวเลข
export function SelectionToolbar() {
  const selection = useEditor((s) => s.selection);
  const page = useEditor((s) => currentPage(s));
  const zoom = useEditor((s) => s.zoom);
  const pan = useEditor((s) => s.pan);
  const editing = useEditor((s) => s.editingTextId);

  const handling = useEditorUi((s) => s.handling);

  if (selection.length === 0 || editing || handling) return null;

  const box = selectionBox(page, selection);

  if (!box) return null;

  const selected = page.elements.filter((el) => selection.includes(el.id));
  const locked = selected.every((el) => el.locked);
  const centerX = pan.x + (box.x + box.width / 2) * zoom;
  const top = pan.y + box.y * zoom;
  const bottom = pan.y + (box.y + box.height) * zoom;
  const area = stageSize();
  const below = bottom + 64 < area.height;
  // เหนือกรอบต้องพ้นก้านหมุน ถ้าไม่มีที่ทั้งสองด้านให้อยู่ชิดขอบล่างในหน้า
  const y = below ? bottom + 14 : top > 96 ? top - 90 : area.height - 56;
  const state = useEditor.getState;

  return (
    <div
      role="toolbar"
      aria-label="จัดการชิ้นงานที่เลือก"
      className="cv-fade-in pointer-events-auto absolute z-20 flex -translate-x-1/2 items-center rounded-lg bg-inverse p-1 text-on-inverse shadow-cv-md"
      style={{ left: Math.min(Math.max(centerX, 80), area.width - 80), top: y }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <ToolButton label={locked ? 'ปลดล็อก (Alt+Shift+L)' : 'ล็อก (Alt+Shift+L)'} onClick={() => state().updateElements(selection, () => ({ locked: !locked }))}>
        {locked ? <Lock aria-hidden strokeWidth={1.5} className="size-4" /> : <LockOpen aria-hidden strokeWidth={1.5} className="size-4" />}
      </ToolButton>
      <ToolButton label="ทำสำเนา (Ctrl+D)" onClick={() => state().duplicateSelected()}>
        <Copy aria-hidden strokeWidth={1.5} className="size-4" />
      </ToolButton>
      <ToolButton label="ลบ (Delete)" onClick={() => state().removeSelected()} disabled={locked}>
        <Trash2 aria-hidden strokeWidth={1.5} className="size-4" />
      </ToolButton>
      <ToolButton
        label="ตัวเลือกเพิ่มเติม"
        onClick={(event) => {
          const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();

          useEditorUi.getState().openContextMenu({ x: rect.left, y: rect.bottom + 6 });
        }}
      >
        <Ellipsis aria-hidden strokeWidth={1.5} className="size-4" />
      </ToolButton>
    </div>
  );
}

function ToolButton({ label, onClick, disabled, children }: { label: string; onClick: (event: React.MouseEvent) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-8 items-center justify-center rounded-md hover:bg-on-inverse/15 active:bg-on-inverse/25 disabled:opacity-40 pointer-coarse:size-11"
    >
      {children}
    </button>
  );
}
