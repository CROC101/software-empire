export const meaning=['สวัสดี','ขอบคุณ','ขอโทษ','ลาก่อน','ใช่','ไม่ใช่','เท่าไหร่','น้ำ','อาหาร','หนึ่ง','สอง','สาม']
export const themes=['ทักทายและบอกลา','คำที่ใช้ระหว่างทาง','อาหารและตัวเลข','สำรวจคำถอดเสียง','บัตรคำของฉัน','คำที่บันทึก']
export const featured=['eng','jpn','cmn','kor','fra','spa']
export const nav=[['home','House','หน้าแรก'],['explore','Compass','สำรวจภาษา'],['games','Gamepad2','เกมฝึกภาษา'],['saved','BookMarked','คลังคำศัพท์']]
export const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const icon=(name,cls='')=>`<svg class="ic ${cls}" aria-hidden="true"><use href="/images/icons.svg#${name}"/></svg>`
export const fmt=n=>n.toLocaleString('en-US')
export function shuffle(items){
  const out=items.slice()
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
export function today(delta=0){
 const d=new Date()
 return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+delta)).toISOString().slice(0,10)
}
export function streak(days){
 let n=0
 const offset=days.includes(today())?0:1
 while(days.includes(today(-n-offset)))n++
 return n
}
export function uniqueCards(cards){
 const targets=new Set(),terms=new Set()
 return cards.filter(c=>{
   const term=c.text.trim().toLowerCase(),target=c.th.trim().toLowerCase()
   if(terms.has(term)||targets.has(target))return false
   terms.add(term);targets.add(target);return true
 })
}
export function deck(code,idx,lessons,words,custom){
 const set=[]
 if(idx<3&&lessons[code]){
   lessons[code][5].forEach(([text,hint],i)=>{
     if(idx===-1||Math.floor(i/4)===idx)set.push({text,th:meaning[i],hint,id:code+':p'+i,lang:lessons[code][2]})
   })
 }
 if(idx===3)words[code]?.[4].forEach(([text,th],i)=>set.push({text,th,id:code+':w'+i,asjp:true}))
 if(idx===4)for(const c of custom[code]||[])set.push({...c,lang:lessons[code]?.[2]})
 return set
}
export function flag(c){
 const flags={
   eng:'<rect width="60" height="60" fill="#173b9a"/><path d="M0 10 60 50M60 10 0 50" stroke="white" stroke-width="10"/><path d="M0 10 60 50M60 10 0 50" stroke="#ea3149" stroke-width="4"/><path d="M30 0V60M0 30H60" stroke="white" stroke-width="18"/><path d="M30 0V60M0 30H60" stroke="#e42c4a" stroke-width="10"/>',
   jpn:'<circle cx="30" cy="30" r="14" fill="#e72342"/>',
   cmn:'<rect width="60" height="60" fill="#f43126"/><g fill="#ffea42"><path d="m19 12 3 8 9 1-7 5 2 9-7-5-8 5 3-9-7-5 9-1Z"/><path d="m31 8 2 3h3l-3 2 1 4-3-2-3 2 1-4-2-2h3Zm8 8 1 3h4l-3 2 1 3-3-2-3 2 1-3-3-2h4Zm0 10 1 3h4l-3 2 1 3-3-2-3 2 1-3-3-2h4Zm-8 8 1 3h4l-3 2 1 3-3-2-3 2 1-3-3-2h4Z"/></g>',
   kor:'<g transform="rotate(32 30 30)"><circle cx="30" cy="30" r="13" fill="#e73143"/><path d="M17 30a6.5 6.5 0 0 0 13 0a6.5 6.5 0 0 1 13 0a13 13 0 0 1-26 0" fill="#1557bc"/><path d="M7 22v16M11 22v16M15 22v16M45 22v7m0 2v7m4-16v7m0 2v7m4-16v7m0 2v7" stroke="black" stroke-width="2.4"/></g><path transform="rotate(-32 30 30)" d="M7 22v16M11 22v7m0 2v7M15 22v16M45 22v7m0 2v7m4-16v16m4-16v7m0 2v7" stroke="black" stroke-width="2.4"/>',
   fra:'<path d="M0 0H20V60H0Z" fill="#17399e"/><path d="M40 0H60V60H40Z" fill="#f33340"/>',
   spa:'<rect width="60" height="60" fill="#e82a36"/><path d="M0 15H60V45H0Z" fill="#ffdf22"/><path d="M15 25h11v8q-6 9-11 0z" fill="#bb2d24" stroke="white" stroke-width="2"/><path d="M16 21h9" stroke="#c62d26" stroke-width="3"/>'
 }
 return flags[c]?`<span class="flag"><svg viewBox="0 0 60 60" aria-hidden="true">${flags[c]}</svg></span>`:`<span class="iso" style="--tone:${['#ffe891','#b9e7ff','#ffcedf','#c3f2d2','#dcd6ff'][c.charCodeAt(1)%5]}">${escape(c.toUpperCase())}</span>`
}
