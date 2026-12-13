// Omotesando is in the same moving track frame as the cab. X follows the
// line. Z measures distance from the platform edge, toward the tiled wall.
import {PI,group,xy,box,flat,rod,light,glow,crimson} from './engine.js?v=11'
import {stairs,tread,flights,top,riser} from './avenue-path.js?v=11'
import {officer,atlas} from './oda.js?v=11'
import {spacing} from './crossing.js?v=11'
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
 const animate=officer(hall,crimson)
 for(let i=-5;i<=3;i++){
  const x=i*4.21,bay=group(hall)
  if(i>1)overshoot.push(bay)
  xy(bay,x,0,2.39,4.219,4.81,tile,0x93a0a5,0,[.002,.002,.49,.49]).rotation.x=-S
  xy(bay,x,3.16,2.38,4.22,4.8,tile,0xb0ada0,0,[.51,.008,.994,.491]).rotation.x=S
  const tactile=xy(bay,x,.009,.686,.46,4.215,tile,0xeebe50,0,[.506,.509,.649,.996])
  tactile.rotation.set(-S,0,S)
  box(bay,x,.012,.177,4.21,.012,.065,0xd99740)
  xy(bay,x,1.579,4.66,4.222,3.18,tile,0x95a8ad,PI,[.003,.506,.496,.998])
  for(const [y,h,c] of [[.174,.321,0x263440],[1.56,.178,0x155345],[1.688,.044,0xa8c2ad],[2.95,.431,0x253847]]){
   box(bay,x,y,4.62,4.21,h,.069,c)
  }
  for(let j=-2;j<=2;j++)box(bay,x+j*.842,1.54,4.607,.007,2.69,.015,0x415153)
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
   box(bay,x,2.098,4.51,2.818,1.081,.134,0x26313d)
   xy(bay,x,2.098,4.433,2.747,1.021,atlas,0xffffff,PI,face).gain=.98
   light(bay,x,2.6,4.352,3.311,.29,0xffe4ac,.33)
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
 for(let i=-2;i<=2;i++){
  const x=i*.566
  box(seats,x,.38,-.053,.54,.086,.523,0x20545a)
  box(seats,x,.668,-.292,.541,.502,.079,0x245861).rotation.x=-.09
  for(let j=-6;j<=6;j++)box(seats,x+.037*j,.657,-.249,.011,.397,.018,0x173d42).rotation.x=-.09
  rod(seats,[x-.26,.381,.211],[x+.26,.381,.211],.019,0x6c9291,12)
 }
 for(const x of [-1.112,0,1.112]){
  box(seats,x,.19,-.047,.073,.38,.104,0x5d737a)
  box(seats,x,.036,-.062,.099,.055,.486,0x35434a)
 }
 box(seats,0,.304,-.101,2.73,.088,.094,0x243036)
 shadow(hall,0,3.82,4.282,1.791)
 const shade=flat(hall,0,.021,0,1.48,1.13,glow,0x031015,8)
 transferHall=(walkway,path,time)=>{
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
  const pos=animate(0,time,true,path)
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
  shade.scale.x=1;shade.position.set(pos.x,.021,pos.z)
 }
}
