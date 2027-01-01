// The booking desk of the demo: the rules of a real one, kept in this browser.
const minute = 60000
const bangkokOffset = 7 * 60 * minute
const duration = 90
const lead = 30
const key = 'rosso-bookings'
const starts = [690, 720, 750, 780, 1050, 1080, 1110, 1140, 1170, 1200, 1230, 1260]
const hhmm = value => [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, '0')).join(':')

// Each array lists physical tables in seating order, smallest first.
const inventory = {
  sala: [2, 2, 4, 4, 6, 8],
  window: [2, 4],
  bar: [2, 2],
}

function problem(status, message) {
  throw Object.assign(new Error(message), { status })
}

function bookingDate(value, now) {
  const midnight = typeof value === 'string' ? Date.parse(value + 'T00:00:00+07:00') : NaN
  const isoDate = ms => new Date(ms + bangkokOffset).toISOString().slice(0, 10)
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(midnight) || isoDate(midnight) !== value ||
      value < isoDate(now) || value > isoDate(now + 60 * 86400000)) {
    problem(400, 'กรุณาเลือกวันที่ตั้งแต่วันนี้ถึง 60 วันข้างหน้า')
  }
  return midnight
}

function guestsCount(value) {
  if (!Number.isInteger(value) || value < 1 || value > 8)
    problem(400, 'กรุณาระบุจำนวนผู้มาใช้บริการ 1–8 ท่าน')
}

function normalizePhone(value) {
  const digits = typeof value === 'string' ? value.replace(/[\s()-]/g, '') : ''
  if (!/^0\d{8,9}$/.test(digits)) problem(400, 'กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก เริ่มด้วย 0')
  return digits
}

// 32 characters, so a random byte maps to them evenly
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => alphabet[n % 32]).join('')

export function openBookings(storage, clock = Date.now) {
  const all = () => JSON.parse(storage.getItem(key) ?? '[]')
  const save = rows => storage.setItem(key, JSON.stringify(rows))

  function lookup({ code, phone }, shouldCancel = false) {
    const id = typeof code === 'string' ? code.trim().toUpperCase() : ''
    const digits = normalizePhone(phone)
    const rows = all()
    const row = rows.find(r => r.code === id && r.phone === digits)
    if (!row) problem(404, 'ไม่พบรายการจอง กรุณาตรวจสอบรหัสจองและเบอร์โทรศัพท์')
    if (shouldCancel && row.status === 'confirmed') {
      if (Date.parse(row.date + 'T00:00:00+07:00') + row.start * minute <= clock())
        problem(409, 'เลยเวลาเริ่มมื้ออาหารแล้ว จึงไม่สามารถยกเลิกได้')
      row.status = 'cancelled'
      save(rows)
    }
    const { start, table, ...reservation } = row
    return { reservation: { ...reservation, time: hhmm(start) } }
  }

  function schedule(date, guests) {
    const now = clock()
    const midnight = bookingDate(date, now)
    guestsCount(guests)
    const active = all().filter(row => row.date === date && row.status === 'confirmed')
    return starts.map(start => {
      const overlapping = active.filter(row => Math.abs(row.start - start) < duration)
      const free = new Map()
      if (midnight + start * minute >= now + lead * minute) {
        for (const [zone, sizes] of Object.entries(inventory)) {
          const index = sizes.findIndex((size, i) => size >= guests &&
            !overlapping.some(row => row.table === zone + i))
          if (index !== -1) free.set(zone, zone + index)
        }
      }
      return { time: hhmm(start), start, free, overlapping }
    })
  }

  function reserve({ date, time, guests, zone, name, phone, note = '' }) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80)
      problem(400, 'กรุณากรอกชื่อผู้จองไม่เกิน 80 ตัวอักษร')
    if (typeof note !== 'string' || note.trim().length > 500)
      problem(400, 'กรุณาระบุหมายเหตุไม่เกิน 500 ตัวอักษร')
    const digits = normalizePhone(phone)
    guestsCount(guests)
    if (typeof zone !== 'string' || !Object.hasOwn(inventory, zone) || Math.max(...inventory[zone]) < guests)
      problem(400, 'กรุณาเลือกโซนที่รองรับจำนวนผู้มาใช้บริการ')
    const slot = schedule(date, guests).find(s => s.time === time)
    if (!slot) problem(400, 'กรุณาเลือกรอบเวลาให้ถูกต้อง')
    if (slot.overlapping.some(row => row.phone === digits))
      problem(409, 'เบอร์โทรศัพท์นี้มีการจองในช่วงเดียวกันแล้ว กรุณาเลือกเวลาอื่น')
    if (!slot.free.has(zone)) problem(409, 'รอบนี้ไม่ว่างแล้ว กรุณาเลือกเวลาอื่นหรือเปลี่ยนโซน')
    const code = newCode()
    save([...all(), {
      code, date, start: slot.start, guests, zone, table: slot.free.get(zone),
      name: name.trim(), phone: digits, note: note.trim(), status: 'confirmed',
    }])
    return lookup({ code, phone: digits })
  }

  return {
    availability: (date, guests) =>
      ({ slots: schedule(date, guests).map(({ time, free }) => ({ time, zones: [...free.keys()] })) }),
    reserve,
    lookup,
  }
}
