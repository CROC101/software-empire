import assert from 'node:assert/strict'
import { test } from 'node:test'
import { games, products } from '../src/data/catalog.ts'
import {
  art,
  byId,
  complete,
  defaults,
  discount,
  flip,
  fromIds,
  gameName,
  initial,
  money,
  restore,
  results,
  total,
} from '../src/lib/shop.ts'

const search = (overrides = {}) => results({ ...defaults, ...overrides })
const ids = (rows) => rows.map((p) => p.id)
const roundTrip = (value) => restore(JSON.stringify(value))
const timestamp = Date.UTC(2026, 10, 28, 12)
const kitPrice = byId.get('rbx-001').price
const akPrice = byId.get('ff-001').price

test('every game filter returns its catalog in featured order with resolvable IDs and art paths', () => {
  assert.deepEqual(search(), products)
  assert.equal(byId.size, products.length)
  for (const { id, name } of games) {
    assert.equal(gameName(id), name)
    const matching = search({ game: id })
    assert.deepEqual(
      matching,
      products.filter((p) => p.game === id),
    )
    assert.deepEqual(fromIds(ids(matching)), matching)
    for (const p of matching) assert.equal(art(p), '/art/' + id + '-' + p.art + '.webp')
  }
})

test('search handles Thai game aliases and English names, case, punctuation and full-width input', () => {
  for (const [q, game] of [
    ['โรบล็อกซ์', 'roblox'],
    ['วาโลแรนต์', 'valorant'],
    ['ฟีฟาย', 'freefire'],
    ['Arena of Valor', 'rov'],
    ['เก็นชิน', 'genshin'],
    ['พับจี', 'pubg'],
    ['ＦＯＲＴＮＩＴＥ', 'fortnite'],
    ['ฟีฟ่า', 'fc'],
  ]) {
    assert.deepEqual(ids(search({ q })), ids(search({ game })), q)
  }
  assert.deepEqual(ids(search({ q: '  RBX–001 ' })), ['rbx-001'])
  assert.deepEqual(ids(search({ q: '  ' })), ids(products))
})

test('Thai Blox Fruits aliases search only that series, not the entire Roblox catalog', () => {
  const series = products.filter((p) => p.series === 'Blox Fruits')
  assert.ok(series.length > 0 && series.length < search({ game: 'roblox' }).length)
  for (const q of ['Blox Fruits', 'บล็อกฟรุต', 'บล็อกฟรุตส์', 'บล็อกฟรุ้ต', 'บลอกฟุต']) {
    assert.deepEqual(ids(search({ q })), ids(series), q)
  }
})

test('all query words must match the same item, including translated details and specs', () => {
  assert.deepEqual(ids(search({ q: ' กระต่าย  2,600\tKiTsUnE ' })), ['rbx-001'])
  assert.deepEqual(ids(search({ q: 'อีโว มังกรฟ้า' })), ['ff-001'])
  assert.deepEqual(ids(search({ q: 'วาโล Reaver VANDAL' })), ['val-001'])
  assert.deepEqual(search({ q: 'Reaver Kitsune' }), [])
  assert.deepEqual(search({ q: 'Kitsune', game: 'fc' }), [])
})

test('combined filters use inclusive THB bounds, badge, region, series, game and sale price', () => {
  const filters = {
    game: 'roblox',
    series: 'Blox Fruits',
    region: 'Global',
    tag: 'hot',
    sale: true,
    low: String(kitPrice),
    high: String(kitPrice),
    q: 'Kitsune',
  }
  assert.deepEqual(ids(search(filters)), ['rbx-001'])
  for (const change of [
    { game: 'rov' },
    { series: 'Fisch' },
    { region: 'TH' },
    { tag: 'new' },
    { low: String(kitPrice + 1) },
    { high: String(kitPrice - 1) },
  ])
    assert.deepEqual(search({ ...filters, ...change }), [])
  assert.deepEqual(ids(search({ sale: true })), ids(products.filter((p) => p.original > p.price)))
  assert.deepEqual(ids(search({ high: '500' })), ids(products.filter((p) => p.price <= 500)))
  assert.deepEqual(ids(search({ low: '900' })), ids(products.filter((p) => p.price >= 900)))
})

test('price and discount sorting preserve the featured order and never reorder the source catalog', () => {
  const featured = ids(products)
  assert.equal(discount({ price: 890, original: 1190 }), 25)
  assert.equal(discount({ price: 890 }), 0)
  for (const [order, score] of [
    ['ascending', (p) => p.price],
    ['descending', (p) => -p.price],
    ['discount', (p) => -discount(p)],
  ]) {
    const sorted = search({ order })
    assert.deepEqual(new Set(ids(sorted)), new Set(featured))
    assert.ok(
      sorted.every((p, i) => !i || score(sorted[i - 1]) <= score(p)),
      order,
    )
    assert.deepEqual(ids(search()), featured)
  }
})

