import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './app.css'
export const metadata: Metadata = {
  title: 'Backlot เทมเพลตสตูดิโอภาพ วิดีโอ และเสียง',
  description: 'เทมเพลตสตูดิโอสำหรับทำภาพ วิดีโอ เสียง และปรับสีรูป ผลลัพธ์เป็นตัวอย่าง ไม่ได้ต่อ AI จริง',
  icons: { icon: (process.env.TEMPLATE_BASE || '') + '/mark.svg' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { colorScheme: 'dark light', themeColor: '#141414', interactiveWidget: 'resizes-content' }
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}
