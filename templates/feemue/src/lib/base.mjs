// The static export can live in a sub folder (TEMPLATE_BASE), so every internal link goes through here.
export const base=process.env.TEMPLATE_BASE||''
export const asset=name=>base+'/assets/'+name
export function link(to){
 const [,path,rest]=to.match(/^([^?#]*)(.*)$/)
 return base+path+(path.endsWith('/')?'':'/')+rest
}
