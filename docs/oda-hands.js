import {group,mesh,portrait,rod,PI,smooth} from './engine.js?v=27'
import {polish,grid,SKIN,CLOTH,PAINT} from './finish.js?v=27'
import {pairedPose} from './oda-pose.js?v=38'

const response=await fetch('./oda-pair.bin?v=38')
if(!response.ok)throw Error('Missing Oda hand pair')
const bytes=await response.arrayBuffer()
const [count,faces]=new Uint32Array(bytes,0,2)
const packed=new Int16Array(bytes,8,count*6)
const vertices=Float32Array.from(packed,(v,i)=>v/(i%6<3?100000:i%6<5?30000:20000))
const topology=new Uint16Array(bytes,8+packed.byteLength,3*faces)

// Fit the ragged hem of the scanned jacket under each buttoned band.
// Use a separate bind shape so the phone, open palms and seated pose
// keep their original sleeve geometry. No per-frame vertex copies.
export function tailoredSleeves({rest,bind,skin}){
 const shaped=rest.slice()
 for(let i=0;i<rest.length/7;i++){
  const bone=skin[i*8]
  if(bone!==4&&bone!==10)continue
  const k=i*7,m=16*(bone+1)
  const h=rest[k+1]/30000+bind[m+13]
  const x=rest[k]/30000+bind[m+12],z=rest[k+2]/30000+bind[m+14]
  if(h>.084||h<-.015)continue
  const tuck=1-smooth((h-.045)/.039)
  const scale=1-tuck*(1-Math.min(1,.033/Math.hypot(x,z)))
  shaped[k]=Math.round((x*scale-bind[m+12])*30000)
  shaped[k+1]+=Math.round(.010*tuck*30000)
  shaped[k+2]=Math.round((z*scale-bind[m+14])*30000)
 }
 return shaped
}

function cuff({elbow,hand,side},fabric){
 const sleeve=group(elbow,0,hand.position.y,0)
 const bands=[[.060,.040,.62],[.055,.049,1],[.053,.049,1.2],[.051,.048,.75],
  [.046,.048,1.12],[.009,.044,1.02],[.006,.044,.62],[.004,.045,1.25],[-.004,.044,1.1],[-.006,.031,.62],[-.004,.018,.50]]
 grid(sleeve,28,bands.length-1,(s,t)=>{
  const [h,r,value]=bands[Math.round(t*(bands.length-1))],angle=PI*2*s
  const seam=.0016*Math.cos(3*angle+22*h)+.0007*Math.sin(6*angle-8*h)
  return [Math.cos(angle)*(r*.90+seam),h+.002*Math.sin(2*angle),Math.sin(angle)*(r+seam),
    value*(1+seam*49),.083+.054*s,.55+.024*t]
 },0xeff4ff,CLOTH|128,fabric)
 const flap=group(sleeve)
 flap.rotation.y=side*.52
 const button=rod(flap,[side*.036,.022,0],[side*.044,.022,0],.008,0x141b25,16)
 polish(button,CLOTH)
 const top=group(flap,side*.044,.022,0)
 top.rotation.z=-PI*.5*side
 grid(top,16,4,(s,t)=>{
  const r=.00798*t
  return [r*Math.cos(2*PI*s),t===.75?.0013:0,r*Math.sin(2*PI*s),t===.75?1.3:.79]
 },0x1e2230,CLOTH|128)
 return sleeve
}
export function joinedHands(chest,limbs,fabric){
 const root=group(chest)
 polish(mesh(root,vertices,topology,portrait,0xe6eaed,128),SKIN)
 const cuffs=limbs.map(l=>cuff(l,fabric))
 const pose=pairedPose(root,limbs)
 function show(on){
  root.visible=on
  for(const sleeve of cuffs)sleeve.visible=on
  for(const {hand} of limbs)hand.visible=!on
 }
 show(false)
 return {root,show,pose}
}

// Round the edges of the original three lacquer inlays. These share
// the city's wet reflections and the existing chapter-three atlas.
export function lacquerTrim(root,texture,y,z,w,h,d,color){
 const outline=[[-.72,1],[-1,.62],[-1,-.65],[-.76,-1],[.76,-1],[1,-.65],[1,.62],[.72,1]]
 const rings=[[0,.72,.48],[.016,.98,1.6],[.051,1,1.06],[.94,1,1.06],[.984,.98,1.43],[1,.79,.82]]
 const verts=[],indices=[],n=outline.length
 for(const [v,scale,gain] of rings){
  for(let i=0;i<n;i++){
   const [x,t]=outline[i],j=verts.length/6,k=i===n-1?j-i:j+1
   verts.push(x*scale*w/2,y+h*(.5-v),z+t*scale*d/2,v,.246-.227*t,gain)
   if(j>=n)indices.push(j-n,k-n,j,k-n,k,j)
  }
 }
 const last=verts.length/6-n
 for(let i=1;i<n-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1)
 polish(mesh(root,verts,indices,texture,color,128),PAINT)
}
