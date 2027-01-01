import {escape as e,icon,themes,shuffle,uniqueCards} from './core.js'

export function play({main,c,k,mode,list,label,back,markBtn,hasVoice,speak,note,state,activity,render}){
 const isSet=c!=='all'
 const ret=isSet?(mode==='study'?'lang/':'choose/')+c:'saved'
 const $=s=>main.querySelector(s)
 const playable=uniqueCards(list)
 let index=0,missed=[],count=0
 const deck=mode==='study'?list:shuffle(playable).slice(0,mode==='match'?5:10)
 const max=deck.length
 const key=[mode,c,k].join('/')
 const names={study:themes[k]||'รวมบทเรียนพื้นฐาน',match:'เกมจับคู่',quiz:'ทายความหมาย',listen:'ฝึกฟัง'}
 function shell(hint,html,progress=index){
   main.innerHTML=`<section class="narrow classroom">
   ${back(ret,mode==='study'||!isSet?e(label):'เลือกเกม')}
   <div class="row prompt"><h1>${names[mode]}</h1><b>${hint}</b></div>
   <div class="progress"><i style="width:${100*progress/max}%"></i></div>${html}</section>`
 }
 const again=()=>render()
 function bindVoice(card){
   for(const b of main.querySelectorAll('[data-voice]'))b.onclick=()=>speak(card,b.dataset.voice==='slow')
 }
 function audio(card){
   if(!hasVoice(card.lang))return ''
   return `<div class="audio"><button class="smallBtn" data-voice="normal">${icon('Volume2')} ฟังเสียง</button>
   <button class="smallBtn" data-voice="slow">${icon('Headphones')} ฟังช้า ๆ</button></div>`
 }
 function nextStep(){
   window.speechSynthesis?.cancel()
   if(++index>=max)return finish()
   if(mode==='study')study()
   else quiz()
 }
 function finish(){
   const studyDone=mode==='study'
   if(studyDone&&isSet)state.done[c+':'+k]=true
   if(!studyDone&&isSet){
      const prev=state.scores[key]?.split('/').map(Number)
      if(!prev||prev[0]/prev[1]<=count/max)state.scores[key]=count+'/'+max
   }
   activity()
   main.innerHTML=`<section class="narrow classroom">${back(ret,'กลับ')}
   <div class="panel finish">
     ${icon(studyDone?'BookOpen':'Trophy')}
     <h1>${studyDone?'เรียนจบชุดแล้ว!':count===max?'ถูกทุกข้อ!':'จบรอบแล้ว!'}</h1>
     <p>${studyDone?'ทบทวนครบ '+max+' คำ':(mode==='match'?'จับคู่ถูกในครั้งแรก ':'ตอบถูก ')+count+' จาก '+max+(mode==='match'?' คู่':' ข้อ')}</p>
     <div class="ctas">
       ${studyDone&&playable.length>1?`<a class="btn primary" href="#quiz/${c}/${k}">ลองทายความหมาย ${icon('ArrowRight')}</a>`:''}
       <button class="btn yellow" id="restart">${icon('RotateCcw')}${studyDone?'เรียนซ้ำ':'เล่นอีกครั้ง'}</button>
       ${studyDone&&k>=0&&k<2?`<a class="btn" href="#study/${c}/${k+1}">บทถัดไป ${icon('ArrowRight')}</a>`:''}
     </div>
   </div>
   ${missed.length?`<h2 class="subhead">คำที่น่าทบทวน</h2><div class="words">${missed.map(x=>`<div class="word"><span><b dir="auto">${e(x.text)}</b><br>${e(x.th)}</span>${markBtn(x.id)}</div>`).join('')}</div>`:''}</section>`
   $('#restart').onclick=again
   scrollTo(0,0)
 }
 function study(){
  const card=deck[index]
  shell(`${index+1} / ${max}`,`
   <div class="panel flash">
    <div class="row"><span class="soft">${card.asjp?'คำถอดเสียงแบบกว้าง · ASJP':e(label)}</span>${markBtn(card.id)}</div>
    <button class="flip" aria-pressed="false" aria-label="พลิกบัตรคำ">
      <span class="front"><b dir="auto">${e(card.text)}</b>${card.hint?`<small>${e(card.hint)}</small>`:''}</span>
      <span class="reverse"><b>${e(card.th)}</b><small dir="auto">${e(card.text)}</small></span>
      <span class="turn">${icon('FlipHorizontal2')} แตะเพื่อดูความหมาย</span>
    </button>
    ${audio(card)||`<p class="muted">${card.asjp?'รูปถอดเสียงอาจไม่แสดงวรรณยุกต์หรือความยาวสระครบถ้วน':card.lang?'เบราว์เซอร์นี้ไม่มีเสียงอ่านสำหรับภาษานี้':'บัตรคำที่เพิ่มเอง'}</p>`}
   </div>
   <div class="row moves"><button class="btn" id="before" ${index===0?'disabled':''}>${icon('ArrowLeft')}ก่อนหน้า</button>
    <button id="next" class="btn primary">${index+1===max?'จบชุดนี้':'คำถัดไป'} ${icon('ArrowRight')}</button></div>`,index+1)
  $('.flip').onclick=()=>{
    const flip=$('.flip'),done=flip.getAttribute('aria-pressed')!=='true'
    flip.setAttribute('aria-pressed',done)
    $('.turn').innerHTML=icon('FlipHorizontal2')+(done?' แตะเพื่อดูคำศัพท์':' แตะเพื่อดูความหมาย')
  }
  $('#before').onclick=()=>{window.speechSynthesis?.cancel();if(index>0)index--;study()}
  $('#next').onclick=nextStep
  bindVoice(card)
 }
 function quiz(){
   const card=deck[index]
   const options=shuffle([card,...shuffle(playable.filter(x=>x.id!==card.id)).slice(0,3)])
   const listening=mode==='listen'&&hasVoice(card.lang)
   shell(`${index+1} / ${max}`,`
   <div class="panel question">
     <div class="row"><span>${listening?'ฟังแล้วเลือกคำแปล':card.asjp?'คำถอดเสียง ASJP นี้หมายถึงอะไร':'คำนี้หมายถึงอะไร'}</span>${markBtn(card.id)}</div>
     ${listening?audio(card):`<h2 dir="auto">${e(card.text)}</h2>`}
   </div>
   <div class="answers">${options.map((x,i)=>`<button class="btn option"><span>${i+1}</span>${e(x.th)}</button>`).join('')}</div>
   <div class="row verdict" role="status"></div>`)
   bindVoice(card)
   if(listening)speak(card)
   const buttons=[...main.querySelectorAll('.option')]
   buttons.forEach((button,i)=>button.onclick=()=>{
     const ok=options[i].id===card.id
     if(ok)count++
     else{button.classList.add('wrong');missed.push(card)}
     buttons[options.indexOf(card)].classList.add('right')
     for(const b of buttons)b.disabled=true
     $('.verdict').innerHTML=`<div><b>${ok?'ถูกต้อง!':'คำตอบที่ถูก'}</b><p><bdi>${e(card.text)}</bdi> = ${e(card.th)}</p></div><button id="next" class="btn primary">${index===max-1?'ดูคะแนน':'ข้อถัดไป'} ${icon('ArrowRight')}</button>`
     $('#next').onclick=nextStep
     $('#next').focus({preventScroll:true})
     $('.verdict').scrollIntoView({block:'nearest'})
   })
 }
 function match(){
   const mistakes=new Set(),right=shuffle(deck)
   const column=(cards,field)=>`<div>${cards.map(card=>`<button class="pair btn" data-id="${e(card.id)}" aria-pressed="false" dir="auto">${e(card[field])}</button>`).join('')}</div>`
   shell(`0 / ${max}`,`
     <p class="matchHelp">เลือกคำทางซ้าย แล้วจับคู่กับความหมายทางขวา${k===3?' · คำถอดเสียง ASJP':''}</p>
     <div class="pairs">${column(deck,'text')}${column(right,'th')}</div><p class="matchStatus" role="status"></p>`)
   let a,b
   const select=(old,el)=>{
     if(old)old.setAttribute('aria-pressed','false')
     if(old===el)return
     el.setAttribute('aria-pressed','true')
     return el
   }
   let lock=false
   for(const el of main.querySelectorAll('.pair'))el.onclick=()=>{
      if(lock)return
      if(el.parentNode===$('.pairs').firstElementChild)a=select(a,el)
      else b=select(b,el)
      if(!a||!b)return
      const match=a.dataset.id===b.dataset.id
      const result=$('.matchStatus')
      const card=deck.find(x=>x.id===a.dataset.id)
      if(match){
        a.disabled=b.disabled=true
        a.classList.add('right');b.classList.add('right')
        if(!mistakes.has(card.id))count++
        else missed.push(card)
        index++
        $('.progress i').style.width=100*index/max+'%'
        $('.prompt b').textContent=index+' / '+max
        result.textContent='ถูกต้อง!  '+card.text+' = '+card.th
        a=b=null
        if(index===max)setTimeout(()=>{if(result.isConnected)finish()},500)
      }else{
        lock=true;mistakes.add(card.id)
        a.classList.add('wrong');b.classList.add('wrong')
        result.textContent='ยังไม่ตรงกัน ลองอีกครั้ง'
        setTimeout(()=>{
          for(const x of [a,b]){x.classList.remove('wrong');x.setAttribute('aria-pressed','false')}
          a=b=null;lock=false
        },570)
      }
   }
 }
 if(mode==='study')study()
 else if(mode==='match')match()
 else quiz()
}
