// Extract oriented boundary edges. Each interior edge has a reversed mate.
export function cuffBoundary(v,ix){
 const count=v.length/6,edges=new Map()
 for(let j=0;j<ix.length;j+=3)for(let a=0;a<3;a++){
  const p=ix[j+a],q=ix[j+(a+1)%3]
  if(!edges.delete(q*count+p))edges.set(p*count+q,[p,q])
 }
 return [...edges.values()].filter(([p,q])=>v[6*p+1]>.02&&v[6*q+1]>.02)
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const edge=x=>Math.min(.999,Math.max(.001,x))
export function inkCoordinates(x,y,z){
 return [
  edge(.497+x/(.164+.069*smooth(-y/.089))),
  edge((.113-y)/.294),
  smooth((z+.014)/.024)*smooth((.128-y)/.037)
 ]
}
export function coverage(t,v,weight){
 return weight*smooth((t-v*.92+.015)*7.4)
}
export const floorAfter=i=>11-Math.floor(i/2)
