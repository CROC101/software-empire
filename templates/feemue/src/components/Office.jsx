'use client'

import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {
  ArrowRight, ChevronRight, CircleCheck, FileText, Globe, House, Inbox,
  MessageCircle, Package, PencilLine, Plus, Printer, Send, Settings, UserRound,
} from 'lucide-react'
import {people, tile, money, personFor as byId} from '../shared/people.mjs'
import A from './A'

const nav = [
  ['/studio','ภาพรวม',House], ['/studio/orders','ออเดอร์',Package],
  ['/studio/quotes','ใบเสนอราคา',FileText], ['/studio/inbox','ข้อความ',MessageCircle],
  ['/studio/profile','โปรไฟล์',UserRound], ['/settings','ตั้งค่า',Settings],
]
const status = {new:'งานใหม่', progress:'กำลังทำ', delivered:'ส่งแล้ว', done:'เสร็จสิ้น'}
const steps = {new:'รับงาน', progress:'ส่งมอบงาน', delivered:'ยืนยันรับงาน'}
const samples = [[1,'progress'],[6,'new'],[5,'delivered'],[2,'done'],[3,'done']].map(([idx,state],i)=>{
  const {id,service,price}=people[idx]
  return {person:id,id:'FM-100'+(5-i),title:service,price,status:state}
})
const initialProfile = (({i,name,role,city,bio})=>({i,name,role,city,bio}))(people[4])
const languages = [['th','ไทย','/th/selling'],['en','English','/selling'],['id','Bahasa Indonesia','/id/selling']]
function useLocal(key,init) {
  const [value,setValue] = useState(init)
  const [error,setError] = useState(false)
  useEffect(()=>{
    function sync(e) {
      if(e?.key && e.key!==key) return
      try { setValue(JSON.parse(localStorage.getItem(key)) ?? init) } catch {setError(true)}
    }
    sync()
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[key])
  function save(next) {
    try { localStorage.setItem(key, JSON.stringify(next));setError(false) }
    catch {setError(true)}
    setValue(next)
  }
  return [value,save,error]
}
function Face({person}) {
  return <span className="face" style={{backgroundPosition:tile(person.i)}} aria-hidden="true"/>
}
function Empty({children}) {
  return <div className="fmEmpty"><Inbox size={28}/><p>{children}</p></div>
}
function Setup({path}) {
  const [picked,select]=useState(4)
  const person=people[picked]
  return <section className="office fmSetup wrap">
    <div className="fmGallery" aria-hidden="true">{people.map(p=><span key={p.id} className="pic" data-picked={picked===p.i} style={{backgroundPosition:tile(p.i),'--fm-step':Math.abs(p.i-4)}}/>)}</div>
    <div className="fmMobileGallery" aria-hidden="true">{[-1,0,1].map(offset=>{
      const i=(picked+offset+people.length)%people.length
      return <span key={picked+'-'+offset} className="pic" style={{backgroundPosition:tile(i),'--fm-step':Math.abs(offset)}}/>
    })}</div>
    <div>
      <small className="fmEyebrow">Feemue Studio</small>
      <h1>เริ่มต้นด้วยโปรไฟล์ตัวอย่าง</h1>
      <p className="muted">เลือกอาชีพเพื่อลองจัดพอร์ตของคุณ ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น ไม่มีการสมัครสมาชิกจริง</p>
      <div className="fmFaces">{people.map(p=><button key={p.id} title={p.role} aria-label={p.role} aria-pressed={picked===p.i} onClick={()=>select(p.i)}><Face person={p}/></button>)}</div>
      <p aria-live="polite"><span key={picked} className="fmPicked"><strong>{person.name}</strong> · {person.role}</span></p>
      <A href={'/studio/profile?sample='+picked} className="pill primary">ลองสร้างโปรไฟล์ <ArrowRight size={18}/></A>
      <A className="pill line" href="/studio">ไปที่ Studio</A>
    </div>
  </section>
}

export default function Office({path}) {
  const [profile,saveProfile,profileError]=useLocal('feemue.profile',initialProfile)
  const [orders,setOrders,orderError]=useLocal('feemue.orders',[])
  const [demo,setDemo,demoError]=useLocal('feemue.sampleOrders',samples)
  const [quotes,setQuotes,quoteError]=useLocal('feemue.quotes',[])
  const [messages,setMessages,chatError]=useLocal('feemue.messages',{})
  const [params,setParams]=useState(null)
  useEffect(()=>setParams(new URLSearchParams(location.search)),[])
  if(path==='/login')return <Setup/>
  const section=nav.find(([link])=>link===path) || nav[5]
  const items=orders.concat(demo)
  function move(item) {
    const update=o=>o.id!==item.id ? o : {...o,status:({new:'progress',progress:'delivered',delivered:'done'})[o.status]||'done'}
    if(orders.includes(item)) setOrders(orders.map(update))
    else setDemo(demo.map(update))
  }
  function convert(q) {
    if(!orders.some(o=>o.id===q.id)) setOrders([{...q,status:'new'},...orders])
    setQuotes(quotes.map(item=>item.id===q.id?{...item,status:'accepted'}:item))
  }
  return <div className="office wrap">
    <aside>
      <A href="/studio/profile?preview=1" className="row fmOwner"><Face person={profile}/><div><strong>{profile.name}</strong><small>{profile.role}</small></div></A>
      <nav aria-label="เมนู Studio">{nav.map(([to,name,Icon])=><A key={to} href={to} aria-current={section[0]===to?'page':undefined}><Icon size={19}/>{name}</A>)}</nav>
    </aside>
    <section className="fmContent">
      <small className="fmEyebrow">Studio · พื้นที่ทดลองในเครื่อง</small>
      <div className="row between fmHeading">
        <h1>{path==='/settings/language'?'ภาษา':section[1]}</h1>
        {path==='/studio' && <A className="pill primary" href="/studio/quotes?new=1"><Plus size={17}/> ใบเสนอราคา</A>}
      </div>
      {(profileError||orderError||demoError||quoteError||chatError)&&<p role="alert">พื้นที่จัดเก็บไม่พร้อมใช้งาน การแก้ไขอาจหายเมื่อโหลดหน้าใหม่</p>}
      {path==='/studio'&&<Dashboard items={items} quotes={quotes} messages={messages}/>}
      {(path==='/studio/orders'||path==='/studio')&&<Orders items={items} move={move} short={path==='/studio'}/>}
      {path==='/studio/quotes'&&params&&<Quotes create={params.has('new')} target={params.get('to')} quotes={quotes} save={setQuotes} convert={convert}/>}
      {path==='/studio/inbox'&&params&&<Chat target={params.get('to')} messages={messages} save={setMessages}/>}
      {path==='/studio/profile'&&params&&<Editor person={profile} save={saveProfile} params={params}/>}
      {section[0]==='/settings'&&<Preferences language={path.endsWith('/language')}/>}
      <small className="fmNotice">ข้อมูลตัวอย่าง · การส่งข้อความ ใบเสนอราคา และสถานะงานเป็นการจำลอง ไม่มีการติดต่อหรือชำระเงินจริง</small>
    </section>
  </div>
}

// The final amount stays in the document for screen readers and intrinsic sizing.
// Only a purely visual overlay changes while the value counts up.
function Income({total}) {
  const node=useRef(null)
  const current=useRef(0)
  useLayoutEffect(()=>{
    const element=node.current
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    const from=current.current
    let frame
    function finish(){
      cancelAnimationFrame(frame)
      current.current=total
      delete element.dataset.counting
    }
    function sync(){
      if(reduced.matches||document.documentElement.dataset.motion==='off'||document.hidden)finish()
    }
    if(total===from || reduced.matches || document.hidden || document.documentElement.dataset.motion==='off'){
      finish()
      return
    }
    const start=performance.now()
    function step(now) {
      const t=Math.min(1,Math.max(0,(now-start)/730))
      if(t===1){finish();return}
      current.current=Math.round(from+(total-from)*(1-(1-t)**3))
      const next=money(current.current)
      if(element.dataset.counting!==next)element.dataset.counting=next
      frame=requestAnimationFrame(step)
    }
    step(start)
    reduced.addEventListener('change',sync)
    window.addEventListener('feemue:motion',sync)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      cancelAnimationFrame(frame)
      reduced.removeEventListener('change',sync)
      window.removeEventListener('feemue:motion',sync)
      document.removeEventListener('visibilitychange',sync)
    }
  },[total])
  return <strong className="fmIncome"><span ref={node} aria-hidden="true"/><span>{money(total)}</span></strong>
}

