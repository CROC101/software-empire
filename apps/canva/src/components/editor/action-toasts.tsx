
import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { Dialog, cx } from '@/components/base/primitives';
import { useActionToasts } from '@/lib/editor/action-toast';
import { formatKeys, searchShortcuts } from '@/lib/editor/shortcuts';
import { useEditor } from '@/lib/editor/store';
import { useEditorUi } from '@/lib/editor/ui-store';

/// ป๊อปอัปเล็กมุมขวาใต้แถบบน — บอกว่าคีย์ลัดเพิ่งทำอะไร (lib/editor/action-toast.ts)
export function ActionToasts() {
  const toasts = useActionToasts((s) => s.toasts);
  const dismiss = useActionToasts((s) => s.dismiss);
  const doc = useEditor((s) => s.doc);

  return (
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed top-28 right-4 z-50 flex w-72 max-w-full flex-col items-end gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx(
            'cv-fade-in pointer-events-auto flex min-h-tap max-w-full items-center gap-2 rounded-lg px-3 py-2 text-cv-caption shadow-cv-lg',
            t.muted ? 'bg-surface text-muted ring-1 ring-line' : 'bg-inverse text-on-inverse',
          )}
        >
          <span className="min-w-0 flex-1 truncate">{t.label}</span>
          {t.count > 1 && <span className="shrink-0 font-semibold tabular-nums">×{t.count}</span>}
          {t.keys && (
            <kbd className={cx('shrink-0 rounded-md px-1.5 py-0.5 font-sans text-cv-caption', t.muted ? 'bg-surface-muted' : 'bg-surface/15')}>{formatKeys(t.keys)}</kbd>
          )}
          {t.undoOf === doc && (
            <button
              type="button"
              onClick={() => {
                useEditor.getState().undo();
                dismiss(t.id);
              }}
              className="min-h-7 shrink-0 rounded-md px-2 font-semibold underline underline-offset-4 hover:no-underline"
            >
              เลิกทำ
            </button>
          )}
          <button type="button" onClick={() => dismiss(t.id)} aria-label="ปิดการแจ้ง" className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

/// หน้ารวมคีย์ลัด (Ctrl+/ หรือ ?) — ค้นหาได้ · เปิด/ปิดป๊อปอัปมุมขวา
export function ShortcutSheet() {
  const open = useEditorUi((s) => s.overlay === 'shortcuts');
  const [query, setQuery] = useState('');
  const enabled = useActionToasts((s) => s.enabled);
  const setEnabled = useActionToasts((s) => s.setEnabled);
  const groups = searchShortcuts(query);

  if (!open) return null;

  return (
    <Dialog open onClose={() => useEditorUi.getState().set({ overlay: null })} title="คีย์ลัด" size="lg">
      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted" />
          <label htmlFor="shortcut-search" className="sr-only">
            ค้นหาคีย์ลัด
          </label>
          <input
            id="shortcut-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='ลองค้นหาว่า "วาง" หรือ "Ctrl+G"'
            className="min-h-tap w-full rounded-lg border border-line-strong bg-surface pr-3 pl-10 text-cv-body text-ink placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>
        <label className="flex min-h-tap items-center justify-between gap-3 text-cv-caption text-ink">
          แสดงป๊อปอัปมุมขวาเมื่อใช้คีย์ลัด
          <input type="checkbox" role="switch" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="size-5 accent-primary" />
        </label>
        {groups.length === 0 ? (
          <p className="text-cv-caption text-muted">ไม่พบคีย์ลัดที่ค้นหา</p>
        ) : (
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {groups.map((group) => (
              <section key={group.title}>
                <h3 className="mb-2 text-cv-body font-semibold text-ink">{group.title}</h3>
                <dl className="flex flex-col gap-1">
                  {group.items.map((item) => (
                    <div key={item.keys + item.label} className="flex min-h-9 items-center justify-between gap-3 border-b border-line text-cv-caption">
                      <dt className="text-ink">{item.label}</dt>
                      <dd>
                        <kbd className="rounded-md bg-surface-muted px-2 py-0.5 font-sans text-ink">{formatKeys(item.keys)}</kbd>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}
