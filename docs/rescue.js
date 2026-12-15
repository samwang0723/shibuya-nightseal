import {airframe} from './bluebird.js?v=27'
import {cabin,departure,skyCut,closeShot,cabinYaw,cabinPoint,flightTime,doorTravel} from './sequence.js?v=31'
import {smooth,PI,dims} from './engine.js?v=27'
import {arena} from './master.js?v=32'
import {boardHero} from './prologue.js?v=31'
const {sin,cos,atan2}=Math
let craft
export function extraction(seconds,player){
 const t=flightTime(seconds)
 if(t==null){
  if(craft)craft.city.visible=craft.hull.visible=false
  boardHero(null);return
 }
 const {contacts,hull,rotor,fan,door,beacon,lamp,shadow,city}=craft??=airframe()
 hull.visible=true
 contacts.forEach((o,i)=>{o.opacity=smooth((t-(i<2?6.64:8.14))/.61)})
 const down=1-smooth(t/2.5),up=smooth((t-cabin)/3.65)
 const lift=down*8.4+up*10.1
 const x=arena.x+8.4+down*1.9+up*.9,z=arena.z-.2-up*3.5+down*4
 hull.position.set(x,lift,z);hull.rotation.set(up*.088,0,-.052*down)
 rotor.rotation.y=24*seconds;fan.rotation.x=47*seconds
 shadow.position.y=.021-lift;shadow.opacity=1-lift*.098
 beacon.opacity=.17+Math.max(0,sin(7*seconds))**12
 door.position.z=doorTravel(t)
 lamp.opacity=.18+.21*door.position.z/2.34
 city.visible=seconds>=skyCut
 const interior=seconds>=cabin&&seconds<departure
 boardHero(seconds<departure?seconds:null,arena.x,arena.z,null,interior?seconds:null)
 if(interior){
  const line=seconds-cabin
  const reverse=(line>=3.89&&line<6.57)||(line>=10.75&&line<13.53)||
    (line>=17.69&&line<22.22)||(line>=24.63&&line<29.94)
  const drift=.018*sin(6*seconds)+.004*sin(34*seconds)
  const k=smooth((seconds-cabin)/10)
  const eye=cabinPoint(-.42+.132*k+(reverse?.123:0),reverse?-.21:.24)
  player.set(x+eye.x,2.407+(reverse?.105:0)+drift*.48,z+eye.z)
  return [cabinYaw+(reverse?-2.375:-.91+.072*k),(reverse?-.066:.083+.018*k)+.012*sin(5*seconds)]
 }
 if(city.visible){
  // The chase camera is above the aircraft. Keep the skyline clear of the HUD.
  const k=Math.min(1,(seconds-skyCut)/6.7)
  player.set(0,180,0)
  const span=53*Math.max(dims.w,dims.h*16/9)/dims.f*1.22
  city.scale.set(span,span*9/16,1);city.position.x=span*(.086-.073*k)
  const margin=Math.max(0,9/32-53*dims.h/(2*dims.f*span)-.001)
  city.position.y=180+Math.min(.045,margin)*span
  hull.position.set(-5.4-2.4*k,178.6+4.9*k,-14.4-21*k)
  hull.rotation.set(.31+.18*k,.99-.61*k,-.13+.24*k,'YXZ')
  shadow.opacity=0
  return [0,0]
 }
 if(seconds>=closeShot&&seconds<cabin){
  // Hold the same screen direction across boarding and closure.
  const push=smooth((t-closeShot)/(cabin-closeShot))
  player.set(x-4.07+.43*push,lift+2.011,z+.62-.44*push)
  return [-PI/2+.075-.04*push,.04]
 }
 const a=smooth((t-1.9)/2.55),b=smooth((t-4.48)/4.4)
 player.set(arena.x-4+5.41*a+2.96*b-12*up,1.37+1.96*down+.53*a+2.6*up,arena.z+4.3-2.61*a-1.07*b-2*up)
 const dx=player.x-x,dz=player.z-z-.36
 return [atan2(dx,dz),atan2(lift+2.06+down-player.y,Math.hypot(dx,dz))]
}
