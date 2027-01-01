import { openBookings } from './bookings.js'

const dialog = document.querySelector('#booking')
const panel = dialog.querySelector('.book-panel')
const $ = selector => dialog.querySelector(selector)
const icon = (name, cls = '') => `<svg aria-hidden="true" class="icon ${cls}"><use href="#${name}"/></svg>`
const zones = {sala:'ห้องอาหาร', window:'ริมหน้าต่าง', bar:'เคาน์เตอร์'}
const day = 86400000
const toISO = epoch => new Date(epoch).toISOString().slice(0,10)
const dateText = (iso, options = {weekday:'short', day:'numeric', month:'short',year:'numeric'}) =>
  new Date(iso + 'T00:00Z').toLocaleDateString('th-TH', {...options,timeZone:'UTC'})
let today, limit, month, data, slots, page, busy = false, queryID = 0

function show(view, label, title, html) {
  page = view
  panel.innerHTML = `<div class="book-label">${label}</div>
    <h2 id="book-title" tabindex="-1">${title}</h2>${html}`
  dialog.scrollTop = 0
  $('#book-title').focus({preventScroll:true})
}
function openBooking(lookup) {
  const bangkok = new Date(Date.now() + 7*3600000)
  today = toISO(bangkok)
  limit = toISO(+bangkok + 60*day)
  data = {
    date:bangkok.getUTCHours()*60 + bangkok.getUTCMinutes() >= 1230 ? toISO(+bangkok + day) : today,
    guests:2, time:'', zone:'sala', name:'', phone:'', note:''
  }
  dialog.showModal()
  lookup ? find() : choose()
}
document.querySelectorAll('[data-book]').forEach(el => el.onclick = () => openBooking(false))
document.querySelectorAll('[data-lookup]').forEach(el => el.onclick = () => openBooking(true))
$('#cross').onclick = () => !busy && dialog.close()
dialog.addEventListener('cancel', e => {if (busy) e.preventDefault()})
dialog.addEventListener('close', () => {
  queryID++
  data = null
  panel.replaceChildren()
})
dialog.addEventListener('click', e => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left && !busy) dialog.close()
})

const bookings = openBookings(localStorage)
async function api(route, body) {
  if (route.startsWith('availability?')) {
    const query = new URLSearchParams(route.slice('availability?'.length))
    return bookings.availability(query.get('date'), Number(query.get('guests')))
  }
  if (route === 'reservations') return bookings.reserve(body)
  return bookings.lookup(body, route === 'cancel')
}
const errorBox = '<p class="book-error" role="alert"></p>'
function report(message) {
  $('.book-error').textContent = message
  if (message) $('.book-error').scrollIntoView({block:'nearest'})
}
function setBusy(value) {
  busy = value
  dialog.setAttribute('aria-busy',String(value))
  $('#cross').disabled = value
  panel.inert = value
}

function choose(message = '') {
  show('choose','RESERVATIONS　/　01 — 02','จองโต๊ะ',`
    <div class="choices">
      <div>
        <h3>จำนวนคน</h3>
        <div class="stepper">
          <button id="less" aria-label="ลดจำนวนคน">${icon('minus')}</button>
          <output aria-live="polite"></output>
          <button id="more" aria-label="เพิ่มจำนวนคน">${icon('plus')}</button>
        </div>
      </div>
      <div>
        <h3>วันที่</h3>
        <button id="when" aria-expanded="false" aria-controls="dates"></button>
      </div>
    </div>
    <div id="dates" hidden></div>
    <div class="hours-title"><h3>เลือกเวลา</h3><span>โต๊ะละ 90 นาที</span></div>
    <div id="slots" aria-live="polite"></div>
    <div id="zone" hidden>
      <h3>เลือกที่นั่ง</h3>
      <div class="zone-choices"></div>
    </div>
    ${errorBox}
    <div class="book-bottom">
      <button class="btn primary" disabled>ถัดไป ${icon('arrow')}</button>
    </div>
    <button id="find" class="secondary">ดูการจองของฉัน</button>`)
  $('#less').onclick = () => adjust(-1)
  $('#more').onclick = () => adjust(1)
  $('#when').onclick = () => {
    if (!$('#dates').hidden) closeCalendar()
    else {
      month = data.date.slice(0,7) + '-01'
      $('#dates').hidden = false
      $('#when').setAttribute('aria-expanded','true')
      calendar()
      $('#dates [aria-pressed=true]').focus({preventScroll:true})
      $('#dates').scrollIntoView({block:'nearest'})
    }
  }
  $('#find').onclick = find
  $('.primary').onclick = contact
  refresh(message)
}

