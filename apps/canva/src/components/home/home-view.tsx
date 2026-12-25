import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { api, qs } from '@/lib/backend/api';
import { BROWSE_TILES } from '@/lib/design-types';
import { Link, useRouter, useSearchParams } from '@/lib/router';
import { useIsMobile } from '@/lib/use-media';
import type { DesignSummary, TemplateSummary } from '@/lib/types';
import { Button, CardGridSkeleton, EmptyState, ErrorState, errorMessage } from '../base/primitives';
import { DesignCard, TemplateCard } from '../designs/cards';
import { DesignMenu } from '../designs/design-menu';
import { useStart } from '../designs/use-start';
import { SheetWall } from '../desk/sheet';
import { Desk, useRecentDesigns } from './desk';
import { EMPTY_FILTERS, FilterBar, type SearchFilters } from './search-filters';
import { SizeIndex, useFrequentTypes } from './size-index';
import { TemplateRail } from './template-rail';
import { useAllTemplates } from './use-templates';

export function HomeView() {
  const params = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const q = useDeferredValue(query.trim());
  const searching = q !== '';
  // หัวข้อถัดไปรอรายการงานก่อน ไม่งั้นทั้งหน้ากระโดดขึ้นตอนรู้ว่ายังไม่มีงาน
  const { isPending: opening } = useRecentDesigns();

  const search = (value: string) => {
    setQuery(value);
    router.replace(value.trim() ? `/${qs({ q: value.trim() })}` : '/');
  };

  return (
    <>
      <Desk query={query} onQuery={search} searching={searching} />
      <div className="mx-auto max-w-400 px-4 md:px-10">
        {searching ? (
          <Results
            q={q}
            filters={filters}
            onFilters={setFilters}
            onClear={() => {
              setFilters(EMPTY_FILTERS);
              search('');
            }}
          />
        ) : (
          <>
            <RecentDesigns />
            {!opening && (
              <>
                <StartFromTemplate />
                <Section id="sizes" title="ทุกขนาด" note="กดบรรทัดไหน ได้แผ่นเปล่าขนาดนั้น">
                  <SizeIndex />
                </Section>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Section({ id, title, note, action, children }: { id?: string; title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 pt-14 md:pt-18">
      <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="text-cv-h2 font-semibold text-ink">{title}</h2>
        {note && <p className="text-cv-caption text-muted">{note}</p>}
        <span className="ml-auto">{action}</span>
      </div>
      {children}
    </section>
  );
}

const more = 'text-cv-caption font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink';

function RecentDesigns() {
  const mobile = useIsMobile();
  const [all, setAll] = useState(false);
  const [cut, setCut] = useState(false);
  const { data, isPending, error, refetch } = useRecentDesigns();

  // ยังไม่มีงาน: โต๊ะด้านบนชวนเริ่มอยู่แล้ว ไม่ต้องมีหัวข้อว่างซ้ำ
  if (data?.items.length === 0) return null;

  return (
    <Section
      title="ทำต่อจากเดิม"
      action={
        <Link href="/projects" className={more}>
          งานทั้งหมด
        </Link>
      }
    >
      {isPending ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <>
          <SheetWall label="งานล่าสุด" rows={all ? undefined : mobile ? 3 : 2} onCut={setCut}>
            {data.items.map((design) => (
              <DesignCard key={design.id} design={design} menu={<DesignMenu design={design} />} />
            ))}
          </SheetWall>
          {cut && (
            <Button className="mt-8" onClick={() => setAll(true)}>
              แสดงเพิ่มอีก
            </Button>
          )}
        </>
      )}
    </Section>
  );
}

function StartFromTemplate() {
  const { items, isPending, error, refetch } = useAllTemplates();
  const frequent = useFrequentTypes().map((type) => type.key);
  // แบบที่ตรงกับงานที่ผู้ใช้ทำบ่อยขึ้นก่อน ที่เหลือเรียงตามเดิม
  const rank = (template: TemplateSummary) => (frequent.includes(template.designType) ? frequent.indexOf(template.designType) : frequent.length);
  const picks = items.toSorted((a, b) => rank(a) - rank(b));

  return (
    <Section
      title="เริ่มจากเทมเพลต"
      action={
        <Link href="/templates" className={more}>
          ดูทั้ง {items.length || ''} แบบ
        </Link>
      }
    >
      {isPending ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <TemplateRail templates={picks} />
      )}
      <ul aria-label="เทมเพลตตามชนิดงาน" className="mt-6 flex flex-wrap gap-2">
        {BROWSE_TILES.filter((tile) => items.some((template) => template.designType === tile.designType)).map((tile) => (
          <li key={tile.designType}>
            <Link href={`/templates?designType=${tile.designType}`} className="inline-flex min-h-tap items-center rounded-full border border-line-strong px-4 text-cv-caption text-ink hover:border-ink">
              {tile.label}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Results({ q, filters, onFilters, onClear }: { q: string; filters: SearchFilters; onFilters: (next: SearchFilters) => void; onClear: () => void }) {
  const { template: start } = useStart();
  const { designType, category, owner, editedWithin } = filters;
  const designs = useQuery({
    queryKey: ['designs', 'search', q, designType, editedWithin],
    queryFn: () => api.list<DesignSummary>(`/designs${qs({ q, designType, editedWithin, limit: 24 })}`),
    enabled: owner !== 'others',
    placeholderData: (previous) => previous,
  });
  const templates = useQuery({
    queryKey: ['templates', 'search', q, designType, category],
    queryFn: () => api.list<TemplateSummary>(`/templates${qs({ q, designType, category, limit: 24 })}`),
    enabled: owner !== 'me',
    placeholderData: (previous) => previous,
  });
  const mine = owner === 'others' ? [] : (designs.data?.items ?? []);
  const found = owner === 'me' ? [] : (templates.data?.items ?? []);
  const error = designs.error ?? templates.error;
  const waiting = (owner !== 'others' && designs.isPending) || (owner !== 'me' && templates.isPending);

  return (
    <div className="cv-fade-in pt-8">
      <FilterBar value={filters} onChange={onFilters} />
      <p role="status" className="mt-6 text-cv-caption text-muted">
        {waiting ? 'กำลังค้นหา' : `“${q}” เจองานของคุณ ${mine.length} ชิ้น เทมเพลต ${found.length} แบบ`}
      </p>
      {error ? (
        <ErrorState
          message={errorMessage(error)}
          onRetry={() => {
            void designs.refetch();
            void templates.refetch();
          }}
        />
      ) : waiting ? (
        <div className="mt-6">
          <CardGridSkeleton count={6} />
        </div>
      ) : mine.length + found.length === 0 ? (
        <EmptyState title={`ไม่เจออะไรที่ตรงกับ “${q}”`} description="ลองคำที่สั้นลง หรือเอาตัวกรองออก" action={<Button onClick={onClear}>ล้างการค้นหา</Button>} />
      ) : (
        <>
          {mine.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-5 text-cv-h3 font-semibold text-ink">งานของคุณ</h2>
              <SheetWall>
                {mine.map((design) => (
                  <DesignCard key={design.id} design={design} menu={<DesignMenu design={design} />} />
                ))}
              </SheetWall>
            </section>
          )}
          {found.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-5 text-cv-h3 font-semibold text-ink">เทมเพลต</h2>
              <SheetWall>
                {found.map((template) => (
                  <TemplateCard key={template.id} template={template} onUse={() => start(template)} />
                ))}
              </SheetWall>
            </section>
          )}
        </>
      )}
    </div>
  );
}
