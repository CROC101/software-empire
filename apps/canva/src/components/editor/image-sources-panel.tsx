
import {
  AppWindow, Aperture, BookOpen, Inbox, Camera, Eraser, ExternalLink, Image as ImageIcon, Library, Lightbulb, Quote,
  Rocket, Search, X, type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Button, useToast } from '@/components/base/primitives';
import {
  IMAGE_SOURCES, INSPIRATION_GROUP_LABEL, SITE_LABELS, SOURCE_WINDOW_NAME, canCredit, createCreditText,
  needsPermission, sideWindowFeatures, sourceUrl, useImportHint, useSourceIntent, type ImageSourceSite, type KnownSite,
} from '@/lib/editor/image-sources';
import { useSourcesWindow } from '@/lib/editor/sources-window';
import { canEditDoc, currentPage, useEditor } from '@/lib/editor/store';
import type { ImageElement } from '@/lib/editor/types';
import { useEditorUi } from '@/lib/editor/ui-store';
import { PanelSearch, SectionHeading } from './panel-parts';
import { TrayLink, trayHint } from './receive-tray';

/// "แหล่งภาพ" (ตามที่ PL ตัดสิน): ทางลัดไปเว็บคลังภาพที่เปิดข้างจอ · ผู้ใช้คัดลอก/ลากภาพกลับมาเองอย่างถูกสิทธิ์
/// ไม่มี iframe ไม่ดึงภาพจากเว็บอื่นฝั่งเซิร์ฟเวอร์ ไม่มี API key · ไอคอนเป็นไอคอนทั่วไปของ lucide ไม่ใช่โลโก้ของเว็บนั้น

export const SOURCE_ICONS: Record<KnownSite, LucideIcon> = {
  unsplash: Camera,
  pexels: Aperture,
  pixabay: ImageIcon,
  openverse: Library,
  wikimedia: BookOpen,
  nasa: Rocket,
  pinterest: Lightbulb,
  google: Search,
};

// ── เปิดหน้าต่างข้างจอ ───────────────────────────────────────────

export function useOpenSource() {
  const toast = useToast();

  return (source: ImageSourceSite, q: string) => {
    useSourceIntent.getState().remember(source.key);

    const screenInfo = window.screen as Screen & { availLeft?: number; availTop?: number };
    const win = window.open(sourceUrl(source, q), SOURCE_WINDOW_NAME, sideWindowFeatures(screenInfo));

    if (!win) {
      toast('เบราว์เซอร์บล็อกหน้าต่างใหม่ อนุญาตป๊อปอัปก่อน หรือกดเปิดในแท็บใหม่', 'error');
      return;
    }

    // ตัดการเข้าถึงหน้าแก้ไขจากหน้าต่างเว็บภายนอก (เปิดซ้ำแล้วหน้าต่างเป็นของเว็บอื่นแล้ว ตั้งค่าไม่ได้ ไม่เป็นไร)
    try {
      win.opener = null;
    } catch {
      /* หน้าต่างเดิมเป็นของเว็บอื่นแล้ว */
    }

    win.focus();
  };
}

export function ImageSourcesBrowser() {
  const floating = useSourcesWindow((s) => s.open);

  return (
    <div className="flex flex-col gap-6">
      <SourceList />
      <section aria-label="วิธีนำภาพเข้า">
        <SectionHeading>เจอภาพแล้ว เอามาใส่งาน</SectionHeading>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-cv-caption text-body marker:text-muted">
          <li>ลากภาพจากเว็บมาวางบนหน้างาน หรือคลิกขวาที่ภาพ เลือกคัดลอกรูปภาพ แล้วกลับมากด Ctrl+V</li>
          <li>ถ้าเว็บไม่ยอมให้ลาก ให้บันทึกไฟล์ลงเครื่องก่อน แล้วลากไฟล์มาวาง</li>
        </ol>
      </section>
      <Button aria-pressed={floating} onClick={() => useSourcesWindow.getState().toggle()}>
        <AppWindow aria-hidden className="size-4" strokeWidth={1.5} /> {floating ? 'ปิดหน้าต่างลอย' : 'แยกเป็นหน้าต่างลอย'}
      </Button>
      <p className="text-cv-micro text-muted">
        เว็บจะเปิดที่ครึ่งขวาของจอ จัดหน้าต่างนี้ไปครึ่งซ้ายได้ด้วย Win + ลูกศรซ้าย คำค้นส่งไปที่เว็บนั้นโดยตรง ไม่มีข้อมูลอื่นของคุณส่งไปด้วย
      </p>
    </div>
  );
}

const SOURCE_GROUPS = [
  { key: 'free', label: 'ใช้ฟรีตามสัญญาของแต่ละเว็บ' },
  { key: 'inspiration', label: INSPIRATION_GROUP_LABEL },
] as const;