function closeCalendar() {
  $('#dates').hidden = true
  $('#when').setAttribute('aria-expanded','false')
}
function calendar() {
  const first = new Date(month)
  const move = n => toISO(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+n,1))
  const count = (Date.parse(move(1))-Date.parse(month))/day
  const cells = Array.from({length:count}, (_,i) => {
    const iso = toISO(+first+i*day)
    const disabled = iso < today || iso > limit
    return `<button data-date="${iso}" aria-label="${dateText(iso)}" aria-pressed="${iso===data.date}" ${disabled?'disabled':''}>${i+1}</button>`
  }).join('')
  $('#dates').innerHTML = `
    <div class="month-nav">
      <button id="earlier" aria-label="เดือนก่อนหน้า" ${month<=today?'disabled':''}>${icon('arrow','flip')}</button>
      <strong>${dateText(month,{month:'long',year:'numeric'})}</strong>
      <button id="later" aria-label="เดือนถัดไป" ${move(1)>limit?'disabled':''}>${icon('arrow')}</button>
    </div>
    <div class="month-days">
      ${['อา','จ','อ','พ','พฤ','ศ','ส'].map(d=>'<span>'+d+'</span>').join('')}
      ${'<i></i>'.repeat(first.getUTCDay())}${cells}
    </div>
    <small>จองล่วงหน้าได้ถึง ${dateText(limit)}</small>`
  function change(n) {
    month = move(n)
    calendar()
    $('#dates [data-date]:not(:disabled)').focus({preventScroll:true})
  }
  $('#earlier').onclick = () => change(-1)
  $('#later').onclick = () => change(1)
  $('#dates').querySelectorAll('[data-date]').forEach(button => {
    button.onclick = () => {
      data.date = button.dataset.date
      closeCalendar()
      $('#when').focus({preventScroll:true})
      refresh()
    }
  })
}
dialog.addEventListener('keydown', e => {
  if (page === 'choose' && e.key === 'Escape' && !$('#dates').hidden) {
    e.preventDefault()
    closeCalendar()
    $('#when').focus()
  }
})
function adjust(step) {
  data.guests = Math.min(8,Math.max(1,data.guests+step))
  refresh()
}
async function refresh(message='') {
  const id = ++queryID
  $('output').textContent = data.guests + ' คน'
  $('#less').disabled = data.guests === 1
  $('#more').disabled = data.guests === 8
  $('#when').innerHTML = icon('calendar') + dateText(data.date)
  $('#slots').innerHTML = '<p class="loading">กำลังเช็กโต๊ะว่าง…</p>'
  $('#zone').hidden = true
  $('.primary').disabled = true
  report(message)
  try {
    const result = await api('availability?' + new URLSearchParams({date:data.date,guests:data.guests}))
    if (id !== queryID || page !== 'choose') return
    slots = result.slots
    if (!slots.some(s=>s.zones.length && s.time===data.time)) data.time = ''
    const group = (title, times) => `<p class="period">${title}</p><div class="times">${times.map(s =>
      `<button data-time="${s.time}" ${s.zones.length?'':'disabled'}>${s.time}</button>`
    ).join('')}</div>`
    $('#slots').innerHTML = group('มื้อกลางวัน',slots.filter(s=>s.time<'15:00')) +
      group('มื้อเย็น',slots.filter(s=>s.time>'15:00'))
    if (!slots.some(s=>s.zones.length)) report('วันที่เลือกไม่มีโต๊ะว่างสำหรับจำนวนคนนี้ ลองเปลี่ยนวันที่ดูนะคะ')
    $('#slots').querySelectorAll('button').forEach(button => {
      button.onclick = () => {
        data.time = button.dataset.time
        closeCalendar()
        report('')
        selectTime()
        $('.book-bottom').scrollIntoView({block:'nearest'})
      }
    })
    selectTime()
  } catch (err) {
    if (id !== queryID || page !== 'choose') return
    $('#slots').innerHTML = '<button id="retry" class="secondary">ลองอีกครั้ง</button>'
    $('#retry').onclick = () => refresh()
    report(err.message)
  }
}
function selectTime() {
  $('#slots').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.time===data.time)))
  $('.primary').disabled = !data.time
  $('#zone').hidden = !data.time
  if (!data.time) return
  const available = slots.find(s=>s.time===data.time).zones
  if (!available.includes(data.zone)) data.zone = available[0]
  $('.zone-choices').innerHTML = available.map(key =>
    `<button data-zone="${key}" aria-pressed="${data.zone===key}">${zones[key]}</button>`
  ).join('')
  $('.zone-choices').querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      data.zone = button.dataset.zone
      $('.zone-choices').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b===button)))
    }
  })
}

