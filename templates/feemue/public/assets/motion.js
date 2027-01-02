// The static site and Next use the same document-level behaviour. No dependency on a server or account.
;(() => {
 const root=document.documentElement
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const one=(s,scope=document)=>scope.querySelector(s)
 const all=(s,scope=document)=>[...scope.querySelectorAll(s)]
 const toggle=one('#fmMotionToggle')
 if(!toggle)return
 const ease='cubic-bezier(.16,1,.3,1)'
 const active=()=>root.dataset.motion!=='off'&&!reduce.matches
 const running=()=>active()&&!document.hidden
 const pending=new Set()
 const run=(el,steps,duration=360,delay=0,curve=ease)=>{
   if(!el||!running()||!el.animate)return null
   const animation=el.animate(steps,{duration,delay,easing:curve,fill:'backwards'})
   pending.add(animation)
   animation.onfinish=animation.oncancel=()=>pending.delete(animation)
   return animation
 }
 const rise=(el,delay=0,distance=16)=>run(el,[{opacity:0,translate:'0 '+distance+'px'},{opacity:1,translate:'0 0'}],540,delay)
 const burst=(el)=>run(el,[{scale:.93},{scale:1.05,offset:.63},{scale:1}],310)
 const style=document.createElement('style')
 document.head.append(style)
 const labels={
   th:['หยุดภาพเคลื่อนไหว','เปิดภาพเคลื่อนไหว','ลดการเคลื่อนไหวตามระบบ'],
   en:['Pause motion','Enable motion','Reduced motion enabled by system'],
   id:['Jeda animasi','Aktifkan animasi','Gerakan dikurangi oleh sistem']
 }[root.lang]||['Pause','Play','Reduced motion']
 function sync(){
   const enabled=active()
   toggle.setAttribute('aria-pressed',String(enabled))
   toggle.title=labels[reduce.matches?2:enabled?0:1]
   toggle.setAttribute('aria-label',toggle.title)
   toggle.disabled=reduce.matches
   style.textContent=enabled?'':'@view-transition{navigation:none}'
   if(!enabled)for(const a of pending)a.cancel()
   window.dispatchEvent(new CustomEvent('feemue:motion',{detail:{enabled}}))
 }
 const setMode=v=>{
   if(v==='off')root.dataset.motion='off'
   else delete root.dataset.motion
   sync()
 }
 toggle.addEventListener('click',()=>{
   const v=active()?'off':'on'
   try{localStorage.setItem('feemue.motion',v)}catch{}
   setMode(v)
 })
 window.addEventListener('storage',e=>{if(e.key==='feemue.motion')setMode(e.newValue)})
 reduce.addEventListener('change',sync)
 document.addEventListener('visibilitychange',()=>{root.toggleAttribute('data-page-hidden',document.hidden)})
 window.addEventListener('pageshow',e=>{
   if(e.persisted){try{setMode(localStorage.getItem('feemue.motion'))}catch{}}
 })
 sync()

 // Section reveals run only on entry. Content is visible by default if scripting is unavailable.
 const seen=new WeakSet()
 const reveal=new IntersectionObserver(entries=>{
   for(const {target:el,isIntersecting:visible} of entries){
     if(el.matches('.world,.feedback,.hero'))el.toggleAttribute('data-on',visible)
     if(!visible||seen.has(el))continue
     seen.add(el)
     if(!el.matches('.world,.feedback,.hero'))reveal.unobserve(el)
     if(!running())continue
     if(el.matches('.portraits,.end .row')){
       all('.face',el).forEach((face,i)=>{
         const x=(3-i)*42
         run(face,[{opacity:0,translate:x+'px 25px',scale:.62,rotate:(i-3)*16+'deg'},{opacity:1,translate:'0 -5px',scale:1.04,offset:.7},{translate:'0 0',scale:1,rotate:'0deg'}],670,Math.abs(i-3)*68)
       })
     }else if(el.matches('.pile')){
       all('.pic',el).forEach((pic,i)=>run(pic,[{scale:.82,rotate:(1-i)*24+'deg',translate:(1-i)*54+'px 44px'},{scale:1,rotate:'0deg',translate:'0 0'}],760,75*i))
     }else if(el.matches('.bills,.jobs,.feature-grid>a:nth-child(2)')){
       all(':scope>.row,:scope>button',el).forEach((c,i)=>rise(c,54*i,23))
     }else if(el.matches('.calc')){
       run(el,[{opacity:0,rotate:'2.2deg',translate:'0 34px',scale:.96},{opacity:1,rotate:'0deg',translate:'0 0',scale:1}],680)
       run(one('.cut i',el),[{scale:'0 1',transformOrigin:'left'},{scale:'1 1',transformOrigin:'left'}],800,220)
     }else if(el.matches('.sample:not([hidden])')){
       rise(el,50,26)
       all('.miniwork>a',el).forEach((card,i)=>rise(card,120+60*i,22))
     }else if(el.matches('.ed-item,.ed-step')){
       const pos=[...el.parentNode.children].indexOf(el)%3
       rise(el,48*pos,22)
     }else if(!el.matches('.world,.feedback,.hero'))rise(el,0,21)
   }
 },{rootMargin:'0px 0px -4% 0px',threshold:.02})
 all('.hero,.world,.feedback,.feedback h2,.portraits,.people h2,.people .lede,.jobs,.sample,.allwork,.fees h2,.options,.calc,.features h2,.feature-grid h3,.feature-grid>a:nth-child(2),.bills,.pile,.end .row,.end h2,.end .bigcta,.ed-step,.ed-item,.ed-article section,.ed-doc section,.ed-related,.footer').forEach(el=>reveal.observe(el))

 // Offset the outer compositions with the pointer. Touch gestures remain native.
 const hero=one('.hero')
 if(hero){
   const cards=all('.polaroid',hero)
   const floating=cards.slice(0,6), extras=cards.slice(6)
   const pointer=matchMedia('(hover:hover) and (pointer:fine) and (min-width:681px)')
   let aimX=0,aimY=0,x=0,y=0,frame=0
   const draw=()=>{
     frame=0
     if(!running()||!pointer.matches||!hero.hasAttribute('data-on'))return
     x+=(aimX-x)*.095;y+=(aimY-y)*.095
     floating.forEach((card,i)=>{
       const depth=[.66,.78,-.62,-.86,.96,.72][i]
       card.style.setProperty('--mx',(depth*x).toFixed(2)+'px')
       card.style.setProperty('--my',(depth*y).toFixed(2)+'px')
     })
     if(Math.abs(x-aimX)+Math.abs(y-aimY)>.06)frame=requestAnimationFrame(draw)
   }
   function aim(a,b){
     aimX=a;aimY=b
     if(!frame&&running()&&pointer.matches)frame=requestAnimationFrame(draw)
   }
   hero.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch'||!running()||!pointer.matches)return
     const r=hero.getBoundingClientRect()
     aim(((e.clientX-r.left)/r.width-.5)*28,((e.clientY-r.top)/r.height-.5)*24)
   },{passive:true})
   hero.addEventListener('pointerleave',()=>aim(0,0))
   window.addEventListener('feemue:motion',()=>{
     if(!active()){
       aimX=aimY=x=y=0
       for(const el of floating){el.style.removeProperty('--mx');el.style.removeProperty('--my')}
     }
   })
   // Change one frame at a time. Keep the anchor and preview in sync; don't replace a focused card.
   let round=0
   const cycle=()=>{
     if(!running()||!hero.hasAttribute('data-on'))return
     const a=floating[[4,1,2,5,0,3][round%6]],b=extras[round%3]
     if(a.matches(':hover,:focus-within'))return
     round++
     const sign=round%2?-1:1
     const out=run(a,[{rotate:'0deg',scale:1,opacity:1},{rotate:sign*6+'deg',scale:.91,opacity:0}],205,0,'cubic-bezier(.65,0,1,.6)')
     out?.finished.then(()=>{
       if(!running()||a.matches(':hover,:focus-within'))return
       const old=[...a.children],href=a.href
       a.replaceChildren(...b.children);a.href=b.href
       b.replaceChildren(...old);b.href=href
       run(a,[{rotate:-sign*9+'deg',scale:.86,opacity:0},{rotate:'0deg',scale:1,opacity:1}],510)
     }).catch(()=>{})
   }
   let loop
   function reschedule(){
     clearInterval(loop)
     if(running()&&hero.hasAttribute('data-on'))loop=setInterval(cycle,3700)
   }
   new IntersectionObserver(([entry])=>{hero.toggleAttribute('data-on',entry.isIntersecting);reschedule()}).observe(hero)
   window.addEventListener('feemue:motion',reschedule)
   document.addEventListener('visibilitychange',reschedule)
   window.addEventListener('pagehide',()=>clearInterval(loop))
   window.addEventListener('pageshow',reschedule)
 }

 // Match a thumbnail to its destination during same-origin, cross-document navigation.
 const paint=(el,transition)=>{
   if(!el||!transition||!active())return
   el.style.viewTransitionName='fm-art'
   const reset=()=>el.style.removeProperty('view-transition-name')
   transition.finished.then(reset,reset)
 }
 // The browser may skip a page transition. That rejects these promises and is not an error.
 const quiet=t=>{for(const p of [t.ready,t.finished,t.updateCallbackDone])p?.catch(()=>{})}
 window.addEventListener('pageswap',e=>{
   if(e.viewTransition)quiet(e.viewTransition)
   if(!e.viewTransition||!e.activation?.entry?.url||!running())return
   const next=new URL(e.activation.entry.url)
   if(next.origin!==location.origin)return
   const path=decodeURI(next.pathname).replace(/\/$/,'')
   const link=all('.tileart a,.ed-item,.ed-lead a.ed-image,.polaroid,.miniwork a').find(a=>decodeURI(a.pathname).replace(/\/$/,'')===path&&a.offsetWidth)
   const image=link&&one('.pic',link)
   try{if(image)sessionStorage.setItem('feemue.art',next.pathname);else sessionStorage.removeItem('feemue.art')}catch{}
   paint(image,e.viewTransition)
 })
 window.addEventListener('pagereveal',e=>{
   if(!e.viewTransition)return
   quiet(e.viewTransition)
   try{
     if(sessionStorage.getItem('feemue.art')!==location.pathname)return
     sessionStorage.removeItem('feemue.art')
     paint(one('.slideshow>.pic,.ed-article>div:nth-child(2)>.pic,.profile .person>.face'),e.viewTransition)
   }catch{}
 })

 // FLIP preserves position when the market cards change order. Read before React handles input.
 let flipToken=0
 function prepare(){
   if(!running())return
   const grid=one('.market .works')
   if(!grid)return
   const before=new Map(all('.tile',grid).map(el=>[el,el.getBoundingClientRect()]))
   const token=++flipToken
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(!running()||token!==flipToken)return
     const moved=[]
     for(const [el,old] of before){
       if(!el.isConnected)continue
       const now=el.getBoundingClientRect()
       const x=old.left-now.left,y=old.top-now.top
       if(Math.abs(x)+Math.abs(y)>1&&Math.abs(y)<innerHeight*2)moved.push([el,x,y])
     }
     for(const [el,x,y] of moved)run(el,[{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}],460)
   }))
 }
 document.addEventListener('change',e=>{if(e.target.matches('.market select'))prepare()},true)
 document.addEventListener('click',e=>{
   const b=e.target.closest('button,a')
   if(!b||!running())return
   if(b.closest('.market .category'))prepare()
   if(b.matches('[data-fee]')){
     burst(one('#rate'));rise(one('#earn'),0,9)
   }
   if(b.matches('.jobs button,.category button,.ed-topics a')){
     if(b.parentElement.scrollWidth>b.parentElement.clientWidth)b.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})
   }
 },true)
 let filterFrame=0
 one('#query')?.addEventListener('input',()=>{
   cancelAnimationFrame(filterFrame)
   filterFrame=requestAnimationFrame(()=>{
     if(!running())return
     burst(one('#found'))
     all('[data-key]:not([hidden])').slice(0,8).forEach((item,i)=>rise(item,i*22,8))
   })
 })
 const article=one('.ed-article')
 if(article){
   const links=all('nav a[href^="#"]',article),sections=links.map(a=>document.getElementById(a.hash.slice(1)))
   let tick=0
   const mark=()=>{
     tick=0
     const index=sections.findLastIndex(el=>el&&el.getBoundingClientRect().top<innerHeight*.43)
     links.forEach((a,i)=>i===index?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
   }
   window.addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(mark)},{passive:true})
   mark()
 }
})()