function Dashboard({items,quotes,messages}) {
  const total=items.filter(o=>o.status==='done').reduce((sum,o)=>sum+Number(o.price),0)
  const values=[
    ['รายได้จากงานที่จบ',total,'orders'],
    ['งานที่ต้องทำ',items.filter(o=>['new','progress'].includes(o.status)).length,'orders'],
    ['ใบเสนอราคา',quotes.length,'quotes'],
    ['บทสนทนา',Object.keys(messages).length,'inbox']
  ]
  return <><div className="fmStats">{values.map(([label,n,path],i)=><A href={'/studio/'+path} key={label} style={{'--fm-step':i}}>
    <small>{label}<ChevronRight size={15}/></small>{i===0?<Income total={n}/>:<strong key={n}>{n}</strong>}</A>)}</div>
    <div className="row between"><h2>งานล่าสุด</h2><A className="fmLink" href="/studio/orders">ดูทั้งหมด <ArrowRight size={16}/></A></div></>
}

function Disclosure({open,stages,state,children}){
  const stage=stages.indexOf(state)
  const [retained,retain]=useState(false)
  // Keep only the closing panel's contents for its fold, never the entire list.
  useLayoutEffect(()=>{
    if(open){retain(true);return}
    if(!retained)return
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off'){
      retain(false)
      return
    }
    const timer=setTimeout(()=>retain(false),260)
    return ()=>clearTimeout(timer)
  },[open,retained])
  return <div className="fmDrawer" data-open={open} inert={!open}>
    <div>{(open||retained)&&<div className="fmDetail">
      <div className="fmStage" data-done={stage===stages.length-1} aria-hidden="true">
        {stages.map((k,i)=><span key={k} data-active={i<=stage}/>)}
      </div>
      {children}
    </div>}</div>
  </div>
}
function Orders({items,move,short}) {
  const [filter,setFilter]=useState('')
  const [selected,setSelected]=useState('')
  const shown=short?items.slice(0,3):items.filter(o=>!filter||o.status===filter)
  return <>
    {!short&&<div className="fmFilters">{Object.entries({'':'ทั้งหมด',...status}).map(([id,label])=><button className={'pill '+(filter===id?'solid':'soft')} aria-pressed={filter===id} key={id} onClick={()=>{setFilter(id);setSelected('')}}>{label}</button>)}</div>}
    <div className="fmList" key={filter}>{shown.length===0&&<Empty>ยังไม่มีออเดอร์ในสถานะนี้</Empty>}
    {shown.map((o,i)=>{
      const p=byId(o.person)
      return <div key={o.id} style={{'--fm-step':Math.min(i,6)}}>
        <button className="fmOrder" onClick={()=>setSelected(o.id===selected?'':o.id)} aria-expanded={selected===o.id}>
          <Face person={p}/><span><strong>{o.title}</strong><small>{p.name} · {o.id}</small></span>
          <span key={o.status} className={'fmState '+o.status}>{status[o.status]||status.new}</span>
          <b>{money(o.price)}</b><ChevronRight size={17}/>
        </button>
        <Disclosure open={selected===o.id} stages={Object.keys(status)} state={o.status}>
          {o.note&&<p>{o.note}</p>}
          <div className="fmActions" data-stage={o.status}>
            <A className="pill line" href={'/studio/inbox?to='+p.id}><MessageCircle size={16}/> สนทนา</A>
            {steps[o.status]&&<button className="pill primary" onClick={()=>{move(o);setFilter('')}}>{steps[o.status]}</button>}
            {o.status==='done'&&<span role="status" className="fmLink"><CircleCheck size={18}/> จบงานแล้ว</span>}
          </div>
        </Disclosure>
      </div>
    })}</div>
  </>
}

