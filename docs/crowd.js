import {volume} from './actors.js?v=27'
import {art,tex,group,flat,canvas,PI,smooth,clamp} from './engine.js?v=27'
import {cue} from './sound.js?v=32'

const atlas=tex(art.evacuees,true),crowd=group()
const shade=tex(canvas(96,96,g=>{
 const v=g.createRadialGradient(48,48,1,48,48,48)
 v.addColorStop(0,'#030607ed');v.addColorStop(1,'#01060a00')
 g.fillStyle=v;g.fillRect(0,0,96,96)
}))
// Front-facing contour rings in source pixels, with shoulders, hips, knees
// and feet measured separately for each silhouette.
const atlasRigs=[
 {x:285,h:1.8,hip:454,head:[[9,270,299],[27,248,317],[57,232,336],[97,241,328],[143,255,316],[170,258,309]],
 trunk:[[131,250,317],[171,179,390],[233,184,382],[369,191,383],[418,156,391],[493,149,398],[515,185,365]],
 arm:[[170,93,15],[205,107,29],[305,129,26],[369,146,23],[447,158,22],[459,161,14],[490,165,18],[537,166,7]],
 leg:[[421,49,47],[506,48,49],[622,57,38],[661,62,35],[740,68,33],[844,71,31],[869,72,28,25],[892,80,34,63],[905,77,34,65]]},
 {x:679,h:1.59,hip:501,head:[[48,663,696],[72,636,717],[116,619,738],[158,630,728],[185,649,706],[204,652,704]],
 trunk:[[170,649,704],[205,589,773],[270,608,749],[355,595,760],[458,583,774],[530,574,785],[598,561,798],[611,641,730]],
 arm:[[199,84,15],[246,98,29],[330,115,25],[373,128,23],[460,144,21],[474,145,13],[503,153,15],[545,153,6]],
 leg:[[527,46,31],[593,48,32],[657,52,29],[684,57,29],[736,63,26],[836,61,17],[854,61,19,12],[894,62,26,57],[903,62,26,60]]},
 {x:1050,h:1.23,hip:549,head:[[180,1030,1071],[198,1013,1087],[261,985,1117],[300,997,1097],[327,1014,1081],[339,1030,1077]],
 trunk:[[296,1002,1092],[337,970,1129],[413,983,1118],[508,968,1130],[584,959,1140],[593,1021,1075]],
 arm:[[325,69,14],[365,84,23],[446,103,27],[477,115,26],[534,126,19],[549,132,13],[575,137,15],[607,138,6]],
 leg:[[561,36,38],[626,40,36],[692,42,32],[720,43,33],[775,48,30],[800,48,24],[866,49,21,12],[885,51,28,51],[902,53,27,53]]},
 {x:1429,h:1.68,hip:430,head:[[36,1417,1449],[53,1394,1460],[93,1382,1476],[137,1390,1467],[161,1408,1451],[182,1404,1450]],
 trunk:[[142,1395,1460],[191,1334,1521],[265,1354,1505],[356,1343,1515],[399,1335,1521],[463,1320,1533],[502,1330,1527]],
 arm:[[190,89,14],[226,99,24],[315,116,23],[365,129,21],[456,148,20],[478,151,13],[498,153,17],[540,157,6]],
 leg:[[407,49,50],[488,49,49],[613,48,38],[666,50,36],[734,55,37],[845,56,32],[863,51,20,18],[889,52,26,48],[905,52,23,52]]}
]
function runner(r,index){
 const root=group(crowd),hip=group(root),chest=group(hip)
 const scale=r.h/((905-r.head[0][0])*.001)
 hip.scale.setScalar(scale)
 const body=[r.x,r.hip],neck=[r.x,r.head.at(-2)[0]]
 function limb(parent,base,rows,depth){
  return volume(parent,base,rows,atlas,depth,0,.51,art.evacuees)
 }
 limb(chest,body,r.trunk,index===1?.76:.65)
 const head=group(chest,0,.001*(r.hip-neck[1]),.018)
 limb(head,neck,r.head,1.02)
 const limbs=[]
 for(const side of [-1,1]){
  const ring=([y,x,w,z])=>[y,r.x+side*x-w,r.x+side*x+w,z||0]
  function pair(parent,rows,mid,depth){
   const joint=i=>[r.x+side*rows[i][1],rows[i][0]]
   const a=joint(0),b=joint(mid)
   const upper=group(parent,.001*(a[0]-r.x),.001*(r.hip-a[1]),0)
   const lower=group(upper,.001*(b[0]-a[0]),.001*(a[1]-b[1]),0)
   let top=rows.slice(0,mid+1).map(ring),base=rows.slice(mid).map(ring)
   top.push([top.at(-1)[0]+13,top.at(-1)[1]+4,top.at(-1)[2]-4])
   limb(upper,a,top,depth);limb(lower,b,base,depth)
   return [upper,lower]
  }
  limbs.push([...pair(chest,r.arm,2,.93),...pair(hip,r.leg,2,1.06)])
 }
 const shadow=flat(root,0,.018,0,1.16,.82,shade,0x080a0c,8)
 shadow.noReflect=true
 let lastStep=-1
 return (time,recovery=null)=>{
  if(recovery){
   const {x,z,human,rise:k,pulse}=recovery
   root.visible=human
   if(!human)return
   root.position.set(x,0,z);root.rotation.y=.04*Math.sin(time+index)
   hip.position.y=(905-r.hip)*scale*.001*(.984+.016*k)
   chest.rotation.set(.17*(1-k)+.017*Math.sin(time*2+index),0,0)
   head.rotation.set(.23-.31*k+.038*Math.cos(time+index),.12*Math.sin(time*.7),.026)
   for(const [i,[arm,elbow,thigh,knee]] of limbs.entries()){
    const side=i?1:-1
    arm.rotation.set(-.38+.27*k,.04,-side*(.21-.085*k))
    elbow.rotation.x=-.22-(i?.48:.06)*k
    thigh.rotation.x=-.17*(1-k);knee.rotation.x=.30*(1-k)
   }
   // Keep the original opaque cutout and depth writes throughout.
   root.traverse(o=>{if(o.vertices&&o!==shadow)o.gain=.94+.88*pulse})
   return
  }
  const pass=[1.45,2.19,3.06,3.31][index],speed=[4.19,3.84,3.42,3.75][index]
  const delta=time-pass
  root.visible=delta<1.54
  if(!root.visible)return
  const stride=time*[9.88,10.52,12.72,10.27][index]+index*2.61
  const f=Math.sin(stride),swing=Math.cos(stride),side=[-1,1,-1,1][index]
  const turn=smooth((delta+1.8)/1.97)
  const x=[-1.98,1.26,-.54,.36][index]+turn*[-.21,.24,-.68,.61][index]
  root.position.set(x+f*.034,0,1.36+delta*speed)
  root.rotation.y=side*(.027+.139*Math.sin(turn*PI))
  chest.rotation.set(.23+.032*swing,-.23*f,-.072*f)
  head.rotation.set(-.216-.029*swing,.147*f,-.031*swing)
  hip.rotation.y=.077*f
  const lift=Math.abs(swing)
  hip.position.y=(905-r.hip)*scale*.001*(.927+.092*lift)
  shadow.opacity=.85-.27*lift
  for(let i=0;i<2;i++){
   const [arm,elbow,thigh,knee]=limbs[i],d=i?1:-1,k=f*d
   arm.rotation.x=.18+.87*k
   arm.rotation.z=-d*.166
   elbow.rotation.x=-1.19+.18*k
   thigh.rotation.x=-.25-.72*k
   knee.rotation.x=.27+.94*clamp(-d*swing)+.25*clamp(-k)
  }
  let step=Math.floor(stride/PI)
  if(step!==lastStep&&time>.08)cue('runner',clamp(1-Math.abs(delta)*.57,.04,1))
  lastStep=step
 }
}
const runners=atlasRigs.map(runner)
export function evacuate(time,active){
 crowd.visible=active
 if(active)for(const animate of runners)animate(time)
}
export {atlas as passengerTexture,atlasRigs}

export function survivors(time,positions){
 crowd.visible=!!positions
 if(positions)runners.forEach((animate,i)=>animate(time,positions[i]))
}
