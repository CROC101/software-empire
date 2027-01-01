import {deck,icon,escape as e,fmt,streak,today,themes,meaning,featured,nav,flag,uniqueCards,shuffle} from './core.js'
import {play} from './play.js'
const $=s=>document.querySelector(s)
const main=$('main'),dialog=$('dialog'),homeTemplate=main.cloneNode(true)
const data=async name=>{
 const r=await fetch('/data/'+name+'.json')
 if(!r.ok)throw Error(name)
 return r.json()
}
let state={days:[],saved:[],done:{},custom:{},scores:{},name:'นักสำรวจ',color:'#a7dcff'}
try{Object.assign(state,JSON.parse(localStorage.getItem('lingua-v1')||'{}'))}catch{}
let timer,lessons,words,all,ids,prev='home',loaded=false
$('.skip').onclick=event=>{event.preventDefault();main.focus();main.scrollIntoView()}
const note=msg=>{
 clearTimeout(timer)
 $('#notice').textContent=msg
 timer=setTimeout(()=>$('#notice').textContent='',3500)
}
function stats(){
 $('.streak b').textContent=streak(state.days)+' วัน'
 $('.avatar').style.backgroundColor=state.color
}
function save(){
 try{localStorage.setItem('lingua-v1',JSON.stringify(state))}catch{note('พื้นที่เก็บข้อมูลไม่พอ ผลการเรียนจะอยู่เฉพาะหน้านี้')}
 stats()
}
function activity(){
 if(!state.days.includes(today()))state.days.push(today())
 save()
}
$('nav').innerHTML=nav.map(([id,i,n])=>`<a href="#${id}">${icon(i)}${n}</a>`).join('')
const name=c=>lessons[c]?.[0]||ids.get(c)?.th||ids.get(c)?.en||c
const native=c=>lessons[c]?.[1]||ids.get(c)?.en||c.toUpperCase()
const back=(path,text='กลับ')=>`<a class="back" href="#${path}">${icon('ArrowLeft')}${text}</a>`
const title=(heading,info='')=>`<div class="title"><h1>${heading}</h1>${info?`<p>${info}</p>`:''}</div>`
const get=(c,k)=>deck(c,k,lessons,words,state.custom)
const allCards=c=>[-1,3,4].flatMap(k=>get(c,k))
const available=c=>Boolean(lessons[c]||words[c]||state.custom[c]?.length)
const levels=c=>[0,1,2,3,4].filter(k=>get(c,k).length)
function savedCards(){
 return state.saved.map(id=>allCards(id.split(':')[0]).find(x=>x.id===id)).filter(Boolean)
}
function toggle(id,button){
 const mark=!state.saved.includes(id)
 state.saved=mark?[...state.saved,id]:state.saved.filter(x=>x!==id)
 button.setAttribute('aria-pressed',String(mark))
 button.setAttribute('aria-label',mark?'เอาออกจากคลัง':'บันทึกคำศัพท์')
 save()
 note(mark?'บันทึกในคลังคำศัพท์แล้ว':'เอาออกจากคลังแล้ว')
}
const markBtn=id=>`<button class="circle mark" data-mark="${e(id)}" aria-pressed="${state.saved.includes(id)}" aria-label="${state.saved.includes(id)?'เอาออกจากคลัง':'บันทึกคำศัพท์'}">${icon('Bookmark')}</button>`
function category(c){
 if(lessons[c])return 'บทเรียนพื้นฐาน'
 if(words[c])return 'บัตรคำถอดเสียง'
 if(state.custom[c]?.length)return 'บัตรคำของฉัน'
 return 'เพิ่มบัตรคำเอง'
}
const item=(c,path='lang')=>`<a class="language" href="#${path}/${c}">${flag(c)}
 <span><b dir="auto">${e(name(c))}</b><small dir="auto">${e(native(c)===name(c)?c.toUpperCase():native(c))}</small>
 <small class="kind">${category(c)}</small></span>${icon('ChevronRight')}</a>`
