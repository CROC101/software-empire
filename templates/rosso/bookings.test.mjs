import test from 'node:test'
import assert from 'node:assert/strict'
import { openBookings } from './public/bookings.js'

const date = '2027-01-02'
const sample = {
  date, time: '17:30', guests: 4, zone: 'window',
  name: 'ลูกค้าทดสอบ', phone: '0800000000', note: '',
}
function open(at = date + 'T11:00:00+07:00') {
  const kept = new Map()
  const storage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  const time = { now: Date.parse(at) }
  return { ...openBookings(storage, () => time.now), time, storage }
}
const fails = (status, run) => assert.throws(run, e => e.status === status && /[ก-๙]/.test(e.message))

test('zones fit the party and a slot closes 30 minutes before it starts', () => {
  const { availability, time } = open()
  const zones = (n, i = 0) => availability(date, n).slots[i].zones
  assert.equal(availability(date, 2).slots.length, 12)
  assert.deepEqual(zones(2), ['sala', 'window', 'bar'])
  assert.deepEqual(zones(4), ['sala', 'window'])
  assert.deepEqual(zones(8), ['sala'])
  time.now += 1
  assert.deepEqual(zones(2), [])
  assert.equal(zones(2, 1).length, 3)
})

test('dates run from today in Bangkok to the 60th day', () => {
  const { availability } = open(date + 'T23:59:59+07:00')
  assert.equal(availability('2027-03-03', 2).slots.length, 12)
  for (const day of ['2027-02-29', '2027-01-01', '2027-03-04', '2027-1-2', null])
    fails(400, () => availability(day, 2))
})

test('a booking is kept, needs code and phone, and frees its table when cancelled', () => {
  const desk = open()
  const { reservation } = desk.reserve({ ...sample, phone: '080-000-0000' })
  assert.match(reservation.code, /^[A-Z2-9]{8}$/)
  assert.deepEqual(reservation, { ...sample, status: 'confirmed', code: reservation.code })
  const again = openBookings(desk.storage, () => desk.time.now)
  const key = { code: reservation.code.toLowerCase(), phone: sample.phone }
  fails(404, () => again.lookup({ ...key, phone: '0800000001' }, true))
  assert.deepEqual(again.lookup(key).reservation, reservation)
  assert.deepEqual(again.availability(date, 4).slots[4].zones, ['sala'])
  assert.equal(again.lookup(key, true).reservation.status, 'cancelled')
  assert.deepEqual(again.availability(date, 4).slots[4].zones, ['sala', 'window'])
})

test('a table is held for 90 minutes and one phone holds one table at a time', () => {
  const { reserve, lookup, availability, time } = open()
  const { reservation } = reserve({ ...sample, time: '18:30' })
  const taken = availability(date, 4).slots.filter(s => !s.zones.includes('window'))
  assert.deepEqual(taken.map(s => s.time), ['17:30', '18:00', '18:30', '19:00', '19:30'])
  fails(409, () => reserve({ ...sample, phone: '0800000001', time: '19:30' }))
  fails(409, () => reserve({ ...sample, time: '18:00', zone: 'sala' }))
  reserve({ ...sample, time: '20:00' })
  time.now = Date.parse(date + 'T18:30:00+07:00')
  fails(409, () => lookup({ code: reservation.code, phone: sample.phone }, true))
})

test('bad input is refused', () => {
  const { reserve } = open()
  for (const fields of [
    { time: '23:30' }, { phone: '12345' }, { name: '  ' }, { name: 'a'.repeat(81) },
    { note: 'a'.repeat(501) }, { date: null }, { zone: 'outdoors' }, { zone: 'bar' },
    { guests: 0 }, { guests: 9 }, { guests: 1.5 }, { guests: '2' },
  ]) fails(400, () => reserve({ ...sample, ...fields }))
})
