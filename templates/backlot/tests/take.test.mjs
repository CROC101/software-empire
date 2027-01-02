import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { pick, seedOf, PICTURES, CLIPS, FIRST, cropBox, paint, fileOk, find, keep } from '../src/lib/take.ts'
import { synth, wav, peaks, soundName, RATE } from '../src/lib/sound.ts'

test('a prompt gives the sample that shares its words, and not the same one twice', () => {
  const words = 'บ้าน จระเข้ ริมทะเลสาบ'
  const one = pick(PICTURES, words, seedOf(words))
  assert.equal(one.src, '/take/house-done.webp')
  assert.notEqual(pick(PICTURES, words, seedOf(words), one.src).src, one.src)
  assert.ok(pick(CLIPS, 'zzz', 7))
})
test('every sample file is in public', () => {
  for (const s of [...PICTURES, ...CLIPS, ...FIRST.filter((t) => t.src)])
    for (const f of [s.src, s.poster ?? s.src]) assert.ok(existsSync(new URL('../public' + f, import.meta.url)), f)
})
test('crop stays inside the picture at both ends', () => {
  assert.deepEqual(cropBox(1600, 900, '1:1', 0, 0), { x: 0, y: 0, w: 900, h: 900 })
  assert.deepEqual(cropBox(1600, 900, '1:1', 100, 50), { x: 700, y: 0, w: 900, h: 900 })
  assert.equal(cropBox(900, 1600, '16:9', 50, 100).y, 1600 - (900 * 9) / 16)
})
test('looks change colour, never the alpha', () => {
  const px = new Uint8ClampedArray([200, 100, 50, 128])
  paint(px, 'raw'); assert.deepEqual([...px], [200, 100, 50, 128])
  paint(px, 'mono'); assert.ok(px[0] === px[1] && px[1] === px[2] && px[3] === 128)
})
test('only pictures up to 20 MB are taken', () => {
  assert.ok(fileOk({ type: 'image/png', size: 9 }))
  for (const f of [{ type: 'image/svg+xml', size: 9 }, { type: 'image/png', size: 21 * 1024 ** 2 }, { type: 'image/png', size: 0 }]) assert.ok(!fileOk(f))
})
test('search by word, number and kind; blob pictures are not stored', () => {
  assert.equal(find(FIRST, 'เทค 8', 'all').length, 1)
  assert.ok(find(FIRST, '', 'audio').every((t) => t.kind === 'audio'))
  assert.equal(keep([...FIRST, { ...FIRST[0], src: 'blob:x' }]).length, FIRST.length)
})
test('every sound is audible, within range and a valid WAV', () => {
  for (const n of ['คลื่น', 'ฝน', 'ฝีเท้า', 'ระฆังลม']) {
    const d = synth(n, 42)
    assert.ok(d.every((v) => v >= -1 && v <= 1) && Math.max(...peaks(d, 40)) > 0.15, n)
    const b = new DataView(wav(d))
    assert.equal(b.byteLength, 44 + d.length * 2); assert.equal(b.getUint32(24, true), RATE)
  }
  assert.equal(soundName('Boom Mic', 'เสียงฝนตก', 1), 'ฝน')
})