function home(){
 main.replaceChildren(...homeTemplate.cloneNode(true).childNodes)
 $('.cards').innerHTML=featured.map(c=>`<a class="postcard" href="#lang/${c}"><figure><img width="623" height="414" src="/images/${c}.webp" alt=""></figure>
 <div class="cardInfo">${flag(c)}<span><b>${e(name(c))}</b><small>${e(native(c))}</small></span>${icon('ChevronRight')}</div></a>`).join('')
 if(state.last&&available(state.last)){
   $('#start').href='#lang/'+state.last
   $('#start span').textContent='เรียนต่อ'
 }
 $('#homeExtra').innerHTML=`<section class="homeMore shortcuts">${[['games','Gamepad2','เล่นเกมจับคู่','ฝึกจำคำศัพท์ด้วยการจับคู่คำแปล'],['saved','BookMarked','คลังคำศัพท์','ทบทวนคำที่บันทึกและสร้างบัตรคำของคุณ'],['profile','Trophy','สถิติการเรียน','ดูผลการฝึกและวันที่เรียนต่อเนื่อง']].map(([path,i,h,d])=>`<a class="panel" href="#${path}">${icon(i)}<span><b>${h}</b><small>${d}</small></span>${icon('ArrowRight')}</a>`).join('')}</section>`
}
function normalize(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/^ภาษา(?=.)/,'')}
let searchState={q:'',filter:'all',n:24},scrollYBefore=0
function browse(games=false){
 const st=games?{q:'',filter:'play',n:24}:searchState
 const filters=games?[['play','เล่นได้ทั้งหมด']]:[['all','ทั้งหมด'],['lesson','บทเรียนพื้นฐาน'],['words','บัตรคำถอดเสียง'],['mine','บัตรคำของฉัน']]
 main.innerHTML=`<div class="row heading">${games?title('เกมฝึกภาษา','เลือกภาษาแล้วลองจับคู่คำศัพท์หรือทายความหมาย'):title('สำรวจภาษา',fmt(all.length)+' รายการ · '+Object.keys(lessons).length+' ภาษาพร้อมบทเรียนพื้นฐาน · '+fmt(Object.keys(words).length)+' รหัสพร้อมบัตรคำถอดเสียง')}
 ${games?`<a href="#match/eng/0" class="btn yellow">${icon('Gamepad2')} เล่นภาษาอังกฤษ</a>`:`<a href="#map" class="btn yellow">${icon('Map')}แผนที่ภาษา</a>`}</div>
 <label class="search">${icon('Search')}<input type="search" aria-label="ค้นหาภาษา" placeholder="ค้นหาชื่อภาษา เช่น ญี่ปุ่น, English, jpn" value="${e(st.q)}"></label>
 <div class="filters">${filters.map(([v,label])=>`<button data-filter="${v}" aria-pressed="${v===st.filter}">${label}</button>`).join('')}<button id="surprise">${icon('Dices')}สุ่มภาษา</button></div>
 <p class="count" aria-live="polite"></p><div id="results" class="results"></div>
 <button class="btn" id="load">ดูเพิ่ม ${icon('ChevronDown')}</button>`
 let matches
 function update(){
  const q=normalize(st.q)
  matches=all.filter(({id,key})=>(!q||key.includes(q))&&({
    all:true,lesson:!!lessons[id],words:!!words[id],mine:!!state.custom[id]?.length,play:!!(lessons[id]||words[id]||uniqueCards(get(id,4)).length>=2)
  })[st.filter])
  if(q)matches.sort((a,b)=>Number(b.id===q||normalize(b.en)===q)-Number(a.id===q||normalize(a.en)===q))
  $('#results').innerHTML=matches.slice(0,st.n).map(x=>item(x.id,games?'choose':'lang')).join('')
  $('.count').textContent=matches.length?fmt(matches.length)+' รายการ':(st.filter==='mine'&&!q?'เลือกภาษาในแท็บทั้งหมด แล้วกดเพิ่มบัตรคำเพื่อสร้างชุดแรก':'ไม่พบภาษา ลองค้นด้วยชื่อภาษาอังกฤษหรือรหัสสามตัว')
  $('#load').hidden=matches.length<=st.n
  $('#surprise').disabled=!matches.some(x=>available(x.id))
 }
 $('.search input').oninput=ev=>{st.q=ev.target.value;st.n=24;update()}
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
   st.filter=b.dataset.filter
   document.querySelectorAll('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
   st.n=24;update()
 })
 $('#load').onclick=()=>{st.n+=24;update()}
 $('#surprise').onclick=()=>{
  const pool=matches.filter(x=>available(x.id))
  location.hash=(games?'choose/':'lang/')+pool[Math.floor(Math.random()*pool.length)].id
 }
 update()
 if(!games&&prev==='lang')scrollTo(0,scrollYBefore)
}
function head(c,ret='explore'){
 const pic=featured.includes(c)?`<img src="/images/${c}.webp" alt="">`:''
 return `${back(ret,ret==='games'?'เกมฝึกภาษา':'สำรวจภาษา')}
 <div class="languageHead panel">
  ${flag(c)}<div><h1>${e(name(c))}</h1><p>${e(native(c))} · ${c.toUpperCase()}${ids.get(c).scope==='macrolanguage'?' · รหัสกลุ่มภาษา':''}</p></div>
  ${pic}
 </div>`
}
const asjpInfo=c=>`<p class="tip">${icon('Info')} ตัวอย่าง ${e(words[c][2])} · ถอดเสียงแบบกว้างจาก ASJP บางเสียงและวรรณยุกต์อาจไม่ครบ <a href="#about">วิธีอ่าน</a></p>`
function language(c){
 const list=levels(c),finished=list.filter(k=>state.done[c+':'+k]).length
 main.innerHTML=`<section class="narrow">${head(c)}
 ${list.length?`<div class="row subhead"><h2>ชุดเรียน</h2><span>เรียนแล้ว ${finished}/${list.length} ชุด</span></div>
 <div class="progress"><i style="width:${100*finished/list.length}%"></i></div>
 <div class="sets">${list.map((k,i)=>{
  const cards=get(c,k)
  return `<a class="panel set" href="#study/${c}/${k}"><span class="tile">${state.done[c+':'+k]?icon('Check'):String(i+1).padStart(2,'0')}</span><div><h3>${themes[k]}</h3><p>${cards.length} บัตรคำ · ${e(cards[0].text)}</p></div>${icon('ArrowRight')}</a>`
 }).join('')}</div>`:`<div class="empty">${icon('NotebookPen')}<h2>สร้างบทเรียนแรกของคุณ</h2><p>ภาษานี้ยังไม่มีชุดสำเร็จรูป เพิ่มคำพร้อมคำแปลเพื่อเริ่มใช้บัตรคำ และเพิ่มสองคู่ขึ้นไปเพื่อเล่นเกม</p></div>`}
 ${words[c]?asjpInfo(c):''}
 <div class="ctas">${list.some(k=>uniqueCards(get(c,k)).length>=2)?`<a class="btn primary" href="#choose/${c}">${icon('Gamepad2')} เล่นเกม</a>`:''}
 <button class="btn" data-add="${c}">${icon('Plus')}เพิ่มบัตรคำ</button></div>
 ${state.custom[c]?.length?`<h2 class="subhead">บัตรคำของฉัน</h2>${wordRows(get(c,4))}`:''}
 </section>`
}
function gamePicker(c){
 const options=levels(c).filter(k=>uniqueCards(get(c,k)).length>=2)
 if(lessons[c])options.unshift(-1)
 if(!options.length)return language(c)
 main.innerHTML=`<section class="narrow">${head(c,'games')}<label class="selector">ชุดคำศัพท์<select>${options.map(k=>`<option value="${k}">${themes[k]||'รวมบทเรียนพื้นฐาน'} · ${get(c,k).length} คำ</option>`).join('')}</select></label>
 <div id="modes"></div><a href="#lang/${c}" class="back">${icon('BookOpen')}เปิดบทเรียน</a></section>`
 const modes=()=>{
  const k=Number($('select').value)
  $('#modes').innerHTML=`<div class="sets">${[['match','Gamepad2','เกมจับคู่','จับคู่คำกับความหมายภาษาไทย'],['quiz','ListChecks','ทายความหมาย','เลือกคำแปลจากตัวเลือก'],...(hasVoice(get(c,k)[0].lang)?[['listen','Headphones','ฝึกฟัง','ฟังเสียงแล้วเลือกความหมาย']]:[])].map(([path,i,t,d])=>`<a href="#${path}/${c}/${k}" class="panel set"><span class="tile">${icon(i)}</span><div><h3>${t}</h3><p>${d}</p></div>${icon('ArrowRight')}</a>`).join('')}</div>${k===3?asjpInfo(c):!hasVoice(get(c,k)[0].lang)?'<p class="tip">ไม่มีเสียงอ่านที่ตรงกับภาษานี้บนอุปกรณ์</p>':''}`
 }
 $('select').onchange=modes;modes()
}
function wordRows(cards){
 return `<div class="words">${cards.map(card=>{
  const c=e(card.id.split(':')[0])
  return `<div class="word"><span><b dir="auto">${e(card.text)}</b> <small>${e(card.hint||'')}</small><br>${e(card.th)} · <a href="#lang/${c}">${e(name(c))}</a>${card.asjp?' · ถอดเสียง':''}</span>
  ${card.id.includes(':x')?`<button data-edit="${e(card.id)}" class="circle" aria-label="แก้ไขบัตรคำ">${icon('Pencil')}</button>`:''}${markBtn(card.id)}</div>`
 }).join('')}</div>`
}
function library(){
 const cards=savedCards()
 const mine=all.map(x=>x.id).filter(c=>state.custom[c]?.length)
 main.innerHTML=`<section class="narrow">${title('คลังคำศัพท์','บันทึกไว้ '+cards.length+' คำ')}
 ${cards.length?`<div class="ctas"><a class="btn primary" href="#study/all/5">${icon('Layers3')}ทบทวนทั้งหมด</a>${uniqueCards(cards).length>1?'<a class="btn yellow" href="#quiz/all/5">ทายความหมาย</a>':''}</div>${wordRows(cards)}`:`<div class="empty">${icon('Bookmark')}<h2>เก็บคำที่อยากจำ</h2><p>กดรูปที่คั่นบนบัตรคำ แล้วกลับมาฝึกจากคลังนี้ได้ทุกวัน</p><a class="btn yellow" href="#explore">เลือกภาษา ${icon('ArrowRight')}</a></div>`}
 <div class="row subhead"><h2>บัตรคำของฉัน</h2><button class="smallBtn" data-add="">${icon('Plus')}เพิ่มบัตรคำ</button></div>
 <div class="results mine">${mine.map(c=>item(c)).join('')}</div></section>`
}
function profile(){
 const statsList=[[streak(state.days),'วันต่อเนื่อง'],[Object.keys(state.done).length,'ชุดที่เรียนจบ'],[state.saved.length,'คำที่บันทึก'],[Object.keys(state.scores).length,'เกมที่เคยฝึก']]
 main.innerHTML=`<section class="narrow">${title('สถิติการเรียน')}
 <form id="person" class="panel row"><span class="avatar" style="background:${e(state.color)}"><img src="/images/cat.svg" alt=""></span><label>ชื่อเล่น<input name="name" required maxlength="30" value="${e(state.name)}"></label><button class="smallBtn">บันทึก</button></form>
 <div class="metrics">${statsList.map(([v,t])=>`<div><b>${fmt(v)}</b>${t}</div>`).join('')}</div>
 <h2 class="subhead">คะแนนดีที่สุด</h2>
 ${Object.entries(state.scores).reverse().map(([key,val])=>{
  const [mode,c,k]=key.split('/')
  return `<a class="row score" href="#${e(key)}"><span>${e(name(c))} · ${themes[k]||'รวมบทเรียนพื้นฐาน'}<small>${{quiz:'ทายความหมาย',match:'จับคู่ถูกในครั้งแรก',listen:'ฝึกฟัง'}[mode]}</small></span><b>${e(val)}</b></a>`
 }).join('')||'<a class="btn yellow" href="#games">ลองเกมแรกของคุณ</a>'}
 <p class="tip">ข้อมูลอยู่ในเบราว์เซอร์นี้ เรียนจบชุดหรือเล่นเกมจบหนึ่งรอบเพื่อนับวันต่อเนื่อง</p></section>`
 $('#person').onsubmit=ev=>{ev.preventDefault();const n=ev.target.elements.name.value.trim();if(!n)return note('กรุณาใส่ชื่อเล่น');state.name=n;save();note('บันทึกชื่อเล่นแล้ว')}
}
function edit(c,id){
 const old=state.custom[c]?.find(x=>x.id===id)
 dialog.innerHTML=`<form><div class="row"><h2 id="formTitle">${old?'แก้ไข':'เพิ่ม'}บัตรคำ</h2><button class="circle" id="cancel" type="button" aria-label="ปิด">${icon('X')}</button></div>
 <label>ภาษา${c?`<input disabled value="${e(name(c))}">`:`<input name="code" required placeholder="ค้นชื่อภาษาหรือรหัส 3 ตัว" list="names" autocomplete="off"><datalist id="names"></datalist>`}</label>
 <label>คำศัพท์<input name="word" required maxlength="120" value="${e(old?.text||'')}" dir="auto"></label>
 <label>ความหมายภาษาไทย<input name="meaning" required maxlength="120" value="${e(old?.th||'')}"></label>
 <label>คำอ่าน (ไม่บังคับ)<input name="hint" maxlength="120" value="${e(old?.hint||'')}"></label>
 <p class="warn" role="alert"></p><div class="ctas"><button class="btn primary">บันทึก</button>${old?'<button id="delete" class="smallBtn" type="button">ลบบัตรคำ</button>':''}</div></form>`
 dialog.showModal()
 $('#cancel').onclick=()=>dialog.close()
 if(!c){
  const suggest=()=>{const q=normalize(dialog.querySelector('input').value)
   $('#names').innerHTML=all.filter(a=>a.key.includes(q)).slice(0,40).map(a=>`<option value="${a.id}">${e(name(a.id))} · ${e(a.en)}</option>`).join('')}
  dialog.querySelector('input').oninput=suggest;suggest()
 }
 function close(code){
   delete state.done[code+':4']
   save();dialog.close()
   if(!c)location.hash='lang/'+code
   else render(false)
 }
 if(old)$('#delete').onclick=event=>{
   const button=event.currentTarget
   if(!button.dataset.sure){button.dataset.sure='1';button.textContent='กดอีกครั้งเพื่อลบ';return}
   state.custom[c]=state.custom[c].filter(x=>x.id!==id)
   state.saved=state.saved.filter(x=>x!==id)
   close(c)
 }
 dialog.querySelector('form').onsubmit=ev=>{
  ev.preventDefault()
  const vals=Object.fromEntries([...new FormData(ev.target)].map(([k,v])=>[k,v.trim()]))
  const q=normalize(vals.code||'')
  const code=c||(ids.has(q)?q:all.find(a=>[a.en,a.th,lessons[a.id]?.[1]].some(t=>t&&normalize(t)===q))?.id)
  const fail=msg=>dialog.querySelector('.warn').textContent=msg
  if(!code)return fail('เลือกภาษาจากรายการหรือใส่รหัสภาษา 3 ตัว')
  if(!vals.word||!vals.meaning)return fail('กรุณากรอกคำและความหมาย')
  const list=state.custom[code]||=[]
  if(list.some(x=>x.id!==id&&x.text.toLowerCase()===vals.word.toLowerCase()))return fail('มีคำนี้ในชุดแล้ว')
  const row={text:vals.word,th:vals.meaning,hint:vals.hint}
  if(old)Object.assign(old,row)
  else list.push({...row,id:code+':x'+crypto.randomUUID()})
  close(code)
 }
}