/// รายชื่อเว็บคลังภาพ ค้นครั้งเดียวใช้ได้ทุกเว็บ (แผงแหล่งภาพ และหน้าต่างลอย)
export function SourceList() {
  const [q, setQ] = useState('');
  const id = useId();

  return (
    <div className="flex flex-col gap-6">
      <PanelSearch id={id} label="อยากได้ภาพอะไร" value={q} onChange={setQ} />
      {SOURCE_GROUPS.map((group) => (
        <section key={group.key} aria-label={group.label}>
          <SectionHeading>{group.label}</SectionHeading>
          <ul className="divide-y divide-line border-y border-line">
            {IMAGE_SOURCES.filter((source) => source.group === group.key).map((source) => (
              <SourceRow key={source.key} source={source} q={q} />
            ))}
          </ul>
          {group.key === 'inspiration' && <p className="mt-2 text-cv-micro text-muted">{trayHint()}</p>}
        </section>
      ))}
    </div>
  );
}

const ROW_ACTION = 'inline-flex size-tap shrink-0 items-center justify-center rounded-lg text-body hover:bg-surface-muted hover:text-ink';

function SourceRow({ source, q }: { source: ImageSourceSite; q: string }) {
  const open = useOpenSource();
  const Icon = SOURCE_ICONS[source.key];

  return (
    <li className="flex items-start gap-1 py-2">
      <button type="button" onClick={() => open(source, q)} aria-label={`เปิด ${source.name} ข้างจอ`} className="group flex min-w-0 flex-1 items-start gap-3 py-1 text-left">
        <Icon aria-hidden className="mt-0.5 size-4.5 shrink-0 text-body" strokeWidth={1.5} />
        <span className="min-w-0">
          <span className="block text-cv-caption font-medium text-ink group-hover:underline">{source.name}</span>
          <span className="block text-cv-micro text-body">{source.description}</span>
          <span className="mt-0.5 block text-cv-micro text-muted">{source.licence}</span>
        </span>
      </button>
      <a
        href={sourceUrl(source, q)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => useSourceIntent.getState().remember(source.key)}
        aria-label={`เปิด ${source.name} ในแท็บใหม่`}
        title="เปิดในแท็บใหม่"
        className={ROW_ACTION}
      >
        <ExternalLink aria-hidden className="size-4" strokeWidth={1.5} />
      </a>
      <TrayLink source={source} q={q} label={`เปิด ${source.name} พร้อมถาดรับภาพ`} className={ROW_ACTION}>
        <Inbox aria-hidden className="size-4" strokeWidth={1.5} />
      </TrayLink>
    </li>
  );
}

/// เลือกรูปแล้วเปิดแผง "ลบพื้นหลัง" (แผงทำงานกับรูปที่เลือกอยู่)
export function openBgRemoveFor(id: string) {
  useEditor.getState().select([id]);
  useEditorUi.getState().setPanel('bg-remove');
  useImportHint.getState().clear();
}

/// ใส่ข้อความเครดิตใต้รูป จากแหล่งที่มาที่บันทึกไว้จริงเท่านั้น
export function insertCreditFor(el: ImageElement): boolean {
  const state = useEditor.getState();

  if (!el.origin || !canCredit(el.origin.site) || !canEditDoc(state)) return false;

  state.addElements([createCreditText({ width: state.width, height: state.height }, el, el.origin)]);

  return true;
}

// ── แถบแนะนำหลังนำภาพเข้า ───────────────────────────────────────

const HINT_MS = 20_000;

export function ImportHintBar() {
  const elementId = useImportHint((s) => s.elementId);
  const origin = useImportHint((s) => s.origin);
  const el = useEditor((s) => (elementId ? (currentPage(s).elements.find((e) => e.id === elementId && e.type === 'image') as ImageElement | undefined) : undefined));
  const toast = useToast();

  useEffect(() => {
    if (!elementId) return;

    const timer = window.setTimeout(() => useImportHint.getState().clear(), HINT_MS);

    return () => window.clearTimeout(timer);
  }, [elementId]);

  if (!elementId || !origin || !el) return null;

  const label = origin.site === 'other' ? 'เว็บอื่น' : SITE_LABELS[origin.site];

  return (
    <div role="status" className="cv-pop absolute inset-x-4 bottom-4 z-20 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 shadow-cv-lg">
      <span className="text-cv-caption text-ink">
        นำภาพจาก {label} เข้ามาแล้ว
        {needsPermission(origin.site) && <span className="ml-1 font-semibold text-warning">· ตรวจสิทธิ์ก่อนใช้</span>}
      </span>
      <Button variant="primary" onClick={() => openBgRemoveFor(el.id)} className="min-h-tap">
        <Eraser aria-hidden className="size-4" /> ลบพื้นหลังภาพนี้
      </Button>
      {canCredit(origin.site) && (
        <Button
          onClick={() => {
            if (insertCreditFor(el)) {
              useImportHint.getState().clear();
              toast('ใส่เครดิตภาพใต้รูปแล้ว · แก้ข้อความได้ตามต้องการ');
            }
          }}
          className="min-h-tap"
        >
          <Quote aria-hidden className="size-4" /> ใส่เครดิตภาพ
        </Button>
      )}
      <button type="button" aria-label="ปิดคำแนะนำ" title="ปิด" onClick={() => useImportHint.getState().clear()} className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface-muted">
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
