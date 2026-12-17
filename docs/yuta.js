import {expression} from './face-geometry.js?v=53'
import {speechFor} from './sound.js?v=32'
// Meshy Rainbound Resolve. The same skin moves between the aisle and bench.
import {group,tex,art,PI,smooth} from './engine.js?v=27'
import {surfaceMesh} from './surface-mesh.js?v=27'
import {passengerHands,indexTap,lastKnock} from './yuta-hands.js?v=59'
import {rig} from './cast-rig.js?v=27'
// Optional per-vertex portrait projection. The 4K atlas is still used for
// the material response and provides a fallback on an interrupted request.
async function light(){
 try{
  const res=await fetch('./yuta-light.bin?v=56')
  if(!res.ok)return
  const buf=await res.arrayBuffer()
  if(buf.byteLength<16)return
  const header=new DataView(buf)
  if(header.getUint32(0)!==0x59463032)return
  const n=3*header.getUint32(4,true),a=17*header.getUint32(8,true),b=17*header.getUint32(12,true)
  if(buf.byteLength!==16+n+a+b)return
  return {skin:new Uint8Array(buf,16,n),eyes:[new Uint8Array(buf,16+n,a),new Uint8Array(buf,16+n+a,b)]}
 }catch{return}
}
const [data,portrait]=await Promise.all([surfaceMesh('passenger',true,54),light()])
data.eyeLight=portrait?.eyes
const albedo=tex(art.passenger),skin=tex(art['yuta-face'])
const {sin}=Math
export function makeYuta(site,shadow){
 const hip=group(site),chest=group(hip),head=group(chest,0,.541,-.033)
 const limbs=[-1,1].map(side=>{
  const arm=group(chest,.16*side,.367,-.033),elbow=group(arm,0,-.197),hand=group(elbow,0,-.249)
  const thigh=group(hip,.086*side,-.054),shin=group(thigh,0,-.396),foot=group(shin,0,-.375)
  return {side,arm,elbow,hand,thigh,shin,foot}
 })
 const {suit,perform,draws}=rig(data,albedo,hip,chest,head,limbs,false,skin)
 const palms=passengerHands(data)
 const face=draws.find(d=>d.type===4).o
 if(portrait?.skin.length===3*face.n){
  const rgb=face.vertexTint=portrait.skin
  // The software rasterizer supports a single illumination channel.
  for(let i=0,j=0;i<face.n;i++,j+=3)
   face.vertices[6*i+5]=(.299*rgb[j]+.587*rgb[j+1]+.114*rgb[j+2])/128
 }
 shadow(site,.265,.14,1.37,3.67)
 shadow(site,.27,.16,1.06,2.77)
 for(const side of [-1,1]){
  shadow(site,.267+.351*side,.225,.239,.332)
  shadow(site,.267+.365*side,.269,.178,.175)
 }
 return (time,sec,bench)=>{
  const parent=bench||site
  if(hip.parent!==parent)parent.add(hip)
  const breath=sin(time*2.23)
  const voice=speechFor('yuta')
  const awake=bench?1:smooth((sec-15.99)/1.6)
  perform(0,0,0,voice,expression(time,5.13,voice,1-awake))
  palms.time=time;palms.bench=!!bench
  if(bench){
   hip.position.set(-.321,.551,0);hip.rotation.set(.012,0,-.027)
   chest.rotation.set(.104+.015*breath,0,-.043)
   head.rotation.set(.155+.015*breath,.169,-.12)
   for(const {side,arm,elbow,hand,thigh,shin,foot} of limbs){
    thigh.rotation.set(-1.49,0,.069*side)
    shin.rotation.x=1.503;foot.rotation.set(-.04,.112*side,0)
    // The knees carry the hands. Counter the chest pitch during breathing.
    const phase=time*1.48-.57+side,shift=sin(phase)
    const reach=side<0?-.205-.011*breath+.003*shift
                      :-.254-.010*breath+.002*shift-.0025*Math.cos(phase)
    arm.rotation.set(reach,0,(.089+.006*shift)*side)
    elbow.rotation.set(-1.047,-.247*side,0,'YXZ')
    hand.rotation.set((side<0?-.173:-.085)+.008*shift,-1.16*side,.019*side)
   }
   suit(0,0,0,palms)
   return
  }
  // Local +Z points up from the train floor. Two left index flexions
  // retain the timing of the voice and sound effects in the scene.
  hip.position.set(.267,.146,.086);hip.rotation.set(-PI/2,0,0)
  chest.rotation.set(.011*breath,0,0)
  head.rotation.set(.048,.285+.027*sin(2*time)+.14*smooth((sec-14)/2.3),0)
  for(const {side,arm,elbow,hand,thigh,shin,foot} of limbs){
   thigh.rotation.set(-.037,.198*side,.061*side)
   shin.rotation.x=.077;foot.rotation.set(.228,.293*side,0)
   // The vinyl is at .093 m and the actor origin at .097 m.
   // Keep the supporting fingers on the deck through the chest breath.
   arm.rotation.set((side<0?.1194:.11425)-.0036*breath,0,.342*side)
   elbow.rotation.set(.033,-.63*side,.029*side)
   hand.rotation.set(.018,-.568*side,.026*side)
  }
  palms.tap=indexTap(sec);palms.awake=smooth((sec-lastKnock)/1.3)
  suit(0,0,0,palms)
 }
}
