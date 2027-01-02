import test from 'node:test'
import assert from 'node:assert/strict'
import {
  unpack,
  startData,
  searchChats,
  withoutProject,
  titleOf,
  efforts,
  chatFile,
  hashFromRoute,
  routeFromHash,
} from '../src/lib/workspace.ts'
test('browser history resolves only known destinations and never exposes private chat IDs', () => {
  for (const hash of [
    '',
    '#project/studio',
    '#library',
    '#discover',
    '#chat/system',
    '#plugins',
    '#tasks',
    '#history',
    '#projects',
    '#duet',
  ]) {
    const route = routeFromHash(hash, startData)
    assert.equal(hashFromRoute(route), hash)
    assert.equal(hashFromRoute(route, true), '')
  }
  assert.equal(routeFromHash('#chat/system', startData).projectId, 'studio')
  assert.equal(hashFromRoute(routeFromHash('#chat/no-longer-saved', startData)), '')
  assert.equal(hashFromRoute(routeFromHash('#project/no-longer-saved', startData)), '')
})
test('workspace restore maintains empty history and coalesces settings', () => {
  assert.deepEqual(unpack('invalid'), startData)
  const empty = unpack(JSON.stringify({ chats: [], projects: [], settings: { name: 'Sam' } }))
  assert.equal(empty.settings.name, 'Sam')
  assert.equal(empty.settings.theme, 'dark')
  assert.deepEqual(empty.chats, [])
})
test('project deletion keeps all chats, removing its references', () => {
  const d = withoutProject(startData, 'studio')
  assert.equal(d.chats.length, startData.chats.length)
  assert.equal(d.projects.length, 0)
  assert.equal(d.chats.find((c) => c.id === 'system').project, undefined)
  assert.equal(startData.chats.find((c) => c.id === 'system').project, 'studio')
})
test('can locate messages and artifact titles across languages', () => {
  assert.equal(searchChats(startData.chats, 'reading PALETTE').length, 1)
  assert.equal(searchChats(startData.chats, 'วันเปิดตัว').length, 1)
  assert.ok(chatFile(startData.chats.find((c) => c.id === 'notes')).includes('เว็บไซต์'))
})
test('model defaults and short thread labels', () => {
  assert.equal(efforts[startData.settings.effort], 'Instant')
  assert.equal(titleOf('', [{ name: 'data.json' }]), 'data.json')
  assert.equal(titleOf('a'.repeat(110), []).length, 60)
})