const synth=window.speechSynthesis
function voice(lang){
 if(!synth||!lang)return
 const voices=synth.getVoices()
 const norm=s=>s.toLowerCase().replace('_','-')
 return voices.find(v=>norm(v.lang)===norm(lang))||voices.find(v=>norm(v.lang).split('-')[0]===norm(lang).split('-')[0])
}
function hasVoice(lang){return !!voice(lang)}
function speak(card,slow=false){
 const v=voice(card.lang)
 if(!v)return note('ยังไม่มีเสียงอ่านภาษานี้ในเบราว์เซอร์')
 synth.cancel()
 const u=new SpeechSynthesisUtterance(card.text)
 u.voice=v;u.lang=v.lang;u.rate=slow?.62:.92
 u.onerror=ev=>{if(!['canceled','interrupted'].includes(ev.error))note('เล่นเสียงไม่สำเร็จ ลองเลือกเสียงในอุปกรณ์อีกครั้ง')}
 synth.speak(u)
}
synth?.getVoices()
function showMap(){
 const points=Object.entries(words).map(([id,[lat,lng]])=>({id,x:(lng+180)/360,y:(90-lat)/180}))
 main.innerHTML=`${back('explore','สำรวจภาษา')}${title('แผนที่ภาษา','แตะจุดบนแผนที่เพื่อดูตัวอย่างภาษาใกล้พิกัดนั้น')}
 <div class="geo"><section><div id="sea"><img src="/images/world.svg" alt="แผนที่โลก"><canvas aria-label="เลือกจุดเพื่อค้นภาษารอบ ๆ" width="2000" height="1000"></canvas></div>
 <div class="row mapBtns"><button class="smallBtn" id="rand">${icon('Dices')}สุ่มพิกัด</button>
 <a href="#explore" class="more">ค้นหาด้วยชื่อ ${icon('Search')}</a></div>
 <p class="tip">แต่ละจุดแสดงตำแหน่งตัวอย่างคำจาก ASJP อาจมีหลายภาษาอยู่ในจุดเดียวกัน พื้นที่ใช้งานจริงอาจกว้างกว่านี้</p></section>
 <aside><h2>ภาษาใกล้จุดที่เลือก</h2><p class="count"></p><div id="near"></div></aside></div>`
 const canvas=$('canvas'),ctx=canvas.getContext('2d')
 function draw(x,y){
  ctx.clearRect(0,0,2000,1000)
  ctx.fillStyle='#1857cd9e'
  for(const p of points){ctx.beginPath();ctx.arc(p.x*2000,p.y*1000,3.6,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#f95128';ctx.lineWidth=5;ctx.strokeStyle='white'
  ctx.beginPath();ctx.arc(x*2000,y*1000,16,0,Math.PI*2);ctx.fill();ctx.stroke()
  const near=points.map(p=>{
    const delta=Math.PI*(p.y-y)
    const dist=Math.sin(delta/2)**2+Math.sin(y*Math.PI)*Math.sin(p.y*Math.PI)*Math.sin((p.x-x)*Math.PI)**2
    return [p.id,dist]
  }).sort((a,b)=>a[1]-b[1]).slice(0,20)
  $('.geo .count').textContent=(90-y*180).toFixed(1)+'° / '+(x*360-180).toFixed(1)+'°'
  $('#near').innerHTML=near.map(([c])=>item(c)).join('')
  $('#near').scrollTop=0
 }
 canvas.onclick=ev=>{
  const r=canvas.getBoundingClientRect()
  draw((ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height)
 }
 $('#rand').onclick=()=>{const p=points[Math.floor(Math.random()*points.length)];draw(p.x,p.y)}
 draw(281/360,74/180)
}
function about(){
 main.innerHTML=`<article class="narrow prose">${back('home','หน้าแรก')}${title('ที่มาและวิธีเรียน')}
 <h2>เริ่มจากคำที่ใช้จริง</h2><p>เลือกบทเรียนพื้นฐานใน 80 ภาษา เปิดบัตรคำ ลองออกเสียง แล้วพลิกดูความหมาย ฝึกทีละสี่คำ หรือรวมทั้ง 12 คำในเกมเดียว คำอ่านช่วยให้อ่านตามได้คร่าว ๆ คำทักทายและคำตอบรับบางคำเปลี่ยนไปตามบริบทและระดับความสุภาพ</p>
 <p>รูปธงและภาพเมืองใช้ประกอบบทเรียน ภาษาเดียวกันอาจใช้ในหลายประเทศ เสียงอ่านและเกมฟังมีเฉพาะเมื่อเบราว์เซอร์มีเสียงของภาษานั้น บางเสียงต้องใช้อินเทอร์เน็ต</p>
 <h2>อ่านสัญลักษณ์ในบัตรคำถอดเสียง</h2>
 <p>บัตรชุดนี้แสดงเสียงโดยประมาณ เช่น ʃ ใกล้เสียง sh ในคำว่า ship, ŋ คล้าย ง และ ʰ แสดงการพ่นลม ตัวอย่างภาษาอังกฤษ wɐtər หมายถึงน้ำ ซึ่งเขียนว่า water สัญลักษณ์อาจละรายละเอียดเรื่องเสียงยาว สั้น และวรรณยุกต์ จึงปิดเสียงสังเคราะห์สำหรับบัตรเหล่านี้</p>
 <p>ดัดแปลงจาก <a href="https://asjp.clld.org/">ASJP v21 โดย Wichmann และคณะ</a> ผ่าน <a href="https://github.com/lexibank/asjp/releases/tag/v21.1">Lexibank v21.1</a> ตาม <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> คัดหนึ่งตัวอย่างต่อรหัส ย่อรายการและเพิ่มคำแปลไทย <a href="https://github.com/lexibank/asjp/blob/v21.1/TRANSCRIPTION.md">ตารางสัญลักษณ์</a></p>
 <h2>ขอบเขตสารบัญ</h2><p>อิงจาก <a href="https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry">ทะเบียนรหัสภาษา IANA</a> รวมรหัสภาษาเดี่ยวและรหัสกลุ่ม ภาษามือ ภาษาที่เคยใช้ในอดีต และภาษาประดิษฐ์ บางรายการไม่มีสื่อสำเร็จรูป จึงเปิดให้สร้างบัตรคำเอง ข้อมูลที่เพิ่มและสถิติจะอยู่ในเบราว์เซอร์นี้เท่านั้น</p>
 <p>แผนที่ประกอบจาก <a href="https://github.com/johan/world.geo.json">world.geo.json</a> และ <a href="https://github.com/codeforgermany/click_that_hood">Click That 'Hood</a> แสดงตำแหน่งโดยประมาณ</p></article>`
}
function render(reset=true){
 if(!loaded)return
 clearTimeout(timer)
 $('#notice').textContent=''
 if(dialog.open)dialog.close()
 synth?.cancel()
 const hash=location.hash.slice(1)
 let [route='home',code,num]=hash.split('/')
 const c=code==='all'?'all':ids.get(code)?.id
 if(!route||route==='main')route='home'
 if(prev==='explore')scrollYBefore=window.scrollY
 if(reset)scrollTo(0,0)
 const active=({map:'explore',lang:'explore',study:'explore',choose:'games',match:'games',quiz:'games',listen:'games'})[route]||route
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+active)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 if(route==='explore')browse()
 else if(route==='games')browse(true)
 else if(route==='saved')library()
 else if(route==='profile')profile()
 else if(route==='map')showMap()
 else if(route==='about')about()
 else if(ids.has(c)&&route==='lang')language(c)
 else if(ids.has(c)&&route==='choose')gamePicker(c)
 else if(['study','match','quiz','listen'].includes(route)){
    const k=[-1,0,1,2,3,4,5].find(x=>x===Number(num))
     const mode=['study','match','quiz','listen'].find(x=>x===route)
    const list=c==='all'&&k===5?savedCards():ids.has(c)&&[-1,0,1,2,3,4].includes(k)?get(c,k):[]
    if(!list.length || (route!=='study'&&uniqueCards(list).length<2)){
       if(c==='all')library();else if(ids.has(c))language(c);else browse()
    }else{
      if(c!=='all'){state.last=c;save()}
      play({main,c,k,mode,list,label:c==='all'?'คลังคำศัพท์':name(c),back,markBtn,hasVoice,speak,note,state,activity,render})
    }
 }
 else {home();compare()}
 prev=route
 document.title=(main.querySelector('h1')?.textContent||'เรียนภาษารอบโลก')+' • Lingua'
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 if(b.dataset.mark){
   toggle(b.dataset.mark,b)
   if(prev==='saved')library()
 }
 if('add' in b.dataset)edit(b.dataset.add)
 if(b.dataset.edit)edit(b.dataset.edit.split(':')[0],b.dataset.edit)
})
addEventListener('hashchange',()=>render())
if(synth)synth.addEventListener('voiceschanged',()=>{
 if(prev==='choose'&&$('#modes'))$('select').onchange()
 if(prev==='home'&&$('.compare'))$('.compare').onchange()
})
async function init(){
 stats()
 const [lessonData,rows,examples]=await Promise.all(['lessons','catalog','words'].map(data))
 lessons=lessonData;words=examples
 const thai=new Intl.DisplayNames('th',{type:'language',fallback:'none'})
 const order=Object.keys(lessons)
 all=rows.map(([id,en,scope])=>{
    const th=lessons[id]?.[0]||thai.of(id)||''
    return {id,en,scope,th,key:normalize([id,en,th,lessons[id]?.[1],words[id]?.[2],lessons[id]?.[2]?.split('-')[0]].join(' ')),order:lessons[id]?order.indexOf(id):999}
 }).sort((a,b)=>a.order-b.order)
 ids=new Map(all.map(x=>[x.id,x]))
 loaded=true;render()
}
init().catch(error=>{
 console.error(error)
 main.innerHTML='<div class="empty"><h1>โหลดข้อมูลภาษาไม่สำเร็จ</h1><p>ตรวจสอบว่าเปิดเว็บผ่านเซิร์ฟเวอร์ Lingua แล้วลองใหม่</p><button class="btn yellow">ลองใหม่</button></div>'
 main.querySelector('button').onclick=()=>location.reload()
})

// A shared meaning links the three columns. Each column can switch languages independently.
function compare(){
 const topics=Object.keys(lessons)
 const section=document.createElement('section')
 section.className='panel compare'
 section.innerHTML=`<div class="row"><h2>${icon('Languages')} คำเดียวกันรอบโลก</h2><button id="randomTrio" class="smallBtn">${icon('Shuffle')}สุ่ม 3 ภาษา</button></div>
 <div class="concept"><button class="circle" aria-label="คำก่อนหน้า">${icon('ChevronLeft')}</button><select aria-label="คำแปลที่อยากเปรียบเทียบ">${meaning.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}</select><button class="circle" aria-label="คำถัดไป">${icon('ChevronRight')}</button></div>
 <div class="trio">${['eng','jpn','kor'].map((c,n)=>`<article>
 <select aria-label="ภาษาที่ ${n+1}">${topics.map(id=>`<option value="${id}" ${id===c?'selected':''}>${e(name(id))}</option>`).join('')}</select>
 <div class="phrase"></div></article>`).join('')}</div>`
 $('#homeExtra').prepend(section)
 const select=$('.concept select')
 const choices=[...section.querySelectorAll('.trio select')]
 function draw(){
   choices.forEach(box=>{
     const c=ids.get(box.value).id
     const card=get(c,-1)[select.selectedIndex]
     const result=box.nextElementSibling
     result.innerHTML=`<div><h3 dir="auto">${e(card.text)}</h3><small>${e(card.hint||'')}</small></div>
     <div class="row"><a href="#lang/${c}" class="more">เรียนภาษานี้ ${icon('ArrowRight')}</a>
     ${hasVoice(card.lang)?`<button class="circle voice" aria-label="ฟังภาษา${e(name(c))}">${icon('Volume2')}</button>`:''}${markBtn(card.id)}</div>`
     const button=result.querySelector('.voice')
     if(button)button.onclick=()=>speak(card)
   })
 }
 function shift(step){select.selectedIndex=(select.selectedIndex+step+meaning.length)%meaning.length;draw()}
 $('.concept button:first-child').onclick=()=>shift(-1)
 $('.concept button:last-child').onclick=()=>shift(1)
 section.onchange=draw
 $('#randomTrio').onclick=()=>{
   const random=shuffle(topics)
   choices.forEach((box,i)=>box.value=random[i])
   draw()
 }
 draw()
}
