
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown, ArrowUp, ChevronDown, Ellipsis, Eye, EyeOff, FolderOpen, Globe, LayoutPanelLeft, Lock, LockOpen, PenLine,
  Shapes, SlidersHorizontal, Star, Trash2, Type, Download, X, FolderUp,
} from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FloatingPanel, useAnchoredMenu } from '@/components/base/floating';
import { Button, EmptyState, ErrorState, IconButton, Menu, Spinner, cx, errorMessage, useToast } from '@/components/base/primitives';
import { UploadIcon, useUploadActivity } from '@/components/shell/upload-icon';
import { api, qs } from '@/lib/backend/api';
import {
  FONT_SETS, createFontSet, createImage, createText, layerLabel,
  textPresetText, type FontSet, type TextPreset,
} from '@/lib/editor/factory';
import { COLOR_FILTERS, colorFilterOf } from '@/lib/editor/color';
import { fillSelectedFrame, setImageDragData } from '@/lib/editor/frame-actions';
import { originOfAsset } from '@/lib/editor/image-sources';
import { cssFamily, ensureFont } from '@/lib/editor/fonts';
import { loadPhotos, matchPhoto, photoSrc, photoThumb, searchTerms, type LibraryPhoto } from '@/lib/editor/library';
import { applyTemplate, type RecentTemplate } from '@/lib/editor/page-actions';
import { pushRecent, useRecent } from '@/lib/editor/recent';
import { measureTextHeight } from '@/lib/editor/render';
import { currentPage, useEditor } from '@/lib/editor/store';
import { useEditorUi, type PanelKey } from '@/lib/editor/ui-store';
import { download, safeFileName } from '@/lib/editor/export';
import { ACCEPT, mediaKindOf, uploadProblem, type MediaKind } from '@/lib/editor/media';
import type { Asset, TemplateSummary } from '@/lib/types';
import { ColorPicker, RainbowSwatch, Swatch } from './color-picker';
import { matchFonts, usePreloadFonts } from './font-picker';
import { ProjectsPanel } from './project-panel';
import { AnimatePanel } from './animate-panel';
import { BrandPanel, StylesPanel } from './brand-panels';
import { GeneratorsPanel, QrPanel } from './generator-panels';
import { ColorPanel, EffectsPanel, PositionPanel } from './side-panels';
import { ChartDataPanel } from './chart-panel';
import { PanelHeader, UnderlineTabs } from './controls';
import { CropPanel, FontPanel, ImageEditPanel, ReplacePanel } from './side-panels-media';
import { SignaturePanel } from './signature-panel';
import { BgRemovePanel } from './bg-remove-panel';
import { MagicLayersPanel } from './magic-layers-panel';
import { ElementsPanel } from './elements-panel';
import { UploadDropZone } from './file-import';
import { ImageSourcesBrowser } from './image-sources-panel';
import { AudioLibrary, VideoLibrary, useInsertMedia } from './media-panel';
import { PanelFrame, PanelSearch, SectionHeading, SheetGrid, useLibrary, usePageSize } from './panel-parts';

/// แผงด้านซ้ายของหน้าแก้ไข — เรียงตาม Canva (ภาพบรีฟชุด "พรีเซนเทชั่น" ใช้กับดีไซน์ทุกประเภท)
///
/// แถบซ้าย: เทมเพลต · องค์ประกอบ · ข้อความ · อัปโหลด · เครื่องมือ · โปรเจกต์ · (ล่างสุด) ติดดาวแล้ว
/// "เครื่องมือ" ไม่ใช่แผง แต่เปิดแถบเครื่องมือลอย (tools-palette.tsx)
/// เลเยอร์และหน้า เปิดจากแถบล่าง · ลายเซ็นเปิดจากแถบเครื่องมือ

export type { PanelKey };
export type RailKey = 'templates' | 'elements' | 'text' | 'uploads' | 'tools' | 'projects';

type IconType = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean; strokeWidth?: number }>;

/// ลิ้นชักบนแถบซ้าย
export const RAIL: { key: RailKey; label: string; icon: IconType }[] = [
  { key: 'templates', label: 'เทมเพลต', icon: LayoutPanelLeft },
  { key: 'elements', label: 'องค์ประกอบ', icon: Shapes },
  { key: 'text', label: 'ข้อความ', icon: Type },
  { key: 'uploads', label: 'อัปโหลด', icon: UploadIcon },
  { key: 'tools', label: 'เครื่องมือ', icon: PenLine },
  { key: 'projects', label: 'โปรเจกต์', icon: FolderOpen },
];

