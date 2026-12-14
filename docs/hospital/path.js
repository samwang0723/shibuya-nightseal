import {boardingPose,deck,steps,heroMetres} from '../sequence.js?v=31'
const {PI,sin,cos,min,max,sqrt}=Math
const clamp=x=>max(0,min(x,1)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,t)=>a+(b-a)*t

// Seat, aisle, threshold, both treads, then the roof. The hero leaves
// the near seat first. Oda waits for the aisle before crossing it.
export function leave(t,hero){
 const pose=boardingPose(9.42,hero)
 const u=max(0,t-(hero?0:1.02)),start=hero?.88:1.13
 const s=u-start,rise=ease(u/.54),turn=ease((u-.28)/.55)
 const run=clamp((s-1.42)/(4.95-start-(hero?0:1.02)-1.42))
 const {x:seat,z:lane}=pose
 const x=s<0?mix(seat,-1.01,ease((u-.26)/(start-.26))):
  s<1.42?-1.01-1.71*s/1.42:mix(-2.72,hero?-7.14:-5.96,run)
 const z=mix(lane,hero?.08:-.43,ease(u/.82))+(hero?.04:-.99)*ease(run)
 const y=deck-.402*ease((s-.07)/.49)-.403*ease((s-.54)/.45)-.4*ease((s-.98)/.42)
 const feet=pose.feet.map((f,j)=>{
  const plants=j?[[.02,.48,...steps[1]],[.91,1.38,-2.67,0]]:[[.48,.93,...steps[0]],[1.36,1.82,-3.12,0]]
  let px=j?-1.06:-.88,py=deck,lift=0
  for(const [a,b,X,Y] of plants){
   const k=clamp((s-a)/(b-a))
   px=mix(px,X,ease(k));py=mix(py,Y,ease((k-.42)/.58))
   lift+=.086*sin(k*PI)
  }
  // Cross the aisle with short planted steps before reaching for the
  // sill. A far-seat ankle cannot already be on the opposite threshold.
  const cross=ease((u-.23)/(start-.23))
  const shuffle=(1-rise)*f.ahead+(j?1:-1)*.15*sin(cross*PI*(hero?2:4))
  const ahead=mix(shuffle,x-px,ease((s+.18)/.18)),up=py-y+lift
  return {ahead,ankle:ahead-(hero?.068*turn:0),up,toe:lift}
 })
 const duck=rise*(1-ease((s-.31)/.89)),blend=1-ease((s-1.32)/.4)
 let h=mix(pose.hipHeight,(hero?.748*heroMetres:.775)-.082*duck,rise)
 const span=hero?.765*heroMetres:.799
 if(blend)for(const f of feet)h=min(h,f.up+sqrt(max(0,span**2-max(Math.abs(f.ahead),Math.abs(f.ankle))**2)))
 return {...pose,x,y,z,feet,blend,duck,hipHeight:h,sit:1-rise,turn:1-turn,
  lean:.08+.31*duck+.18*sin(PI*rise),heading:PI/2+PI/2*turn-(hero?.02:.4)*sin(PI*run)}
}

// A route position is an arc length, including the semicircular landing.
// The outside lane keeps Oda clear of the centre rail at each switchback.
const radius=1.14,straight=4.2,turnLength=radius*PI
export const flightLength=straight+turnLength
export const leadTime=.86
export const flightSeconds=i=>i===7?2.59:3.31
export function stairsPoint(i,d,lane=0){
 if(d>=flightLength&&i<7)return stairsPoint(i+1,d-flightLength,lane)
 const s=i%2?-1:1,r=radius-lane
 if(d<=straight||i===7){
  const run=max(0,min(d,straight))
  return {x:-s*r,y:-1.7*(i+run/straight),z:s*(2.1-d),angle:-i*PI,slope:d>=0&&d<straight?.405:0}
 }
 const a=(d-straight)/radius
 return {x:-s*r*cos(a),y:-1.7*(i+1),z:-s*(2.1+r*sin(a)),angle:-i*PI-a,slope:0}
}
export function stairFrame(i,t){
 const d=t<0?t*1.6:clamp(t/flightSeconds(i))*(i===7?straight:flightLength)
 const camera=stairsPoint(i,d,.19)
 const lead=stairsPoint(i,d+1.56,-.64)
 const look=stairsPoint(i,d+1.73,.2)
 const heading=Math.atan2(camera.x-look.x,camera.z-look.z)
 return {camera,lead,heading,phase:i*flightLength+d}
}
