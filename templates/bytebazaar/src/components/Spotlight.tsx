import Image from 'next/image'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import type { GameId, Lang } from '@/data/catalog'
import { copy } from '@/data/text'
import { base } from '@/lib/shop'
import { BloxType } from './Brand'

const features = [
  {
    game: 'roblox',
    series: 'Blox Fruits',
    art: '/art/hero.webp',
    label: 'ROBLOX',
    title: 'Blox Fruits',
    th: 'ไอดีเลเวลสูง ครบทั้งผลถาวร ดาบแรร์ และเผ่า V4',
    en: 'Permanent fruits, rare blades and V4 races.',
  },
  {
    game: 'valorant',
    series: '',
    art: '/art/valorant-2.webp',
    label: 'RIOT GAMES',
    title: 'VALORANT',
    th: 'เลือกไอดีตามแรงก์ สกินปืน และมีดที่คุณชอบ',
    en: 'Find your rank, favorite weapon skins and melee collection.',
  },
  {
    game: 'freefire',
    series: '',
    art: '/art/freefire-2.webp',
    label: 'GARENA',
    title: 'FREE FIRE',
    th: 'รวมไอดีปืนอีโว ชุดแฟชั่น และสกินสะสม',
    en: 'Browse Evo Guns, outfits and collectible skins.',
  },
] as const

type Props = {
  lang: Lang
  choose: (game: GameId, series: string) => void
  position: number
  setPosition: (i: number) => void
}
export function Spotlight({ lang, choose, position, setPosition }: Props) {
  const feature = features[position]
  const t = copy[lang]
  return (
    <section className={'hero ' + feature.game} aria-label={t.featured} data-enter="">
      <Image
        className="heroArt"
        key={feature.game}
        priority
        src={base + feature.art}
        alt=""
        fill
        sizes="100vw"
      />
      <div className="heroContent" key={feature.title} aria-live="polite">
        <div className="publisher">
          <span className="streak" />
          {feature.label}
        </div>
        <h1>{position === 0 ? <BloxType /> : feature.title}</h1>
        <p>{feature[lang]}</p>
        <button className="primary heroAction" onClick={() => choose(feature.game, feature.series)}>
          {t.shop} <ArrowRight size={20} strokeWidth={2.6} />
        </button>
      </div>
      <div className="switcher">
        <div className="tracks">
          {features.map((f, i) => (
            <button
              key={f.game}
              aria-label={f.title}
              aria-pressed={i === position}
              onClick={() => setPosition(i)}
            />
          ))}
        </div>
        <button
          className="step"
          aria-label={t.prev}
          onClick={() => setPosition((position + features.length - 1) % features.length)}
        >
          <ChevronLeft size={21} />
        </button>
        <button
          className="step"
          aria-label={t.next}
          onClick={() => setPosition((position + 1) % features.length)}
        >
          <ChevronRight size={21} />
        </button>
      </div>
    </section>
  )
}
