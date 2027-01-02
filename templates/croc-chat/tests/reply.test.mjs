import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reply } from '../src/lib/reply.ts'

const ask = (text, options = {}) =>
  reply({
    text,
    model: 'Demo',
    style: 'Normal',
    files: [],
    history: [],
    search: false,
    thinking: false,
    ...options,
  })

test('both locales explain local simulation and avoid claiming live search', () => {
  assert.match(ask('Hello', { search: true }).text, /local chat demo.*simulated/s)
  assert.match(ask('สวัสดี', { search: true }).text, /ในเครื่อง.*ไม่ได้ค้นเว็บจริง/s)
  assert.match(ask('Hello', { project: 'Garden' }).text, /Garden/)
})

test('only simple finite arithmetic is evaluated', () => {
  assert.equal(ask('what is -12.5 × 2?').text, '-12.5 × 2 = **-25**')
  assert.match(ask('คำนวณ 48 ÷ 6').text, /\*\*8\*\*/)
  assert.match(ask('6 / 0').text, /undefined/)
  assert.match(ask('4 + 5 + 6').text, /local chat demo/)
})

test('text attachments are excerpted locally with no invented analysis of other files', () => {
  const files = [
    { name: 'memo.txt', content: 'First idea. First idea. Second idea.' },
    { name: 'other.png' },
  ]
  const result = ask('Summarize this', { files })
  assert.equal(result.text.match(/First idea/g)?.length, 1)
  assert.match(result.text, /Second idea.*skipped/s)
  assert.doesNotMatch(ask('Summary', { files, style: 'Concise' }).text, /Second idea/)
  assert.match(ask('สรุป', { files: [{ name: 'a.png' }] }).text, /อ่านภาพ/)
  assert.match(ask('สรุป\nข้อแรก\nข้อสอง').text, /ข้อแรก\n- ข้อสอง/)
})

test('generated HTML uses static text and handles markup-like titles safely', () => {
  const html = ask('Build a landing page for A & B <em>Studio</em>').artifact
  assert.equal(html.type, 'code')
  assert.equal(html.language, 'html')
  assert.match(html.content, /A &amp; B/)
  assert.doesNotMatch(html.content, /<em>|<script|https?:/i)
  assert.match(ask('สร้างหน้าเว็บ').artifact.content, /lang="th"/)
})

test('code examples and long documents support artifact rendering', () => {
  assert.equal(ask('Write Python code').artifact.language, 'python')
  assert.equal(ask('TypeScript').artifact.language, 'typescript')
  assert.equal(ask('เขียนโค้ด').artifact.language, 'javascript')
  const doc = ask('Write a project brief for Mountain Walks').artifact
  assert.equal(doc.title, 'Mountain Walks')
  assert.equal(doc.type, 'document')
  assert.match(doc.content, /^# Mountain Walks/)
  assert.equal(ask('ร่างบทความเรื่องกาแฟ').artifact.title, 'กาแฟ')
})

test('styles and explicit continuation affect template responses', () => {
  assert.match(ask('Draft an email', { style: 'Formal' }).text, /Dear colleagues/)
  assert.match(ask('Brainstorm ideas', { style: 'Learning' }).text, /audience/)
  assert.match(ask('Plan a garden', { thinking: true }).text, /Review prompt/)
  assert.ok(ask('Plan a garden', { style: 'Concise' }).text.length < ask('Plan a garden').text.length)
  assert.match(ask('ต่อ', { history: ['ดอกไม้', 'ต่อ'] }).text, /ดอกไม้/)
})
