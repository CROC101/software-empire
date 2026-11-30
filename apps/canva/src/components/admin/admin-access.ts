import type { CoreRole } from '@/lib/backend/session';

/// ผู้เปิดแผงผู้ดูแลได้: ผู้ดูแลระบบเท่านั้น
export const isAdminRole = (role: CoreRole) => role === 'admin';
