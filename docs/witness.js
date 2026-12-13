// The red coat and the passenger share the train's world transform.
// The cloth, hair, fingers and jaw move in local space, independently of
// the camera. Distances in metres. Positive Z points down the aisle to car 3.
import {PI,group,mesh,crimson as textile,portrait,rod,box,light,flat,glow,smooth,lerp} from './engine.js?v=11'
import {pendulum} from './pendulum.js?v=11'
import {threshold,doorZ,drop} from './path.js?v=11'
import {womanAt} from './crossing.js?v=11'
import {makeYuta} from './yuta.js?v=11'
const {sin,cos,pow,abs,max}=Math
const iron=0x938f8e
const site=group(undefined,threshold+1.54,.097-drop,doorZ-womanAt)
function shadow(parent,x,z,w,h){
 const o=flat(parent,x,.014,z,w,h,glow,0x050207,8)
 o.opacity=.94
 return o
}
import {seats} from './arrival.js?v=11'
const yuta=makeYuta(site,shadow)
const root=group(site),hips=group(root),back=group(hips),head=group(back,0,.647,.043)
const castShadow=shadow(root,0,.018,1.42,1.75)
const twill=[.003,.746,.01,.861],locks=[.753,.997,.009,.993]
// A horizontal ring is [height, half width, half depth, depth shift,
// lateral shift]. The open sectors leave a real split in the coat.
function panels(p,rows,shade=1,uv=twill,folds=.04,start=-PI,end=PI,n=48,color=0xffffff){
 const va=[],ia=[]
 for(let j=0;j<rows.length;j++){
  const [y,w,d,z=0,x=0]=rows[j],v=j/(rows.length-1)
  for(let i=0;i<=n;i++){
   const u=i/n,a=lerp(start,end,u)
   const crinkle=sin(12*a+y*11)+.59*sin(23*a+4*y)+.51*sin(5*a+sin(y*10))
   const rim=pow(abs(sin(a)),13),l=.69+.22*cos(2*a-.9)+.25*rim
   const k=1+folds*crinkle
   va.push(x+w*k*sin(a),y,z+d*k*cos(a),lerp(uv[0],uv[1],u),lerp(uv[2],uv[3],v),shade*l*(1+crinkle*folds*2.75))
   const q=j*(n+1)+i
   if(i&&j)ia.push(q-n-2,q-1,q,q-n-2,q,q-n-1)
  }
 }
 const fabric=uv===twill
 return mesh(p,va,ia,textile,fabric?0xb4d8e4:color,128)
}
const ink=[.78,.994,.11,.894]
// Boots, shins and thighs fold beneath the hem. The heels stay on the floor.
const legs=[]
for(const sign of [-1,1]){
 const thigh=group(hips,sign*.096,-.01,0),shin=group(thigh,0,-.404,0)
 panels(thigh,[[.04,.079,.087],[-.089,.096,.098],[-.31,.072,.071],[-.421,.06,.061]],1.4,ink,.022)
 panels(shin,[[.035,.063,.064],[-.112,.074,.077],[-.28,.047,.049],[-.39,.04,.049]],1.38,ink,.015)
 panels(shin,[[-.275,.051,.055],[-.34,.056,.056],[-.391,.06,.119,.052],[-.432,.063,.135,.062],[-.45,.061,.134,.062]],1.18,ink,.007)
 legs.push({thigh,shin,sign})
}
const hem=group(hips)
panels(hem,[[.094,.16,.112],[.01,.192,.132],[-.09,.207,.156],[-.22,.231,.175,-.021],[-.31,.235,.181,-.046],[-.412,.26,.188,-.049],[-.49,.27,.19,-.058],[-.554,.286,.201,-.07],[-.6,.296,.199,-.084],[-.622,.303,.201,-.093]],.92,twill,.041,.31,PI*2-.31,88)
panels(back,[[.529,.081,.063],[.502,.142,.078],[.484,.187,.094],[.46,.195,.1],[.411,.181,.107],[.357,.171,.118,.009],[.271,.147,.094],[.237,.14,.104],[.203,.136,.096],[.15,.155,.105],[.109,.16,.111],[.044,.187,.137],[-.079,.193,.136]],1.07)
const neck=panels(back,[[.631,.048,.05,.023],[.544,.045,.059,.026],[.496,.055,.066,.035],[.441,.039,.078,.041]],1.17,[.421,.656,.877,.904],0)
neck.gain=.94
function dart(points,color,cloth=false){
 const v=[],ind=[]
 for(const [x,y,z,l=1] of points){
  let i=v.length/6;v.push(x,y,z,.354+x*1.3,.28+(.514-y)*1.71,l)
  if(i>=2)ind.push(0,i-1,i)
 }
 return mesh(back,v,ind,cloth?textile:0,color,128)
}
// Collar pieces overlap at the placket. Keep the throat visible.
dart([[-.046,.489,.119,.81],[-.038,.367,.144,.72],[.038,.367,.144,.78],[.046,.489,.119,.82]],0x575562)
for(const side of [-1,1]){
 const cut=(points,col,cloth=false)=>dart(points.map(([x,...v])=>[x*side,...v]),col,cloth)
 cut([[.035,.537,.065,.64],[.081,.49,.12,.88],[.047,.397,.154,1],[.007,.454,.135,.84]],0xe3d9c3)
 cut([[.074,.523,.09,.9],[.13,.493,.105,1],[.152,.43,.126,.9],[.058,.464,.133,.87]],0xe0d5dd,true)
 cut([[.054,.467,.13,.87],[.132,.394,.131,1.14],[side>0?-.04:-.026,.288,.152,.76],[.011,.367,.148,1]],0xd6d1da,true)
 cut([[.079,.523,.04],[.189,.509,.027],[.201,.494,.047],[.096,.508,.074]],0xe0dce9,true)
}
// Rain flap, pleats and narrow waist belt.
panels(back,[[.523,.161,.085],[.477,.21,.116],[.405,.223,.14],[.33,.217,.141],[.31,.218,.149]],1.01,twill,.022,1.31,2*PI-1.31)
panels(back,[[.178,.17,.127],[.175,.172,.129],[.115,.181,.13],[.111,.18,.126]],.69,twill,.004)
for(const side of [-1,1]){
 for(let i=0;i<3;i++){
  const y=.334-i*.068
  rod(back,[side*.056,y,.1],[side*.056,y,.136-i*.01],.011,0x282334,14,.009)
 }
 box(back,side*.034,.144,.13,.006,.051,.006,iron)
 box(back,0,.144+side*.025,.13,.074,.006,.006,iron)
}
// Second layer of cloth on the belt end swings with the change in momentum.
const belt=group(back,-.094,.147,.118)
panels(belt,[[0,.029,.009],[-.1,.026,.012,.041],[-.24,.027,.01,.05],[-.338,.027,.007,.079]],.78,twill,.02)
import {markedHand,readMesh} from './grasp.js?v=11'
const bytes=await readMesh('red-face')
const arms=[]
for(const sign of [-1,1]){
 const shoulder=group(back,sign*.176,.462),elbow=group(shoulder,0,-.284,0),hand=group(elbow,0,-.257,0)
 panels(shoulder,[[.056,.01,.02],[.03,.056,.075],[-.011,.075,.085],[-.074,.071,.071],[-.108,.076,.077],[-.183,.061,.068],[-.236,.06,.06],[-.262,.066,.064],[-.31,.049,.057]],.89,twill,.032)
 panels(elbow,[[.045,.045,.049],[.004,.069,.061],[-.029,.063,.069],[-.049,.067,.061],[-.11,.05,.064],[-.164,.049,.058],[-.187,.056,.059],[-.229,.05,.061],[-.266,.052,.056]],.99,twill,.054)
 panels(elbow,[[-.173,.055,.062],[-.211,.056,.065]],.65,twill,.01)
 rod(elbow,[.045*sign,-.193,0],[.061*sign,-.193,0],.01,iron,10)
 arms.push({shoulder,elbow,hand,sign,clutch:markedHand(hand,sign,textile)})
}
// Native Blender rest mesh, UVs and two additive expression shapes.
// Store the rest vertices separately, so interrupted attacks cannot drift.
const [count,triangles]=new Uint32Array(bytes,0,2)
const shapes=new Float32Array(bytes,8,count*12),skull=new Float32Array(count*6)
const indices=new Uint16Array(bytes,8+count*48,triangles*3)
for(let i=0;i<count;i++)skull.set(shapes.subarray(i*12,i*12+6),i*6)
const face=mesh(head,skull,indices,portrait,0xffffff,128)
function expression(open,snarl){
 const dest=face.vertices
 for(let i=0;i<count;i++){
  const a=i*6,b=i*12+6
  for(let j=0;j<3;j++)dest[a+j]=skull[a+j]+shapes[b+j]*open+shapes[b+j+3]*snarl
 }
}
const {exp}=Math
// The centre part, temples and crescent follow the skull. Only the
// suspended lengths carry inertia, so turning cannot uncover the scalp.
const hair=group(head),strands=[]
const cap=panels(head,Array.from({length:22},(_,k)=>[0,0,0]),1.38,locks,0,-PI,PI,96)
for(let j=0;j<=21;j++)for(let i=0;i<=96;i++){
 const v=(j*97+i)*6,a=(i/48-1)*PI
 const part=1.117-.05*exp(-((a+.09)**2)/.23)+.82*smooth((abs(a)-.39)/.91)
 const b=j/21*part
 cap.vertices[v]= .102*sin(b)*sin(a)
 cap.vertices[v+1]= .149*cos(b)+.002*sin(15*a)*sin(b)
 cap.vertices[v+2]= .126*sin(b)*cos(a)-.002
 cap.vertices[v+5]=1.53-.3*sin(10*a)*sin(b)
}
panels(hair,[[.100,.064,.068],[.064,.089,.095],[.001,.095,.115],[-.07,.097,.111,-.009],[-.145,.099,.107,-.026],[-.223,.12,.101,-.056],[-.293,.119,.091,-.09],[-.366,.106,.071,-.103],[-.404,.068,.046,-.126],[-.431,.023,.018,-.129]],1.18,locks,.025,.808,PI*2-.808,88)
for(let i=0;i<102;i++){
 const sign=i%2?1:-1,n=i>>1,fore=n<6
 const a=sign*(fore?.19+.108*n:.79+.053*(n-6)),x=sin(a),z=cos(a)
 const d=fore?.135+.023*n+.028*cos(i):.268+.232*(.5-.5*cos(n*1.62+sign))
 const tuft=group(hair,0,.084,0)
 const r=(fore?.0002:.00062)+(fore?.00053:.0017)*(.5+.5*cos(13.22*i))
 const chain=[]
 for(let j=0;j<=23;j++){
  const t=j/23,wrap=1-exp(-t*9)
  const w=r*(j===23?.018:1-t*t*.916)
  const px=(.067+.034*wrap+.019*t)*x+.004*sin(t*12+n)+sign*wrap*(fore?.018:0)
  const pz=(.082+.033*wrap+.012*t)*z+.004*sin(n+8*t)-.051*t*t*(fore?.12:1)
  chain.push([-d*t,w,w*.63,pz,px])
 }
 panels(tuft,chain,1.62,[.757+n*.0039,.778+n*.0039,.033,.974],.02,-PI,PI,5)
 strands.push(tuft)
}
// Graduated wet clumps part above the left brow. Each ribbon tapers
// to individual fibres before the chin, with space for both pupils.
for(let i=0;i<80;i++){
 const side=i%2?1:-1,n=i>>1,m=(n+.47*sin(i*37))/40
 const sweep=group(hair,-.006,.109,0)
 const d=.201+.117*m+.067*cos(i*39)
 const r=n<5?.00024+.00022*(n%3):.0017+.0012*sin(i*62)
 const points=[]
 for(let j=0;j<=26;j++){
  const t=j/26,flow=1-exp(-t*6.4),fall=sin(t*PI)
  const xx=(.002+.119*m+.12*t*(.41-m*.55))*flow+.012*sin(9*t+27*i)*t
  const x=side*(.013+.033*m+xx*.65+.007*sin(t*6+m*4))+.003*t
  const z=(.079+.041*(1-exp(-t*14))-.045*t*t)*cos(.24+1.036*m)+.003*sin(i*61+t*9)
  const w=r*(1-t**2.4)*(.82+.3*fall)
  points.push([-d*t,w,w*.42,z,x])
 }
 panels(sweep,points,1.33,[.759+.005*n,.785+.005*n,.02,.88],0,-PI,PI,5)
 strands.push(sweep)
}
// Silver crescent fastened just above her left ear.
for(let j=0;j<23;j++){
 const pos=n=>[.086+.007*sin(n*PI/23)-.011*cos(n*PI/23),.065-.011*sin(n*PI/23)+.009*n/23,.078+.016*cos(n*PI/23)]
 const pin=rod(head,pos(j),pos(j+1),.0038*sin((j+.1)*PI/23),0xb8c6d6,8,.0038*sin((j+.98)*PI/23))
 pin.flags=128;pin.gain=1.13+.41*cos(j*.57)
}
const sway=pendulum(14,.51,.28),flutter=pendulum(10,.48,.25),swing=pendulum(17,.54,.16)
let prior
export function witness(ride,pose,time){
 const resting=!!ride?.seated
 site.visible=!resting&&!!ride&&ride.aisle.opened===2
 if(!site.visible&&!resting){prior=undefined;return}
 const sec=pose?.exit||0
 const parent=resting?seats:site
 if(root.parent!==parent)parent.add(root)
 castShadow.visible=!resting
 yuta(time,sec,resting?seats:null)
 if(resting){
  const air=sin(time*2.62)
  prior=undefined
  root.position.set(.338,0,0);root.rotation.y=-.09
  hips.position.y=.538;hips.rotation.y=0
  back.rotation.set(.132+.023*air,-.17,-.055)
  head.rotation.set(.146-.022*air,-.49+.041*air,-.13)
  hair.rotation.set(-.115,.03,.095)
  belt.rotation.x=-1.16
  hem.scale.set(1,.88,.98);hem.rotation.x=-1.144;hem.position.z=.028
  for(const {sign,shin,thigh} of legs){
   thigh.rotation.set(-1.425,0,.15*sign);shin.rotation.x=1.52
  }
  for(const {sign,shoulder,elbow,hand,clutch} of arms){
   shoulder.rotation.set(-.32,0,.067*sign)
   elbow.rotation.set(-1.01,-.45*sign,0)
   hand.rotation.set(.52,.14*sign,0)
   clutch(.43,0)
  }
  face.gain=1.08;expression(.06+.04*air,0)
  return
 }
 hem.position.z=0;root.rotation.y=0
 for(const {elbow} of arms)elbow.rotation.y=0
 const dt=prior===undefined?1:time-prior
 prior=time
 const {turn=0,twist=0,rise=0,walk=0,step=0,dx=-.227,z=0,eyes:glare=0,fall=0,lunge=0,contact=0,recoil=0}=pose||{}
 const breath=sin(3.3*time),feed=(1-turn)*(.041*sin(time*6.3)+.022*sin(time*12.6))
 const delayed=sway(twist+.62*lunge-.46*recoil,dt)
 const tail=flutter(1.12*rise+.76*lunge-.86*recoil,dt)
 const lash=swing(turn+1.1*twist,dt)
 const stagger=sin(PI*twist),h=lerp(.34,.861,rise)-.017*lunge-.068*recoil+.01*breath
 root.position.set(dx,0,z)
 hips.position.y=h
 hips.rotation.y=2.95*(1-twist)+.107*step-.11*walk
 const lean=.83*(1-rise)+.139*rise+feed+.077*lunge-.45*recoil+.017*breath
 back.rotation.set(lean,-.4*stagger+.08*step,.038*breath-.094*stagger-.151*recoil,'YXZ')
 head.rotation.set(.35*(1-turn)-.65*turn*(1-rise)-.181*rise-.028*lunge+.203*recoil+.068*fall+.41*(pose?.look||0),
   -1.52*turn*(1-twist)+.103*step+.463*(pose?.look||0),-.125*turn-.061*walk-.035*breath+.18*recoil,'YXZ')
 hair.rotation.set(-.029*rise+.032*lunge+.041*recoil+.16*delayed,.059*stagger+.44*lash,.028*walk+.022*breath)
 for(let i=0;i<strands.length;i++){
  const lock=strands[i]
  lock.rotation.z=(.026+.041*lunge)*sin(time*3.4+i*.94)+.15*stagger
  lock.rotation.x=delayed*(.27+.17*sin(i))+.033*lunge+.082*recoil-.026*sin(time*2.46+.65*i)
 }
 belt.rotation.x=tail+.21*step+.58*lunge-.61*recoil
 hem.scale.y=lerp(.47,1,rise)
 hem.scale.z=lerp(2.02,1,rise)
 hem.rotation.x=.61*tail+.172*(1-rise)+.176*lunge-.14*recoil
 for(const {sign,shin,thigh} of legs){
  const bend=1-rise
  thigh.rotation.x=-1.17*bend-.131*rise+.22*step*sign
  thigh.rotation.z=.165*bend*sign
  shin.rotation.x=2.47*bend+.226*rise-.24*step*sign
 }
 for(const {sign,shoulder,elbow,hand,clutch} of arms){
  // Wind the arms in opposition. Her leading hand rakes diagonally
  // across the lens as the trailing shoulder checks the forward motion.
  const leading=sign<0,cut=pose?.cut||0
  const reach=walk*(leading?.41:.13)+lunge*(leading?.84:.78)+contact*.14
  const swipe=leading?(.505+cut*.69)*lunge:-.18*lunge
  shoulder.rotation.set(-.06-lean-reach+.09*step*sign,.14*sign,sign*(.116+.169*rise+.28*recoil-.06*lunge)+swipe)
  elbow.rotation.x=-.39-.131*step*sign-.13*walk-(leading?1.38-.79*cut:.48)*lunge-.49*recoil
  hand.rotation.set(-.21-(leading?.46:.28)*lunge,.29*sign,.087*sign+.27*lunge)
  const curl=.37+.123*sin(3.6*time+sign)+.21*(1-rise)+.11*walk
  clutch(lerp(lerp(curl,.02,lunge),.98,Math.min(1,contact+.37*recoil)),(1-fall)*smooth((lunge-.07)/.39))
 }
 face.gain=.96+glare*.09+.064*recoil+.031*breath
 const voice=pose?.speaking||0
 expression(.16*lunge+.12*walk+.24*recoil+.045*(1+breath)+voice*(.27+.16*sin(time*21)+.19*sin(time*13)),
   .5*walk+.94*lunge+.18*recoil)
}