function Quotes({create,target,quotes,save,convert}) {
  const [editing,edit]=useState(create?{person:byId(target).id}:null)
  const [chosen,choose]=useState(null)
  function submit(e) {
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(e.currentTarget))
    const id=editing.id || 'QT-'+Date.now().toString().slice(-8)
    save([{...fields,title:fields.title.trim(),price:Number(fields.price),id,status:'draft'},...quotes.filter(q=>q.id!==id)])
    choose(id)
    edit(null)
  }
  if(editing)return <form onSubmit={submit} className="fmForm">
    <label>ผู้รับ<select name="person" defaultValue={editing.person}>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>ชื่องาน<input required pattern=".*\S.*" name="title" maxLength={90} defaultValue={editing.title} placeholder="เช่น ออกแบบบรรจุภัณฑ์"/></label>
    <label>ราคา (บาท)<input type="number" name="price" min="1" max="100000000" required defaultValue={editing.price} placeholder="8,900"/></label>
    <label>รายละเอียดงาน<textarea name="note" maxLength={700} defaultValue={editing.note} placeholder="สิ่งที่จะส่งมอบ จำนวนครั้งที่แก้ไข และระยะเวลาทำงาน"/></label>
    <div className="fmActions"><button className="pill primary">บันทึกแบบร่าง</button><button className="pill soft" type="button" onClick={()=>edit(null)}>ยกเลิก</button></div>
  </form>
  return <>
    <button className="pill primary" onClick={()=>edit({person:byId(target).id})}><Plus size={18}/> สร้างใบเสนอราคา</button>
    <div className="fmList">
      {!quotes.length&&<Empty>เริ่มสร้างใบเสนอราคาแรกเพื่อระบุราคาและขอบเขตงาน</Empty>}
      {quotes.map((q,i)=><div key={q.id} style={{'--fm-step':Math.min(i,6)}} className={q.id===chosen?'fmPrinting':''}>
        <button className="fmOrder" aria-expanded={q.id===chosen} onClick={()=>choose(q.id===chosen?null:q.id)}>
          <Face person={byId(q.person)}/><span><strong>{q.title}</strong><small>{byId(q.person).name} · {q.id}</small></span>
          <span className={'fmState '+q.status} key={q.status}>{{draft:'แบบร่าง',sent:'ส่งแล้ว',accepted:'อนุมัติแล้ว'}[q.status]}</span><b>{money(q.price)}</b><ChevronRight size={17}/>
        </button>
        <Disclosure open={q.id===chosen} stages={['draft','sent','accepted']} state={q.status}>
          <p>{q.note}</p>
          <div className="fmActions" data-stage={q.status}>
            {q.status==='draft'&&<><button className="pill primary" onClick={()=>save(quotes.map(other=>other.id===q.id?{...q,status:'sent'}:other))}>จำลองส่งใบเสนอราคา</button>
            <button className="pill line" onClick={()=>edit(q)}>แก้ไข</button></>}
            {q.status==='sent'&&<button className="pill primary" onClick={()=>convert(q)}>จำลองอนุมัติและสร้างออเดอร์</button>}
            {q.status==='accepted'&&<A className="pill primary" href="/studio/orders">ดูออเดอร์</A>}
            <button className="pill line" onClick={()=>window.print()}><Printer size={16}/> พิมพ์</button>
          </div>
        </Disclosure>
      </div>)}
    </div>
  </>
}

