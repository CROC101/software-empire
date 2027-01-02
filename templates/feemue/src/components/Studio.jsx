'use client'
import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,ArrowRight,Bookmark,Menu,X,Search,Globe,Star,Clock,MapPin,ChevronRight,Share2,SlidersHorizontal,UserPlus,Check,BriefcaseBusiness,MessageCircle,ShieldCheck,Heart,Plus,ChevronDown,Compass,ArrowUpRight,Settings} from 'lucide-react'
import {people,works,personFor,galleryFor,tile,money,reviews} from '../shared/people.mjs'
import Office from './Office'

import A from './A'
import {asset} from '../lib/base.mjs'
const category=['Music & Audio','Art & Design','Photography','Architecture','3D Animation','Video & Film','Web & Tech','AI Service','Wedding']
const userId=x=>x.path.split('/')[2]
const read=(key,fallback=[])=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const keep=(key,text)=>{try{localStorage.setItem(key,text)}catch{}}
function qs(q){return new URLSearchParams(location.search).get(q)}
function change(k,v){const url=new URL(location.href);v?url.searchParams.set(k,v):url.searchParams.delete(k);history.replaceState(history.state,'',url.pathname+url.search)}
function Face({i}){return <i aria-hidden className="face" style={{backgroundPosition:tile(i)}}/>}
function Art({i,label}){return <span role="img" aria-label={label||works[i]} className="pic" style={{backgroundPosition:tile(i%9),backgroundImage:i>=9?`url(${asset('editorial.webp')})`:undefined}}/>}
function Actor({p}){return <A href={p.profile} className="who"><Face i={p.i}/><span><b>{p.name}</b><small>{p.role}</small></span></A>}
function Header({path}){
 const [open,set]=useState(false)
 useEffect(()=>{const close=e=>{if(e.key==='Escape')set(false)};document.addEventListener('keydown',close);return ()=>document.removeEventListener('keydown',close)},[])
 const menu=[['/explore','สำรวจ',Compass],['/inspire','Inspire',Heart],['/saved','ที่บันทึกไว้',Bookmark],['/studio','พื้นที่ทำงาน',BriefcaseBusiness],['/studio/inbox','ข้อความ',MessageCircle],['/settings','ตั้งค่า',Settings]]
 return <><A className="skip" href="#page">ข้ามไปที่เนื้อหา</A><header className="bar row between top">
  <div className="row"><A className="logo" href="/th/selling"><i>Feemue</i></A><nav className="navlinks">{menu.slice(0,2).map(([href,label])=><A href={href} key={href} aria-current={href===path?'page':undefined}>{label}</A>)}</nav></div>
  <div className="row"><button id="fmMotionToggle" className="circle plain" aria-label="Motion" aria-pressed="true" suppressHydrationWarning><i/><i/><i/><i/></button><A className="circle plain smallhide" href="/settings/language" aria-label="ตั้งค่าภาษา"><Globe size={20}/></A><A className="circle plain smallhide" href="/saved" aria-label="รายการที่บันทึก"><Bookmark size={19}/></A>
   <A className="pill solid" href={path.startsWith('/studio')?'/explore':'/login'}>{path.startsWith('/studio')?'สำรวจ':'เริ่มเลย'}</A>
   <button className="circle soft" aria-expanded={open} aria-label="เมนู" onClick={()=>set(!open)}>{open?<X size={18}/>:<Menu size={19}/>}</button>
   {open&&<><div className="dismiss" onClick={()=>set(false)}/><nav onKeyDown={e=>e.key==='Escape'&&set(false)} className="floatnav">{menu.map(([href,label,Icon])=><A key={href} href={href}><Icon size={18}/>{label}</A>)}</nav></>}
  </div>
 </header></>
}
function Card({item,ctx}){
 const p=personFor(userId(item)),profile=item.kind==='profile',isGig=item.kind==='gig',index=galleryFor(item,p)[0]
 return <article className="tile" data-key={item.path}>
 <div className="tileart"><A aria-label={item.title} href={item.path}><Art i={index} label={item.title}/></A><Save item={item} ctx={ctx}/></div>
 <div className="tilebody">
 <Actor p={p}/>{!profile&&<A className="itemname" href={item.path}>{item.title}</A>}
 <div className="row between tilemeta"><span><Star size={14} fill="currentColor"/> {p.rating.toFixed(1)} <span className="muted">({p.sales})</span></span><b>{isGig?'เริ่ม '+money(p.price):profile?p.city:p.job}</b></div>
 </div></article>
}
function Save({item,ctx}){
 const on=ctx.saved.includes(item.path)
 return <button className="circle mark" aria-pressed={on} aria-label={on?'นำออกจากที่บันทึก':'บันทึก'} onClick={()=>ctx.toggle(item.path)}><Bookmark size={18} fill={on?'currentColor':'none'}/></button>
}
function Empty({saved,onReset}){
 return <section className="empty"><Search size={33}/><h2>{saved?'ยังไม่มีรายการที่บันทึก':'ไม่พบผลลัพธ์'}</h2>{saved?<A className="pill solid" href="/explore">สำรวจผลงาน</A>:<button className="pill soft" onClick={onReset}>ล้างตัวกรอง</button>}</section>
}
function Explore({row,list,ctx}){
 const inspire=row.kind==='inspire',saved=row.kind==='saved'
 const init=saved?'all':inspire?'profile':'gig'
 const [kind,K]=useState(init),[q,Q]=useState(''),[sort,S]=useState('recommended'),[cat,C]=useState(''),[limit,L]=useState(12),[budget,B]=useState(''),[filter,F]=useState(false)
 useEffect(()=>{Q(qs('q')||'');if(['profile','post','gig'].includes(qs('type')))K(qs('type'))},[])
 function reset(){K(init);Q('');B('');C('');S('recommended');change('q','');change('type','')}
 const items=list.filter(item=>{
  const p=personFor(userId(item))
  return (!saved||ctx.saved.includes(item.path))&&(item.kind===kind||kind==='all')&&(!cat||category[p.i]===cat)&&(!budget||p.price<=Number(budget))&&[item.title,p.name,p.role,p.job,p.city,p.service,...p.tags].join(' ').toLowerCase().includes(q.trim().toLowerCase())
 }).sort((a,b)=>{
  const p=personFor(userId(a)),s=personFor(userId(b))
  return sort==='rating'?s.rating-p.rating:sort==='price'?p.price-s.price:sort==='sales'?s.sales-p.sales:Number(!!p.mock)-Number(!!s.mock)
 })
 return <div className="wrap market">
  {inspire?<div className="insp"><div><h1>Inspire</h1><p>ค้นพบคนทำงานสร้างสรรค์และพอร์ตที่น่าสนใจ</p></div><A href="/studio/profile" className="pill solid">สร้างโปรไฟล์ <Plus size={18}/></A></div>:<h1>{saved?'ที่บันทึกไว้':'ค้นหาคนเก่งที่ใช่'}</h1>}
  <div className="seeker"><Search size={23}/><input type="search" aria-label="ค้นหา" placeholder="ค้นหางาน บริการ หรือชื่อฟรีแลนซ์" value={q} onChange={e=>{Q(e.target.value);L(12);change('q',e.target.value)}}/><button className={'pill '+(filter||budget?'solid':'soft')} onClick={()=>F(!filter)} aria-expanded={filter}><SlidersHorizontal size={17}/>ตัวกรอง</button></div>
  {filter&&<div className="filterPanel"><label>งบประมาณ <select value={budget} onChange={e=>B(e.target.value)}><option value="">ทุกงบประมาณ</option>{[8000,10000,15000,25000,35000].map(v=><option key={v} value={v}>ไม่เกิน {money(v)}</option>)}</select></label><button className="pill line" onClick={reset}>ล้างตัวกรอง</button></div>}
  <div className="category">{['',...category].map((x,i)=><button key={x} className={'pill '+(cat===x?'solid':'line')} onClick={()=>{C(x);L(12)}}>{!!i&&<Face i={i-1}/>}{x||'ทั้งหมด'}</button>)}</div>
  <div className="sort row between"><div className="choice">{Object.entries({...(saved?{all:'ทั้งหมด'}:{}),gig:'บริการ',post:'ผลงาน',profile:'ฟรีแลนซ์'}).map(([k,title])=><button key={k} aria-pressed={kind===k} onClick={()=>{K(k);L(12);change('type',k==='all'?'':k)}}>{title}</button>)}</div>
  <div className="row"><small aria-live="polite">{items.length} รายการ</small><select aria-label="เรียงลำดับ" value={sort} onChange={e=>S(e.target.value)}><option value="recommended">แนะนำ</option><option value="sales">ถูกจ้างมากที่สุด</option><option value="rating">คะแนนสูงสุด</option><option value="price">ราคาต่ำสุด</option></select></div></div>
  {items.length?<div key={kind} className="works">{items.slice(0,limit).map(item=><Card key={item.path} item={item} ctx={ctx}/>)}</div>:<Empty saved={saved&&!ctx.saved.length} onReset={reset}/>}
  {items.length>limit&&<button className="pill line more" onClick={()=>L(limit+12)}>ดูเพิ่มเติม <ChevronDown size={19}/></button>}
 </div>
}
const tabs={portfolio:'ผลงาน',services:'บริการ',reviews:'รีวิว',about:'เกี่ยวกับ'}
function Profile({row,list,ctx}){
 const p=personFor(userId(row)),[tab,T]=useState('portfolio'),[follow,V]=useState(false)
 useEffect(()=>{if(Object.hasOwn(tabs,qs('tab')))T(qs('tab'));V(read('feemue.follows').includes(p.id))},[p.id])
 const items=list.filter(x=>x.kind===(tab==='services'?'gig':'post')),fields=tab==='portfolio'&&items.length===0?list:items
 return <div className="wrap profile">
  <aside className="person">
   <Face i={p.i}/><h1>{p.name}</h1><p className="muted">@{p.id} · ผู้ติดตาม {2+p.sales+(follow?1:0)} คน</p>
   <p>{p.bio}</p><p className="loc"><MapPin size={16}/> {p.city}</p>
   <div className="metrics">{[[p.sales,'จ้างแล้ว'],[p.rehires,'จ้างซ้ำ'],['★ '+p.rating.toFixed(1),'คะแนน']].map(([n,t])=><span key={t}><b>{n}</b><small>{t}</small></span>)}</div>
   <div className="row">
    <button className={'pill '+(follow?'soft':'solid')} onClick={()=>{const arr=read('feemue.follows');keep('feemue.follows',JSON.stringify(follow?arr.filter(id=>id!==p.id):[...arr,p.id]));V(!follow)}}>{follow?<Check size={16}/>:<UserPlus size={16}/>}{follow?'ติดตามแล้ว':'ติดตาม'}</button>
    <A href={'/studio/inbox?to='+p.id} className="circle line" aria-label="ส่งข้อความ"><MessageCircle size={19}/></A>
    <Save item={row} ctx={ctx}/>
   </div>
   <div className="tags">{p.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
  </aside>
  <section className="profilegrid"><div className="choice">{Object.entries(tabs).map(([k,v])=><button key={k} aria-pressed={tab===k} onClick={()=>{T(k);change('tab',k)}}>{v}</button>)}</div>
   {tab==='about'?<div className="textbox"><h2>{p.job}</h2><p>{p.bio}</p><h3>ทักษะ</h3><p>{p.tags.join(' · ')}</p><h3>พื้นที่ทำงาน</h3><p>{p.city} · Remote</p></div>:tab==='reviews'?<Reviews/>:fields.length?<div key={tab} className="works">{fields.map(item=><Card key={item.path} item={item} ctx={ctx}/>)}</div>:<div className="empty"><h2>รับงานตามบรีฟ</h2><A className="pill solid" href={'/studio/inbox?to='+p.id}>คุยรายละเอียดงาน</A></div>}
   {!p.mock&&<section className="related"><h3>โปรไฟล์ที่น่าสนใจ</h3><div className="row">{[1,2,3].map(n=><Actor p={people[(p.i+n)%9]} key={n}/>)}</div></section>}
  </section>
 </div>
}
function Reviews(){return <div className="reviewlist">{reviews.map(([name,text,i])=><section key={name}><div className="row"><Face i={i}/><b>{name}</b><span>★★★★★</span></div><p>{text}</p></section>)}</div>}
function Detail({row,list,ctx}){
 const p=personFor(userId(row)),[shot,setShot]=useState(0),[order,O]=useState(false),[plan,P]=useState(0),[note,N]=useState(''),[shared,H]=useState(false)
 const [dir,turn]=useState(1)
 const origin=useRef(null)
 function show(n){
  if(n===shot)return
  turn((n-shot+3)%3===1?1:-1)
  setShot(n)
 }
 function swipe(e){
  const point=origin.current
  origin.current=null
  if(!point)return
  const dx=e.clientX-point.x,dy=e.clientY-point.y
  if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4)show((shot+(dx>0?2:1))%3)
 }
 const dialog=useRef(null),isGig=row.kind==='gig',gallery=row.kind==='gig-posts',related=list.find(r=>r.path===row.path+'/posts')
 const images=galleryFor(row,p)
 const price=Math.round(p.price*[1,1.5,2][plan]),days=3+plan*2
 const close=()=>dialog.current?.close()
 function create(e){
  e.preventDefault()
  const id='FM-'+Date.now().toString().slice(-8)
  const item={id,person:p.id,title:row.title,price,status:'new',note,date:new Date().toISOString()}
  keep('feemue.orders',JSON.stringify([item,...read('feemue.orders')]))
  O(true)
 }
 return <div className="wrap detail">
 <div className="row between subnav"><A className="row" href={p.profile}><ArrowLeft size={18}/> {p.name}</A><div className="row"><button className="pill line" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);H(true)}catch{const box=document.createElement('textarea');box.value=location.href;document.body.append(box);box.select();H(document.execCommand('copy'));box.remove()}}}><Share2 size={16}/>{shared?'คัดลอกแล้ว':'แชร์'}</button><Save item={row} ctx={ctx}/></div></div>
 <div className="cols"><div className="story">
 <Actor p={p}/><h1>{row.title}</h1>
 <div className="row"><Star size={16} fill="currentColor"/><b>{p.rating.toFixed(1)}</b> <span className="muted">({p.sales}) · {p.job}</span></div>
 {!gallery&&<><div className="slideshow" data-side={dir} role="region" aria-label="แกลเลอรี" tabIndex={0} onKeyDown={e=>{if(e.key==='ArrowLeft')show((shot+2)%3);if(e.key==='ArrowRight')show((shot+1)%3)}} onPointerDown={e=>{if(e.target.closest('button'))return; origin.current={x:e.clientX,y:e.clientY}; e.currentTarget.setPointerCapture(e.pointerId)}} onPointerCancel={()=>{origin.current=null}} onPointerUp={swipe}><Art key={shot} i={images[shot]} label={row.title}/><span className="shot-number" aria-live="polite">{shot+1} / 3</span><button aria-label="ก่อนหน้า" className="circle line" onClick={()=>show((shot+2)%3)}><ArrowLeft size={20}/></button><button className="circle line" aria-label="ถัดไป" onClick={()=>show((shot+1)%3)}><ArrowRight size={20}/></button></div>
 <div className="thumbs row">{images.map((i,n)=><button key={i} aria-pressed={n===shot} aria-label={'ภาพที่ '+(n+1)} onClick={()=>show(n)}><Art i={i}/></button>)}</div></>}
 <div className="textbox"><h2>{isGig?'รายละเอียดบริการ':'เกี่ยวกับผลงาน'}</h2><p>{p.bio}</p><p>{p.tags.join('　·　')}</p></div>
 {related&&<A className="pill line" href={related.path}>ผลงานที่เกี่ยวข้อง <ArrowUpRight size={17}/></A>}{gallery&&<div className="works">{!list.some(x=>x.kind==='post')&&images.map(i=><Art i={i} key={i}/>)}{list.filter(x=>x.kind==='post').map(x=><Card item={x} ctx={ctx} key={x.path}/>)}</div>}
 {isGig&&<><h2>รีวิวจากลูกค้า</h2><Reviews/></>}
 </div>
 <aside className="purchase">
 {isGig?<><div className="choice">{['Basic','Standard','Premium'].map((s,i)=><button key={s} aria-pressed={i===plan} onClick={()=>P(i)}>{s}</button>)}</div><div className="row between"><strong key={price} aria-live="polite">{money(price)}</strong><span className="row"><Clock size={17}/>{days} วัน</span></div>
 <h3>{row.title}</h3><p className="muted">รับไฟล์งานฉบับสมบูรณ์ · แก้ไขได้ {plan+1} รอบ{plan>0?' · รวมไฟล์ต้นฉบับ':''}{plan===2?' · นัดปรึกษาก่อนเริ่มงาน':''}</p>
 <button className="pill primary" onClick={()=>dialog.current.showModal()}>ส่งบรีฟจ้างงาน <ArrowRight size={18}/></button>
 <small><ShieldCheck size={16}/> โหมดทดลอง ไม่มีการเรียกเก็บเงิน</small></>:<><Actor p={p}/><p>{p.bio}</p><A className="pill solid" href={list.find(x=>x.kind==='gig')?.path||p.profile+'?tab=services'}>ดูบริการ <ChevronRight size={17}/></A></>}
 <A className="pill line" href={'/studio/inbox?to='+p.id}><MessageCircle size={18}/> ส่งข้อความ</A></aside>
 </div>
 <dialog ref={dialog} className="brief"><button className="circle soft close" aria-label="ปิด" onClick={close}><X/></button>
 {order?<><h2>สร้างออเดอร์ตัวอย่างแล้ว</h2><A className="pill primary" href="/studio/orders">ดูออเดอร์</A></>:<form onSubmit={create}><h2>บรีฟงาน</h2><p>{row.title}</p><label>รายละเอียดที่ต้องการ<textarea required minLength={5} maxLength={1500} placeholder="ขอบเขตงานและรูปแบบที่อยากได้" value={note} onChange={e=>N(e.target.value)}/></label>
 <button className="pill primary" disabled={note.trim().length<5}>สร้างออเดอร์ทดลอง {money(price)}</button><small>บันทึกในเบราว์เซอร์นี้เท่านั้น</small></form>}</dialog>
 </div>
}
export default function Studio({row,list}){
 const [saved,set]=useState([])
 useEffect(()=>{set(read('feemue.saved'));document.body.dataset.ready='true'},[])
 const ctx={saved,toggle:path=>{const next=saved.includes(path)?saved.filter(x=>x!==path):[path,...saved];keep('feemue.saved',JSON.stringify(next));set(next)}}
 const props={row,list,ctx}
 return <><Header path={row.path}/><main id="page" className="appframe">
 {['inspire','explore','saved'].includes(row.kind)?<Explore {...props}/>:row.kind==='profile'?<Profile {...props}/>:['gig','gig-posts','post'].includes(row.kind)?<Detail {...props}/>:<Office path={row.path}/>}
 </main><footer className="footer wrap"><A className="logo" href="/th/selling"><i>Feemue</i></A><A href="/th/about">เกี่ยวกับเรา</A><A href="/th/blog">บทความ</A><A href="/th/contact">ติดต่อเรา</A><A href="https://fastwork.co" target="_blank" rel="noopener">แรงบันดาลใจจาก Fastwork</A><small>เทมเพลตสาธิต · รูปภาพ ราคา รีวิว และข้อมูลโปรไฟล์เป็นตัวอย่าง</small></footer></>
}
