import {people} from './people.mjs'
import {topics,features} from '../site/editorial.mjs'

const langs={th:0,en:1,id:2}
const say=(s,l)=>s.split('|')[langs[l]]
export const routes=[]
const add=(path,kind,title,owner='site',lang='th')=>routes.push({path,kind,title,owner,lang,key:path})

for(const l of Object.keys(langs)){
 const at=l==='en'?'':'/'+l,put=(path,kind,title)=>add(at+path,kind,say(title,l),'site',l)
 put('/selling','selling','ขายงาน|Sell your work|Jual karyamu')
 put('/about','about','เกี่ยวกับเรา|About|Tentang')
 put('/contact','contact','ติดต่อเรา|Contact|Kontak')
 put('/legal-center/terms-of-service','legal','ข้อกำหนดการใช้บริการ|Terms of Service|Ketentuan Layanan')
 put('/legal-center/privacy-policy','legal','นโยบายความเป็นส่วนตัว|Privacy Policy|Kebijakan Privasi')
 put('/legal-center/cookie-policy','legal','นโยบายคุกกี้|Cookie Policy|Kebijakan Cookie')
 put('/blog','blog','บทความ|Blog|Blog')
 put('/blog/latest-posts','latest','บทความล่าสุด|Latest stories|Artikel terbaru')
 put('/blog/author/feemue-editorial','author','ทีมบรรณาธิการ|Feemue Editorial|Redaksi Feemue')
 for(const [key,title] of Object.entries(topics))if(features.some(f=>f[2].split(' ').includes(key)))put('/blog/categories/'+key,'category',title)
 for(const f of features)put('/blog/'+f[0],'article',f[3])
}
for(const [path,kind,title] of [
 ['/explore','explore','สำรวจ'],['/inspire','inspire','Inspire'],['/saved','saved','รายการที่บันทึก'],['/login','login','เริ่มต้นใช้งาน'],
 ['/studio','office','ภาพรวม'],['/studio/orders','office','ออเดอร์'],['/studio/quotes','office','ใบเสนอราคา'],['/studio/inbox','office','ข้อความ'],['/studio/profile','office','แก้ไขโปรไฟล์'],
 ['/settings','settings','ตั้งค่า'],['/settings/language','settings','ภาษา'],
])add(path,kind,title,'app')
for(const p of people){
 add(p.profile,'profile',p.name,'app')
 add(p.gig,'gig',p.service,'app');add(p.more.gig,'gig',p.more.service,'app')
 add(p.post,'post',p.project,'app');add(p.more.post,'post',p.more.project,'app')
}
export const byPath=new Map(routes.map(r=>[r.path,r]))
export function languagePath(row,lang){
 const path=(lang==='en'?'':'/'+lang)+row.path.replace(/^\/(th|id)(?=\/)/,'')
 return byPath.has(path)?path:(lang==='en'?'':'/'+lang)+'/selling'
}
export function model(row){
 const own=row.path.match(/^\/user\/[^/]+/)?.[0]
 const list=own?routes.filter(r=>r.path.startsWith(own+'/')):['explore','inspire','saved'].includes(row.kind)?routes.filter(r=>r.path.startsWith('/user/')):[]
 const pick=({title,path,kind})=>({title,path,kind})
 return {row:pick(row),list:list.map(pick)}
}
