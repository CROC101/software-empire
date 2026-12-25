import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/backend/api';
import type { TemplateSummary } from '@/lib/types';

/// เทมเพลตทั้งหมดในคำขอเดียว ใช้ร่วมกันทั้งหน้าหลักและหน้าเทมเพลต
/// shortcut: ดึงครั้งเดียว 100 แบบแล้วกรองในเครื่อง เกินร้อยแบบเมื่อไรให้กลับไปกรองที่ /templates พร้อมแบ่งหน้า
export function useAllTemplates() {
  const query = useQuery({ queryKey: ['templates', 'all'], queryFn: () => api.list<TemplateSummary>('/templates?limit=100') });

  return { ...query, items: query.data?.items ?? [] };
}
