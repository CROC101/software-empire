import type { DesignType } from '@/lib/design-types';
import { useCreateDesign, type NewDesignInput } from '@/lib/create-design';
import type { TemplateSummary } from '@/lib/types';
import { errorMessage, useToast } from '../base/primitives';

/// เริ่มงานใหม่จากแผ่นที่หยิบ: แผ่นเปล่าตามขนาด หรือเทมเพลต
export function useStart() {
  const create = useCreateDesign();
  const toast = useToast();
  const start = (input: NewDesignInput) => create.mutate(input, { onError: (error) => toast(errorMessage(error), 'error') });

  return {
    blank: (type: DesignType) => start({ title: 'ดีไซน์ที่ไม่มีชื่อ', designType: type.key, width: type.width, height: type.height }),
    template: (template: TemplateSummary) => start({ title: template.title, templateId: template.id }),
  };
}
