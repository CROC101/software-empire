import {asset} from '../lib/base.mjs'
import {render} from '../site/frame.mjs'
export function Styles({names}){return names.map(n=><link key={n} rel="stylesheet" href={asset(n+'.css')} precedence="default"/>)}
export default function Site({row}){
 const page=render(row)
 return <><Styles names={['base','site','editorial','motion']}/>
 <div lang={page.lang} className="sitepage" dangerouslySetInnerHTML={{__html:page.markup}}/>
 <script defer src={asset('site.js')}/>{row.kind==='contact'&&<script defer src={asset('editorial.js')}/>}</>
}
