import {eyelashes} from './satsuki-lashes.js?v=54'
import {rigFace} from './hero-mouth.js?v=53'
// Bind poses and reduced weights are extracted from the rigged GLBs.
// Face UV boundaries and material boundaries share the same skin transform.
import {Matrix4} from './lib/three.core.min.js'
import {portrait,smooth,group,rod} from './engine.js?v=27'
import {buildSurface} from './surface-mesh.js?v=27'
import {SKIN,CLOTH} from './finish.js?v=27'
import {costumeHand} from './grasp.js?v=27'
export function wrist(elbow,hand,side,officer){
 const length=-hand.position.y,cloth=officer?0x1d2330:0x5b0b17
 const inner=rod(elbow,[0,-length+.056,0],[0,-length-.007,0],.046,cloth,24,.033)
 inner.flags=128
 const palm=group(hand,0,-.004,0)
 palm.scale.setScalar(officer?.963:.905)
 const fingers=costumeHand(palm,side,officer)
 return (t,power=0,clock=0,freedom=0)=>fingers(Math.min(1,Math.max(0,t)),power,clock,freedom)
}
export function rig(data,albedo,hip,chest,head,limbs,officer=false,passengerSkin=0){
 const passenger=!!passengerSkin
 const features=officer?null:rigFace(hip,data,passenger?'yuta':'satsuki')
 const {count,bind,rest,skin}=data
 const coat=128|(officer?SKIN|32768:CLOTH),face=passenger?128|SKIN:128|SKIN|(officer?32768:65536)
 const {vertices,draws,update}=buildSurface(hip,data,albedo,[coat,face,officer?coat:128|SKIN,coat])
 for(const {o,map,type} of draws){
  o.radius=1.4
  if(passenger){
   if(type===4)o.tex=passengerSkin
   o.gain=.865;o.flags=128|SKIN|2097152
   continue
  }
  if(!officer&&type===0)o.gain=.81
  if(type===1)o.tex=portrait
  for(let i=0;i<map.length;i+=3){
   const k=map[i]*7,y=rest[k+1]/30000,z=rest[k+2]/30000
   const front=smooth((z-.046)/.065)*smooth((.118-Math.abs(rest[k]/30000))/.039)
   const brow=smooth((y-.737)/.058)*smooth((.83-y)/.023)
   const jaw=smooth((y-.492)/.092)*smooth((.637-y)/.053)
   // The portrait ends inside the dark outer hair. Bias the last few
   // millimetres toward the surrounding hair's shadow, above the brow.
   const fringe=type===1?Math.max(smooth((y-.688)/.024),smooth((Math.abs(rest[k]/30000)-.046)/.011)*smooth((y-.567)/.043)):0
   const shade=smooth((y-.466)/.075)*smooth((.589-y)/.038)*smooth((.058-Math.abs(rest[k]/30000))/.027)
   o.vertices[2*i+5]=officer?1.09-front*(.32*brow+.34*jaw)
    :type===1?1.05-.82*fringe-.26*smooth((.562-y)/.018):1.04-.32*shade
  }
 }
 const faceMesh=officer||passenger?null:draws[1].o
 const lashes=faceMesh?eyelashes(hip,data.parts[1],rest):null
 const bones=[hip,chest,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.shin,l.foot])]
 const transforms=bones.map((bone,i)=>({
  bone,parent:bones.indexOf(bone.parent),inverse:new Matrix4().fromArray(bind,i*16),
  world:new Matrix4(),pose:new Matrix4()
 }))
 const matrices=transforms.map(t=>t.pose.elements)
 let speech=0,concern=0,blink=0
 function perform(jaw,brow,lids,voice,eyes){
  speech=jaw;concern=brow;blink=lids
  if(features){
   features.pose(voice,eyes)
   blink=eyes.blink
  }
 }
 function suit(hair=0,tail=0,power=0,motion=null,rest=data.rest){
  if(faceMesh)faceMesh.possession=power*(1-blink)
  for(let i=1;i<transforms.length;i++){
   const t=transforms[i]
   t.bone.updateMatrix()
   t.world.multiplyMatrices(transforms[t.parent].world,t.bone.matrix)
   t.pose.multiplyMatrices(t.world,t.inverse)
  }
  // The native player fills all positions at full weight. Skip the
  // secondary skin pass except during transitions and scripted poses.
  if(!motion?.full)for(let i=0,k=0,h=0,b=0;i<count;i++,k+=6,h+=7,b+=8){
   let x=rest[h]/30000,y=rest[h+1]/30000,z=rest[h+2]/30000
   const jaw=rest[h+3]*speech/30000
   y+=(rest[h+5]*concern)/30000-jaw
   z-=jaw*.27
   const flex=rest[h+6]/30000
   if(passenger)z+=flex*hair
   else if(flex>0){x+=flex*hair;z-=flex*Math.abs(hair)*.5}
   if(flex<0)z+=flex*tail
   let px=0,py=0,pz=0,total=0
   for(let j=0;j<4;j++){
    const w=skin[b+4+j]
    if(!w)break
    const m=matrices[skin[b+j]]
    px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
    py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
    pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
    total+=w
   }
   vertices[k]=px/total;vertices[k+1]=py/total;vertices[k+2]=pz/total
  }
  motion?.apply(vertices,transforms)
  features?.finish(vertices,matrices[2])
  update()
  lashes?.(vertices,matrices[2],blink)
 }
 return {perform,suit,face:faceMesh,draws,transforms}
}
