import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServerApp} from '../server.mjs'
import {deck, escape, featured, flag, icon, meaning, nav, shuffle, streak, today, uniqueCards} from '../public/core.js'

const resource = path => readFile(new URL('../public/' + path, import.meta.url), 'utf8')
const load = async name => JSON.parse(await resource('data/' + name + '.json'))
const [catalog, lessons, words] = await Promise.all(['catalog','lessons','words'].map(load))
const codes = new Set(catalog.map(row => row[0]))
const cards = (code, index, custom = {}) => deck(code, index, lessons, words, custom)

test('catalog codes are unique, usable in Thai lookups and cover every built-in set', () => {
  assert.equal(catalog.length, 7924)
  assert.equal(codes.size, catalog.length)
  assert.equal(catalog.filter(r => r[2] === 'macrolanguage').length, 63)
  const thai = new Intl.DisplayNames('th', {type:'language', fallback:'none'})
  for (const [code, name, scope] of catalog) {
    assert.match(code, /^[a-z]{3}$/)
    assert.ok(name.trim(), code)
    assert.ok(['macrolanguage','individual'].includes(scope), code)
    assert.doesNotThrow(() => thai.of(code), code)
  }
  const playable = new Set([...Object.keys(lessons), ...Object.keys(words)])
  assert.equal(playable.size, 6107)
  for (const id of playable) assert.ok(codes.has(id), id)
})

test('80 language courses each split into three complete, consistent four-card lessons', () => {
  assert.equal(Object.keys(lessons).length, 80)
  assert.equal(meaning.length, 12)
  for (const [code,[th, native, locale, country, region, pairs]] of Object.entries(lessons)) {
    assert.ok(th.trim() && native.trim() && region.trim(), code)
    assert.equal(new Intl.Locale(locale).region, country, code)
    assert.equal(pairs.length, 12, code)
    const sets = [0,1,2].map(i => cards(code,i))
    assert.deepEqual(sets.map(set => set.length), [4,4,4], code)
    const combined = cards(code,-1)
    assert.deepEqual(sets.flat(), combined, code)
    assert.equal(uniqueCards(combined).length, 12, code)
    combined.forEach(({id,text,th,hint,lang}, i) => {
      assert.equal(id, code + ':p' + i)
      assert.ok(text.trim(), id)
      assert.equal(th, meaning[i], id)
      assert.deepEqual([text,hint], pairs[i], id)
      assert.equal(lang, locale, id)
    })
  }
  assert.equal(cards('jpn',0)[0].text, 'こんにちは')
  assert.equal(cards('jpn',0)[0].th, 'สวัสดี')
})

test('all ASJP decks have valid coordinates, distinct pairs and no synthetic voice', () => {
  assert.equal(Object.keys(words).length, 6095)
  let total = 0
  for (const [code,[lat, lon, name, , pairs]] of Object.entries(words)) {
    assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90, code)
    assert.ok(Number.isFinite(lon) && Math.abs(lon) <= 180, code)
    assert.ok(name.trim(), code)
    const set = cards(code,3)
    assert.ok(set.length >= 4 && set.length <= 20, code)
    assert.equal(set.length, pairs.length, code)
    assert.equal(uniqueCards(set).length, set.length, code)
    set.forEach((card,i) => {
      assert.equal(card.id, code + ':w' + i)
      assert.ok(card.text.trim() && card.th.trim(), card.id)
      assert.ok(card.asjp && !card.lang, card.id)
      assert.equal(card.text, pairs[i][0])
      assert.equal(card.th, pairs[i][1])
    })
    total += set.length
  }
  assert.equal(total, 120087)
})

test('a catalog-only language can use a personal deck without affecting source data', () => {
  const code = catalog.find(([id]) => !lessons[id] && !words[id])[0]
  const custom = {[code]:[{id:code+':x01',text:'My word',th:'คำของฉัน',hint:''}]}
  for (const k of [-1,0,1,2,3]) assert.deepEqual(cards(code,k,custom), [])
  const [item] = cards(code,4,custom)
  assert.equal(item.id, code+':x01')
  assert.equal(item.lang, undefined)
  item.text = 'changed'
  assert.equal(custom[code][0].text,'My word')
  assert.deepEqual(cards('eng',4,custom), [])
  assert.equal(cards('eng',4,{eng:[{id:'eng:x02',text:'apple',th:'แอปเปิล'}]})[0].lang, lessons.eng[2])
})

