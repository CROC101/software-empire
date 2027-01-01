const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const header = $('.header')
const toggle = $('.burger')
function setNav(open) {
  header.classList.toggle('opened', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'ปิดเมนู' : 'เปิดเมนู')
}
toggle.onclick = () => setNav(!header.classList.contains('opened'))
header.addEventListener('click', event => {
  if (event.target.closest('a,button:not(.burger)')) setNav(false)
}, true)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('opened')) {
    setNav(false)
    toggle.focus()
  }
})
matchMedia('(max-width: 940px)').onchange = () => setNav(false)

const links = $$('nav a')
const sections = links.map(a => $(a.hash))
function markSection() {
  const index = sections.findLastIndex(el => el.getBoundingClientRect().top <= innerHeight * .4)
  links.forEach((a, i) => {
    if (i === index) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
addEventListener('scroll', markSection, {passive:true})
addEventListener('resize', markSection)
markSection()

const categories = [
  ['ของทานเล่น', 'burrata', 'บูร์ราตากับมะเขือเทศสด', [
    ['Burrata e Pomodori', 380, 'บูร์ราตาสด มะเขือเทศหลากสี โหระพาอิตาเลียน น้ำมันมะกอก'],
    ['Bruschetta', 220, 'ขนมปังย่างถ่านหน้าเนื้อมะเขือเทศ กระเทียม และบัลซามิก'],
    ['Calamari Fritti', 320, 'หมึกชุบแป้งทอดกรอบ เสิร์ฟกับเลมอนและมายองเนสกระเทียม'],
    ['Prosciutto e Melone', 390, 'พาร์มาแฮมสไลซ์บางกับเมลอนสุกเย็นจัด']
  ]],
  ['พาสต้า', 'carbonara', 'สปาเกตตีคาร์โบนารา', [
    ['Tagliatelle al Ragù', 420, 'เส้นไข่สดตัดมือ ซอสเนื้อวัวตุ๋นไวน์แดง พาร์เมซาน'],
    ['Spaghetti alla Carbonara', 390, 'แก้มหมูบ่ม ไข่แดง ชีสเปโคริโน และพริกไทยดำบดใหม่'],
    ['Ravioli Ricotta e Spinaci', 380, 'ราวิโอลีไส้ริคอตตาผักโขม ผัดเนยสีน้ำตาลกับใบเสจ'],
    ['Linguine alle Vongole', 450, 'ลิงกวินีกับหอยลายสด ไวน์ขาว กระเทียม พาร์สลีย์ และพริกแห้ง']
  ]],
  ['พิซซ่า', 'diavola', 'พิซซ่าดิอาโวลาหน้าซาลามี', [
    ['Margherita', 340, 'มะเขือเทศซานมาร์ซาโน มอซซาเรลลา และโหระพาอิตาเลียน'],
    ['Diavola', 420, 'ซาลามีรสเผ็ด มอซซาเรลลา มะเขือเทศ และน้ำมันพริก'],
    ['Funghi e Tartufo', 460, 'เห็ดผัดกระเทียม ชีสฟอนตินา และครีมทรัฟเฟิล'],
    ['Prosciutto e Rucola', 490, 'พาร์มาแฮม ร็อกเก็ตสด พาร์เมซานแผ่นบาง และมะเขือเทศ']
  ]],
  ['ของหวาน', 'panna', 'พานาคอตตากับซอสเบอร์รี', [
    ['Tiramisù', 240, 'เลดี้ฟิงเกอร์ชุบเอสเปรสโซ ครีมมาสคาร์โปเน และโกโก้'],
    ['Panna Cotta', 210, 'พานาคอตตาวานิลลากับซอสเบอร์รีรสเปรี้ยวอมหวาน'],
    ['Affogato', 180, 'เจลาโตวานิลลากับเอสเปรสโซร้อนหนึ่งช็อต'],
    ['Cannoli Siciliani', 230, 'แป้งทอดกรอบสอดไส้ริคอตตา พิสตาชิโอ และเปลือกส้มเชื่อม']
  ]]
]
function chooseCategory(index) {
  const [, photo, alt, dishes] = categories[index]
  $$('.categories button').forEach((el,i) => el.setAttribute('aria-pressed', String(index === i)))
  $('.food img').src = 'images/' + photo + '.webp'
  $('.food img').alt = alt
  $('.dishes').innerHTML = dishes.map(([name, price, desc]) =>
    `<article class="dish"><h3 lang="it">${name} <span data-assumed>฿${price}</span></h3><p>${desc}</p></article>`
  ).join('')
}
categories.forEach(([label], i) => {
  const button = document.createElement('button')
  button.textContent = label
  button.onclick = () => chooseCategory(i)
  $('.categories').append(button)
})
chooseCategory(1)

// A visitor can turn the pages of the featured dishes at their own pace.
const pages = [
  ['Pasta','Fresca','พาสต้าเส้นสดทำมือทุกเช้า','จากครัวอิตาเลียนในซอยอารีย์'],
  ['Pizza','al Forno','พิซซ่าเตาฟืนสไตล์นาโปลี','แป้งขอบพองกับชีสสดจากเตา'],
  ['Dolce','Vita','ทีรามิสุเนื้อนุ่มชุ่มกาแฟ','ตักเสิร์ฟทีละชิ้นที่โต๊ะของคุณ']
]
const photos = $$('.photos img')
let current = 0
function turn(step) {
  current = (current + step + pages.length) % pages.length
  const [line1,line2,desc1,desc2] = pages[current]
  photos.forEach((img,i) => {
    img.classList.toggle('active',i === current)
    img.setAttribute('aria-hidden',String(i !== current))
  })
  $('h1 span').textContent = line1
  $('h1 em').textContent = line2
  $('h1').classList.toggle('pizza',current === 1)
  $('.feature p').innerHTML = `${desc1} <span>${desc2}</span>`
  $('.counter span').textContent = String(current + 1).padStart(2,'0')
  $('.counter').style.setProperty('--progress', current * 100 + '%')
  if (!reduced.matches && step) {
    $('.feature').animate([{opacity:.35,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
  }
}
turn(0)
$('.next').onclick = () => turn(1)
$('.prev').onclick = () => turn(-1)
let start
$('.hero').addEventListener('touchstart',e => {start=e.touches[0]}, {passive:true})
$('.hero').addEventListener('touchend',e => {
  if(!start) return
  const dx = e.changedTouches[0].clientX - start.clientX
  const dy = e.changedTouches[0].clientY - start.clientY
  if(Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(dy)) turn(dx < 0 ? 1 : -1)
  start = null
}, {passive:true})
