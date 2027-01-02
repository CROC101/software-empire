import Site from '../components/Site'
import {byPath} from '../shared/catalog.mjs'
import {render} from '../site/frame.mjs'
const row=byPath.get('/th/selling')
export const metadata={title:render(row).title}
export default function Page(){return <Site row={row}/>}
