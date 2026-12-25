import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/backend/api';
import { DESIGN_GROUPS, DESIGN_TYPES, designType, type DesignType } from '@/lib/design-types';
import type { DesignTypeUsage } from '@/lib/types';
import { useIsMobile } from '@/lib/use-media';
import { Button } from '../base/primitives';
import { PickButton } from '../designs/cards';
import { useStart } from '../designs/use-start';

/// ชนิดงานที่ผู้ใช้ทำบ่อย เรียงจากมากไปน้อย (นับจากงานจริงของบัญชีนี้)
export function useFrequentTypes(): DesignType[] {
  const { data } = useQuery({ queryKey: ['design-type-usages'], queryFn: () => api.list<DesignTypeUsage>('/design-type-usages?limit=12') });

  return (data?.items ?? []).map((usage) => designType(usage.designType)).filter((type) => type !== undefined);
}

/// ดัชนีขนาดทั้งหมด: ตัวหนังสือกับกรอบเล็ก ๆ ตามสัดส่วนจริง กดบรรทัดไหนได้แผ่นเปล่าขนาดนั้น
export function SizeIndex() {
  const frequent = useFrequentTypes().slice(0, 5);
  const mobile = useIsMobile();
  const [all, setAll] = useState(false);
  const groups = [
    { label: 'ที่คุณทำบ่อย', types: frequent },
    ...DESIGN_GROUPS.filter((group) => group.available).map((group) => ({ label: group.label, types: DESIGN_TYPES.filter((type) => type.group === group.key) })),
  ].filter((group) => group.types.length > 0);
  // จอเล็กเริ่มจากกลุ่มเดียว รายการเต็มยาวเกินกว่าจะไถผ่าน
  const shown = mobile && !all ? groups.slice(0, 1) : groups;

  return (
    <>
      <div className="gap-x-10 sm:columns-2 lg:columns-3 xl:columns-4">
        {shown.map((group) => (
          <Group key={group.label} {...group} />
        ))}
      </div>
      {shown.length < groups.length && <Button onClick={() => setAll(true)}>ดูทั้ง {DESIGN_TYPES.length} ขนาด</Button>}
    </>
  );
}

function Group({ label, types }: { label: string; types: DesignType[] }) {
  const { blank } = useStart();

  return (
    <div className="mb-8 break-inside-avoid">
      <h3 className="mb-1 text-cv-caption font-semibold text-ink">{label}</h3>
      <ul>
        {types.map((type) => (
          <li key={type.key} className="border-t border-line">
            <PickButton sheet={{ src: null, width: type.width, height: type.height }} onPick={() => blank(type)} className="cv-size-row flex min-h-10 w-full items-center gap-3 text-cv-caption text-body">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
                <span className="cv-glyph" style={{ aspectRatio: `${type.width} / ${type.height}`, [type.width > type.height ? 'width' : 'height']: '100%' }} />
              </span>
              <span className="min-w-0 flex-1 truncate">{type.label}</span>
              <span className="text-cv-micro text-muted tabular-nums">
                {type.width} × {type.height}
              </span>
            </PickButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
