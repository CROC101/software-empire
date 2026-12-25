import { contacts } from '@empire/core/subsystems';
import { currentChoice, setThemeChoice, subscribeTheme } from '@empire/core/theme';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleHelp, LogOut, Mail, Monitor, Moon, Sun, SunMoon } from 'lucide-react';
import { useSyncExternalStore, type CSSProperties } from 'react';
import { api } from '@/lib/backend/api';
import { useMe, useSignOut } from '@/lib/backend/session';
import { env } from '@/lib/env';
import { formatBytes } from '@/lib/format';
import type { Preference, Quota } from '@/lib/types';
import { FloatingPanel, useAnchoredMenu } from '../base/floating';
import { cx, Toggle } from '../base/primitives';
import { Avatar } from './avatar';
import { OPEN_HELP_EVENT } from './help-assistant';

/// ช่องทางที่ผมอ่านเองทุกข้อความ (ที่อยู่มาจากรายการกลางของ hub)
export const FEEDBACK_HREF = `${contacts.find((c) => c.href.startsWith('mailto:'))?.href ?? ''}?subject=Empire%20Canvas`;

const THEMES = [
  { key: 'sun', label: 'ตามเวลา', icon: SunMoon },
  { key: 'light', label: 'สว่าง', icon: Sun },
  { key: 'dark', label: 'มืด', icon: Moon },
  { key: 'system', label: 'ตามเครื่อง', icon: Monitor },
] as const;

const READING = [
  { key: 'largeText', label: 'ตัวหนังสือใหญ่' },
  { key: 'highContrast', label: 'คอนทราสต์สูง' },
  { key: 'reduceMotion', label: 'ลดการเคลื่อนไหว' },
] as const;

const row = 'flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-cv-caption text-ink hover:bg-surface-muted';

export function AccountMenu() {
  const me = useMe();
  const { open, setOpen, anchorRef, menuRef } = useAnchoredMenu('end');

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-label="บัญชีและการแสดงผล"
        title="บัญชีและการแสดงผล"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="hidden size-9 items-center justify-center rounded-full md:inline-flex"
      >
        <Avatar email={me.email} size="sm" />
      </button>
      <FloatingPanel open={open} menuRef={menuRef} label="บัญชีและการแสดงผล" role="dialog" className="w-76 rounded-xl border border-line bg-surface p-3 shadow-cv-lg">
        <AccountPanel onDone={() => setOpen(false)} />
      </FloatingPanel>
    </>
  );
}

/// บัญชี ธีม การอ่าน และทางออก: ชุดเดียวกันทั้งเมนูบนคอมและแผ่น "เพิ่มเติม" บนมือถือ
export function AccountPanel({ onDone }: { onDone: () => void }) {
  const me = useMe();
  const signOut = useSignOut();

  return (
    <div className="divide-y divide-line">
      <div className="flex items-center gap-3 px-2 pb-3">
        <Avatar email={me.email} />
        <p className="min-w-0 text-cv-caption">
          <span className="block truncate font-medium text-ink">{me.email}</span>
          <span className="block text-muted">บัญชีเดียวกับทุกแอปใน hub</span>
        </p>
      </div>
      <ThemeChoices />
      <ReadingChoices />
      <Storage />
      <div className="pt-2">
        <button
          type="button"
          className={row}
          onClick={() => {
            onDone();
            window.dispatchEvent(new Event(OPEN_HELP_EVENT));
          }}
        >
          <CircleHelp aria-hidden className="size-4.5" strokeWidth={1.5} />
          วิธีใช้
        </button>
        <a href={FEEDBACK_HREF} onClick={onDone} className={row}>
          <Mail aria-hidden className="size-4.5" strokeWidth={1.5} />
          ส่งข้อเสนอแนะทางอีเมล
        </a>
        <button type="button" className={row} onClick={() => void signOut()}>
          <LogOut aria-hidden className="size-4.5" strokeWidth={1.5} />
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}

function ThemeChoices() {
  // cookie กลางของ hub คือความจริงเดียว เปลี่ยนจากแอปอื่นหรือจากปุ่มของ hub แล้วตรงนี้ก็เปลี่ยนตาม
  const current = useSyncExternalStore(subscribeTheme, currentChoice);

  return (
    <fieldset className="px-2 py-3">
      <legend className="float-left mb-2 text-cv-caption text-muted">ธีม</legend>
      <div className="clear-both grid grid-cols-2 rounded-lg bg-surface-muted p-0.5">
        {THEMES.map(({ key, label, icon: Icon }) => (
          <label
            key={key}
            className={cx(
              'flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md text-cv-micro has-focus-visible:outline-2 has-focus-visible:outline-focus',
              current === key ? 'bg-surface font-medium text-ink shadow-cv-sm' : 'text-muted hover:text-ink',
            )}
          >
            <input type="radio" name="theme" value={key} checked={current === key} onChange={() => setThemeChoice(key, env.supabase.cookieDomain)} className="sr-only" />
            <Icon aria-hidden className="size-4" strokeWidth={1.5} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ReadingChoices() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ['preferences'], queryFn: () => api.get<Preference>('/preferences') });
  const save = useMutation({
    mutationFn: (patch: Partial<Preference>) => api.patch<Preference>('/preferences', patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['preferences'] }),
  });

  return (
    <div className="px-2 py-1.5">
      {READING.map(({ key, label }) => (
        <Toggle key={key} label={label} checked={data?.[key] ?? false} onChange={(on) => save.mutate({ [key]: on })} />
      ))}
    </div>
  );
}

function Storage() {
  const { data } = useQuery({ queryKey: ['quotas'], queryFn: () => api.get<Quota>('/quotas') });

  if (!data) return null;

  return (
    <p className="px-2 py-3 text-cv-caption text-muted">
      <span className="flex justify-between">
        พื้นที่เก็บรูป
        <span className="tabular-nums">
          {formatBytes(data.usedBytes)} จาก {formatBytes(data.quotaBytes)}
        </span>
      </span>
      <span aria-hidden className="cv-gauge" style={{ '--value': Math.min(1, data.usedBytes / data.quotaBytes) } as CSSProperties} />
    </p>
  );
}
