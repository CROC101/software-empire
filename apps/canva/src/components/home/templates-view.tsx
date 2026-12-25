import { Search } from 'lucide-react';
import { useDeferredValue, useState, type ReactNode } from 'react';
import { qs } from '@/lib/backend/api';
import { DESIGN_TYPES, TEMPLATE_CATEGORIES, categoryLabel, designTypeLabel } from '@/lib/design-types';
import { rearrange } from '@/lib/handoff';
import { useRouter, useSearchParams } from '@/lib/router';
import type { TemplateSummary } from '@/lib/types';
import { Button, CardGridSkeleton, EmptyState, ErrorState, errorMessage } from '../base/primitives';
import { TemplateCard } from '../designs/cards';
import { useStart } from '../designs/use-start';
import { SheetWall } from '../desk/sheet';
import { FilterPopover } from './search-filters';
import { useAllTemplates } from './use-templates';

/// เล่มตัวอย่าง: ยังไม่กรองก็แบ่งตามหมวด กรองแล้วแผ่นที่ตรงเลื่อนมารวมกันเป็นกำแพงเดียว · ตัวกรองทั้งหมดอยู่ใน URL
export function TemplatesView() {
  const params = useSearchParams();
  const router = useRouter();
  const { items, isPending, error, refetch } = useAllTemplates();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const q = useDeferredValue(query.trim().toLowerCase());
  const category = params.get('category') ?? '';
  const designType = params.get('designType') ?? '';
  const starred = params.get('starred') === 'true';
  const filtered = Boolean(q || category || designType || starred);

  const go = (next: { q?: string; category?: string; designType?: string; starred?: boolean }) =>
    router.replace(`/templates${qs({ q: query.trim(), category, designType, starred: starred || undefined, ...next })}`);
  const view = (next: { category?: string; starred?: boolean }) => rearrange(() => go({ category: '', starred: undefined, ...next }));
  const clear = () =>
    rearrange(() => {
      setQuery('');
      router.replace('/templates');
    });

  const found = items.filter(
    (template) =>
      (!category || template.category === category) &&
      (!designType || template.designType === designType) &&
      (!starred || template.isStarred) &&
      [template.title, designTypeLabel(template.designType), categoryLabel(template.category)].some((text) => text.toLowerCase().includes(q)),
  );
  const types = DESIGN_TYPES.filter((type) => items.some((template) => template.designType === type.key));
  const groups = filtered ? [] : TEMPLATE_CATEGORIES.map((group) => ({ ...group, items: items.filter((template) => template.category === group.key) })).filter((group) => group.items.length > 0);

  return (
    <div className="mx-auto max-w-400 px-4 md:px-10">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pt-8 md:pt-12">
        <div>
          <h1 className="text-cv-h1 leading-tight font-semibold text-ink md:text-cv-display">เทมเพลต</h1>
          <p className="mt-2 text-cv-body text-body">หยิบแบบที่ใกล้เคียงไปแก้ต่อ เปลี่ยนตัวหนังสือ รูป และสีได้ทุกชิ้น</p>
        </div>
        <form role="search" onSubmit={(event) => event.preventDefault()} className="relative w-full md:w-88">
          <label htmlFor="template-search" className="sr-only">
            ค้นหาเทมเพลต
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            id="template-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              go({ q: event.target.value.trim() });
            }}
            placeholder="เช่น เกียรติบัตร เมนู สไลด์"
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-10.5 text-cv-body text-ink outline-offset-2 placeholder:text-muted"
          />
        </form>
      </header>

      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line pb-3">
        <div role="group" aria-label="หมวดเทมเพลต" className="cv-scroll-x relative -mx-4 flex min-w-0 gap-1 overflow-x-auto px-4 py-1 md:mx-0 md:-ml-3 md:flex-wrap md:px-0">
          <View active={!category && !starred} onPick={() => view({})}>
            ทั้งหมด
          </View>
          {TEMPLATE_CATEGORIES.map((item) => (
            <View key={item.key} active={category === item.key} onPick={() => view({ category: item.key })}>
              {item.label}
            </View>
          ))}
          <View active={starred} onPick={() => view({ starred: true })}>
            ติดดาว
          </View>
        </div>
        <div className="flex items-center gap-4 md:ml-auto">
          <span role="status" className="text-cv-caption text-muted tabular-nums">
            {isPending ? '' : `${found.length} แบบ`}
          </span>
          <FilterPopover
            label="ชนิดงาน"
            current={designType}
            options={[{ value: '', label: 'ทุกชนิด' }, ...types.map((type) => ({ value: type.key, label: type.label }))]}
            onPick={(next) => rearrange(() => go({ designType: next }))}
          />
        </div>
      </div>

      <div className="pt-8">
        {isPending ? (
          <CardGridSkeleton count={12} />
        ) : error ? (
          <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
        ) : found.length === 0 ? (
          <EmptyState
            title={starred && !q ? 'ยังไม่ได้ติดดาวแบบไหนไว้' : 'ไม่เจอเทมเพลตที่ตรงกัน'}
            description={starred && !q ? 'กดดาวที่มุมแผ่น แล้วแบบนั้นจะมาอยู่ตรงนี้' : 'ลองคำที่สั้นลง หรือดูทั้งหมดก่อน'}
            action={<Button onClick={clear}>ดูทั้งหมด</Button>}
          />
        ) : filtered ? (
          <Wall items={found} />
        ) : (
          <div className="flex flex-col gap-14">
            {groups.map((group) => (
              <section key={group.key} className="gap-x-10 xl:grid xl:grid-cols-[11rem_minmax(0,1fr)]">
                <h2 className="mb-5 self-start text-cv-h3 leading-snug font-semibold text-ink xl:sticky xl:top-24">
                  {group.label}
                  <span className="ml-2 text-cv-caption font-normal text-muted tabular-nums xl:mt-1 xl:ml-0 xl:block">{group.items.length} แบบ</span>
                </h2>
                <Wall items={group.items} label={group.label} />
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function View({ active, onPick, children }: { active: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onPick} className="cv-nav-item shrink-0 max-md:h-11">
      {children}
      <span aria-hidden className="cv-crop" />
    </button>
  );
}

function Wall({ items, label }: { items: TemplateSummary[]; label?: string }) {
  const { template: start } = useStart();

  return (
    <SheetWall label={label ?? 'เทมเพลต'}>
      {items.map((template) => (
        <TemplateCard key={template.id} template={template} onUse={() => start(template)} />
      ))}
    </SheetWall>
  );
}
