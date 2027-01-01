// Usage: node tools/build-catalog.mjs <language-subtag-registry> <ISO-639-2_utf-8.txt>
// Public sources and coverage notes are in DATA.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const source = readFileSync(process.argv[2], 'utf8')
const loc = readFileSync(process.argv[3], 'utf8')
const ids = new Map()
for (const row of loc.replace(/^\uFEFF/, '').split(/\r?\n/)) {
  const [bibliographic, terminology, two] = row.split('|')
  if (two) ids.set(two, terminology || bibliographic)
}
// IANA retains Serbo-Croatian as a macrolanguage after ISO 639-1 withdrawal.
ids.set('sh', 'hbs')

const catalog = []
const used = new Set()
for (const block of source.split(/^%%\s*$/m)) {
  const fields = new Map()
  for (const line of block.split(/\r?\n/)) {
    const mark = line.indexOf(': ')
    if (mark !== -1) {
      const key = line.slice(0, mark)
      if (!fields.has(key)) fields.set(key, line.slice(mark + 2).trim())
    }
  }
  if (fields.get('Type') !== 'language' || fields.has('Deprecated')) continue
  const scope = fields.get('Scope') || 'individual'
  if (!['individual', 'macrolanguage'].includes(scope)) continue
  const tag = fields.get('Subtag')
  const code = tag?.length === 2 ? ids.get(tag) : tag
  const name = fields.get('Description')
  if (!/^[a-z]{3}$/.test(code) || !name || used.has(code))
    throw new Error('Invalid or duplicate language: ' + JSON.stringify([tag, code, name]))
  used.add(code)
  catalog.push([code, name, scope])
}
if (catalog.length < 7000) throw new Error('Incomplete language registry')
catalog.sort((a, b) => a[1].localeCompare(b[1], 'en') || a[0].localeCompare(b[0]))
const output = resolve(import.meta.dirname, '../public/data/catalog.json')
writeFileSync(output, '[\n' + catalog.map(row => JSON.stringify(row)).join(',\n') + '\n]\n')
console.log(catalog.length, 'language records in', output)
