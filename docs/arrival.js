// Omotesando is in the same moving track frame as the cab. X follows the
// line. Z measures distance from the platform edge, toward the tiled wall.
import {PI,group,mesh,xy,box,flat,rod,light,glow} from './engine.js?v=24'
import {stairs,tread,flights,top,riser} from './avenue-path.js?v=24'
import {officer,atlas} from './oda.js?v=24'
import {spacing} from './crossing.js?v=24'
import {grid,CLOTH} from './finish.js?v=24'
const S=PI/2
export const seats=group()
export let transferHall
function shadow(p,x,z,w,h){
 const shade=flat(p,x,.022,z,w,h,glow,0x031015,8)
 shade.opacity=.96
}
const face=[2057/4096,1875/2732,4088/4096,2630/2732]
export function omote(parent,tile){
 const hall=group(parent)
 hall.rotation.y=0
 // Seat front faces the camera. The character pivots sit above the cushion.
 hall.add(seats)
 seats.position.set(0,0,3.92);seats.rotation.y=PI
 const overshoot=[]
 const animate=officer(hall)
 for(let i=-5;i<=3;i++){
  const x=i*4.21,bay=group(hall)
  if(i>1)overshoot.push(bay)
  xy(bay,x,0,2.39,4.219,4.81,tile,0x93a0a5,0,[.002,.002,.49,.49]).rotation.x=-S
  xy(bay,x,3.16,2.38,4.22,4.8,tile,0xb0ada0,0,[.51,.008,.994,.491]).rotation.x=S
  const tactile=xy(bay,x,.009,.686,.46,4.215,tile,0xeebe50,0,[.506,.509,.649,.996])
  tactile.rotation.set(-S,0,S)
  box(bay,x,.012,.177,4.21,.012,.065,0xd99740)
  // Offset glazed subway tile courses. Narrow bevels catch the strip lights.
  box(bay,x,1.56,4.691,4.21,3.16,.046,0x465357)
  const v=[],ix=[]
  for(let row=0;row<16;row++)for(let j=0;j<10;j++){
   const ox=x-2.105+.421*(j+.5),oy=.198*(row+.5)
   const brightness=.7+.19*Math.sin(oy*.88)+.046*Math.sin(143*row+j*17.3)
   const n=v.length/6
   for(const [z,pad] of [[4.669,0],[4.651,.005],[4.649,.009]]){
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const k=v.length/6,q=(k-n)%4===3?k-3:k+1
     v.push(ox+a*(.209-pad),oy+b*(.0975-pad),z,0,0,brightness*(pad===0?.77:pad===.005?1+.17*b:1+.018*b))
     if(pad)ix.push(k-4,q-4,k,q-4,q,k)
    }
   }
   ix.push(n+8,n+9,n+10,n+8,n+10,n+11)
  }
  mesh(bay,v,ix,0,0x9daba9)
  for(const [y,h,c] of [[.174,.321,0x263440],[1.54,.117,0x544d6b],[1.62,.014,0xa8a4a7],[2.95,.431,0x253847]]){
   box(bay,x,y,4.62,4.21,h,.069,c)
  }

  for(const z of [.83,3.13]){
   box(bay,x,3.029,z,4.21,.165,.353,0x2c3947)
   for(const d of [-1,1]){
    box(bay,x+d*.996,2.931,z,1.902,.047,.189,0xf5f1d9).gain=1.65
    light(bay,x+d*.996,2.84,z,3.31,.58,0xafdffe,.36)
   }
   const pool=flat(bay,x,.013,z,5.67,2.31,glow,0xeacab3,4)
   pool.opacity=.22
  }
  if(i%2===0){
   box(bay,x,2.024,4.545,2.589,.992,.142,0x1f2934)
   box(bay,x,2.024,4.471,2.548,.952,.023,0x626973)
   box(bay,x,2.024,4.453,2.532,.939,.036,0x131a22)
   xy(bay,x,2.024,4.432,2.485,.911,atlas,0xffffff,PI,face).gain=.84
   light(bay,x,2.53,4.352,2.993,.298,0xffe4ac,.16)
  }else{
   for(let j=-1;j<=1;j++){
    const u=(j+1)*.148+.044
    box(bay,x+j*.934,1.36,4.531,.813,1.45,.089,0x27303b)
    xy(bay,x+j*.934,1.36,4.478,.736,1.363,tile,0xb19975,PI,[u,.509,u+.131,.982])
   }
   const column=group(bay,i===1?5.34:x*.76,0,2.237)
   box(column,0,1.6,0,.63,3.22,.61,0x636c6f)
   xy(column,0,1.6,-.311,.621,3.18,tile,0xabc3c5,PI,[.2,.512,.329,.997])
   box(column,0,1.562,0,.648,.288,.63,0x154d40)
   box(column,0,.159,0,.693,.332,.68,0x233441)
   xy(column,0,1.56,-.325,.606,.224,atlas,0xffffff,PI,face)
   if(i===1)overshoot.push(column)
   shadow(bay,i===1?5.34:x*.76,2.237,2.1,2.19)
  }
 }
 // A single formed shell wraps the back, lumbar bend, seat and rolled lip.
 // Keep the central pair centred under their actors rather than the seam.
 const mould=[[-.289,.976],[-.269,.993],[-.241,.99],[-.226,.96],[-.204,.76],[-.192,.612],[-.177,.515],[-.154,.473],[-.115,.443],[-.07,.43],[.07,.421],[.156,.429],[.204,.426],[.234,.407],[.24,.385],[.225,.358],[.202,.346],[.117,.356],[-.143,.37],[-.219,.412],[-.25,.53],[-.29,.939],[-.289,.976]]
 for(const i of [-1.5,-.5,.5,1.5]){
  const x=i*.619
  grid(seats,44,mould.length-1,(u,v)=>{
   const a=2*u-1,k=Math.round(v*(mould.length-1)),[z,y]=mould[k]
   const rim=Math.abs(a)**4,flute=(.5+.5*Math.cos(14*PI*a))**6*(k>=4&&k<=6?1:0)
   const round=k<=2||k>=20?.018*rim:0
   return [x+.299*a,y+.027*rim-round,z+.026*rim-.003*flute,(.99-.29*flute-.13*rim)*(k>13?.66:1)]
  },0x296168,CLOTH)
  for(const s of [-1,1]){
   const p=x+.245*s
   rod(seats,[p,.317,-.105],[p,.36,.155],.017,0x425562,12)
   rod(seats,[p,.938,-.196],[p,.938,-.183],.006,0x8a9190,12)
  }
  const ao=flat(seats,x,.454,-.044,.78,.57,glow,0x010910,8)
  ao.opacity=Math.abs(i)===.5?.92:.31
 }
 for(const x of [-.902,.902]){
  box(seats,x,.19,-.047,.081,.34,.099,0x576364)
  box(seats,x,.037,-.03,.093,.054,.42,0x25313c)
  rod(seats,[x-.047,.229,-.061],[x+.047,.229,-.061],.029,0x59666f,16)
  shadow(hall,-x,3.95,.51,.98)
 }
 box(seats,0,.317,-.101,2.38,.088,.094,0x243036)
 shadow(hall,0,3.82,4.282,1.791)
 const shade=flat(hall,0,.021,0,1.48,1.13,glow,0x031015,8)
 transferHall=(walkway,path,time,visible=true)=>{
  if(!walkway){
   parent.add(hall);hall.visible=false
   for(const part of overshoot)part.visible=true
   return
  }
  if(hall.parent!==walkway){
   walkway.add(hall);hall.position.x=0
   hall.visible=true
   for(const part of overshoot)part.visible=false
  }
  const pos=animate(0,time,true,path,visible)
  shade.visible=visible
  if(!visible)return
  pos.y-=walkway.position.y
  shade.position.copy(pos)
  const start=flights.find(d=>pos.x>d&&pos.x<d+stairs*tread)
  if(start!==undefined){
   shade.position.y+=riser*(Math.ceil((pos.x-start)/tread)-(pos.x-start)/tread)
  }
  shade.position.y+=pos.x>top?.061:.021
  shade.scale.x=start===undefined?1:.28
 }
 return ride=>{
  hall.visible=!!ride?.platform
  if(!hall.visible)return
  hall.position.x=-2*spacing+ride.remaining
  const pos=animate(ride.exit,ride.t,ride.seated)
  shade.visible=true;shade.scale.x=1;shade.position.set(pos.x,.021,pos.z)
 }
}
