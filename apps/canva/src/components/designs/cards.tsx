import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { api } from '@/lib/backend/api';
import { CREATE_DESIGN } from '@/lib/create-design';
import { designType as findDesignType, designTypeLabel, type DesignType } from '@/lib/design-types';
import { relativeTime } from '@/lib/format';
import { loadEditor, pickUp, type HeldSheet } from '@/lib/handoff';
import type { DesignSummary, TemplateSummary } from '@/lib/types';
import { cx, errorMessage, useToast } from '../base/primitives';
import { Sheet, SheetLink, WallItem } from '../desk/sheet';
import { TypeArt } from './type-art';

const typeOf = (key: string, width: number, height: number) => ({ key, group: findDesignType(key)?.group ?? ('document' as const), width, height });

/// ภาพย่อในช่องคงที่ (แถวรายการ แผงข้าง ถังขยะ): แผ่นงานตามสัดส่วนจริงวางกลางช่อง
export function Thumbnail({ src, width, height, designType, alt }: HeldSheet & { designType: string; alt: string }) {
  return (
    <span className="flex aspect-4/3 w-full items-center justify-center rounded-lg bg-surface-muted p-[8%]">
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className="cv-paper block"
        // ช่อง 4:3 หักขอบแล้ว: แผ่นกว้างกว่านี้เต็มความกว้าง แผ่นสูงกว่านี้เต็มความสูง
        style={{ aspectRatio: `${width} / ${height}`, ...(width / height > 4 / 3 ? { width: '100%' } : { height: '100%' }) }}
      >
        {src ? <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full rounded-[inherit] object-cover" /> : <TypeArt type={typeOf(designType, width, height)} className="absolute inset-0 size-full" />}
      </span>
    </span>
  );
}

function Caption({ title, children, room }: { title: string; children: ReactNode; room?: boolean }) {
  return (
    <span className={cx('mt-3 block min-w-0', room && 'pointer-coarse:min-h-11 pointer-coarse:pr-9')}>
      <span className="line-clamp-2 text-cv-caption leading-snug font-medium text-ink [overflow-wrap:anywhere]">{title}</span>
      <span className="mt-0.5 block text-cv-micro text-muted">{children}</span>
    </span>
  );
}

/// ปุ่มประจำแผ่น: เมาส์ชี้แล้วขึ้นที่มุมแผ่น จอสัมผัสอยู่ข้างชื่องานตลอด ไม่บังภาพ
const CORNER = 'absolute z-10 pointer-fine:top-1.5 pointer-fine:left-1.5 pointer-coarse:-right-2 pointer-coarse:bottom-0';
const ON_POINT = 'transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100';

/// งานหนึ่งชิ้นบนกำแพงแผ่นงาน (เป็น <li> ใช้ใน SheetWall หรือ Carousel)
export function DesignCard({ design, menu }: { design: DesignSummary; menu?: ReactNode }) {
  const sheet = { src: design.thumbnail, width: design.width, height: design.height };

  return (
    <WallItem id={design.id} width={design.width} height={design.height}>
      <SheetLink href={`/design/${design.id}`} sheet={sheet} className="block">
        <Sheet {...sheet}>
          <TypeArt type={typeOf(design.designType, design.width, design.height)} className="absolute inset-0 size-full" />
        </Sheet>
        <Caption title={design.title} room={!!menu}>
          {designTypeLabel(design.designType)} <span className="whitespace-nowrap">· {relativeTime(design.updatedAt)}</span>
        </Caption>
      </SheetLink>
      {menu && <span className={cx(CORNER, 'has-aria-expanded:opacity-100', ON_POINT)}>{menu}</span>}
    </WallItem>
  );
}

/// แผ่นที่กดแล้วสร้างงานใหม่ ค้างอยู่ในมือจนตัวแก้ไขเปิด
export function PickButton({ sheet, onPick, disabled, className, children, label }: { sheet: HeldSheet; onPick: () => void; disabled?: boolean; className?: string; children: ReactNode; label?: string }) {
  const [picked, setPicked] = useState(false);
  const creating = useIsMutating({ mutationKey: CREATE_DESIGN }) > 0;

  const pick = (event: MouseEvent<HTMLButtonElement>) => {
    pickUp(event.currentTarget, sheet);
    setPicked(true);
    onPick();
  };

  return (
    <button
      type="button"
      aria-label={label}
      aria-busy={picked && creating}
      data-held={picked && creating}
      disabled={disabled || creating}
      onClick={pick}
      onPointerEnter={() => void loadEditor()}
      className={cx('cv-pick text-left', className)}
    >
      {children}
    </button>
  );
}

/// ประเภทงาน: แผ่นเปล่าที่มีผังร่างด้วยดินสอ
export function TypeTile({ type, onClick, disabled }: { type: DesignType; onClick: () => void; disabled?: boolean }) {
  return (
    <WallItem width={type.width} height={type.height}>
      <PickButton sheet={{ src: null, width: type.width, height: type.height }} onPick={onClick} disabled={disabled} className="block w-full">
        <Sheet src={null} width={type.width} height={type.height}>
          <TypeArt type={type} className="absolute inset-0 size-full" />
        </Sheet>
        <Caption title={type.label}>
          <span className="tabular-nums">
            {type.width} × {type.height}
          </span>
        </Caption>
      </PickButton>
    </WallItem>
  );
}

/// เทมเพลตหนึ่งแบบ กดแล้วได้งานใหม่จากแบบนั้น
export function TemplateCard({ template, onUse, footer, eager }: { template: TemplateSummary; onUse: () => void; footer?: ReactNode; eager?: boolean }) {
  const sheet = { src: template.thumbnail, width: template.width, height: template.height };
  const pages = template.pageCount ?? 1;

  return (
    <WallItem id={template.id} width={template.width} height={template.height}>
      <PickButton sheet={sheet} onPick={onUse} className="block w-full">
        <Sheet {...sheet} eager={eager}>
          <TypeArt type={typeOf(template.designType, template.width, template.height)} className="absolute inset-0 size-full" />
        </Sheet>
        <Caption title={template.title} room>
          {designTypeLabel(template.designType)}
          {pages > 1 && ` · ${pages} หน้า`}
        </Caption>
      </PickButton>
      <StarButton template={template} />
      {footer}
    </WallItem>
  );
}

/// ปุ่มดาวที่มุมแผ่น: ติดดาวแล้วเห็นตลอด ยังไม่ติดเห็นตอนชี้หรือไล่ด้วยแป้นพิมพ์
function StarButton({ template }: { template: TemplateSummary }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [starred, setStarred] = useState(template.isStarred);
  const [synced, setSynced] = useState(template.isStarred);

  if (synced !== template.isStarred) {
    setSynced(template.isStarred);
    setStarred(template.isStarred);
  }

  const toggle = useMutation({
    mutationFn: (next: boolean) => (next ? api.post('/template-favorites', { templateId: template.id }) : api.del(`/template-favorites/${template.id}`)),
    onMutate: (next) => setStarred(next),
    onSuccess: (_data, next) => {
      void queryClient.invalidateQueries({ queryKey: ['templates'] });
      toast(next ? 'ติดดาวแล้ว ดูได้ที่แท็บติดดาวในหน้าเทมเพลต' : 'เลิกติดดาวแล้ว');
    },
    onError: (error) => {
      setStarred(template.isStarred);
      toast(errorMessage(error), 'error');
    },
  });

  return (
    <button
      type="button"
      aria-pressed={starred}
      aria-label={starred ? `เลิกติดดาว ${template.title}` : `ติดดาว ${template.title}`}
      title={starred ? 'เลิกติดดาว' : 'ติดดาว'}
      onClick={() => toggle.mutate(!starred)}
      className={cx(
        CORNER,
        'inline-flex size-9 items-center justify-center rounded-md pointer-coarse:text-muted pointer-fine:bg-paper pointer-fine:text-paper-ink pointer-fine:shadow-cv-md pointer-fine:hover:bg-(--em-ink-100)',
        !starred && ON_POINT,
      )}
    >
      <Star aria-hidden className={cx('size-4', starred && 'fill-current')} />
    </button>
  );
}
