import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './app.css'
import './pages.css'
import './composer.css'
import './mobile.css'
export const metadata: Metadata = {
  title: 'Pond Chat เทมเพลตหน้าแชต',
  description: 'เทมเพลตแชตจำลองสำหรับทดลองใช้งานบนอุปกรณ์ของคุณ',
  icons: { icon: (process.env.TEMPLATE_BASE || '') + '/mark.svg' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = {
  colorScheme: 'dark light',
  themeColor: '#000000',
  interactiveWidget: 'resizes-content',
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}