export const PANEL_LABELS: Record<PanelKey, string> = {
  templates: 'เทมเพลต',
  elements: 'องค์ประกอบ',
  text: 'ข้อความ',
  uploads: 'อัปโหลด',
  projects: 'โปรเจกต์',
  starred: 'ติดดาวแล้ว',
  background: 'แบ็กกราวด์',
  signature: 'สร้างลายเซ็น',
  layers: 'เลเยอร์',
  notes: 'สมุดโน้ต',
  position: 'ตำแหน่ง',
  color: 'สี',
  effects: 'เอฟเฟกต์',
  animate: 'แอนิเมต',
  font: 'ฟอนต์',
  'image-edit': 'แก้ไขรูปภาพ',
  crop: 'ครอปภาพ',
  'bg-remove': 'ลบพื้นหลัง',
  'magic-layers': 'แยกเลเยอร์',
  replace: 'แทนที่รูป',
  'chart-data': 'แก้ไขข้อมูลชาร์ต',
  brand: 'ชุดแบรนด์',
  styles: 'สไตล์',
  qr: 'QR Code',
  generators: 'ตัวสร้าง',
};

export function PanelContent({
  panel,
  onBackToTools,
  onClose,
}: {
  panel: PanelKey;
  onNavigate: (panel: PanelKey) => void;
  onBackToTools: () => void;
  onClose: () => void;
}) {
  switch (panel) {
    case 'templates':
      return <TemplatesPanel />;
    case 'elements':
      return <ElementsPanel />;
    case 'text':
      return <TextPanel />;
    case 'uploads':
      return (
        <UploadDropZone>
          <UploadsPanel />
        </UploadDropZone>
      );
    case 'projects':
      return <ProjectsPanel key="projects" />;
    case 'starred':
      return <ProjectsPanel key="starred" initialView="starred" />;
    case 'signature':
      return <SignaturePanel onBack={onBackToTools} onClose={onClose} />;
    case 'layers':
      return (
        <PanelFrame>
          <LayersPanel />
        </PanelFrame>
      );
    case 'notes':
      return <NotesPanel onClose={onClose} />;
    case 'brand':
      return <BrandPanel />;
    case 'styles':
      return <StylesPanel />;
    case 'qr':
      return <QrPanel />;
    case 'generators':
      return <GeneratorsPanel />;
    case 'background':
      return <BackgroundPanel />;
    case 'position':
      return <PositionPanel />;
    case 'color':
      return <ColorPanel />;
    case 'effects':
      return <EffectsPanel />;
    case 'animate':
      return <AnimatePanel />;
    case 'font':
      return <FontPanel />;
    case 'image-edit':
      return <ImageEditPanel />;
    case 'crop':
      return <CropPanel />;
    case 'bg-remove':
      return <BgRemovePanel />;
    case 'magic-layers':
      return <MagicLayersPanel />;
    case 'replace':
      return <ReplacePanel />;
    case 'chart-data':
      return <ChartDataPanel />;
  }
}

const NOTE_SIZES = [
  { key: 14, label: 'เล็ก (14 พิกเซล)' },
  { key: 20, label: 'กลาง (20 พิกเซล)' },
  { key: 32, label: 'ใหญ่ (32 พิกเซล)' },
  { key: 40, label: 'ใหญ่พิเศษ (40 พิกเซล)' },
];

