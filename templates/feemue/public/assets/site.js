const all=(s,el=document)=>Array.from(el.querySelectorAll(s))
const one=s=>document.querySelector(s)
const choose=(items,item)=>items.forEach(x=>x.setAttribute('aria-pressed',String(x===item)))
all('[data-job]').forEach(b=>b.onclick=()=>{
  choose(all('[data-job]'),b)
  all('[data-sample]').forEach(el=>el.hidden=el.dataset.sample!==b.dataset.job)
})
all('[data-tab]').forEach(b=>b.onclick=()=>{
  const group=b.closest('article')
  choose(all('[data-tab]',group),b)
  all('.samplepanel',group).forEach((el,i)=>el.hidden=i!==Number(b.dataset.tab))
})
if(one('#amount')){
 const update=()=>{
  const fee=Number(one('[data-fee][aria-pressed=true]').dataset.fee), n=Number(one('#amount').value)
  one('#pay').textContent='$'+n.toLocaleString('en-US')
  one('#rate').textContent=fee?'10%':'0%'
  one('.cut').style.setProperty('--share',(100-fee*10)+'%')
  one('#earn').textContent='$'+(n-fee*n*.1).toLocaleString('en-US')
 }
 all('[data-fee]').forEach(b=>b.onclick=()=>{choose(all('[data-fee]'),b);update()})
 one('#amount').oninput=update
}
document.addEventListener('click',e=>all('details.lang[open]').forEach(m=>{if(!m.contains(e.target))m.open=false}))
document.addEventListener('keydown',e=>{if(e.key==='Escape')all('details.lang[open]').forEach(m=>{m.open=false;m.querySelector('summary').focus()})})
if(one('#query')){
 const q=one('#query'),f=one('#kind'),c=one('#found')
 function filter(){
   let n=0
   all('[data-key]').forEach(row=>{
     row.hidden=!row.dataset.key.toLowerCase().includes(q.value.trim().toLowerCase())||(f&&f.value&&f.value!==row.dataset.kind)
     if(!row.hidden)n++
   })
   c.textContent=n
 }
 q.oninput=filter
 if(f)f.onchange=filter
 filter()
}