function summary(r) {
  return `<div class="summary">
    <div>${icon('calendar')} ${dateText(r.date)} &nbsp;·&nbsp; ${r.time} น.</div>
    <div>${icon('pin')} Rosso อารีย์ &nbsp;·&nbsp; ${r.guests} คน &nbsp;·&nbsp; ${zones[r.zone]}</div>
  </div>`
}
const phoneField = `<label>เบอร์โทรศัพท์
  <input name="phone" required type="tel" autocomplete="tel-national" inputmode="tel" maxlength="18" placeholder="เบอร์ในไทย 9–10 หลัก">
  <small class="problem" role="alert"></small>
</label>`

function checkForm(form) {
  const fields = Object.fromEntries(new FormData(form))
  let first
  for(const key of Object.keys(fields)) {
    const input = form.elements.namedItem(key)
    fields[key] = fields[key].trim()
    let problem = ''
    if (key === 'name' && !fields[key]) problem = 'กรุณากรอกชื่อผู้จอง'
    if (key === 'code' && !/^[a-z0-9]{8}$/i.test(fields[key])) problem = 'กรอกรหัสจอง 8 ตัว'
    if (key === 'phone' && !/^0\d{8,9}$/.test(fields[key].replace(/[\s()-]/g,''))) problem = 'กรอกเบอร์โทรศัพท์ 9–10 หลัก เริ่มด้วย 0'
    if (input.nextElementSibling) input.nextElementSibling.textContent = problem
    input.setAttribute('aria-invalid',String(Boolean(problem)))
    if (problem && !first) first = input
  }
  if (first) {first.focus();return}
  return fields
}
panel.addEventListener('input', e => {
  if (e.target.matches('input,textarea')) {
    e.target.removeAttribute('aria-invalid')
    const problem = e.target.nextElementSibling
    if (problem?.matches('.problem')) problem.textContent = ''
    report('')
  }
})
function contact() {
  show('contact','RESERVATIONS　/　02 — 02','ข้อมูลผู้จอง',`
    ${summary(data)}
    <form novalidate>
      <label>ชื่อผู้จอง<input name="name" required autocomplete="name" maxlength="80" placeholder="ชื่อที่ใช้แจ้งหน้าร้าน">
        <small class="problem" role="alert"></small></label>
      ${phoneField}
      <label>หมายเหตุ <span>(ไม่บังคับ)</span><textarea rows="2" name="note" maxlength="500" placeholder="เช่น อาหารที่แพ้ หรือต้องการเก้าอี้เด็ก"></textarea></label>
      <p class="privacy">เป็นการจองตัวอย่าง ไม่มีโต๊ะจริง ชื่อและเบอร์ที่กรอกอยู่ในเบราว์เซอร์นี้เท่านั้น ใช้ข้อมูลสมมติได้</p>
      ${errorBox}
      <div class="book-bottom"><button class="btn primary">ยืนยันการจอง ${icon('check')}</button></div>
    </form>
    <button id="edit" class="secondary">กลับไปแก้ไขการจอง</button>`)
  for (const input of panel.querySelectorAll('input,textarea')) input.value = data[input.name]
  $('#edit').onclick = () => {
    Object.assign(data,Object.fromEntries(new FormData($('form'))))
    choose()
  }
  $('form').onsubmit = e => {
    e.preventDefault()
    const fields = checkForm(e.target)
    if (fields) submit('reservations',Object.assign(data, fields))
  }
}

