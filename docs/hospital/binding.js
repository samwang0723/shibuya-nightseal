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

// Dimensions in metres. Anchor the furniture to the walkable floor, independent
// of the height of the photographic horizon and of the combat camera.
export const labScale=Object.freeze({
 wall:3.94,bench:3.12,worktop:.90,thickness:.045,
 stoolHeight:.48,seatRadius:.18,footRadius:.245,roller:.028,rimDrop:.019,
 tableHeight:.84,tableWidth:1.52,tableDepth:.76,tableZ:-14.28
})

// On its side, the widest seat ring and the bottom roller share the ground
// plane. The roller is circular in the tipping plane, so its radius is a
// constant offset while the arm of the base rotates.
export function tippedStool({seatRadius,footRadius,stoolHeight,roller,rimDrop}=labScale){
 const run=stoolHeight-rimDrop-roller,spread=footRadius-roller-seatRadius
 const tilt=Math.atan2(spread,run)+Math.asin(roller/Math.hypot(run,spread))
 const lift=seatRadius*Math.cos(tilt)+(stoolHeight-rimDrop)*Math.sin(tilt)
 return {angle:Math.PI/2+tilt,lift}
}
export const caseRestY=labScale.tableHeight+.0005 // Offset of the case's rubber feet below its origin.
