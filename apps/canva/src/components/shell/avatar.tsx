import { cx } from '../base/primitives';

export const ROLE_LABEL: Record<string, string> = {
  member: 'สมาชิก',
  admin: 'ผู้ดูแลระบบ',
};

/// วงกลมตัวอักษรแรกของชื่อ (ไม่ใช้รูปโปรไฟล์ — รูปเป็นของ Core Hub ซึ่งระบบย่อยดึงไม่ได้)
export function Avatar({ email, size = 'md' }: { email: string; size?: 'sm' | 'md' | 'lg' }) {
  const initial = (email.split('@')[0] || '?').slice(0, 1).toUpperCase();

  return (
    <span
      aria-hidden
      className={cx(
        'bg-primary text-on-inverse hover:bg-primary-hover flex shrink-0 items-center justify-center rounded-full font-semibold',
        size === 'lg' ? 'size-14 text-cv-h3' : size === 'sm' ? 'size-7 text-cv-caption' : 'size-10 text-cv-body',
      )}
    >
      {initial}
    </span>
  );
}
