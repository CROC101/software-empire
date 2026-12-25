import { useQuery } from '@tanstack/react-query';
import { ImageUp, LayoutTemplate, RulerDimensionLine, Rows3, Search, X } from 'lucide-react';
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { resolveCms } from '@empire/core/cms';
import { CANVA_HOME } from '@empire/core/cms-pages';
import { api } from '@/lib/backend/api';
import { useCmsContent } from '@/lib/cms';
import { designType } from '@/lib/design-types';
import { relativeTime } from '@/lib/format';
import { calm } from '@/lib/handoff';
import { Link } from '@/lib/router';
import type { DesignSummary, TemplateSummary } from '@/lib/types';
import { PickButton } from '../designs/cards';
import { TypeArt } from '../designs/type-art';
import { useStart } from '../designs/use-start';
import { Sheet, SheetLink } from '../desk/sheet';
import { Knife, MatPrint } from '../desk/tools';
import { useOpenCreate } from '../shell/create-dialog';
import { BlankRow } from './blank-row';
import { useAllTemplates } from './use-templates';

/// หัวข้อที่เจ้าของเขียนใน CMS มาก่อน ถ้ายังไม่เคยแก้ใช้ประโยคของแอปนี้
const headline = (text: string) => (text === PACKAGED ? 'วันนี้หยิบแผ่นไหนดี' : text);
const PACKAGED = resolveCms(CANVA_HOME, []).text('hero.title');

/// โต๊ะทำงาน: แผ่นรองตัด งานล่าสุดที่วางค้างไว้ แผ่นเปล่าบนไม้บรรทัด · ตอนค้นหาเหลือแค่ช่องค้นหา
export function Desk({ query, onQuery, searching }: { query: string; onQuery: (value: string) => void; searching: boolean }) {
  const title = headline(useCmsContent(CANVA_HOME).text('hero.title'));
  const openCreate = useOpenCreate();
  const across = useRef<HTMLSpanElement>(null);
  const down = useRef<HTMLSpanElement>(null);

  // ขีดสองขีดบนขอบแผ่นรองบอกตำแหน่งเมาส์ เหมือนไม้บรรทัดในตัวแก้ไข
  const track = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;

    const box = event.currentTarget.getBoundingClientRect();

    if (across.current) across.current.style.transform = `translateX(${event.clientX - box.left}px)`;
    if (down.current) down.current.style.transform = `translateY(${event.clientY - box.top}px)`;
  };

  return (
    <section aria-label="โต๊ะทำงาน" onPointerMove={track} className="cv-mat cv-mat-framed group/mat overflow-clip md:mx-4 md:rounded-xl">
      <MatPrint />
      <span ref={across} aria-hidden className="cv-tracker top-0 h-7 w-px" />
      <span ref={down} aria-hidden className="cv-tracker left-0 h-px w-7" />

      <div className="px-5 pt-12 md:px-14 md:pt-16">
        <div className="relative grid items-center gap-x-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
          <div>
            <h1 className="text-cv-h1 leading-tight font-semibold md:text-cv-display">{title}</h1>
            <form role="search" onSubmit={(event) => event.preventDefault()} className="relative mt-6 max-w-130">
              <label htmlFor="home-search" className="sr-only">
                ค้นหางานและเทมเพลต
              </label>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-paper-note" strokeWidth={1.5} />
              <input
                id="home-search"
                type="search"
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                placeholder="ค้นหางานหรือเทมเพลต"
                autoComplete="off"
                className="cv-search-field h-13 w-full rounded-lg bg-paper pr-12 pl-11.5 text-cv-body text-paper-ink placeholder:text-paper-note"
              />
              {query && (
                <button type="button" aria-label="ล้างคำค้น" onClick={() => onQuery('')} className="absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-md text-paper-note hover:text-paper-ink">
                  <X aria-hidden className="size-4.5" strokeWidth={1.5} />
                </button>
              )}
            </form>
            <ul className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 sm:flex sm:flex-wrap sm:gap-x-1 md:-ml-3">
              <Tool icon={<LayoutTemplate />} href="/templates">
                เทมเพลต
              </Tool>
              <Tool icon={<ImageUp />} onClick={() => openCreate('upload')}>
                อัปโหลดรูป
              </Tool>
              <Tool icon={<RulerDimensionLine />} onClick={() => openCreate('custom')}>
                กำหนดขนาดเอง
              </Tool>
              {!searching && (
                <Tool icon={<Rows3 />} onClick={() => document.getElementById('sizes')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>
                  ทุกขนาด
                </Tool>
              )}
            </ul>
          </div>
          {!searching && <Pile />}
          {!searching && <Knife className="cv-knife" />}
        </div>
        {searching ? <div className="h-12" /> : <BlankRow />}
      </div>
    </section>
  );
}

