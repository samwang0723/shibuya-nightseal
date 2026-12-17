import {mesh,smooth} from './engine.js?v=27'

// Bind-space guides in mm. The two edges follow the cheek and the ear.
// Vary length, curl and thickness between wet clumps, then add loose strands.
const inner=[[4,725,85],[28,707,97],[45,684,91],[50,655,83],[51,627,80],
 [50,601,78],[45,575,75],[42,549,72],[49,504,67],[46,471,65]]
const outer=[[8,733,57],[43,713,73],[64,689,59],[71,655,45],[70,627,35],
 [66,595,29],[64,571,34],[54,536,39],[52,510,46],[60,471,41]]
const {sin,cos}=Math
function point(guide,i,t){
 const a=guide[i-1]||guide[i],b=guide[i],c=guide[i+1],d=guide[i+2]||c
 return b.map((x,k)=>x+.5*t*(c[k]-a[k]+t*(2*a[k]-5*x+4*c[k]-d[k]+t*(3*(x-c[k])+d[k]-a[k]))))
}
export function sideLocks(head){
 const locks=[]
 for(const side of [-1,1]){
  const v=[],indices=[]
  function strand(offset,width,length,seed,fine){
   const start=v.length/6,steps=fine?26:31,n=fine?3:5
   for(let j=0;j<=steps;j++){
    const t=j/steps,u=t*length,i=Math.floor(u)
    const a=point(inner,i,u-i),b=point(outer,i,u-i)
    const w=offset+.049*sin(1.82*u+seed)+.034*sin(u*.97+side)+.08*cos(u*.94+seed)
    const [x,y,z]=a.map((q,k)=>q+(b[k]-q)*w)
    const taper=smooth(t*9)*(1-smooth((t-.58)/.42))**(fine?.38:.62)
    const r=width*(.021+.979*taper)
    const curl=smooth((u-4)/4)
    // The left side tucks under the crescent. The opposite side falls loose.
    const bend=side<0?8*sin(w*Math.PI*.82):0
    const lift=(fine?2.6:0)+1.35*cos(seed+u)+bend
    const wet=.22+.78*cos(2.26*u+.9*sin(seed))**8
    const tone=.84+.22*sin(3.47*seed)
    const root=1-smooth((u-1)/1.6)
    const sweep=root*smooth(u/.74)*(1-smooth((offset+.2)/.3))
    for(let m=0;m<n;m++){
     const f=m*2/(n-1)-1
     const ridge=(1-f*f)*r*.38
     const X=x+lift*.65+ridge+f*r*(.62-.4*root)+curl*(5*sin(seed+u)+side+5*cos(seed))-sweep*5
     const Z=z+lift*.76+ridge-f*r*.84+curl*6*cos(seed+u)+sweep*3
     const light=tone*(.39+.34*(1-f*f)+wet*(m===1?1.28:m===2?.38:.06))
     v.push(side*X*.001,(y-720+root*f*r-sweep*9)*.001,(Z+12.75)*.001,0,0,light)
     if(j&&m){
      const k=start+j*n+m
      indices.push(k-n-1,k-1,k,k-n-1,k,k-n)
     }
    }
   }
  }
  for(let j=0;j<9;j++){
   const seed=3.61*j+side
   strand(.051+.109*j,3.61+1.04*sin(seed),7.16+1.37*cos(seed),seed,false)
  }
  for(let j=0;j<11;j++){
   const seed=5.39*j+side
   strand(-.074+.096*j,.66+.21*sin(seed),6.76+1.64*cos(seed),seed,true)
  }
  strand(-.104,.84,6.44+side*.22,side*2.45,true)
  strand(-.158,.43,3.93+side*.41,.48+side*1.7,true)
  strand(-.123,.59,4.59+side*.36,.8+side*.72,true)
  // Pivot at 720 mm on the skull. Only the rigid transform changes per frame.
  const lock=mesh(head,v,indices,0,0x1b212b,128)
  lock.position.y=.15259
  lock.resident=true
  locks.push(lock)
 }
 return (time,lunge,resting)=>{
  for(let i=0;i<locks.length;i++){
   const o=locks[i]
   o.rotation.z=resting?0:.007*sin(time*2.6+i)+.015*lunge
   o.rotation.x=resting?0:.007*sin(time*3.3+i)+.035*lunge
  }
 }
}
