// Meshy Rainbound Resolve. The same skin moves between the aisle and bench.
import {group,tex,art,PI,smooth} from './engine.js?v=17'
import {surfaceMesh} from './surface-mesh.js?v=17'
import {rig} from './cast-rig.js?v=17'
const data=await surfaceMesh('passenger',true),albedo=tex(art.passenger)
const {sin}=Math
function response(sec,t){
 return sin(PI*smooth((sec-t+.231)/.231))
}
export function makeYuta(site,shadow){
 const hip=group(site),chest=group(hip),head=group(chest,0,.541,-.033)
 const limbs=[-1,1].map(side=>{
  const arm=group(chest,.16*side,.367,-.033),elbow=group(arm,0,-.197),hand=group(elbow,0,-.249)
  const thigh=group(hip,.086*side,-.054),shin=group(thigh,0,-.396),foot=group(shin,0,-.375)
  return {side,arm,elbow,hand,thigh,shin,foot}
 })
 const {suit}=rig(data,albedo,hip,chest,head,limbs,false,true)
 shadow(site,.265,.14,1.37,3.67)
 shadow(site,.27,.16,1.06,2.77)
 shadow(site,.607,.292,.25,.51)
 return (time,sec,bench)=>{
  const parent=bench||site
  if(hip.parent!==parent)parent.add(hip)
  const breath=sin(time*2.23)
  if(bench){
   hip.position.set(-.321,.551,0);hip.rotation.set(.012,0,-.027)
   chest.rotation.set(.104+.015*breath,0,-.043)
   head.rotation.set(.155+.015*breath,.169,-.12)
   for(const {side,arm,elbow,hand,thigh,shin,foot} of limbs){
    thigh.rotation.set(-1.49,0,.069*side)
    shin.rotation.x=1.503;foot.rotation.set(-.04,.112*side,0)
    arm.rotation.set(-.337,0,.142*side)
    elbow.rotation.set(-.932,.235*side,0,'YXZ')
    hand.rotation.set(.845,-.84*side,.128*side)
   }
   suit()
   return
  }
  // Local +Z points up from the train floor. Two left index flexions
  // retain the timing of the voice and sound effects in the scene.
  const tap=Math.max(response(sec,15.99),response(sec,16.254))
  hip.position.set(.267,.146,.086);hip.rotation.set(-PI/2,0,0)
  chest.rotation.set(.011*breath,0,0)
  head.rotation.set(.048,.285+.027*sin(2*time)+.14*smooth((sec-14)/2.3),0)
  for(const {side,arm,elbow,hand,thigh,shin,foot} of limbs){
   thigh.rotation.set(-.037,.198*side,.061*side)
   shin.rotation.x=.077;foot.rotation.set(.228,.293*side,0)
   arm.rotation.set(.103,0,.342*side)
   elbow.rotation.set(-.034,-.63*side,.029*side)
   hand.rotation.set(.249,-.568*side,.026*side)
  }
  suit(tap)
 }
}