test('saved and cart toggles are immutable and totals use current prices, ignoring unknown IDs', () => {
  const saved = ['ff-001']
  const cart = flip(saved, 'rbx-001')
  assert.deepEqual(saved, ['ff-001'])
  assert.deepEqual(cart, ['ff-001', 'rbx-001'])
  assert.deepEqual(flip(cart, 'ff-001'), ['rbx-001'])
  assert.deepEqual(cart, ['ff-001', 'rbx-001'])
  const items = fromIds([...cart, 'not-in-catalog'])
  assert.deepEqual(ids(items), cart)
  assert.equal(total(items), akPrice + kitPrice)
  assert.equal(money(1580), '฿1,580')
  assert.equal(total([]), 0)
})

test('checkout snapshots IDs and prices, clears only the cart, and does nothing for an empty cart', () => {
  const store = { ...initial, lang: 'en', cart: ['ff-001', 'rbx-001'], saved: ['rbx-001'] }
  const next = complete(store, timestamp)
  assert.deepEqual(store.cart, ['ff-001', 'rbx-001'])
  assert.deepEqual(store.orders, [])
  assert.deepEqual(next.cart, [])
  assert.deepEqual(next.saved, store.saved)
  assert.equal(next.lang, 'en')
  assert.equal(next.orders.length, 1)
  const order = next.orders[0]
  assert.ok(order.id)
  assert.equal(order.created, timestamp)
  assert.deepEqual(order.items, [
    { id: 'ff-001', price: akPrice },
    { id: 'rbx-001', price: kitPrice },
  ])
  assert.deepEqual(roundTrip(next), next)
  assert.deepEqual(complete(next, timestamp + 1), next)
  const stale = { ...store, cart: ['removed-product'] }
  assert.deepEqual(complete(stale, timestamp), stale)
})

test('restore falls back safely on malformed JSON and removes invalid or repeated cart and saved IDs', () => {
  for (const raw of [null, '', '{broken', 'null', 'false', '[]', '{}']) {
    assert.deepEqual(restore(raw), initial)
  }
  assert.deepEqual(
    roundTrip({
      lang: 'unknown',
      saved: [1, 'ff-001', null, 'bad-id', 'ff-001', 'val-001'],
      cart: ['rbx-001', 'rbx-001', {}, false, 'missing'],
      orders: 'wrong',
    }),
    { lang: 'th', saved: ['ff-001', 'val-001'], cart: ['rbx-001'], orders: [] },
  )
  assert.deepEqual(roundTrip({ lang: 'en', saved: {}, cart: 'ff-001' }), { ...initial, lang: 'en' })
})

test('restore keeps the original price snapshot and drops entire malformed orders independently', () => {
  const order = complete({ ...initial, cart: ['rbx-001'] }, timestamp).orders[0]
  const historical = { ...order, items: [{ id: 'rbx-001', price: kitPrice + 100 }] }
  const invalid = [
    null,
    'bad-order',
    {},
    { ...order, id: 1 },
    { ...order, items: [] },
    ...[0, -1, 10.5, 'date', Number.MAX_SAFE_INTEGER].map((created) => ({ ...order, created })),
    ...[
      null,
      { id: 'gone', price: 1 },
      ...[0, -1, 1.2, '600'].map((price) => ({ id: 'rbx-001', price })),
    ].map((item) => ({ ...order, items: [...order.items, item] })),
  ]
  const state = roundTrip({ lang: 'en', orders: [...invalid, historical] })
  assert.equal(state.lang, 'en')
  assert.deepEqual(state.orders, [historical])
  assert.equal(byId.get('rbx-001').price, kitPrice)
})

test('restore rejects blank order IDs and duplicate product IDs, even with different prices', () => {
  const order = complete({ ...initial, cart: ['ff-001', 'rbx-001'] }, timestamp).orders[0]
  const repeated = { ...order.items[0], price: akPrice + 50 }
  const orders = [
    { ...order, id: '' },
    { ...order, id: '  \n' },
    { ...order, id: 'dup', items: [...order.items, repeated] },
    order,
  ]
  assert.deepEqual(roundTrip({ orders }).orders, [order])
})

test('completion and restore keep only the latest 50 snapshots, newest first', () => {
  let store = initial
  const history = []
  for (let i = 0; i < 53; i++) {
    store = complete({ ...store, cart: ['ff-001'] }, timestamp + i)
    assert.equal(store.orders[0].created, timestamp + i)
    history.unshift(store.orders[0])
  }
  assert.equal(new Set(ids(history)).size, history.length)
  assert.deepEqual(store.orders, history.slice(0, 50))
  assert.deepEqual(roundTrip({ ...store, orders: history }).orders, history.slice(0, 50))
})
