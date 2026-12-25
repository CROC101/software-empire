import { ImageUp, LayoutTemplate, Lock, LockOpen, RulerDimensionLine, Search } from 'lucide-react';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, EmptyState, FormField, IconButton, cx, errorMessage, inputClass, useToast } from '@/components/base/primitives';
import { TemplateCard, TypeTile } from '@/components/designs/cards';
import { Carousel } from '@/components/designs/carousel';
import { TypeArt } from '@/components/designs/type-art';
import { SheetWall } from '@/components/desk/sheet';
import { useFrequentTypes } from '@/components/home/size-index';
import { useAllTemplates } from '@/components/home/use-templates';
import { UploadIcon } from '@/components/shell/upload-icon';
import { designFromUpload, useCreateDesign, type NewDesignInput } from '@/lib/create-design';
import { CUSTOM_TYPE, DESIGN_GROUPS, DESIGN_TYPES, type DesignGroupKey, type DesignType } from '@/lib/design-types';
import { pickUp } from '@/lib/handoff';

type Tab = 'for-you' | DesignGroupKey | 'custom' | 'upload';

const CreateContext = createContext<((tab?: Tab) => void) | null>(null);

export function useOpenCreate() {
  const open = useContext(CreateContext);

  if (!open) throw new Error('useOpenCreate ต้องอยู่ใต้ <CreateDesignProvider>');

  return open;
}

export function CreateDesignProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<Tab | null>(null);

  return (
    <CreateContext.Provider value={(next = 'for-you') => setTab(next)}>
      {children}
      <CreateDesignDialog tab={tab} onTab={setTab} onClose={() => setTab(null)} />
    </CreateContext.Provider>
  );
}

const icon = 'size-4.5 shrink-0 stroke-[1.5]';
const TABS: { key: Tab; label: string; icon: ReactNode }[] = [
  { key: 'for-you', label: 'สำหรับคุณ', icon: <LayoutTemplate aria-hidden className={icon} /> },
  ...DESIGN_GROUPS.filter((group) => group.available).map((group) => ({ key: group.key, label: group.label, icon: <group.icon aria-hidden className={icon} /> })),
  { key: 'custom', label: 'กำหนดขนาดเอง', icon: <RulerDimensionLine aria-hidden className={icon} /> },
  { key: 'upload', label: 'เริ่มจากรูป', icon: <ImageUp aria-hidden className={icon} /> },
];
const LATER = DESIGN_GROUPS.filter((group) => !group.available)
  .map((group) => group.label)
  .join(' ');

type Start = (input: NewDesignInput) => void;