test('games drop ambiguous pairs and shuffling leaves the source intact', () => {
  const input = [{text:'Yes',th:'ใช่'}, {text:'yes ',th:'ครับ'}, {text:'OK',th:' ใช่'}, {text:'No',th:'ไม่'}]
  assert.deepEqual(uniqueCards(input), [input[0],input[3]])
  const original = [...input]
  const copy = shuffle(input)
  assert.notEqual(copy,input)
  assert.deepEqual(input,original)
  assert.equal(copy.length,input.length)
  assert.deepEqual(new Set(copy),new Set(input))
  assert.equal(escape(`<a href="'">&`), '&lt;a href=&quot;&#39;&quot;&gt;&amp;')
})

test('practice streak counts calendar days once and stops at a missed day', () => {
  assert.equal(streak([]),0)
  assert.equal(streak([today(-2)]),0)
  assert.equal(streak([today(-2),today(-1)]),2)
  assert.equal(streak([today(),today(),today(-1),today(-3)]),2)
})

async function start(t) {
  const server = createServerApp()
  await new Promise((resolve,reject) => {
    server.once('error',reject)
    server.listen(0,'127.0.0.1',resolve)
  })
  t.after(() => server[Symbol.asyncDispose]())
  const origin = 'http://127.0.0.1:' + server.address().port
  return (path,options) => fetch(origin+path,options)
}

test('the homepage, styles, fonts, illustrations and navigation icons resolve locally', async t => {
  const request = await start(t)
  const home = await request('/')
  assert.equal(home.status,200)
  assert.match(home.headers.get('content-type'),/^text\/html/)
  const html = await home.text()
  assert.match(html, /<html lang="th"/)
  const [icons, css, app, play] = await Promise.all(['images/icons.svg','style.css','app.js','play.js'].map(resource))
  const paths = new Set(['/images/world.svg','/core.js','/play.js','/images/icons.svg'])
  for (const [,url] of html.matchAll(/(?:href|src)="(\/[^"#]+)(?:#[^"]*)?"/g)) paths.add(url)
  for (const [,url] of css.matchAll(/url\(['"]?(\/[^'")]+)['"]?\)/g)) paths.add(url)
  for (const c of featured) {
    assert.ok(lessons[c],c)
    assert.match(flag(c), /<svg/)
    paths.add('/images/'+c+'.webp')
  }
  const names = new Set(nav.map(([,name]) => name))
  for (const [,name] of html.matchAll(/icons\.svg#(\w+)/g)) names.add(name)
  for (const [,name] of (app+play).matchAll(/icon\('([A-Z]\w+)'/g)) names.add(name)
  for (const id of names) {
    assert.ok(icons.includes('id="'+id+'"'),id)
    assert.ok(icon(id).includes('icons.svg#'+id),id)
  }
  for (const path of paths) {
    const response = await request(path, {method:'HEAD'})
    assert.equal(response.status,200,path)
    assert.ok(Number(response.headers.get('content-length'))>0,path)
    assert.equal((await response.arrayBuffer()).byteLength,0,path)
  }
})

test('the server sends readable compressed data and excludes files outside public', async t => {
  const request = await start(t)
  for (const name of ['catalog','lessons','words']) {
    const path = '/data/'+name+'.json'
    const response = await request(path+'?v=1', {headers:{'Accept-Encoding':'gzip'}})
    assert.equal(response.status,200)
    assert.equal(response.headers.get('content-encoding'),'gzip')
    assert.match(response.headers.get('content-type'),/^application\/json/)
    assert.equal(await response.text(),await resource(path.slice(1)))
  }
  for (const [accept,encoding] of [['gzip;q=0',null],['br, gzip ; q = 0.5','gzip']]) {
    const reply = await request('/data/catalog.json',{method:'HEAD',headers:{'Accept-Encoding':accept}})
    assert.equal(reply.headers.get('content-encoding'),encoding)
  }
  const plain = await request('/data/catalog.json',{method:'HEAD',headers:{'Accept-Encoding':'identity'}})
  assert.equal(plain.headers.get('content-encoding'),null)
  for (const path of ['/missing.js','/package.json','/..%2fpackage.json','/%zz']) {
    assert.equal((await request(path)).status,404,path)
  }
  assert.equal((await request('/index.html',{method:'POST'})).status,404)
})
