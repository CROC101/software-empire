import { games, products, type Product, type GameId, type Lang } from '../data/catalog.ts'

export type Category = 'all' | GameId
export type Filters = {
  game: Category
  q: string
  series: string
  order: 'featured' | 'ascending' | 'descending' | 'discount'
  low: string
  high: string
  region: string
  sale: boolean
  tag: '' | NonNullable<Product['tag']>
}
export const defaults: Filters = {
  game: 'all',
  q: '',
  series: '',
  order: 'featured',
  low: '',
  high: '',
  region: '',
  sale: false,
  tag: '',
}

export const byId = new Map(products.map((p) => [p.id, p]))
export const gameName = (id: GameId) => games.find((g) => g.id === id)!.name
export const base = process.env.TEMPLATE_BASE || ''
export const art = (p: Pick<Product, 'game' | 'art'>) => base + '/art/' + p.game + '-' + p.art + '.webp'
export const money = (price: number) => '฿' + price.toLocaleString('en-US')
export const discount = (p: Product) => (p.original ? Math.round(100 - (p.price * 100) / p.original) : 0)
export const total = (items: Product[]) => items.reduce((n, p) => n + p.price, 0)
export const fromIds = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? [])
export const flip = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id]

const aliases: Record<GameId, string> = {
  roblox: 'โรบล็อกซ์ โรบล็อก โรบัค โรบอก แมพ',
  valorant: 'วาโล วาโลแรนต์ วาโลแรนท์ วาโลแรน',
  freefire: 'ฟีฟาย ฟรีไฟร์ ฟีฟราย',
  rov: 'อาร์โอวี arena of valor',
  genshin: 'เกนชิน เก็นชิน',
  pubg: 'พับจี พับจี้',
  fortnite: 'ฟอร์ตไนต์ ฟอร์ทไนท์',
  fc: 'เอฟซี ฟีฟ่า ฟุตบอล fifa',
}
const clean = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s,•.–-]/g, '')
const index = new Map(
  products.map((p) => [
    p.id,
    clean(
      [
        p.id,
        gameName(p.game),
        aliases[p.game],
        p.series,
        p.region,
        p.tag || '',
        p.series === 'Blox Fruits' ? 'บล็อกฟรุต บล็อกฟรุตส์ บล็อกฟรุ้ต บลอกฟุต' : '',
        ...[p.title, p.details, ...p.specs].flatMap((x) => [x.en, x.th]),
      ].join(' '),
    ),
  ]),
)

export function results(f: Filters) {
  const tokens = f.q.trim().split(/\s+/).map(clean)
  const list = products.filter(
    (p) =>
      (f.game === 'all' || p.game === f.game) &&
      (!f.series || p.series === f.series) &&
      (!f.region || p.region === f.region) &&
      (!f.tag || p.tag === f.tag) &&
      (!f.sale || !!p.original) &&
      (!f.low || p.price >= Number(f.low)) &&
      (!f.high || p.price <= Number(f.high)) &&
      tokens.every((t) => index.get(p.id)!.includes(t)),
  )
  switch (f.order) {
    case 'ascending':
      return list.sort((a, b) => a.price - b.price)
    case 'descending':
      return list.sort((a, b) => b.price - a.price)
    case 'discount':
      return list.sort((a, b) => discount(b) - discount(a))
    default:
      return list
  }
}

export const key = 'bytebzr.store.v1'
export type Order = {
  id: string
  created: number
  items: { id: string; price: number }[]
}
export type Store = { lang: Lang; saved: string[]; cart: string[]; orders: Order[] }
export const initial: Store = { lang: 'th', saved: [], cart: [], orders: [] }

function validIds(list: unknown): string[] {
  return Array.isArray(list)
    ? [...new Set(list.filter((id) => typeof id === 'string' && byId.has(id)))]
    : []
}

export function restore(json: string | null): Store {
  if (!json) return initial
  try {
    const raw = JSON.parse(json)
    const orders: Order[] = Array.isArray(raw.orders)
      ? raw.orders
          .filter(
            (o: Order) =>
              typeof o?.id === 'string' &&
              !!o.id.trim() &&
              Number.isSafeInteger(o.created) &&
              o.created > 0 &&
              o.created < 8640000000000000 &&
              Array.isArray(o.items) &&
              o.items.length &&
              new Set(o.items.map((i) => i?.id)).size === o.items.length &&
              o.items.every((i) => byId.has(i?.id) && Number.isSafeInteger(i.price) && i.price > 0),
          )
          .slice(0, 50)
      : []
    return {
      lang: raw.lang === 'en' ? 'en' : 'th',
      saved: validIds(raw.saved),
      cart: validIds(raw.cart),
      orders,
    }
  } catch {
    return initial
  }
}

// Simulation only. No personal data, checkout API, access keys or account delivery.
export function complete(store: Store, created: number): Store {
  const items = fromIds(store.cart).map(({ id, price }) => ({ id, price }))
  if (!items.length) return store
  const order = { id: 'BB-' + created.toString(36).toUpperCase(), created, items }
  return { ...store, cart: [], orders: [order, ...store.orders].slice(0, 50) }
}