function Chat({target,messages,save}) {
  const p=byId(target)
  const thread=messages[p.id]||[]
  const box=useRef(null)
  const [sent,setSent]=useState(-1)
  useEffect(()=>{box.current.scrollTop=box.current.scrollHeight},[thread.length])
  function send(e) {
    e.preventDefault()
    const input=e.currentTarget.elements.message
    if(!input.value.trim())return
    setSent(thread.length)
    save({...messages,[p.id]:[...thread,{text:input.value.trim(),time:new Date().toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})}]})
    input.value=''
    input.focus()
  }
  return <div className="fmChat">
    <div className="fmPeers">{[p,...people.filter(x=>x.id!==p.id)].map(person=><A className="row" key={person.id} href={'/studio/inbox?to='+person.id} aria-label={person.name} aria-current={p.id===person.id?'page':undefined}><Face person={person}/><span>{person.name}</span></A>)}</div>
    <div className="fmConversation">
      <div className="row between"><A href={p.profile}><strong>{p.name}</strong><small>{p.role}</small></A><A className="fmLink" href={'/studio/quotes?new=1&to='+p.id}><FileText size={16}/> ใบเสนอราคา</A></div>
      <div className="fmThread" ref={box} role="log">
        <A href={p.gig} className="fmService row"><span className="pic" style={{backgroundPosition:tile(p.i)}}/><span>{p.service}<small>{money(p.price)}</small></span></A>
        {!thread.length&&<p className="muted">ลองพิมพ์รายละเอียดงาน งบประมาณ และวันที่ต้องการใช้ไฟล์</p>}
        {thread.map((m,i)=><div className="fmBubble" data-sent={i===sent} key={i}>{m.text}<small>{m.time}</small></div>)}
      </div>
      <form className="row" onSubmit={send}><input name="message" required maxLength={1000} aria-label="ข้อความ" placeholder="พิมพ์ข้อความทดลอง…"/><button className="circle primary" aria-label="ส่งข้อความ" data-sent={sent>=0}><Send key={sent} size={18}/></button></form>
    </div>
  </div>
}

