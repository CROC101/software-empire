import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {promisify} from 'node:util'
import {gzip} from 'node:zlib'
const root=resolve(import.meta.dirname,'public')
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.txt':'text/plain; charset=utf-8'}
export function createServerApp(){
  return createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,'http://localhost').pathname
      const name=pathname==='/'?'index.html':decodeURIComponent(pathname.slice(1))
      const path=resolve(root,name)
      const type=types[extname(path)]
      if(!['HEAD','GET'].includes(req.method)||!path.startsWith(root+sep)||!type||name.includes(':'))throw Error()
      let data=await readFile(path)
      const gzipOK=(req.headers['accept-encoding']||'').split(',').some(item=>{
        const [coding,q='q=1']=item.split(';').map(part=>part.trim())
        return coding.toLowerCase()==='gzip'&&Number(q.replace(/^q\s*=/i,''))>0
      })
      if((type.includes('json')||type.includes('svg')) && gzipOK){
        data=await promisify(gzip)(data)
        res.setHeader('Content-Encoding','gzip')
      }
      res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'Cache-Control':'no-cache','Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff'})
      res.end(req.method==='GET'?data:undefined)
    }catch{res.writeHead(404).end('Not found')}
  })
}
if(import.meta.main){
 const server=createServerApp()
 server.listen(Number(process.env.PORT||3230),'127.0.0.1',()=>console.log('Lingua • http://127.0.0.1:'+server.address().port))
}
