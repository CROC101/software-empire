
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/backend/api';
import { SessionProvider } from '@/lib/backend/session';
import type { Preference } from '@/lib/types';
import { AskHost } from './ask';
import { ToastProvider } from './primitives';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // 401 ถูกจัดการที่ SessionProvider (พาไป /auth/login) — ไม่ต้องลองซ้ำ
          queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <SessionProvider>
          <AccessibilityPreferences />
          {children}
        </SessionProvider>
        <AskHost />
      </ToastProvider>
    </QueryClientProvider>
  );
}

/// ใช้การตั้งค่า "การเข้าถึง" ของผู้ใช้กับทั้งหน้า (ข้อความใหญ่ · คอนทราสต์สูง · ลดการเคลื่อนไหว)
/// ธีมไม่อยู่ในนี้: cookie กลาง em-theme ของ hub เป็นเจ้าของ (@empire/core/theme)
function AccessibilityPreferences() {
  const { data } = useQuery({
    queryKey: ['preferences'],
    queryFn: () => api.get<Preference>('/preferences'),
  });

  useEffect(() => {
    if (!data) return;

    const root = document.documentElement;

    root.dataset.contrast = data.highContrast ? 'high' : 'normal';
    root.dataset.text = data.largeText ? 'large' : 'normal';
    root.dataset.motion = data.reduceMotion ? 'reduce' : 'normal';
  }, [data]);

  return null;
}
