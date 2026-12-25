
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/base/primitives';
import { api } from '@/lib/backend/api';
import { notifyAction } from '@/lib/editor/action-toast';
import { announceSaved } from '@/lib/editor/presence';
import { thumbnailOf } from '@/lib/editor/export';
import { canEditDoc, useEditor } from '@/lib/editor/store';

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error';

const DEBOUNCE_MS = 1200;

/// การบันทึกตอนออกจากหน้าแก้ไข · เปิดงานใหม่ต้องรอให้จบก่อนโหลด ไม่อย่างนั้นอาจได้ของเก่า
let parting: Promise<unknown> = Promise.resolve();

export const partingSave = () => parting;

/// บันทึกอัตโนมัติ: รอให้หยุดแก้ 1.2 วินาทีแล้ว PATCH ทั้งก้อน (JSON state + ขนาด + ภาพย่อ) ออกจากหน้าก่อนครบเวลาก็บันทึกทันที
///
/// ระหว่างบันทึกถ้ามีการแก้เพิ่ม จะบันทึกซ้ำอีกรอบเมื่อรอบแรกเสร็จ ไม่ส่งพร้อมกันสองคำขอ
/// เพราะคำขอที่มาถึงทีหลังอาจเป็นข้อมูลเก่ากว่า
export function useAutosave(needsThumbnail = false) {
  const [status, setStatus] = useState<SaveStatus>('saved');
  const saving = useRef(false);
  const savedRevision = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    let left = false;
    let flight: Promise<void> = Promise.resolve();

    savedRevision.current = useEditor.getState().revision;

    const save = (state = useEditor.getState()) => (saving.current ? flight : (flight = write(state)));

    const write = async (state: ReturnType<typeof useEditor.getState>) => {
      const revision = state.revision;

      if (revision === savedRevision.current || !state.designId || (state.access !== 'OWNER' && state.access !== 'EDIT')) return;

      saving.current = true;
      setStatus('saving');

      try {
        const thumbnail = await thumbnailOf(state.doc.pages[0], { width: state.baseWidth, height: state.baseHeight }).catch(
          () => undefined,
        );

        await api.patch(`/designs/${state.designId}`, {
          document: state.doc,
          width: state.baseWidth,
          height: state.baseHeight,
          ...(thumbnail ? { thumbnail } : {}),
        });
        savedRevision.current = revision;
        announceSaved();
        setStatus(useEditor.getState().revision === revision ? 'saved' : 'pending');
      } catch {
        setStatus('error');
      } finally {
        saving.current = false;

        if (useEditor.getState().revision !== savedRevision.current) schedule();
      }
    };

    const schedule = () => {
      if (timer.current) clearTimeout(timer.current);
      if (left) return;
      timer.current = setTimeout(() => void save(), DEBOUNCE_MS);
    };

    const unsubscribe = useEditor.subscribe((state, prev) => {
      if (state.revision !== prev.revision && state.revision !== savedRevision.current) {
        setStatus('pending');
        schedule();
      }
    });

    // ปิดแท็บระหว่างที่ยังไม่บันทึก ให้เบราว์เซอร์ถามก่อน
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (useEditor.getState().revision !== savedRevision.current) {
        event.preventDefault();
      }
    };

    window.addEventListener('beforeunload', beforeUnload);

    // Ctrl+S = บันทึกทันทีไม่ต้องรอ debounce (use-shortcuts.ts)
    const saveNow = async () => {
      if (timer.current) clearTimeout(timer.current);
      if (saving.current) return notifyAction('กำลังบันทึก…', 'Mod+S');

      await save();

      const saved = useEditor.getState().revision === savedRevision.current;

      notifyAction(saved ? 'บันทึกแล้ว' : 'บันทึกไม่สำเร็จ ลองอีกครั้ง', 'Mod+S', !saved);
    };
    const onSaveNow = () => void saveNow();

    window.addEventListener('csc-save-now', onSaveNow);

    // งานที่สร้างจากเทมเพลตตั้งต้นยังไม่มีภาพย่อ บันทึกหนึ่งครั้งเพื่อสร้างภาพย่อให้การ์ดในหน้าแรก
    if (needsThumbnail) {
      savedRevision.current = -1;
      schedule();
    }

    return () => {
      unsubscribe();
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('csc-save-now', onSaveNow);
      if (timer.current) clearTimeout(timer.current);

      const last = useEditor.getState();

      left = true;
      parting = flight
        .then(() => save(last))
        .then(() => {
          if (last.revision !== savedRevision.current && canEditDoc(last)) toast('บันทึกการแก้ไขล่าสุดไม่สำเร็จ', 'error');

          return queryClient.invalidateQueries({ queryKey: ['designs'] });
        });
    };
  }, [needsThumbnail, queryClient, toast]);

  const retry = () => {
    setStatus('pending');
    useEditor.setState((s) => ({ revision: s.revision + 1 }));
  };

  return { status, retry };
}