/// สมุดโน้ตของผู้พรีเซนต์ ต่อหน้า (ภาพบรีฟ "สมุดโน้ต") — แสดงในหน้าต่างผู้พรีเซนต์ด้วย
function NotesPanel({ onClose }: { onClose: () => void }) {
  const pageIndex = useEditor((s) => s.pageIndex);
  const page = useEditor((s) => currentPage(s));
  const title = useEditor((s) => s.title);
  const [size, setSize] = useState(20);
  const notes = page.notes ?? '';
  const id = useId();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-(--ed-tools) shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-4">
        <h2 className="min-w-0 flex-1 truncate text-cv-caption font-semibold text-ink">
          สมุดโน้ต หน้า {pageIndex + 1} {page.name && <span className="font-normal text-muted">{page.name}</span>}
        </h2>
        <label htmlFor={`${id}-size`} className="sr-only">ขนาดตัวอักษรของโน้ต</label>
        <select
          id={`${id}-size`}
          value={size}
          onChange={(event) => setSize(Number(event.target.value))}
          className="min-h-9 rounded-lg border border-line-strong bg-surface px-1 text-cv-caption text-ink"
        >
          {NOTE_SIZES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <IconButton
          label="ดาวน์โหลดโน้ตทุกหน้า"
          onClick={() => {
            const doc = useEditor.getState().doc;
            const text = doc.pages
              .map((p, i) => `หน้า ${i + 1}${p.name ? ` - ${p.name}` : ''}\n${p.notes?.trim() || '(ไม่มีโน้ต)'}`)
              .join('\n\n');

            download(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${safeFileName(title)}-โน้ต.txt`);
          }}
        >
          <Download aria-hidden className="size-4" />
        </IconButton>
        <IconButton label="ปิดสมุดโน้ต" onClick={onClose}>
          <X aria-hidden className="size-4" />
        </IconButton>
      </div>
      <label htmlFor={id} className="sr-only">โน้ตของหน้านี้</label>
      <textarea
        id={id}
        value={notes}
        maxLength={5000}
        onFocus={() => useEditor.getState().beginGesture()}
        onBlur={() => useEditor.getState().endGesture()}
        onChange={(event) => useEditor.getState().updatePage(pageIndex, { notes: event.target.value })}
        placeholder="เพิ่มหมายเหตุไปยังดีไซน์ของคุณ"
        className="mx-2 mt-2 min-h-0 flex-1 resize-none rounded-lg border border-transparent bg-transparent p-2 text-ink placeholder:text-muted focus:border-line-strong focus:outline-none"
        style={{ fontSize: `${size}px`, lineHeight: 1.6 }}
      />
      <p className="shrink-0 px-4 py-2 text-right text-cv-caption text-muted tabular-nums">{notes.length}/5000</p>
    </div>
  );
}

// ── เทมเพลต ────────────────────────────────────────────────────────

/// แผง "เทมเพลต": ใช้งานล่าสุด แล้วเทมเพลตอื่น ๆ (ประเภทเดียวกับงานขึ้นก่อน) · กดแล้ววางเลย มีปุ่มเลิกทำ
function TemplatesPanel() {
  const designType = useEditor((s) => s.designType);
  const [search, setSearch] = useState('');
  const [showAllRecent, setShowAllRecent] = useState(false);
  const [filters, setFilters] = useState<TemplateFilters>(NO_FILTERS);
  const recent = useRecent<RecentTemplate>('templates');
  const toast = useToast();
  const q = useDeferredValue(search.trim());
  const filterParams = { colors: filters.colors.join(',') || undefined, language: filters.language || undefined };
  const filtering = Boolean(q || filterParams.colors || filterParams.language);
  const sameType = useQuery({
    queryKey: ['templates', 'editor', designType, filterParams],
    queryFn: () => api.list<TemplateSummary>(`/templates${qs({ designType, sort: 'popular', limit: 30, ...filterParams })}`),
    placeholderData: (previous) => previous,
  });
  const all = useQuery({
    queryKey: ['templates', 'editor-all', q, filterParams],
    queryFn: () => api.list<TemplateSummary>(`/templates${qs({ q: q || undefined, sort: 'popular', limit: 40, ...filterParams })}`),
    placeholderData: (previous) => previous,
  });
  const grid = (items: RecentTemplate[]) => (
    <SheetGrid items={items} label={(t) => `ใช้เทมเพลต ${t.title}`} onPick={(t) => void applyTemplate(t.id).catch((error: unknown) => toast(errorMessage(error), 'error'))} />
  );

  // ประเภทเดียวกับงานขึ้นก่อน แล้วตามด้วยเทมเพลตอื่น ๆ (ไม่ซ้ำ)
  const suggested = useMemo(() => {
    if (q) return all.data?.items ?? [];

    const first = sameType.data?.items ?? [];
    const ids = new Set(first.map((t) => t.id));

    return [...first, ...(all.data?.items ?? []).filter((t) => !ids.has(t.id))];
  }, [q, sameType.data, all.data]);

  return (
    <PanelFrame
      header={
        <PanelSearch
          id="template-search"
          label="ค้นหาเทมเพลต"
          value={search}
          onChange={setSearch}
          trailing={<TemplateFilterButton value={filters} onApply={setFilters} />}
        />
      }
    >
      {!filtering && recent.length > 0 && (
        <section className="mb-7">
          <SectionHeading onSeeAll={recent.length > 2 ? () => setShowAllRecent((v) => !v) : undefined} seeAllLabel={showAllRecent ? 'ย่อ' : 'ดูทั้งหมด'}>
            ใช้งานล่าสุด
          </SectionHeading>
          {grid(showAllRecent ? recent : recent.slice(0, 2))}
        </section>
      )}
      <section>
        <SectionHeading
          seeAllLabel="ล้าง"
          onSeeAll={
            filtering
              ? () => {
                  setSearch('');
                  setFilters(NO_FILTERS);
                }
              : undefined
          }
        >
          {q ? `ผลการค้นหา “${q}”` : filtering ? 'เทมเพลตตามตัวกรอง' : 'เทมเพลตอื่นๆ ที่เหมาะกับคุณ'}
        </SectionHeading>
        {all.isLoading || sameType.isLoading ? (
          <Spinner />
        ) : all.isError ? (
          <ErrorState message={errorMessage(all.error)} onRetry={() => void all.refetch()} />
        ) : suggested.length === 0 ? (
          <p className="text-cv-caption text-muted">ไม่พบเทมเพลต</p>
        ) : (
          grid(suggested)
        )}
        <p className="mt-4 text-cv-micro text-muted">เทมเพลตต่างขนาดจะถูกย่อหรือขยายให้พอดีหน้านี้</p>
      </section>
    </PanelFrame>
  );
}

interface TemplateFilters {
  colors: string[];
  language: '' | 'th' | 'en';
}

const NO_FILTERS: TemplateFilters = { colors: [], language: '' };

/// ปุ่มตัวกรองในช่องค้นหาเทมเพลต (ภาพบรีฟ "พรีเซนเทชั่น 1.1"): สี · ภาษา · ล้างทั้งหมด · นำไปใช้
///
/// สีและภาษาคำนวณจากงานจริงของเทมเพลตแต่ละชิ้นที่หลังบ้าน (colorTags · languageTags)
function TemplateFilterButton({ value, onApply }: { value: TemplateFilters; onApply: (next: TemplateFilters) => void }) {
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('start');
  const [draft, setDraft] = useState<TemplateFilters>(value);
  const [custom, setCustom] = useState(false);
  const [customColor, setCustomColor] = useState('rgb(0 76 153)');
  const languageId = useId();
  const active = value.colors.length + (value.language ? 1 : 0);
  const count = draft.colors.length + (draft.language ? 1 : 0);
  const toggleColor = (key: string) =>
    setDraft((d) => ({ ...d, colors: d.colors.includes(key) ? d.colors.filter((c) => c !== key) : [...d.colors, key] }));

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-label={active ? `ตัวกรอง (ใช้อยู่ ${active})` : 'ตัวกรอง'}
        title="ตัวกรอง"
        aria-expanded={open}
        onClick={() => {
          setDraft(value);
          setCustom(false);
          setOpen((v) => !v);
        }}
        className={cx('relative inline-flex size-tap items-center justify-center rounded-full text-ink', open || active ? 'bg-surface-muted' : 'hover:bg-surface-muted')}
      >
        <SlidersHorizontal aria-hidden className="size-4.5" />
        {active > 0 && (
          <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-cv-caption leading-none font-semibold text-on-inverse">
            {active}
          </span>
        )}
      </button>
      <FloatingPanel open={open} menuRef={menuRef} role="dialog" label="ตัวกรองเทมเพลต" className="w-96 max-w-full rounded-xl border border-line bg-surface shadow-cv-lg">
        <div className="p-5">
          <h3 className="mb-3 text-cv-body font-semibold text-ink">สี</h3>
          {custom ? (
            <div className="flex flex-col gap-3">
              <ColorPicker value={customColor} onChange={setCustomColor} />
              <div className="flex gap-2">
                <Button onClick={() => setCustom(false)}>ยกเลิก</Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    const key = colorFilterOf(customColor);

                    setDraft((d) => (d.colors.includes(key) ? d : { ...d, colors: [...d.colors, key] }));
                    setCustom(false);
                  }}
                >
                  ใช้สีนี้ (กลุ่ม{COLOR_FILTERS.find((c) => c.key === colorFilterOf(customColor))?.label})
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              <RainbowSwatch label="เลือกสีเอง" onClick={() => setCustom(true)} />
              {COLOR_FILTERS.map((color) => (
                <Swatch key={color.key} color={color.swatch} label={`สี${color.label}`} selected={draft.colors.includes(color.key)} onClick={() => toggleColor(color.key)} />
              ))}
            </div>
          )}
          <label htmlFor={languageId} className="mt-5 mb-2 block text-cv-body font-semibold text-ink">
            ภาษา
          </label>
          <div className="relative">
            <Globe aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-ink" />
            <select
              id={languageId}
              value={draft.language}
              onChange={(event) => setDraft((d) => ({ ...d, language: event.target.value as TemplateFilters['language'] }))}
              className="min-h-tap w-full appearance-none rounded-lg border border-line-strong bg-surface pr-10 pl-11 text-cv-body text-ink focus:border-primary focus:outline-none"
            >
              <option value="">ทุกภาษา</option>
              <option value="th">ไทย</option>
              <option value="en">อังกฤษ</option>
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-ink" />
          </div>
        </div>
        <div className="flex gap-3 border-t border-line p-4">
          <button
            type="button"
            disabled={count === 0}
            onClick={() => setDraft(NO_FILTERS)}
            className="min-h-tap flex-1 rounded-lg border border-line-strong text-cv-body font-semibold text-ink hover:bg-surface-muted disabled:text-muted"
          >
            ล้างทั้งหมด ({count})
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
            className="min-h-tap flex-1 rounded-lg bg-primary text-cv-body font-semibold text-on-inverse hover:bg-primary-hover"
          >
            นำไปใช้
          </button>
        </div>
      </FloatingPanel>
    </>
  );
}

/// แผงแบ็กกราวด์: แท็บสี (สีพื้น/ไล่สี) กับแท็บภาพ (ภาพสาธารณสมบัติจากคลัง)
function BackgroundPanel() {
  const [tab, setTab] = useState<'color' | 'photo'>('color');
  const close = () => useEditorUi.getState().setPanel(null);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader title="แบ็กกราวด์" onClose={close} />
      <UnderlineTabs
        label="แบ็กกราวด์"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'color', label: 'สี' },
          { key: 'photo', label: 'ภาพ' },
        ]}
      />
      {tab === 'color' ? (
        <ColorPanel target="background" embedded />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-6">
          <BackgroundPhotos />
        </div>
      )}
    </div>
  );
}

/// ภาพพื้นหลังจากคลัง (แผงแบ็กกราวด์) — ใส่รูปเต็มหน้า ล็อก และย้ายไปล่างสุด
function BackgroundPhotos() {
  const photos = useLibrary('photos', loadPhotos);
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const [q, setQ] = useState('');
  const terms = searchTerms(q);
  const list = (photos.data ?? []).filter((p) => terms.length === 0 || matchPhoto(p, terms));

  const apply = (p: LibraryPhoto) => {
    const state = useEditor.getState();
    const aspect = p.w / p.h;
    const w = aspect > width / height ? height * aspect : width;
    const h = w / aspect;
    const el = { ...createImage({ width, height }, { src: photoSrc(p.id), assetId: null, naturalWidth: p.w, naturalHeight: p.h, name: 'แบ็กกราวด์' }), x: (width - w) / 2, y: (height - h) / 2, width: w, height: h, locked: true };

    state.addBehind(el);
  };

  return (
    <>
      <PanelSearch id="bg-photo-search" label="ค้นหา เช่น ทะเล ดอกไม้" value={q} onChange={setQ} />
      {photos.isLoading ? (
        <Spinner />
      ) : list.length === 0 ? (
        <p className="mt-4 text-cv-caption text-muted">ไม่พบภาพ</p>
      ) : (
        <ul className={cx('mt-4 grid gap-2', width > height ? 'grid-cols-2' : 'grid-cols-3')}>
          {list.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => apply(p)}
                aria-label={`ใช้ ${p.title} เป็นแบ็กกราวด์`}
                title={`${p.title}, ${p.credit} (CC0)`}
                className="block w-full overflow-hidden rounded-xs outline-offset-2 hover:outline hover:outline-line-strong"
                style={{ aspectRatio: Math.min(2, Math.max(0.6, width / height)) }}
              >
                <img src={photoThumb(p.id)} alt="" className="size-full object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-cv-micro text-muted">ภาพจะเต็มหน้า อยู่หลังสุด และล็อกไว้ ปลดล็อกได้ในแผงเลเยอร์</p>
    </>
  );
}

// ── ข้อความ ────────────────────────────────────────────────────────

interface RecentFontSet {
  id: string;
}

function TextPanel() {
  const page = usePageSize();
  const [q, setQ] = useState('');
  const recent = useRecent<RecentFontSet>('fontsets');
  const term = q.trim().toLowerCase();
  const fonts = term ? matchFonts(term) : [];
  const sets = term ? FONT_SETS.filter((s) => s.label.includes(term) || s.lines.some((l) => l.text.toLowerCase().includes(term) || l.font.toLowerCase().includes(term))) : FONT_SETS;
  const recentSets = recent.map((r) => FONT_SETS.find((s) => s.key === r.id)).filter((s): s is FontSet => Boolean(s));
  const add = useEditor((s) => s.addElements);

  usePreloadFonts([...new Set(FONT_SETS.flatMap((s) => s.lines.map((l) => l.font)))]);

  const addSet = async (set: FontSet) => {
    await Promise.all(set.lines.map((line) => ensureFont(line.font, line.weight)));
    add(createFontSet(page, set, measureTextHeight));
    pushRecent<RecentFontSet>('fontsets', { id: set.key });
  };

  /// เลือกฟอนต์จากผลค้นหา: มีข้อความที่เลือกอยู่ = เปลี่ยนฟอนต์ · ไม่มี = เพิ่มกล่องข้อความด้วยฟอนต์นั้น
  const applyFont = async (fontId: string) => {
    await ensureFont(fontId, 400);

    const state = useEditor.getState();
    const textIds = currentPage(state).elements.filter((el) => state.selection.includes(el.id) && el.type === 'text').map((el) => el.id);

    if (textIds.length > 0) state.updateElements(textIds, () => ({ fontFamily: fontId }));
    else add([createText(page, 'body', { fontFamily: fontId })]);
  };

  const presets: { key: TextPreset; className: string; label: string }[] = [
    { key: 'heading', className: 'text-cv-display font-semibold', label: textPresetText('heading') },
    { key: 'subheading', className: 'text-cv-h3 font-semibold', label: 'เพิ่มหัวเรื่องย่อย' },
    { key: 'body', className: 'text-cv-caption', label: textPresetText('body') },
  ];

  return (
    <PanelFrame
      header={
        <>
          <PanelSearch id="text-search" label="ค้นหาฟอนต์และเซ็ตฟอนต์" value={q} onChange={setQ} />
          <button
            type="button"
            onClick={() => add([createText(page, 'body')])}
            className="inline-flex min-h-tap items-center justify-center gap-2 rounded-lg bg-primary text-cv-caption font-medium text-on-inverse hover:bg-primary-hover"
          >
            <Type aria-hidden className="size-4.5" strokeWidth={1.5} /> เพิ่มกล่องข้อความ
          </button>
        </>
      }
    >
      {term ? (
        <>
          <section className="mb-6">
            <SectionHeading>ฟอนต์</SectionHeading>
            {fonts.length === 0 ? (
              <p className="text-cv-caption text-muted">ไม่พบฟอนต์ที่ค้นหา</p>
            ) : (
              <ul className="flex flex-col">
                {fonts.map((font) => (
                  <li key={font.id}>
                    <button
                      type="button"
                      onClick={() => void applyFont(font.id)}
                      className="flex min-h-tap w-full items-center rounded-lg px-3 text-left text-cv-body text-ink hover:bg-surface-muted"
                      style={{ fontFamily: cssFamily(font.id) }}
                    >
                      {font.label} <span className="ml-2 text-muted">ตัวอย่าง</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <SectionHeading>เซ็ตฟอนต์</SectionHeading>
            {sets.length === 0 ? <p className="text-cv-caption text-muted">ไม่พบเซ็ตฟอนต์ที่ค้นหา</p> : <FontSetGrid sets={sets} onPick={(s) => void addSet(s)} />}
          </section>
        </>
      ) : (
        <>
          <ul className="-mt-2 mb-6 divide-y divide-line">
            {presets.map((preset) => (
              <li key={preset.key}>
                <button
                  type="button"
                  onClick={() => add([createText(page, preset.key, { text: preset.label })])}
                  className="flex min-h-14 w-full items-baseline justify-between gap-3 py-3 text-left text-ink hover:text-accent"
                >
                  <span className={preset.className}>{preset.label}</span>
                  <span className="text-cv-micro text-muted tabular-nums">{createText(page, preset.key).fontSize} px</span>
                </button>
              </li>
            ))}
          </ul>
          {recentSets.length > 0 && (
            <section className="mb-6">
              <SectionHeading>ใช้งานล่าสุด</SectionHeading>
              <FontSetGrid sets={recentSets.slice(0, 4)} onPick={(s) => void addSet(s)} />
            </section>
          )}
          <section>
            <SectionHeading>เซ็ตฟอนต์</SectionHeading>
            <FontSetGrid sets={sets} onPick={(s) => void addSet(s)} />
          </section>
        </>
      )}
    </PanelFrame>
  );
}

/// ชุดฟอนต์พิมพ์ไว้บนการ์ดกระดาษ สีตัวอักษรของชุดจึงอ่านออกในธีมมืดด้วย
function FontSetGrid({ sets, onPick }: { sets: FontSet[]; onPick: (set: FontSet) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-4">
      {sets.map((set) => (
        <li key={set.key}>
          <button type="button" onClick={() => onPick(set)} aria-label={`เพิ่มเซ็ตฟอนต์ ${set.label}`} className="cv-pick cv-pick-sm block w-full">
            <span className="cv-lift cv-paper flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 p-2">
              <span aria-hidden className="cv-crop" />
              {set.lines.map((line, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="block max-w-full text-center whitespace-pre-line"
                  style={{
                    fontFamily: cssFamily(line.font),
                    fontWeight: line.weight,
                    fontStyle: line.italic ? 'italic' : undefined,
                    fontSize: `${Math.max(9, Math.round(line.scale * 320))}px`,
                    lineHeight: 1.15,
                    letterSpacing: line.letterSpacing ? `${line.letterSpacing}px` : undefined,
                    color: line.color,
                  }}
                >
                  {line.text}
                </span>
              ))}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ── อัปโหลด ────────────────────────────────────────────────────────

const ACCEPTED = [ACCEPT.image, ACCEPT.video, ACCEPT.audio].join(',');

/// แผงอัปโหลด: ไฟล์ของฉันแยกตามชนิด กับแหล่งภาพฟรีที่นำเข้ามาใช้ได้
function UploadsPanel() {
  const page = usePageSize();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'images' | 'videos' | 'audio' | 'sources'>('images');
  const input = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  // อัปโหลดทั้งโฟลเดอร์ต้องใช้ attribute ที่ React ไม่รู้จัก ตั้งตรงที่ DOM
  useEffect(() => {
    folderInput.current?.setAttribute('webkitdirectory', '');
  }, []);

  const insertMedia = useInsertMedia();

  const insert = (asset: Asset) => {
    if (mediaKindOf(asset.mimeType) !== 'image') {
      void insertMedia(asset);
      return;
    }

    const img = new Image();

    img.onload = () => {
      const source = {
        src: asset.contentUrl,
        assetId: asset.id,
        naturalWidth: img.naturalWidth || 400,
        naturalHeight: img.naturalHeight || 400,
        name: asset.fileName,
        origin: originOfAsset(asset),
        mimeType: asset.mimeType,
      };

      // กรอบ/ช่องว่างที่เลือกอยู่ = ใส่รูปลงช่องนั้นแทนการเพิ่มรูปใหม่
      if (fillSelectedFrame(source)) return;
      useEditor.getState().addElements([createImage(page, source)]);
    };
    img.onerror = () => toast('เปิดรูปนี้ไม่ได้', 'error');
    img.src = asset.contentUrl;
  };

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['assets'] });

  const upload = useMutation({
    mutationFn: async ({ files, insertFirst }: { files: File[]; insertFirst: boolean }) => {
      const done: Asset[] = [];

      useUploadActivity.getState().begin(files.length);

      try {
        for (const file of files) {
          done.push(await api.upload<Asset>('/assets', file));
          useUploadActivity.getState().end();
        }
      } finally {
        useUploadActivity.getState().end(files.length - done.length);
      }

      return { done, insertFirst };
    },
    onSuccess: ({ done, insertFirst }) => {
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['quotas'] });
      if (insertFirst && done.length === 1) insert(done[0]);
      else toast(`อัปโหลดแล้ว ${done.length} ไฟล์`);
    },
    onError: (error) => {
      refresh();
      toast(errorMessage(error), 'error');
    },
  });

  const pickFiles = (list: FileList | null, fromFolder: boolean) => {
    const files = Array.from(list ?? []);
    // จากโฟลเดอร์รับเฉพาะรูป (โฟลเดอร์รูป) · ปุ่มอัปโหลดไฟล์รับรูป วิดีโอ และเสียง
    const kinds: MediaKind[] = fromFolder ? ['image'] : ['image', 'video', 'audio'];
    const problems = files.map((file) => uploadProblem(file, kinds)).filter((p): p is string => Boolean(p));
    const images = files.filter((file) => !uploadProblem(file, kinds));

    if (images.length === 0) {
      if (files.length > 0) toast(problems[0] ?? 'ไม่พบไฟล์ที่รองรับ', 'error');
      return;
    }

    if (fromFolder && images.length < files.length) toast(`ข้าม ${files.length - images.length} ไฟล์ที่ไม่ใช่รูป`);
    else if (problems.length) toast(problems[0], 'error');
    upload.mutate({ files: images, insertFirst: !fromFolder });
  };

  const inputs = (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPTED}
        className="sr-only"
        aria-label="เลือกรูป วิดีโอ หรือเสียงที่จะอัปโหลด"
        onChange={(event) => {
          pickFiles(event.target.files, false);
          event.target.value = '';
        }}
      />
      <input
        ref={folderInput}
        type="file"
        multiple
        className="sr-only"
        aria-label="เลือกโฟลเดอร์ที่จะอัปโหลด"
        onChange={(event) => {
          pickFiles(event.target.files, true);
          event.target.value = '';
        }}
      />
    </>
  );

  return (
    <PanelFrame
      header={
        <>
          {tab !== 'sources' && <PanelSearch id="upload-search" label="ค้นหาชื่อไฟล์" value={q} onChange={setQ} />}
          {inputs}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
              className="group inline-flex min-h-tap flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-cv-caption font-medium text-on-inverse hover:bg-primary-hover disabled:opacity-60"
            >
              <UploadIcon className="size-4.5" /> {upload.isPending ? 'กำลังอัปโหลด' : 'อัปโหลดไฟล์'}
            </button>
            <button
              type="button"
              disabled={upload.isPending}
              onClick={() => folderInput.current?.click()}
              className="inline-flex min-h-tap items-center gap-2 rounded-lg border border-line-strong px-3 text-cv-caption text-ink hover:bg-surface-muted disabled:opacity-60"
            >
              <FolderUp aria-hidden className="size-4.5" strokeWidth={1.5} /> ทั้งโฟลเดอร์
            </button>
          </div>
        </>
      }
      tabs={
        <UnderlineTabs
          label="ชนิดไฟล์"
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'images', label: 'รูป' },
            { key: 'videos', label: 'วิดีโอ' },
            { key: 'audio', label: 'เสียง' },
            { key: 'sources', label: 'แหล่งภาพ' },
          ]}
        />
      }
    >
      {tab === 'images' ? (
        <AssetGrid q={q.trim()} onInsert={insert} />
      ) : tab === 'videos' ? (
        <VideoLibrary q={q.trim()} showUpload={false} />
      ) : tab === 'audio' ? (
        <AudioLibrary q={q.trim()} showUpload={false} />
      ) : (
        <ImageSourcesBrowser />
      )}
      {tab !== 'sources' && <p className="mt-6 text-cv-micro text-muted">ไฟล์ละไม่เกิน 10 MB ใครได้ลิงก์ของไฟล์ไปก็เปิดได้ อย่าใส่เอกสารลับ</p>}
    </PanelFrame>
  );
}

/// ตารางรูปแบบก่ออิฐ (สูงตามสัดส่วนรูป) ลากรูปไปวางบนกรอบหรือช่องในกริดได้
function AssetGrid({ q, onInsert }: { q: string; onInsert: (asset: Asset) => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const assets = useQuery({
    queryKey: ['assets', 'library', q],
    queryFn: () => api.list<Asset>(`/assets${qs({ q: q || undefined, kind: 'image', limit: 60 })}`),
  });
  const bin = useMutation({
    mutationFn: ({ id, trashed }: { id: string; trashed: boolean }) => api.patch<Asset>(`/assets/${id}`, { trashed }),
    onSuccess: (_asset, { trashed }) => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] });
      if (trashed) toast('ย้ายรูปไปถังขยะแล้ว');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  if (assets.isLoading) return <Spinner />;
  if (assets.isError) return <ErrorState message={errorMessage(assets.error)} onRetry={() => void assets.refetch()} />;

  if (assets.data!.items.length === 0) {
    return q ? <p className="text-cv-caption text-muted">ไม่พบรูปที่ค้นหา</p> : <EmptyState title="ยังไม่มีรูป" description="รูปที่อัปโหลดจะเก็บไว้ที่นี่ ใช้ซ้ำในงานอื่นได้" />;
  }

  return (
    <ul className="columns-2 gap-2">
      {assets.data!.items.map((asset) => (
        <li key={asset.id} className="group relative mb-2 break-inside-avoid">
          <button
            type="button"
            draggable
            onDragStart={(event) => {
              const img = event.currentTarget.querySelector('img');

              setImageDragData(event.dataTransfer, {
                src: asset.contentUrl,
                assetId: asset.id,
                naturalWidth: img?.naturalWidth || 400,
                naturalHeight: img?.naturalHeight || 400,
                name: asset.fileName,
                origin: originOfAsset(asset),
              });
            }}
            onClick={() => onInsert(asset)}
            aria-label={`ใส่รูป ${asset.fileName}`}
            title={asset.fileName}
            className="cv-checker block w-full overflow-hidden rounded-xs outline-offset-2 hover:outline hover:outline-line-strong"
          >
            <img src={asset.contentUrl} alt="" className="block w-full" loading="lazy" />
          </button>
          <div className="absolute top-1 right-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 has-aria-expanded:opacity-100">
            <Menu
              label={`ตัวเลือกของรูป ${asset.fileName}`}
              trigger={<Ellipsis aria-hidden className="size-4.5" />}
              items={[
                { label: 'ย้ายไปถังขยะ', icon: <Trash2 aria-hidden className="size-4" />, danger: true, onSelect: () => bin.mutate({ id: asset.id, trashed: true }) },
              ]}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// ── เลเยอร์ ────────────────────────────────────────────────────────

function LayersPanel() {
  const elements = useEditor((s) => currentPage(s).elements);
  const selection = useEditor((s) => s.selection);
  const state = useEditor.getState;
  const [dragging, setDragging] = useState<string | null>(null);
  const ordered = [...elements].reverse();

  if (elements.length === 0) {
    return <EmptyState title="หน้านี้ยังว่าง" description="เพิ่มข้อความ รูปทรง ไอคอน หรือรูป แล้วจะเห็นเป็นเลเยอร์ที่นี่" />;
  }

  return (
    <div>
      <p className="mb-2 text-cv-caption text-muted">บนสุดอยู่ด้านบน · ลากเพื่อเรียงใหม่</p>
      <ul className="flex flex-col gap-1">
        {ordered.map((el) => {
          const active = selection.includes(el.id);
          const index = elements.indexOf(el);

          return (
            <li
              key={el.id}
              draggable
              onDragStart={() => setDragging(el.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragging && dragging !== el.id) state().moveLayer(dragging, index);
                setDragging(null);
              }}
              className={cx('flex items-center gap-1 rounded-lg border px-2', active ? 'border-primary bg-primary-soft' : 'border-line')}
            >
              <button
                type="button"
                onClick={(event) => state().select(event.shiftKey ? [...selection, el.id] : [el.id])}
                aria-pressed={active}
                className={cx('min-h-tap min-w-0 flex-1 truncate text-left text-cv-caption', el.hidden ? 'text-muted line-through' : 'text-ink')}
              >
                {layerLabel(el)}
                {el.groupId && <span className="ml-1 text-muted">(กลุ่ม)</span>}
              </button>
              <IconButton label={el.hidden ? `แสดง ${layerLabel(el)}` : `ซ่อน ${layerLabel(el)}`} onClick={() => state().updateElements([el.id], () => ({ hidden: !el.hidden }))}>
                {el.hidden ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
              </IconButton>
              <IconButton label={el.locked ? `ปลดล็อก ${layerLabel(el)}` : `ล็อก ${layerLabel(el)}`} onClick={() => state().updateElements([el.id], () => ({ locked: !el.locked }))}>
                {el.locked ? <Lock aria-hidden className="size-4" /> : <LockOpen aria-hidden className="size-4" />}
              </IconButton>
              <IconButton label={`ยก ${layerLabel(el)} ขึ้น`} disabled={index === elements.length - 1} onClick={() => state().moveLayer(el.id, index + 1)}>
                <ArrowUp aria-hidden className="size-4" />
              </IconButton>
              <IconButton label={`ส่ง ${layerLabel(el)} ลง`} disabled={index === 0} onClick={() => state().moveLayer(el.id, index - 1)}>
                <ArrowDown aria-hidden className="size-4" />
              </IconButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/// ไอคอนดาวของรายการ "ติดดาวแล้ว" ที่ปักไว้ล่างสุดของแถบซ้าย
export const StarredIcon = Star;