function Tool({ icon, href, onClick, children }: { icon: ReactNode; href?: string; onClick?: () => void; children: ReactNode }) {
  const className = 'cv-tool inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-cv-caption text-mat-ink [&_svg]:size-4.5 [&_svg]:stroke-[1.5] max-md:pl-0 max-md:pr-4';

  return (
    <li>
      {href ? (
        <Link href={href} className={className}>
          {icon}
          {children}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={className}>
          {icon}
          {children}
        </button>
      )}
    </li>
  );
}

/// งานที่แก้ล่าสุด: กองบนโต๊ะกับหัวข้อ “ทำต่อจากเดิม” ใช้ชุดเดียวกัน
export const useRecentDesigns = () => useQuery({ queryKey: ['designs', 'recent'], queryFn: () => api.list<DesignSummary>('/designs?limit=24&sort=updated') });

/// ที่วางของสามแผ่น: แผ่นบนสุดตรงกลาง อีกสองแผ่นโผล่ออกข้าง (มุม ตำแหน่ง และขนาดช่องที่แผ่นต้องอยู่ข้างใน)
const PLACES = [
  { turn: -2.5, x: 50, y: 50, width: 340, height: 250, z: 3 },
  { turn: 5, x: 80, y: 42, width: 250, height: 200, z: 2 },
  { turn: -7, x: 20, y: 56, width: 250, height: 200, z: 1 },
];

/// งานที่ทำค้างไว้วางทับกันเหมือนบนโต๊ะจริง ยังไม่มีงานก็วางเทมเพลตไว้ให้แทน
function Pile() {
  const { template: start } = useStart();
  const [top, setTop] = useState(0);
  const recent = useRecentDesigns();
  const templates = useAllTemplates();
  const designs = recent.data?.items ?? [];
  const sheets: (DesignSummary | TemplateSummary)[] = (recent.isPending ? [] : designs.length > 0 ? designs : templates.items).slice(0, PLACES.length);
  const shown = sheets[top] ?? sheets[0];

  return (
    <div className="relative hidden h-78 lg:block">
      <ul aria-label={designs.length > 0 ? 'งานล่าสุด' : 'เทมเพลตแนะนำ'}>
        {sheets.map((item, i) => {
          const place = PLACES[i] ?? PLACES[0];
          const sheet = { src: item.thumbnail, width: item.width, height: item.height };
          const width = Math.min(place.width, (place.height * item.width) / item.height);
          const face = (
            <Sheet {...sheet} eager>
              <TypeArt type={{ key: item.designType, width: item.width, height: item.height, group: designType(item.designType)?.group ?? 'document' }} className="absolute inset-0 size-full" />
            </Sheet>
          );

          return (
            <li
              key={item.id}
              data-sheet={item.id}
              className="cv-pile-item"
              style={{ width, left: `${place.x}%`, top: `${place.y}%`, zIndex: place.z, '--turn': `${place.turn}deg`, '--i': PLACES.length - i } as CSSProperties}
              onPointerEnter={() => setTop(i)}
              onFocus={() => setTop(i)}
            >
              {designs.length > 0 ? (
                <SheetLink href={`/design/${item.id}`} sheet={sheet} label={`เปิด ${item.title}`} className="block">
                  {face}
                </SheetLink>
              ) : (
                <PickButton sheet={sheet} label={`ใช้เทมเพลต ${item.title}`} onPick={() => start(item as TemplateSummary)} className="block w-full">
                  {face}
                </PickButton>
              )}
            </li>
          );
        })}
      </ul>
      {shown && (
        <p key={shown.id} className="cv-fade-in absolute right-0 bottom-0 max-w-full truncate text-cv-micro text-mat-note">
          {designs.length > 0 ? `${shown.title} · ${relativeTime((shown as DesignSummary).updatedAt)}` : `ยังไม่มีงานของคุณ เริ่มจาก “${shown.title}” ได้`}
        </p>
      )}
    </div>
  );
}
