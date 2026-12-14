// One coordinate system shared by the train model, walking and collision.
// s is distance from the centre of car 3, x is measured across its aisle.
export const halfCar=6.36,bridge=1.08,spacing=2*halfCar+bridge
export const doors=[halfCar,halfCar+spacing],womanAt=spacing*2+1.5
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const smooth=t=>t*t*(3-2*t)
export function aisle(){
 return {x:-.10,s:.42,progress:[0,0],opened:0,steps:0,bob:0,turn:0}
}
export const carNumber=s=>3-clamp(Math.floor((s+spacing*.5)/spacing),0,2)
export function canOpen(a){
 const dist=doors[a.opened]-a.s
 return dist>0&&dist<=1.94
}
export function openNext(a){
 if(!canOpen(a))return false
 a.opened++
 return true
}
export function moveInTrain(a,dt,side,forward,yaw,sprint=false){
 for(let i=0;i<a.opened;i++)a.progress[i]=Math.min(1,a.progress[i]+dt/1.03)
 const speed=dt*(sprint?3.6:2.02)/Math.max(1,Math.hypot(side,forward))
 let s=clamp(a.s+(forward*Math.cos(yaw)+side*Math.sin(yaw))*speed,-halfCar+.43,womanAt-1.79)
 let limit=.506
 for(let i=0;i<doors.length;i++){
   const d=doors[i]
   if(a.progress[i]<.87)s=Math.min(s,d-.64)
   // Taper the capsule into the rubber bellows on both approaches.
   const gap=Math.max(0,d-s,s-(d+bridge))
   limit=Math.min(limit,.298+.208*smooth(Math.min(1,gap/.92)))
 }
 const x=clamp(a.x+(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,-limit,limit)
 const moved=Math.hypot(s-a.s,x-a.x)
 const prev=a.steps
 a.steps+=moved*(sprint?3.13:4.21)
 a.x=x;a.s=s
 a.bob+=((moved>.0002?Math.sin(a.steps):0)-a.bob)*(1-Math.exp(-12*dt))
 if(a.turn||s>womanAt-3.24)a.turn+=dt
 return Math.floor(a.steps/Math.PI)>Math.floor(prev/Math.PI)
}
export function doorFraction(a,i){
 const t=a.progress[i]
 return smooth(clamp((t-.08)/.92,0,1))
}
