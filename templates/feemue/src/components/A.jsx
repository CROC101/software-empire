import {link} from '../lib/base.mjs'
export default function A({href,...rest}){return <a href={href?.startsWith('/')?link(href):href} {...rest}/>}
