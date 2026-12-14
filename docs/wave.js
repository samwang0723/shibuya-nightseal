// Each arrival has a persistent identity. A seal reserves its target until
// impact, so a simultaneous assist can only affect a different creature.
export const waveSize=20,maxAssists=12
export const enemyType=i=>(Math.floor(i/5)*2+i%5)%3
const interval=()=>2+2*Math.random()
export function newWave(size=waveSize,assists=maxAssists){
 const enemies=Array.from({length:size},(_,i)=>{
  const row=Math.floor(i/5),col=i%5
  const lane=[0,-1.44,1.48,-2.85,2.84][col]
  return {id:i,type:enemyType(i),lane,depth:10.4+row*2.74+.5*Math.sin(7*i)+Math.abs(lane)*.32,
   speed:(i%4===1||i%7===0?2.93:1.44)+.27*Math.sin(4.8*i),side:lane,died:null,by:null,
   cycle:(i*.618)%1,clock:i*1.73,pace:0,hit:-1}
 })
 return {enemies,assists,time:0,since:99,next:interval(),oda:0,hero:0,locked:null}
}
export const totalDown=w=>w.oda+w.hero
export function reserveTarget(w){
 if(w.locked)return w.locked
 const rank=e=>e.depth+.67*Math.abs(e.side)
 w.locked=w.enemies.filter(e=>!e.by).sort((a,b)=>rank(a)-rank(b))[0]??null
 return w.locked
}
function remove(w,e,by){
 if(!e||e.by)return null
 e.by=by;e.died=w.time;w[by]++
 return e
}
export function resolveSeal(w){
 const e=w.locked
 w.locked=null
 return remove(w,e,'hero')
}
export function advanceWave(w,dt){
 w.time+=dt;w.since+=dt
 // Queue behind the next living member of the same file. Neighbouring
 // columns converge as space opens, leaving room for Oda on the left.
 const tail=w.tail??(w.tail=new Map())
 tail.clear()
 for(const e of w.enemies){
  if(e.by)continue
  const stop=Math.max(tail.get(e.lane)??0,2.35+Math.abs(e.lane)*.98)
  const previous=e.depth
  if(e!==w.locked){
   const gap=Math.max(0,e.depth-stop)
   e.depth-=Math.min(gap,e.speed*dt*Math.min(1,gap*2))
   e.side=e.lane*(.86+.14*Math.min(1,e.depth/10))+.15*Math.sin(e.cycle*2*Math.PI)*Math.min(1,e.pace)
  }
  // Pace derives from actual travel, so a blocked lane settles to idle.
  const travel=previous-e.depth
  e.pace+=((dt>0?travel/dt:0)-e.pace)*(1-Math.exp(-dt*10))
  e.cycle+=travel/(1.49+.36*Math.min(1,Math.max(0,e.pace-1.5)))
  e.clock+=dt
  e.hit=w.attacker===e?w.time-w.hitAt:-1
  tail.set(e.lane,e.depth+1.55)
 }
 if(w.time<w.next||w.oda>=w.assists||totalDown(w)>=w.enemies.length-1)return null
 const rank=e=>e.depth+.45*Math.abs(e.side+1.55)
 const victim=w.enemies.filter(e=>!e.by&&e!==w.locked).sort((a,b)=>rank(a)-rank(b))[0]
 if(!victim)return null
 w.since=0;w.next=w.time+interval()
 return remove(w,victim,'oda')
}