function find() {
  queryID++
  show('find','MY RESERVATION','การจองของฉัน',`
    <p class="guide">ใช้รหัสจองกับเบอร์โทรศัพท์ที่ให้ไว้ตอนจอง เพื่อดูรายละเอียดหรือยกเลิกโต๊ะ</p>
    <form novalidate>
      <label>รหัสจอง<input name="code" required maxlength="8" autocomplete="off" autocapitalize="characters" placeholder="รหัส 8 ตัว">
      <small class="problem" role="alert"></small></label>
      ${phoneField}
      ${errorBox}
      <div class="book-bottom"><button class="btn primary">ค้นหาการจอง ${icon('arrow')}</button></div>
    </form>
    <button id="new" class="secondary">จองโต๊ะใหม่</button>`)
  $('#new').onclick = () => choose()
  $('form').onsubmit = e => {
    e.preventDefault()
    const fields = checkForm(e.target)
    if (fields) submit('lookup',fields)
  }
}
async function submit(route, payload) {
  if (busy) return
  setBusy(true)
  try {
    const {reservation} = await api(route,payload)
    setBusy(false)
    receipt(reservation)
  } catch (err) {
    setBusy(false)
    if (route === 'reservations' && err.status === 409) {
      data.time = ''
      choose(err.message)
    } else report(err.message)
  }
}
// Use UTC event times so the booking displays correctly on a travelling guest's device.
function calendarEvent(r) {
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const start = Date.parse(r.date+'T'+r.time+':00+07:00')
  const ics = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rosso//Reservations//TH','BEGIN:VEVENT',
    'UID:'+r.code+'@rosso.example','DTSTAMP:'+stamp(Date.now()),
    'DTSTART:'+stamp(start),'DTEND:'+stamp(start+90*60000),
    'SUMMARY:Rosso Trattoria · '+r.guests+' คน',
    'LOCATION:Ari\\, Bangkok','DESCRIPTION:'+zones[r.zone]+' · รหัสจอง '+r.code,
    'END:VEVENT','END:VCALENDAR',''
  ].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics)
}
function receipt(r) {
  const cancelled = r.status === 'cancelled'
  const past = Date.parse(r.date+'T'+r.time+':00+07:00') <= Date.now()
  show('receipt','ROSSO　/　ARI, BANGKOK', cancelled?'ยกเลิกการจองแล้ว':past?'การจองที่ผ่านมา':'จองโต๊ะสำเร็จ',`
    <div class="receipt">
      <p>รหัสจอง</p>
      <button id="copy" aria-label="คัดลอกรหัสจอง">${r.code} ${icon('copy-icon')}</button>
      <small aria-live="polite" id="copy-note">${cancelled || past ? '' : 'เป็นการจองตัวอย่าง ใช้รหัสนี้ดูหรือยกเลิกการจองได้'}</small>
      ${summary(r)}
      <div id="person"></div><div id="comment"></div>
    </div>
    ${errorBox}
    <button class="btn primary" id="done">เสร็จสิ้น</button>
    ${!cancelled && !past ? `<a id="save-event" class="secondary" download="Rosso-${r.date}.ics" href="${calendarEvent(r)}">${icon('calendar')}เพิ่มลงปฏิทิน</a>
      <button id="cancel" class="secondary">ยกเลิกการจอง</button>` : ''}
    <button id="another" class="secondary">ค้นหาการจองอื่น</button>`)
  $('#person').textContent = r.name + ' · ' + r.phone
  $('#comment').textContent = r.note
  $('#copy').onclick = async () => {
    const msg = $('#copy-note')
    try {
      await navigator.clipboard.writeText(r.code)
      msg.textContent = 'คัดลอกรหัสแล้ว'
    } catch {msg.textContent = 'กรุณาจดรหัสหรือเก็บภาพหน้าจอนี้ไว้'}
  }
  $('#done').onclick = () => dialog.close()
  $('#another').onclick = find
  if ($('#cancel')) $('#cancel').onclick = () => {
    show('cancel','CANCELLATION','ยกเลิกการจองนี้?',`
      ${summary(r)}
      <p class="guide">เมื่อยืนยันแล้ว ร้านจะเปิดให้ลูกค้าท่านอื่นจองโต๊ะนี้ได้ทันที</p>
      ${errorBox}
      <button class="btn primary" id="release">ยืนยันการยกเลิก</button>
      <button id="keep" class="secondary">เก็บการจองไว้</button>`)
    $('#release').onclick = () => submit('cancel',{code:r.code,phone:r.phone})
    $('#keep').onclick = () => receipt(r)
  }
}
