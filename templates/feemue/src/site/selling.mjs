import {people,tabIds,money,tile,reviews} from '../shared/people.mjs'
export const words = {
 th:['เริ่มเลย','ฝีมือดี','ต้องมี','คน','เห็น','วางงานของคุณไว้ที่เดียว ให้คนจ้างดูงาน อ่านรีวิว แล้วคุยต่อได้เลย','ดูโปรไฟล์ดีเด่น','เลื่อนลง','งานดี ๆ เริ่มจากการ','คุยกัน','ดูตัวอย่างงานก่อน แล้วค่อยถามราคา เวลา และวิธีทำงาน','ผลงาน','บริการ','รีวิว','เกี่ยวกับ','เปิดโปรไฟล์','เรื่องเงิน','ต้องชัดตั้งแต่แรก','ลูกค้าของคุณเอง','ลูกค้ามาจากลิงก์โปรไฟล์ของคุณ คุณรับเต็มจำนวน','ลูกค้าที่เจอบน Feemue','ตัวอย่างนี้คิดค่าแนะนำ 10% ของราคางาน เปลี่ยนตัวเลขเองได้ในเทมเพลต','ลูกค้าจ่ายให้คุณ','คุณจะได้รับ','ตัวอย่างการคำนวณก่อนค่าธรรมเนียมชำระเงิน','พอร์ต ใบเสนอราคา และออเดอร์ อยู่ที่เดียวกัน','ให้ลูกค้าเห็นทั้งผลงานและเสียงจากคนที่จ้างจริง','ติดตามงานได้ตั้งแต่ใบเสนอราคาจนถึงวันรับเงิน','รับเงินจากลูกค้าทั่วโลก','สร้างพอร์ตของคุณ','ดูงานทั้งหมด','เริ่มจากงานชิ้นเดียวก็ได้','ครั้ง','จ้างซ้ำ','คะแนน','จ้างแล้ว','ค้นหาคนที่ใช่จากบริการ','ดูออเดอร์','เริ่มต้น','รับงานได้ทุกที่ จัดการยอดเงินและติดตามสถานะออเดอร์ในหน้าเดียว'],
 en:['Get started','Good work','deserves ','eyes',' on it','Put your work in one place. Clients look, read the reviews and start talking.','Featured profiles','Scroll down','Good projects start with a','chat','Look at the work first, then ask about price, timing and process.','Portfolio','Services','Reviews','About','View profile','Money should be','clear from the start.','Your own client','They came through your profile link, so you receive the full amount.','Client found on Feemue','This sample takes a 10% referral fee. Set your own rate in the template.','Your client pays','You receive','Example before payment processing fees','Portfolio, quotes and orders together','Show your work alongside client reviews','Track every project from quotation to payout','Get paid across borders','Build your profile','Explore all work','One piece of work is enough to start','times','Rehires','Rating','Hired','Discover a service','View orders','From','Keep track of orders and your balance in one place.'],
 id:['Mulai','Karya bagus','layak ','dilihat',' orang','Kumpulkan karyamu di satu tempat. Klien melihat, membaca ulasan, lalu mulai mengobrol.','Profil pilihan','Gulir ke bawah','Proyek bagus dimulai dari','obrolan','Lihat karyanya dulu, lalu tanyakan harga, waktu, dan cara kerja.','Portofolio','Jasa','Ulasan','Tentang','Lihat profil','Soal uang','harus jelas sejak awal.','Klienmu sendiri','Mereka datang lewat tautan profilmu, jadi kamu menerima seluruhnya.','Klien dari Feemue','Contoh ini memakai biaya rujukan 10%. Atur tarifmu sendiri di templat.','Klien membayar','Kamu menerima','Contoh sebelum biaya pembayaran','Portofolio, penawaran, dan pesanan jadi satu','Tampilkan karya bersama ulasan klien','Pantau proyek dari penawaran hingga pembayaran','Terima bayaran dari seluruh dunia','Buat profil','Jelajahi karya','Satu karya cukup untuk memulai','kali','Dipesan lagi','Nilai','Dipesan','Temukan jasa','Lihat pesanan','Mulai','Pantau pesanan dan saldo di satu tempat.']
}
export const face=i=>`<i aria-hidden="true" class="face" style="background-position:${tile(i)}"></i>`
export const pic=(i,cls='')=>`<span role="img" aria-label="${people[i].project}" class="pic ${cls}" style="background-position:${tile(i)}"></span>`
export const stack=()=>`<span class="stack">${[2,0,4].map(face).join('')}</span>`
export const icon=(d,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${d}"/></svg>`
export const jump=icon("M5 19 19 5M6 5h13v13",18)
const arrow=icon('M4 12h16m-7-7 7 7-7 7',22)
const info=(p,lang)=>`<span class="who">${face(p.i)}<span><b>${p.name}</b><small>${lang==='th'?p.role:p.job} · ${p.city}</small></span></span>`
const card=(i,lang)=>`<a class="polaroid frame${i}" href="${people[i].profile}">${pic(i)}${info(people[i],lang)}</a>`
function demo(p,t,l) {
 const entries=[p.i,(p.i+2)%9,(p.i+6)%9]
 return `<article class="sample" data-sample="${p.i}" ${p.i?'hidden':''}>
 <aside>${face(p.i)}<h3>${p.name} <span class="verify">✓</span></h3><span class="muted">@${p.id} · ${p.city}</span>
 <p>${l==='th'?p.bio:p.job+' · '+p.tags.join(' / ')}</p>
 <div class="metrics">${[[p.sales,t[35]],[p.rehires,t[33]],['★'+p.rating.toFixed(1),t[34]]].map(([v,k])=>`<div><strong>${v}</strong><small>${k}</small></div>`).join('')}</div>
 <a href="${p.profile}" class="pill solid">${t[15]} ${jump}</a></aside>
 <div class="samplebody">
 <div class="tabs row">${t.slice(11,15).map((x,i)=>`<button aria-pressed="${!i}" data-tab="${i}">${x}</button>`).join('')}</div>
 <div class="samplepanel miniwork">${entries.map((i,j)=>`<a aria-label="${people[i].project}" href="${j?p.profile:p.post}">${pic(i)}</a>`).join('')}</div>
 <div class="samplepanel minirow" hidden><a class="row" href="${p.gig}">${pic(p.i)}<div><b>${l==='th'?p.service:p.job}</b><p>${t[38]} ${money(p.price)} · ★ ${p.rating.toFixed(1)}</p></div>${jump}</a></div>
 <div class="samplepanel minirow" hidden>${reviews.slice(0,2).map(([name,text,i])=>`<div class="row">${face(i)}<div><b>${name}　★★★★★</b><p>${l==='th'?text:p.project+' · '+p.job}</p></div></div>`).join('')}</div>
 <div class="samplepanel minirow" hidden><h3>${p.job}</h3><p>${l==='th'?p.bio:p.city}</p><p>${p.tags.join('　·　')}</p></div>
 </div></article>`
}
function testimonials(l){
 const labels={
 th:['เสียงจากคนที่เคยร่วมงาน','รีวิวจากลูกค้า','งานละเอียดมาก ตั้งแต่แบบร่างจนถึงไฟล์สุดท้าย','เปิดพอร์ตแล้วเจอสไตล์ที่ตามหาเลย','เข้าใจโจทย์เร็ว มีเวลาให้ลองไอเดียกันเต็มที่'],
 en:['Meet the people behind the reviews','Client reviews','Every detail counted, from the first sketch to the final file.','I found the style I needed in their portfolio.','The brief clicked right away. We had time to experiment.'],
 id:['Cerita dari klien kami','Ulasan klien','Setiap detail terjaga dari sketsa sampai file akhir.','Saya menemukan gaya yang tepat di portofolionya.','Langsung mengerti dan kami punya waktu untuk bereksperimen.']
 }[l]
 const notes=[...reviews,['Dara',labels[2],4],['Pong',labels[3],3],['Jay',labels[4],5]]
 const captions = l==='en'?['They caught details we missed.','We had two strong ideas to choose from.','Clear updates throughout.']:['Mereka teliti dengan detail kecil.','Ada dua ide bagus untuk dipilih.','Selalu memberi kabar perkembangan.']
 const cards=notes.map(([n,text,i],k)=>`<figure><div class="row">${face(i)}<b>${n}</b><span>★ 5.0</span></div><blockquote>${l==='th'||k>2?text:captions[k]}</blockquote></figure>`).join('')
 return `<section class="feedback center" aria-label="${labels[1]}"><h2>${labels[0]}</h2><div class="rail"><div class="train"><div>${cards}</div><div aria-hidden="true">${cards}</div></div></div></section>`
}
function globe(l,t){
 const arcs=[[-5,104,92,12,173,75],[75,140,139,3,253,72],[106,60,240,13,318,122],[147,127,233,4,357,46]]
 return `<a href="/studio/quotes?new=1" class="passport"><div><h3>${t[28]}</h3><p>${t[39]}</p><span class="pill solid">${l==='th'?'สร้างใบเสนอราคา':l==='id'?'Buat penawaran':'Create a quote'} ${arrow}</span></div>
 <div class="world" aria-hidden="true"><svg viewBox="0 0 360 175" fill="none">
 ${arcs.map(([x,y,c,d,u,v],i)=>`<g style="--n:${i}"><path d="M${x} ${y} Q${c} ${d} ${u} ${v}" pathLength="100"/><circle cx="${u}" cy="${v}" r="4"/></g>`).join('')}</svg>
 ${[0,4,6,2].map((j,k)=>`<span style="--n:${k}">${face(j)}<b>${['THB','USD','IDR','JPY'][k]}</b></span>`).join('')}</div></a>`
}
export function selling(l) {
 const t=words[l], cta=`<a class="pill solid bigcta" href="/login?redirectTo=%2Fstudio">${t[0]}${arrow}</a>`
 return `<section class="hero ${l}" aria-labelledby="big">
 <div class="halo">${[1,2,0,3,4,5,6,8,7].map(i=>card(i,l)).join('')}</div>
 <div class="statement">
 <h1 id="big"><span class="title-line">${t[1]}</span><span class="title-line">${t[2]}<em>${t[3]}<svg aria-hidden="true" viewBox="0 0 178 21" preserveAspectRatio="none"><path d="M4 17Q52 1 172 7M55 17Q106 10 160 13" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="5" pathLength="100"/></svg></em>${t[4]}</span></h1>
 <p>${t[5]}</p>
 <div class="actions">${cta}<a href="/inspire" class="pill showcase">${stack()}${t[6]} ${jump}</a></div>
 </div>
 <a class="scroll" href="#people">${t[7]} ${icon('M12 3v18m-7-7 7 7 7-7',16)}</a></section>
 <section class="people center" id="people"><div class="wrap">
 <div class="portraits" aria-hidden="true">${[7,1,5,2,6,0,4].map(face).join('')}</div>
 <h2>${t[8]} <em>${t[9]}</em></h2><p class="lede">${t[10]}</p>
 <div class="jobs row">${tabIds.map((i,j)=>`<button class="pill" aria-pressed="${!j}" data-job="${i}">${face(i)}${i===1?'Graphic Designer':people[i].job}</button>`).join('')}</div>
 ${tabIds.map(i=>demo(people[i],t,l)).join('')}
 <a class="allwork" href="/explore">${t[30]} ${jump}</a></div></section>
 <section class="fees wrap">
 <h2>${t[16]}<br><span class="muted">${t[17]}</span></h2>
 <div class="split"><div class="options">${[0,1].map((i)=>`<button data-fee="${i}" aria-pressed="${!i}"><span class="row between"><strong>${t[18+i*2]}</strong>${arrow}</span><span>${t[19+i*2]}</span></button>`).join('')}</div>
 <div class="calc"><div class="row between">${stack()}<b id="rate">0%</b></div>
 <label for="amount">${t[22]} <output id="pay">$500</output></label><input id="amount" type="range" min="100" max="3000" step="50" value="500">
 <div class="cut"><i></i></div><div class="row between"><b>${t[23]}</b><strong id="earn">$500</strong></div><small>${t[24]}</small></div></div></section>
 ${testimonials(l)}
 <section class="features wrap"><h2>${t[25]}</h2><div class="feature-grid">
 <a href="/inspire"><h3>${t[26]}</h3><div class="pile">${[5,4,3].map(i=>pic(i)).join('')}</div></a>
 <a href="/explore"><h3>${t[36]}</h3>${[1,6].map(i=>`<div class="service row">${pic(i)}<span><b>${people[i].job}</b><small>${money(people[i].price)}</small></span>${jump}</div>`).join('')}</a>
 ${globe(l,t)}
 <a href="/studio/orders"><div><h3>${t[27]}</h3><p>${l==='th'?'จัดการบรีฟ เช็กสถานะ แล้วส่งมอบงานให้ลูกค้า':l==='id'?'Kelola pesanan dan kirim hasil pekerjaan.':'Track your briefs, progress and final deliveries.'}</p><span class="pill line">${t[37]} ${arrow}</span></div><div class="bills">${[0,1,2].map((i)=>`<div class="row">${face(i)}<b>${people[i].name}</b><span>${money(people[i].price)}</span></div>`).join('')}</div></a>
 </div></section>
 <section class="end center"><div class="wrap"><div class="row">${[7,6,0,4,2,1,5].map(face).join('')}</div><h2>${t[31]}</h2>${cta}</div></section>`
}
