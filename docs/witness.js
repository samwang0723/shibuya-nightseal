// The red coat and the passenger share the train's world transform.
// The cloth, hair, fingers and jaw move in local space, independently of
// the camera. Distances in metres. Positive Z points down the aisle to car 3.
import {PI,group,mesh,crimson as textile,portrait,rod,box,light,flat,glow,smooth,lerp} from './engine.js?v=12'
import {polish,grid,SKIN,CLOTH} from './finish.js?v=12'
import {pendulum} from './pendulum.js?v=12'
import {threshold,doorZ,drop} from './path.js?v=12'
import {womanAt} from './crossing.js?v=12'
import {makeYuta} from './yuta.js?v=12'
const {sin,cos,pow,abs,max}=Math
const iron=0x938f8e
const site=group(undefined,threshold+1.54,.097-drop,doorZ-womanAt)
function shadow(parent,x,z,w,h){
 const o=flat(parent,x,.014,z,w,h,glow,0x050207,8)
 o.opacity=.94
 return o
}
import {seats} from './arrival.js?v=12'
const yuta=makeYuta(site,shadow)
const root=group(site),hips=group(root),back=group(hips),head=group(back,0,.647,.043)
const castShadow=shadow(root,0,.018,1.42,1.75)
const twill=[.003,.746,.01,.861],locks=[.753,.997,.009,.993]
// A horizontal ring is [height, half width, half depth, depth shift,
// lateral shift]. The open sectors leave a real split in the coat.
function panels(p,rows,shade=1,uv=twill,folds=.04,start=-PI,end=PI,n=48,color=0xffffff){
 const fabric=uv===twill
 if(fabric){
  // Smooth the shoulder caps, elbow and cuffs before shaping the folds.
  const knots=rows.map(([y,w,d,z=0,x=0])=>[y,w,d,z,x])
  rows=[]
  for(let i=0;i<knots.length-1;i++){
   const a=knots[i],b=knots[i+1],c=knots[i-1]||a,d=knots[i+2]||b
   const steps=1+Math.min(6,Math.ceil(abs(a[0]-b[0])/.018))
   for(let j=0;j<steps;j++){
    const t=j/steps
    rows.push(a.map((x,h)=>lerp(x,b[h],t)+t*(1-t)*.32*((1-t)*(2*x-c[h]-b[h])+t*(2*b[h]-x-d[h]))))
   }
  }
  rows.push(knots.at(-1))
 }
 const va=[],ia=[]
 for(let j=0;j<rows.length;j++){
  const [y,w,d,z=0,x=0]=rows[j],v=j/(rows.length-1)
  for(let i=0;i<=n;i++){
   const u=i/n,a=lerp(start,end,u)
   const crinkle=sin(12*a+y*11)+.59*sin(23*a+4*y)+.51*sin(5*a+sin(y*10))
   const rim=pow(abs(sin(a)),13),l=.69+.22*cos(2*a-.9)+.25*rim
   const elbow=w<.098&&fabric
   const dent=sin(96*y+2.34*sin(a*2+5*y))+.52*sin(162*y+sin(a*3))
   const k=1+folds*crinkle*(fabric?.37:1)+(elbow?.016*dent:0)
   va.push(x+w*k*sin(a),y,z+d*k*cos(a),lerp(uv[0],uv[1],u),lerp(uv[2],uv[3],v),shade*(fabric?.93+.11*cos(a)+.07*rim:l)*(1+crinkle*folds*1.3))
   const q=j*(n+1)+i
   if(i&&j)ia.push(q-n-2,q-1,q,q-n-2,q,q-n-1)
  }
 }
 const o=mesh(p,va,ia,textile,fabric?0xbad9e1:color,128)
 return fabric?polish(o,CLOTH):o
}
const ink=[.78,.994,.11,.894]
// Boots, shins and thighs fold beneath the hem. The heels stay on the floor.
const legs=[]
for(const sign of [-1,1]){
 const thigh=group(hips,sign*.096,-.01,0),shin=group(thigh,0,-.404,0)
 const upper=panels(thigh,[[.04,.079,.087],[-.089,.096,.098],[-.31,.072,.071],[-.421,.06,.061]],1.4,ink,.022)
 const lower=panels(shin,[[.035,.063,.064],[-.112,.074,.077],[-.28,.047,.049],[-.39,.04,.049]],1.38,ink,.015)
 panels(shin,[[-.199,.057,.061],[-.275,.051,.055],[-.34,.056,.056],[-.391,.06,.119,.052],[-.432,.063,.135,.062],[-.45,.061,.134,.062]],1.18,ink,.007)
 legs.push({thigh,shin,sign,upper,lower})
}
const hem=group(hips)
panels(hem,[[.094,.16,.112],[.01,.192,.132],[-.09,.207,.156],[-.22,.231,.175,-.021],[-.31,.235,.181,-.046],[-.412,.26,.188,-.049],[-.49,.27,.19,-.058],[-.554,.286,.201,-.07],[-.6,.296,.199,-.084],[-.622,.303,.201,-.093]],.96,twill,.034,.084,PI*2-.084,88)
panels(back,[[.529,.081,.063],[.502,.142,.078],[.484,.187,.094],[.46,.195,.1],[.411,.181,.107],[.357,.171,.118,.009],[.271,.147,.094],[.237,.14,.104],[.203,.136,.096],[.15,.155,.105],[.109,.16,.111],[.044,.187,.137],[-.079,.193,.136]],1.07)
const neck=panels(back,[[.631,.045,.047,.023],[.544,.046,.055,.026],[.496,.055,.066,.035],[.457,.039,.062,.033]],1.17,[.421,.656,.877,.904],0)
neck.gain=.94
// Turn the lining into the collar instead of stacking intersecting triangles.
// Tailoring curves follow the chest, with the right lapel folded over the left.
function fold(side,rows,color,cloth=true){
 const n=rows.length-1
 const surface=grid(back,12,n*4,(u,v)=>{
  const k=Math.min(n-1,Math.floor(v*n)),t=v*n-k
  const [x,y,z,a,b,d]=rows[k].map((q,i)=>lerp(q,rows[k+1][i],t))
  const round=sin(u*PI)
  return [side*lerp(x,a,u),lerp(y,b,u),lerp(z,d,u)+.006*round,.83+.19*round+.13*cos(u*PI),.13+.22*u,.09+v*.393]
 },color,CLOTH,cloth?textile:0)
 surface.flags|=128
 if(!cloth)return
 for(let k=1;k<rows.length;k++){
  const end=i=>[side*rows[i][3],rows[i][4],rows[i][5]+.0006]
  const trim=rod(back,end(k-1),end(k),.00145,0x521b21,8)
  trim.flags=128
 }
}
for(const s of [-1,1]){
 // Small wedge of ecru shirt below the throat. No floating bow.
 fold(s,[[0,.483,.129,.059,.512,.102],[0,.445,.141,.067,.46,.13],[0,.406,.15,.04,.406,.147],[0,.37,.148,.028,.37,.145]],0x766459,false)
 fold(s,[[.008,.483,.132,.044,.517,.108],[.004,.464,.143,.054,.479,.132],[.023,.43,.149,.042,.453,.148],[.032,.42,.149,.034,.421,.149]],0x968374,false)
 fold(s,[[.043,.531,.089,.067,.535,.083],[.045,.496,.118,.127,.503,.106],[.047,.467,.146,.161,.449,.109],[.048,.449,.154,.138,.452,.129]],0xbab0b3)
 const a=s>0?.001:.008
 fold(s,[[.044,.471,.151,.121,.461,.132],[.027,.429,.158+a,.099,.43,.145],[.006,.389,.162+a,.136,.394,.128],[s<0?-.031:-.006,.323,.149+a,.062,.33,.148],[s<0?-.054:-.031,.281,.129+a,s<0?-.051:-.028,.281,.129+a]],0xc6b9c2)
 fold(s,[[.063,.524,.049,.094,.522,.031],[.085,.504,.079,.177,.503,.054],[.126,.489,.086,.194,.496,.053]],0x9a9aab)
}
// The supported red overcoat has a different drape on the station bench.
// Sweep the cloth from the waistband over both knees down to mid shin.
const lap=group(hips)
const arc=[[.139,.182,.104],[.102,.198,.149],[.087,.21,.194],[.104,.216,.266],[.086,.219,.342],[.074,.222,.386],[.041,.221,.426],[-.018,.212,.447],[-.107,.218,.449],[-.196,.227,.439],[-.243,.232,.432]]
const knees=grid(lap,62,50,(u,v)=>{
 const a=2*u-1,k=Math.min(9,Math.floor(v*10)),t=v*10-k
 const [y,w,z]=arc[k].map((q,i)=>lerp(q,arc[k+1][i],t))
 const fall=smooth((v-.43)/.31)
 const excess=.012*cos(a*12+v*1.38)+.007*sin(a*19-2*v)+.003*cos(a*45+v*5)
 const ridge=excess+.028*sin(a*PI)**2-.103*a**6
 return [w*a,y+(1-fall)*ridge+.011*sin(8*a)*fall,z+fall*ridge+.02*sin(PI*v),.96+excess*6-.16*a*a,.112+.446*u,.14+.706*v]
},0xb5c7d1,CLOTH,textile)
knees.flags|=128
for(const s of [-1,1]){
 const tuck=grid(lap,16,40,(u,v)=>{
  const k=Math.min(9,Math.floor(v*10)),t=v*10-k
  const [y,w,z]=arc[k].map((q,i)=>lerp(q,arc[k+1][i],t))
  return [s*(w-.018+.045*sin(u*PI)),y-.191*u,z-(z+.114)*u,.79+.12*cos(8*u),.32+.12*u,.03+.82*v]
 },0xa8b9c0,CLOTH,textile)
 tuck.flags|=128
}
// Rain flap, pleats and narrow waist belt.
panels(back,[[.506,.135,.085],[.477,.189,.116],[.405,.201,.14],[.33,.193,.141],[.31,.191,.149]],1.01,twill,.022,1.31,2*PI-1.31)
panels(back,[[.178,.17,.127],[.175,.172,.129],[.115,.181,.13],[.111,.18,.126]],.69,twill,.004)
for(const side of [-1,1]){
 for(let i=0;i<3;i++){
  const y=.321-i*.066
  const z=.148-.018*i
  rod(back,[side*.063,y,.09],[side*.063,y,z],.012,0x251b23,22,.013).flags=128
  rod(back,[side*.063,y,z],[side*.063,y,z+.004],.013,0x51413e,24,.0103).flags=128
  rod(back,[side*.063,y,z+.004],[side*.063,y,z+.005],.009,0x291f20,20).flags=128
 }
 box(back,side*.034,.144,.13,.006,.051,.006,iron)
 box(back,0,.144+side*.025,.13,.074,.006,.006,iron)
}
// Second layer of cloth on the belt end swings with the change in momentum.
const belt=group(back,-.094,.147,.118)
panels(belt,[[0,.029,.009],[-.1,.026,.012,.041],[-.24,.027,.01,.05],[-.338,.027,.007,.079]],.78,twill,.02)
import {markedHand,readMesh} from './grasp.js?v=12'
const bytes=await readMesh('red-face')
const arms=[]
for(const sign of [-1,1]){
 const shoulder=group(back,sign*.169,.456),elbow=group(shoulder,0,-.284,0),hand=group(elbow,0,-.257,0)
 panels(shoulder,[[.051,.004,.008],[.043,.033,.043],[.029,.051,.062],[.013,.061,.069],[-.011,.067,.078],[-.074,.071,.071],[-.108,.076,.077],[-.183,.061,.068],[-.236,.06,.06],[-.262,.066,.064],[-.31,.049,.057]],.89,twill,.032)
 panels(elbow,[[.045,.045,.049],[.004,.069,.061],[-.029,.063,.069],[-.049,.067,.061],[-.11,.05,.064],[-.164,.049,.058],[-.187,.056,.059],[-.229,.05,.059],[-.253,.05,.057],[-.26,.049,.056],[-.263,.043,.051],[-.262,.024,.031]],.99,twill,.054)
 panels(elbow,[[-.232,.034,.034],[-.269,.034,.031],[-.293,.029,.024]],1.26,[.33,.57,.881,.894],.006,28, -PI,PI,0xe6d5db)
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
const face=polish(mesh(head,skull,indices,portrait,0xffffff,128),SKIN)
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
 const a=sign*(fore?.44+.06*n:.79+.053*(n-6)),x=sin(a),z=cos(a)
 const d=fore?.164+.024*n+.018*cos(i):.268+.232*(.5-.5*cos(n*1.62+sign))
 const tuft=group(hair,0,.084,0)
 const r=(fore?.00105:.0016)+(fore?.00129:.0024)*(.5+.5*cos(13.22*i))
 const chain=[]
 for(let j=0;j<=23;j++){
  const t=j/23,wrap=1-exp(-t*9)
  const w=r*(j===23?.018:1-t*t*.916)
  const px=(.067+.034*wrap+.019*t)*x+.004*sin(t*12+n)+sign*wrap*(fore?.021:0)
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
 const r=n<5?.00094+.00028*(n%3):.0026+.0012*sin(i*62)
 const points=[]
 for(let j=0;j<=26;j++){
  const t=j/26,flow=1-exp(-t*6.4),fall=sin(t*PI)
  const xx=(.052+.063*m+.068*t*(.34-m*.4))*flow+.008*sin(8*t+27*i)*t
  const x=side*(.021+.03*m+xx*.678+.004*sin(t*6+m*4))+.003*t
  const z=(.079+.041*(1-exp(-t*14))-.045*t*t)*cos(.24+1.036*m)+.003*sin(i*61+t*9)
  const w=r*(1-t**3.1)*(.82+.3*fall)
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
 // At rest the opaque lap panel completely encloses the upper legs.
 for(const {upper,lower} of legs){
  upper.visible=!resting
  lower.visible=!resting
 }
 const sec=pose?.exit||0
 lap.visible=resting;hem.visible=belt.visible=!resting
 const parent=resting?seats:site
 if(root.parent!==parent)parent.add(root)
 castShadow.visible=!resting
 yuta(time,sec,resting?seats:null)
 if(resting){
  for(const strand of strands)strand.rotation.set(0,0,0)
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
   thigh.rotation.set(-1.348,0,.042*sign);shin.rotation.x=1.51
  }
  for(const {sign,shoulder,elbow,hand,clutch} of arms){
   shoulder.rotation.set(sign<0?-.42:-.15,0,(sign<0?.085:.24)*sign)
   elbow.rotation.set(sign<0?-1.36:-.32,sign<0?.62:.18,0,'YXZ')
   hand.rotation.set(sign<0?.2:-1.15,sign<0?.59:.06,-.06*sign)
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
  lock.rotation.z=(.018+.023*lunge)*sin(time*3.4+i*.94)+.15*stagger
  lock.rotation.x=delayed*(.27+.17*sin(i))+.033*lunge+.082*recoil-.026*sin(time*2.46+.65*i)
 }
 belt.rotation.x=tail+.21*step+.58*lunge-.61*recoil
 hem.position.z=.06*Math.sin(Math.PI*rise)
 hem.scale.y=lerp(.47,1,rise)+.19*Math.sin(Math.PI*rise)
 hem.scale.z=lerp(2.02,1.18,rise)
 hem.rotation.x=.145*tail-.25*rise-1.41*(1-rise)*rise+.112*(1-rise)-.11*lunge-.14*recoil
 for(const {sign,shin,thigh} of legs){
  const bend=1-rise
  thigh.rotation.x=-1.17*bend-.131*rise+.22*step*sign
  thigh.rotation.z=.165*bend*sign
  shin.rotation.set(2.47*bend+.226*rise-.24*step*sign,0,0)
 }
 for(const {sign,shoulder,elbow,hand,clutch} of arms){
  // Wind the arms in opposition. Her leading hand rakes diagonally
  // across the lens as the trailing shoulder checks the forward motion.
  const leading=sign<0,cut=pose?.cut||0
  const reach=walk*(leading?.41:.13)+lunge*(leading?.84:.78)+contact*.14
  const swipe=leading?(.505+cut*.69)*lunge:-.18*lunge
  shoulder.rotation.set(-.06-lean-reach+.09*step*sign,.14*sign,sign*(.116+.169*rise+.28*recoil-.06*lunge)+swipe)
  elbow.rotation.set(-.39-.131*step*sign-.13*walk-(leading?1.38-.79*cut:.48)*lunge-.49*recoil,0,0,'XYZ')
  hand.rotation.set(-.21-(leading?.46:.28)*lunge,.29*sign,.087*sign+.27*lunge)
  const curl=.37+.123*sin(3.6*time+sign)+.21*(1-rise)+.11*walk
  clutch(lerp(lerp(curl,.02,lunge),.98,Math.min(1,contact+.37*recoil)),(1-fall)*smooth((lunge-.07)/.39))
 }
 face.gain=.96+glare*.09+.064*recoil+.031*breath
 const voice=pose?.speaking||0
 expression(.16*lunge+.12*walk+.24*recoil+.045*(1+breath)+voice*(.27+.16*sin(time*21)+.19*sin(time*13)),
   .5*walk+.94*lunge+.18*recoil)
}