function CreateDesignDialog({ tab, onTab, onClose }: { tab: Tab | null; onTab: (tab: Tab) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const create = useCreateDesign();
  const toast = useToast();
  const q = query.trim().toLowerCase();
  const matches = q ? DESIGN_TYPES.filter((type) => type.label.toLowerCase().includes(q) || type.key.includes(q)) : [];

  const start: Start = (input) => create.mutate(input, { onSuccess: onClose, onError: (error) => toast(errorMessage(error), 'error') });
  const blank = (type: DesignType) => start({ title: 'ดีไซน์ที่ไม่มีชื่อ', designType: type.key, width: type.width, height: type.height });

  return (
    <Dialog open={tab !== null} onClose={onClose} title="เริ่มงานใหม่" size="xl" bare>
      <div className="flex h-dialog flex-col md:flex-row">
        <div className="flex shrink-0 flex-col border-line max-md:border-b md:w-60 md:overflow-y-auto md:border-r">
          <h2 className="px-5 pt-5 pb-4 text-cv-h3 font-semibold text-ink md:px-6">เริ่มงานใหม่</h2>
          <nav aria-label="หมวดงาน" className="cv-scroll-x relative flex gap-0.5 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setQuery('');
                  onTab(item.key);
                }}
                aria-current={tab === item.key ? 'page' : undefined}
                className={cx(
                  'flex min-h-tap shrink-0 items-center gap-3 rounded-lg px-3 text-left text-cv-caption whitespace-nowrap transition-colors',
                  tab === item.key ? 'bg-inverse font-medium text-on-inverse' : 'text-body hover:bg-surface-muted hover:text-ink',
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
          <p className="mt-auto hidden px-6 pt-4 pb-6 text-cv-micro leading-relaxed text-muted md:block">ยังทำที่นี่ไม่ได้: {LATER}</p>
        </div>

        <div key={tab ?? 'none'} className="cv-fade-in min-h-0 min-w-0 flex-1 overflow-y-auto px-5 pt-5 pb-8 md:px-8">
          {tab !== 'custom' && tab !== 'upload' && (
            <div className="relative mb-7 max-w-110 max-md:mr-0 md:mr-12">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 stroke-[1.5] text-muted" />
              <label className="sr-only" htmlFor="create-search">
                ค้นหาชนิดงาน
              </label>
              <input id="create-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="เช่น โปสเตอร์ เกียรติบัตร" autoComplete="off" className={cx(inputClass, 'pl-10')} />
            </div>
          )}

          {q ? (
            matches.length > 0 ? (
              <TypeWall types={matches} onPick={blank} />
            ) : (
              <EmptyState title="ไม่เจอชนิดงานนี้" description="ลองคำอื่น หรือใส่ขนาดที่ต้องการเอง" action={<Button onClick={() => onTab('custom')}>กำหนดขนาดเอง</Button>} />
            )
          ) : tab === 'for-you' ? (
            <ForYou onPick={blank} onStart={start} />
          ) : tab === 'custom' ? (
            <CustomSize onStart={start} busy={create.isPending} />
          ) : tab === 'upload' ? (
            <UploadStart onStart={start} busy={create.isPending} />
          ) : tab ? (
            <TypeWall types={DESIGN_TYPES.filter((type) => type.group === tab)} onPick={blank} />
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}

function TypeWall({ types, onPick }: { types: DesignType[]; onPick: (type: DesignType) => void }) {
  return (
    <SheetWall label="ชนิดงาน" className="[--row:7.5rem]">
      {types.map((type) => (
        <TypeTile key={type.key} type={type} onClick={() => onPick(type)} />
      ))}
    </SheetWall>
  );
}

const READY = ['presentation', 'poster', 'instagram-post', 'document-a4', 'certificate', 'story', 'flyer', 'resume', 'whiteboard'];

function ForYou({ onPick, onStart }: { onPick: (type: DesignType) => void; onStart: Start }) {
  const frequent = useFrequentTypes();
  const { items } = useAllTemplates();
  const types = frequent.length > 0 ? frequent : DESIGN_TYPES.filter((type) => READY.includes(type.key));
  const matching = items.filter((template) => frequent.some((type) => type.key === template.designType));

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h3 className="mb-4 text-cv-body font-semibold text-ink">{frequent.length > 0 ? 'ขนาดที่คุณทำบ่อย' : 'แผ่นเปล่า'}</h3>
        <Carousel label={frequent.length > 0 ? 'ขนาดที่คุณทำบ่อย' : 'แผ่นเปล่า'}>
          {types.map((type) => (
            <TypeTile key={type.key} type={type} onClick={() => onPick(type)} />
          ))}
        </Carousel>
      </section>
      {items.length > 0 && (
        <section>
          <h3 className="mb-4 text-cv-body font-semibold text-ink">เทมเพลต</h3>
          <SheetWall label="เทมเพลต" className="[--row:8rem]">
            {[...matching, ...items.filter((template) => !matching.includes(template))].slice(0, 8).map((template) => (
              <TemplateCard key={template.id} template={template} onUse={() => onStart({ title: template.title, templateId: template.id })} />
            ))}
          </SheetWall>
        </section>
      )}
    </div>
  );
}

type Unit = 'px' | 'in' | 'cm' | 'mm';

/// พิกเซลต่อหน่วย (กระดาษคิดที่ 96 dpi ให้ตรงกับประเภทงานอื่นในระบบ)
const PX_PER: Record<Unit, number> = { px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4 };
const UNIT_LABEL: Record<Unit, string> = { px: 'พิกเซล', in: 'นิ้ว', cm: 'ซม.', mm: 'มม.' };

/// ขนาดกระดาษที่ใช้กันบ่อย กดแล้วเติมลงช่องให้
const PAPERS: { label: string; width: number; height: number; unit: Unit }[] = [
  { label: 'A4 แนวตั้ง', width: 21, height: 29.7, unit: 'cm' },
  { label: 'A4 แนวนอน', width: 29.7, height: 21, unit: 'cm' },
  { label: 'A3 แนวตั้ง', width: 29.7, height: 42, unit: 'cm' },
  { label: 'A3 แนวนอน', width: 42, height: 29.7, unit: 'cm' },
  { label: 'Letter', width: 8.5, height: 11, unit: 'in' },
];

const round = (n: number) => Math.round(n * 100) / 100;

function CustomSize({ onStart, busy }: { onStart: Start; busy: boolean }) {
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [unit, setUnit] = useState<Unit>('px');
  const [locked, setLocked] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const w = Number(width);
  const h = Number(height);
  const pxW = Math.round(w * PX_PER[unit]);
  const pxH = Math.round(h * PX_PER[unit]);
  const filled = width.trim() !== '' && height.trim() !== '';
  const valid = filled && w > 0 && h > 0 && pxW >= 16 && pxH >= 16 && pxW <= 8000 && pxH <= 8000;
  // แผ่นตัวอย่างพอดีกรอบ 260 × 200 เสมอ เห็นสัดส่วนก่อนสร้าง
  const sheet = valid ? { width: pxW, height: pxH } : { width: 1080, height: 1080 };
  const shown = Math.max(6, Math.min(260, (200 * sheet.width) / sheet.height));

  const changeWidth = (value: string) => {
    if (locked && w > 0 && h > 0 && Number(value) > 0) setHeight(String(round(Number(value) * (h / w))));
    setWidth(value);
  };
  const changeHeight = (value: string) => {
    if (locked && w > 0 && h > 0 && Number(value) > 0) setWidth(String(round(Number(value) * (w / h))));
    setHeight(value);
  };
  const changeUnit = (next: Unit) => {
    // แปลงค่าที่กรอกไว้ให้เป็นขนาดเดิมในหน่วยใหม่
    if (w > 0) setWidth(String(round((w * PX_PER[unit]) / PX_PER[next])));
    if (h > 0) setHeight(String(round((h * PX_PER[unit]) / PX_PER[next])));
    setUnit(next);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        pickUp(preview.current, { src: null, width: pxW, height: pxH });
        onStart({ title: 'ดีไซน์ที่ไม่มีชื่อ', designType: CUSTOM_TYPE, width: pxW, height: pxH });
      }}
    >
      <h3 className="text-cv-h3 font-semibold text-ink md:mr-12">กำหนดขนาดเอง</h3>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div ref={preview} aria-hidden className="cv-mat flex h-72 items-center justify-center rounded-lg max-lg:order-first">
          <span className="cv-paper block" style={{ width: shown, aspectRatio: `${sheet.width} / ${sheet.height}` }}>
            <span className="cv-crop" />
            <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-cv-micro whitespace-nowrap text-mat-ink tabular-nums">{valid ? pxW : 'กว้าง'}</span>
            <span className="absolute top-1/2 -right-3 translate-x-full -translate-y-1/2 text-cv-micro whitespace-nowrap text-mat-ink tabular-nums">{valid ? pxH : 'สูง'}</span>
          </span>
        </div>
        <div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <FormField label="กว้าง">{(props) => <input {...props} inputMode="decimal" autoComplete="off" value={width} onChange={(event) => changeWidth(event.target.value)} className={cx(inputClass, 'tabular-nums')} />}</FormField>
            <IconButton label={locked ? 'เลิกล็อกสัดส่วน' : 'ล็อกสัดส่วน'} active={locked} aria-pressed={locked} onClick={() => setLocked((value) => !value)}>
              {locked ? <Lock aria-hidden className="size-4" /> : <LockOpen aria-hidden className="size-4" />}
            </IconButton>
            <FormField label="สูง">{(props) => <input {...props} inputMode="decimal" autoComplete="off" value={height} onChange={(event) => changeHeight(event.target.value)} className={cx(inputClass, 'tabular-nums')} />}</FormField>
          </div>
          <div className="mt-4">
            <FormField label="หน่วย">
              {(props) => (
                <select {...props} value={unit} onChange={(event) => changeUnit(event.target.value as Unit)} className={inputClass}>
                  {(Object.keys(UNIT_LABEL) as Unit[]).map((key) => (
                    <option key={key} value={key}>
                      {UNIT_LABEL[key]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>
          <p role="status" className={cx('mt-3 text-cv-caption tabular-nums', filled && !valid ? 'text-danger' : 'text-muted')}>
            {filled && !valid ? 'แต่ละด้านต้องอยู่ระหว่าง 16 ถึง 8000 พิกเซล' : filled && unit !== 'px' ? `เท่ากับ ${pxW} × ${pxH} พิกเซล ที่ 96 dpi` : 'ใส่ตัวเลข หรือเลือกขนาดกระดาษด้านล่าง'}
          </p>
          <Button type="submit" variant="primary" disabled={!valid} loading={busy} className="mt-4 w-full">
            สร้างแผ่นนี้
          </Button>
        </div>
      </div>

      <h4 className="mt-8 mb-1 text-cv-caption font-semibold text-ink">ขนาดกระดาษที่ใช้บ่อย</h4>
      <ul className="gap-x-10 sm:columns-2">
        {PAPERS.map((paper) => (
          <li key={paper.label} className="break-inside-avoid border-t border-line">
            <button
              type="button"
              onClick={() => {
                setUnit(paper.unit);
                setWidth(String(paper.width));
                setHeight(String(paper.height));
              }}
              className="cv-size-row flex min-h-10 w-full items-center gap-3 text-left text-cv-caption text-body"
            >
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
                <span className="cv-glyph" style={{ aspectRatio: `${paper.width} / ${paper.height}`, [paper.width > paper.height ? 'width' : 'height']: '100%' }} />
              </span>
              <span className="min-w-0 flex-1 truncate">{paper.label}</span>
              <span className="text-cv-micro text-muted tabular-nums">
                {paper.width} × {paper.height} {UNIT_LABEL[paper.unit]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}

function UploadStart({ onStart, busy }: { onStart: Start; busy: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [over, setOver] = useState(false);
  const toast = useToast();
  const working = reading || busy;

  const onFile = async (file: File | undefined) => {
    if (!file) return;

    setReading(true);

    try {
      onStart(await designFromUpload(file));
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setReading(false);
    }
  };

  return (
    <div>
      <h3 className="text-cv-h3 font-semibold text-ink md:mr-12">เริ่มจากรูป</h3>
      <p className="mt-1 text-cv-caption text-muted">แผ่นงานจะมีขนาดเท่ารูปที่เลือก</p>
      <div
        className="cv-mat cv-drop mt-5 flex min-h-80 flex-col items-center justify-center gap-4 rounded-lg px-10 py-14 text-center"
        data-over={over}
        onDragOver={(event) => {
          if (!Array.from(event.dataTransfer.types).includes('Files')) return;
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={(event) => {
          if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
          setOver(false);
        }}
        onDrop={(event) => {
          setOver(false);
          if (event.dataTransfer.files.length === 0) return;
          event.preventDefault();
          void onFile(event.dataTransfer.files[0]);
        }}
      >
        <span aria-hidden className="cv-crop" />
        <TypeArt type={{ key: 'photo', width: 1200, height: 900, group: 'photo' }} className="cv-paper h-24 w-32 rotate-[-4deg]" />
        <p className="text-cv-body font-semibold">{over ? 'ปล่อยได้เลย' : 'ลากรูปมาวางบนแผ่นรอง'}</p>
        <p className="text-cv-caption text-mat-note">PNG, JPEG, WebP, GIF หรือ SVG ไม่เกิน 10 MB</p>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="sr-only" aria-label="เลือกไฟล์รูป" onChange={(event) => void onFile(event.target.files?.[0])} />
        <button type="button" disabled={working} onClick={() => input.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-paper px-5 text-cv-caption font-medium text-paper-ink hover:bg-(--em-ink-100) disabled:opacity-60">
          <UploadIcon className="size-4.5" animate={working} />
          {working ? 'กำลังอ่านรูป' : 'เลือกไฟล์จากเครื่อง'}
        </button>
      </div>
    </div>
  );
}
