import test from 'node:test'
import assert from 'node:assert/strict'
import { reply } from '../src/lib/reply.ts'
import {
  defaults,
  efforts,
  hashFromRoute,
  key,
  models,
  routeFromHash,
  startData,
} from '../src/lib/workspace.ts'

const send = (text, tool = '') =>
  reply({
    text,
    tool,
    style: 'Normal',
    model: defaults.model,
    history: [],
    files: [],
    search: tool === 'research',
    thinking: false,
  })
test('template storage and extra destinations are independent', () => {
  assert.equal(key, 'pond-chat.workspace.v1')
  assert.equal(models[0], defaults.model)
  assert.equal(efforts[defaults.effort], 'Instant')
  for (const hash of ['#business', '#dot', '#library', '#tasks', '#plugins']) {
    assert.equal(hashFromRoute(routeFromHash(hash, startData)), hash)
  }
})
test('three starter cards lead to relevant, self-contained examples', () => {
  const demo = send('สร้างหน้าเว็บสำหรับแสดงผลทดสอบใน Roblox Studio ใช้ข้อมูลตัวอย่าง 3 รายการ')
  assert.equal(demo.artifact.language, 'html')
  assert.equal(demo.artifact.content.match(/<details/g).length, 3)
  assert.match(send('จัดลำดับงาน GitHub จากรายการตัวอย่าง\n- แก้หน้าจ่ายเงินค้าง').text, /ปุ่มค้นหา/)
  assert.match(send('Draft an email in my writing style').text, /Wednesday/)
})
test('tool selection gives appropriate local outputs', () => {
  assert.equal(send('ตัวอย่าง', 'canvas').artifact.type, 'document')
  assert.equal(send('demo', 'code').artifact.type, 'code')
  const research = send('สวนในเมือง', 'research')
  assert.equal(research.artifact.type, 'document')
  assert.match(research.text, /ไม่ได้ค้นเว็บจริง/)
})
