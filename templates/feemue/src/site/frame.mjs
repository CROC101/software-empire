import {selling,words,icon,jump} from './selling.mjs'
import {languagePath,routes} from '../shared/catalog.mjs'
import {link} from '../lib/base.mjs'
import {editorial} from './editorial.mjs'
const brand='<a class="logo" href="/th/selling" aria-label="Feemue"><i>Feemue</i></a>'
export function render(row){
 const l=row.lang,t=words[l],base=l==='en'?'':'/'+l
 const labels={th:['เกี่ยวกับเรา','สำรวจ','บทความ','ติดต่อเรา','ความเป็นส่วนตัว','ข้อกำหนด','เทมเพลตสาธิต · ข้อมูลและโปรไฟล์เป็นตัวอย่าง'],en:['About','Explore','Blog','Contact','Privacy','Terms','Local demo · Example profiles and transactions'],id:['Tentang','Jelajahi','Blog','Kontak','Privasi','Ketentuan','Demo lokal · Profil dan transaksi contoh']}[l]
 const langs=`<details class="lang"><summary class="pill plain">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20',18)}${l.toUpperCase()}${icon('m6 9 6 6 6-6',14)}</summary><div class="langbox">${[['th','ภาษาไทย'],['en','English'],['id','Indonesia']].map(([x,n])=>`<a aria-current="${l===x}" href="${languagePath(row,x)}">${n}</a>`).join('')}</div></details>`
 const header=`<a href="#page" class="skip">Skip</a><header class="bar row between">${brand.replace('/th/selling',base+'/selling')}${row.kind==='selling'?'':`<nav class="navlinks"><a href="/explore">${labels[1]}</a><a href="${base}/about">${labels[0]}</a><a href="${base}/blog">${labels[2]}</a></nav>`}<div class="row"><button id="fmMotionToggle" class="circle plain" aria-label="Motion" aria-pressed="true"><i></i><i></i><i></i><i></i></button>${langs}<a href="/login" class="pill solid">${t[0]}</a></div></header>`
 const footer=`<footer class="footer wrap">${brand}${['/about','/explore','/blog','/contact','/legal-center/privacy-policy','/legal-center/terms-of-service'].map((s,i)=>`<a href="${s==='/explore'?s:base+s}">${labels[i]}</a>`).join('')}<a href="https://fastwork.co" target="_blank" rel="noopener">${({th:"แรงบันดาลใจจาก",en:"Inspired by",id:"Terinspirasi dari"})[l]} Fastwork</a><small>${labels[6]}</small></footer>`
 const main=row.kind==='selling'?selling(l):editorial(row,routes)
 const markup=(header+'<main id="page">'+main+'</main>'+footer).replace(/href="(\/[^"]*)"/g,(_,p)=>'href="'+link(p)+'"')
 return {lang:l,title:row.kind==='selling'?'Feemue · '+t[1]+' '+t.slice(2,5).join(''):row.title+' · Feemue',markup}
}
