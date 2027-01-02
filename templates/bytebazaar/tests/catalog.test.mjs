import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync } from 'node:fs'
import { games, products } from '../src/data/catalog.ts'

test('each game has stock with all its artwork variants and filterable series', () => {
  const ids = new Set(games.map((game) => game.id))
  assert.equal(ids.size, games.length)
  for (const game of games) {
    const rows = products.filter((product) => product.game === game.id)
    const variants = game.id === 'roblox' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [1, 2]
    assert.deepEqual(new Set(rows.map((product) => product.art)), new Set(variants), game.name)
  }
  for (const product of products) {
    assert.ok(ids.has(product.game), product.id)
    assert.ok(
      existsSync(
        new URL('../public/art/' + product.game + '-' + product.art + '.webp', import.meta.url),
      ),
      product.id,
    )
    assert.ok(product.series.trim() && product.region.trim(), product.id)
  }
  assert.ok(products.filter((p) => p.game === 'roblox' && p.series === 'Blox Fruits').length >= 10)
})

test('each item has a stable unique ID, valid THB amounts and a known badge', () => {
  assert.equal(new Set(products.map((p) => p.id)).size, products.length)
  for (const product of products) {
    const { id, price, original, tag } = product
    assert.match(id, /^[a-z0-9-]+$/)
    assert.ok(Number.isSafeInteger(price) && price > 0, id)
    if (original !== undefined) assert.ok(Number.isSafeInteger(original) && original > price, id)
    if (tag !== undefined) assert.ok(['hot', 'new', 'rare'].includes(tag), id)
  }
})

test('catalog has distinct titles and complete card and detail content in Thai and English', () => {
  for (const lang of ['th', 'en']) {
    assert.equal(new Set(products.map((p) => p.title[lang])).size, products.length)
    for (const product of products) {
      assert.ok(product.specs.length >= 3, product.id)
      for (const text of [product.title, product.details, ...product.specs]) {
        assert.ok(text[lang].trim(), product.id)
        if (lang === 'en') assert.doesNotMatch(text.en, /\p{Script=Thai}/u, product.id)
      }
    }
  }
})