function Editor({person,save,params}) {
  const sample=params.get('sample')
  const [draft,change]=useState((sample!==null&&people[Number(sample)])||person)
  const [preview,toggle]=useState(params.get('preview')==='1')
  const [saved,show]=useState(false)
  const set=(field,value)=>{show(false);change({...draft,[field]:value})}
  const fields={name:'ชื่อที่แสดง',role:'อาชีพ',city:'เมือง',bio:'แนะนำตัว'}
  return <>
    <div className="fmActions"><button className={'pill '+(preview?'line':'solid')} onClick={()=>toggle(false)}><PencilLine size={16}/> แก้ไข</button><button className={'pill '+(preview?'solid':'line')} onClick={()=>toggle(true)}>ดูตัวอย่าง</button></div>
    {preview?<div className="fmPreview"><span className="pic" style={{backgroundPosition:tile(draft.i)}}/><Face person={draft}/><h2>{draft.name}</h2><strong>{draft.role} · {draft.city}</strong><p>{draft.bio}</p></div>:
    <form className="fmForm" onSubmit={e=>{
      e.preventDefault()
      const {i,name,role,city,bio}=draft
      save({i,name,role,city,bio})
      history.replaceState(history.state,'',location.pathname)
      show(true)
    }}>
      <div className="fmFaces">{people.map(p=><button type="button" key={p.id} aria-label={'รูป '+p.name} aria-pressed={draft.i===p.i} onClick={()=>set('i',p.i)}><Face person={p}/></button>)}</div>
      {Object.entries(fields).map(([key,title])=>{
        const Input=key==='bio'?'textarea':'input'
        return <label key={key}>{title}<Input value={draft[key]} required pattern=".*\S.*" maxLength={key==='bio'?450:48} onChange={e=>set(key,e.target.value)}/></label>
      })}
      <div className="fmActions"><button disabled={!Object.keys(fields).every(k=>draft[k]?.trim())} className="pill primary">บันทึกโปรไฟล์</button>{saved&&<span role="status" className="fmLink"><CircleCheck size={18}/> บันทึกแล้ว</span>}</div>
    </form>}
  </>
}

function Preferences({language}) {
  const [value,save,error]=useLocal('feemue.language','th')
  const current=languages.find(item=>item[0]===value)||languages[0]
  return <div className="fmForm">
    {language?<><p>เลือกภาษาของหน้าแนะนำ Feemue</p>{languages.map(([code,label])=><label className="row fmSetting" key={code}><input type="radio" name="language" checked={current[0]===code} onChange={()=>save(code)}/>{label}</label>)}
    {error&&<p role="alert">ไม่สามารถบันทึกได้</p>}
    <A className="pill primary" href={current[2]}>เปิดหน้าแนะนำ <ArrowRight size={17}/></A></>:
    <><A className="row fmSetting" href="/settings/language"><Globe size={18}/> ภาษาหน้าแนะนำ <span>{current[1]}</span><ChevronRight size={18}/></A>
    <A className="row fmSetting" href="/studio/profile"><UserRound size={18}/> แก้ไขโปรไฟล์ <span/><ChevronRight size={18}/></A>
    <A className="row fmSetting" href="/login"><PencilLine size={18}/> ลองโปรไฟล์อื่น <span/><ChevronRight size={18}/></A></>}
  </div>
}
