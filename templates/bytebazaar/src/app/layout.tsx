import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { base } from '@/lib/shop'
import './globals.css'
import './mobile.css'

const title = 'BYTEBZR ร้านไอดีเกม | Game Accounts'
const description = 'สำรวจไอดีเกม Roblox, VALORANT, RoV และอีกหลายเกมในร้านค้าจำลองภาษาไทยและอังกฤษ'
export const metadata: Metadata = {
  title,
  description,
  icons: { icon: base + '/mark.svg' },
  robots: { index: false, follow: false },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3241'),
  openGraph: { title, description, images: [{ url: base + '/art/hero.webp', alt: 'BYTEBZR' }] },
  other: { 'page-type': 'software', 'site-kind': 'gaming' },
}
export const viewport: Viewport = { themeColor: '#0b0e14', colorScheme: 'dark' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" data-type="software" data-radius="soft" data-buttons="solid">
      <body>{children}</body>
    </html>
  )
}
