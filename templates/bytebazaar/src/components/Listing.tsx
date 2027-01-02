import Image from 'next/image'
import { Check, Heart, ShoppingCart, Flame, Gem, Sparkles } from 'lucide-react'
import type { Product, Lang } from '@/data/catalog'
import { copy } from '@/data/text'
import { art, money, gameName } from '@/lib/shop'

export function Price({ item: p }: { item: Product }) {
  return (
    <div className="price">
      <strong>{money(p.price)}</strong>
      {p.original && <del>{money(p.original)}</del>}
    </div>
  )
}

export function Badge({ tag }: { tag: Product['tag'] }) {
  if (!tag) return null
  const Icon = { hot: Flame, rare: Gem, new: Sparkles }[tag]
  return (
    <span className={'badge ' + tag}>
      <Icon size={13} strokeWidth={2.25} fill={tag === 'hot' ? 'currentColor' : 'none'} />
      {tag.toUpperCase()}
    </span>
  )
}

type Props = {
  item: Product
  lang: Lang
  saved: boolean
  inCart: boolean
  view: () => void
  favorite: () => void
  add: () => void
  priority: boolean
}

export function Listing({ item: p, lang, saved, inCart, view, favorite, add, priority }: Props) {
  const t = copy[lang]
  return (
    <article className="listing" data-sku={p.id}>
      <div className="cover">
        <Image width={828} height={462} priority={priority} src={art(p)} alt="" />
        <Badge tag={p.tag} />
        <button
          className="heart"
          aria-label={saved ? t.unsave : t.save}
          aria-pressed={saved}
          onClick={favorite}
        >
          <Heart size={18} strokeWidth={2} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="listingCopy">
        <div className="meta">
          <span>{gameName(p.game)}</span>
          <i />
          {p.region}
        </div>
        <h3>
          <button onClick={view} className="titleButton">
            {p.title[lang]}
          </button>
        </h3>
        <div className="specs">
          {p.specs.slice(0, 3).map((s) => (
            <span key={s.th}>{s[lang]}</span>
          ))}
        </div>
        <div className="priceRow">
          <Price item={p} />
          <button
            className={'add' + (inCart ? ' added' : '')}
            aria-label={inCart ? t.viewCart : t.add}
            onClick={add}
          >
            {inCart ? <Check size={20} /> : <ShoppingCart size={19} />}
          </button>
        </div>
      </div>
    </article>
  )
}
