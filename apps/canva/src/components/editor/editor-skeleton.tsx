import { useState } from 'react';
import { heldSheet } from '@/lib/handoff';
import { LogoMark } from '../desk/tools';
import { Spinner } from '../base/primitives';

/// โครงของตัวแก้ไขระหว่างโหลด: แถบต่าง ๆ อยู่ที่เดิม แผ่นที่หยิบมาวางตรงตำแหน่งหน้ากระดาษจริงพอดี
/// ขนาดของแถบมาจาก --ed-* ใน styles.css ชุดเดียวกับตัวแก้ไข
export function EditorSkeleton() {
  const [sheet] = useState(heldSheet);

  return (
    <div className="cv-editor flex h-dvh overflow-hidden bg-stage" aria-busy>
      <div className="hidden w-(--ed-rail) shrink-0 flex-col items-center bg-mat text-mat-ink md:flex">
        <span className="grid h-(--ed-top) place-items-center">
          <LogoMark className="size-7" />
        </span>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} aria-hidden className="grid h-15 place-items-center">
            <span className="size-4.5 rounded bg-mat-line-strong" />
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-(--ed-top) shrink-0 border-b border-line bg-surface" />
        <div className="h-(--ed-tools) shrink-0 border-b border-line bg-surface" />
        <div className="flex min-h-0 flex-1">
          <div className="hidden w-(--ed-panel) shrink-0 border-r border-line bg-surface md:block" />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="cv-bench" data-rulers="true">
              <div className="border-r border-b border-line bg-surface" style={{ gridArea: '1 / 1' }} />
              <div className="border-b border-line bg-surface" style={{ gridArea: '1 / 2' }} />
              <div className="border-r border-line bg-surface" style={{ gridArea: '2 / 1' }} />
              <div className="cv-bench-top">
                <div className="cv-fit relative min-h-0 flex-1">
                  {sheet ? (
                    <span className="cv-paper cv-fit-sheet block" style={{ '--ratio': sheet.width / sheet.height, viewTransitionName: 'cv-sheet' } as React.CSSProperties}>
                      {sheet.src && <img src={sheet.src} alt="" className="absolute inset-0 size-full rounded-[inherit] object-cover" />}
                    </span>
                  ) : (
                    <Spinner label="กำลังเปิดงาน" />
                  )}
                </div>
              </div>
            </div>
            <div className="h-(--ed-strip) shrink-0 border-t border-line bg-surface" />
            <div className="h-(--ed-bottom) shrink-0 border-t border-line bg-surface" />
          </div>
        </div>
        <div className="h-(--ed-tabs) shrink-0 bg-mat md:hidden" />
      </div>
      {sheet && (
        <p role="status" className="sr-only">
          กำลังเปิดงาน
        </p>
      )}
    </div>
  );
}
