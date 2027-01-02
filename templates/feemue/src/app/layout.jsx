import {asset} from '../lib/base.mjs'
export const metadata={title:'Feemue',robots:{index:false},icons:{icon:asset('icon.svg')}}
export const viewport={width:'device-width',initialScale:1}
const motion='try{if(localStorage.getItem("feemue.motion")==="off")document.documentElement.dataset.motion="off"}catch{}'
export default function Layout({children}){
 return <html lang="th" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:motion}}/></head>
 <body>{children}<script defer src={asset('motion.js')}/></body></html>
}
