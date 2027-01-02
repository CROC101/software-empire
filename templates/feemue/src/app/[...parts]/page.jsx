import Site,{Styles} from '../../components/Site'
import Studio from '../../components/Studio'
import {routes,byPath,model} from '../../shared/catalog.mjs'
import {render} from '../../site/frame.mjs'
export const dynamicParams=false
export const generateStaticParams=()=>routes.map(r=>({parts:r.path.slice(1).split('/')}))
const find=async params=>byPath.get('/'+(await params).parts.join('/'))
export async function generateMetadata({params}){const row=await find(params);return {title:row.owner==='site'?render(row).title:row.title+' · Feemue'}}
export default async function Page({params}){
 const row=await find(params)
 return row.owner==='site'?<Site row={row}/>:<><Styles names={['studio','office','base','motion']}/><Studio {...model(row)}/></>
}
