// One persistent rig per slot. The front slot falls while the survivors
// advance. Neither their mesh nor the phase of their walk gets reassigned.
export const groupSize=10,arrivalSeconds=5.6
const lanes=[0,-2.29,2.32,-2.12,2.27,-1.81,1.94,-1.24,1.51,-.50]
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const mix=(a,b,k)=>a+(b-a)*k
export function formation(done,clock=0,advance=0,arrival=1){
 if(done>=2*groupSize)return []
 const first=done%groupSize,second=done>=groupSize,walk=ease((clock-.81)/1.34)
 const actors=[]
 for(let slot=first;slot<groupSize;slot++){
  const rank=slot-first,front=rank===0
  const lane=lanes[slot]*(second?-1:1)
  const depth=front?3.93+2.07*advance:3.93-1.16*(rank-walk)
  const enter=ease((arrival-.028*slot)/(1-.028*slot))
  // Start behind the two returns of the rear wall. Emerging actors cross
  // the doorway in pairs, then fan out once both shoulders have cleared it.
  const side=slot%2?1:-1
  const row=Math.floor(slot/2)
  const entry=side*(2.02+.84*(row%2))
  const door=side*.59
  const centre=second?-.12:.12
  const x=front?centre:rank===1?mix(lane,centre,walk):lane
  const z=mix(-12.14-.52*row,depth,enter)
  const approach=mix(entry,door,ease((arrival-.028*slot)/.16))
  actors.push({slot,front,x:mix(approach,x,ease((z+10.18)/3.45)),z})
 }
 return actors
}
