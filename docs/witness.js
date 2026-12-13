// The red coat and the passenger share the train's world transform.
// The cloth, hair, fingers and jaw move in local space, independently of
// the camera. Distances in metres. Positive Z points down the aisle to car 3.
import {PI,group,mesh,tex,art,rod,box,light,flat,glow,smooth,lerp} from './engine.js?v=9'
import {pendulum} from './pendulum.js?v=9'
import {threshold,doorZ,drop} from './path.js?v=9'
import {womanAt} from './crossing.js?v=9'
import {passengerTexture as people,atlasRigs} from './crowd.js?v=9'
import {volume} from './actors.js?v=9'
const {sin,cos,pow,abs,max}=Math
const textile=tex(art.crimson),iron=0xb99975
const site=group(undefined,threshold+1.54,.097-drop,doorZ-womanAt)
function shadow(parent,x,z,w,h){
 const o=flat(parent,x,.014,z,w,h,glow,0x050207,8)
 o.opacity=.94
 return o
}
function fallen(){
 const p=group(site,.263,.114,.124),r=atlasRigs[0],origin=[r.x,430]
 p.rotation.set(-PI/2,-.131,0,'YXZ');p.scale.setScalar(1.93)
 function fit(o,profile,thickness){
  const m=volume(o,origin,profile,people,thickness,0,.48,art.evacuees)
  m.color=0xa7adb3
 }
 fit(p,r.trunk,.607);fit(p,r.head,.97)
 for(const side of [-1,1]){
  const contour=([y,x,w,z])=>[y,r.x+side*x-w,r.x+side*x+w,z||0]
  fit(p,r.arm.map(contour),.87)
  fit(p,r.leg.map(contour),1.02)
 }
 shadow(site,.24,.14,1.21,3.7)
 shadow(site,.19,.26,1.02,2.61)
}
fallen()
const root=group(site),hips=group(root),back=group(hips),head=group(back,0,.649,.032)
shadow(root,0,.018,1.42,1.75)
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
 return mesh(p,va,ia,textile,color)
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
panels(back,[[.584,.058,.064],[.538,.1,.087],[.499,.187,.094],[.46,.209,.102],[.411,.201,.115],[.357,.178,.129,.009],[.271,.159,.101],[.237,.15,.115],[.203,.146,.104],[.15,.169,.115],[.109,.166,.111],[.044,.187,.137],[-.079,.193,.136]],1.0)
panels(back,[[.62,.099,.088],[.57,.104,.094],[.523,.126,.094],[.489,.155,.108]],.84,twill,.014,.55,2*PI-.55)
// Rain flap, pleats and narrow waist belt.
panels(back,[[.523,.161,.085],[.477,.21,.116],[.405,.223,.14],[.33,.217,.141],[.31,.218,.149]],1.01,twill,.022,1.31,2*PI-1.31)
panels(back,[[.178,.17,.127],[.175,.172,.129],[.115,.181,.13],[.111,.18,.126]],.69,twill,.004)
for(const side of [-1,1]){
 const lapel=group(back,side*.075,.448,.094);lapel.rotation.z=-side*.427
 panels(lapel,[[.129,.015,.008],[.092,.054,.016],[.031,.035,.02],[.007,.054,.019],[-.12,.016,.025,.027],[-.174,.003,.01]],.96,twill,.013)
 for(let i=0;i<3;i++){
  const y=.334-i*.068
  rod(back,[side*.056,y,.1],[side*.056,y,.136-i*.01],.013,0x593b37,12,.008)
 }
 box(back,side*.034,.144,.13,.006,.051,.006,iron)
 box(back,0,.144+side*.025,.13,.074,.006,.006,iron)
}
// Second layer of cloth on the belt end swings with the change in momentum.
const belt=group(back,-.094,.147,.118)
panels(belt,[[0,.029,.009],[-.1,.026,.012,.041],[-.24,.027,.01,.05],[-.338,.027,.007,.079]],.78,twill,.02)
import {makeClutch,readMesh} from './grasp.js?v=9'
const bytes=await readMesh('red-face')
const arms=[]
for(const sign of [-1,1]){
 const shoulder=group(back,sign*.176,.462),elbow=group(shoulder,0,-.284,0),hand=group(elbow,0,-.257,0)
 panels(shoulder,[[.056,.01,.02],[.03,.056,.075],[-.011,.075,.085],[-.074,.071,.071],[-.108,.076,.077],[-.183,.061,.068],[-.236,.06,.06],[-.262,.066,.064],[-.31,.049,.057]],.89,twill,.032)
 panels(elbow,[[.045,.045,.049],[.004,.069,.061],[-.029,.063,.069],[-.049,.067,.061],[-.11,.05,.064],[-.164,.049,.058],[-.187,.056,.059],[-.229,.05,.061],[-.266,.052,.056]],.99,twill,.054)
 panels(elbow,[[-.173,.055,.062],[-.211,.056,.065]],.65,twill,.01)
 rod(elbow,[.045*sign,-.193,0],[.061*sign,-.193,0],.01,iron,10)
 arms.push({shoulder,elbow,hand,sign,clutch:makeClutch(hand,sign,textile)})
}
// Native Blender rest mesh, UVs and two additive expression shapes.
// Store the rest vertices separately, so interrupted attacks cannot drift.
const [count,triangles]=new Uint32Array(bytes,0,2)
const shapes=new Float32Array(bytes,8,count*12),skull=new Float32Array(count*6)
const indices=new Uint16Array(bytes,8+count*48,triangles*3)
for(let i=0;i<count;i++)skull.set(shapes.subarray(i*12,i*12+6),i*6)
const face=mesh(head,skull,indices,people,0xb2c3ca,1)
function expression(open,snarl){
 const dest=face.vertices
 for(let i=0;i<count;i++){
  const a=i*6,b=i*12+6
  for(let j=0;j<3;j++)dest[a+j]=skull[a+j]+shapes[b+j]*open+shapes[b+j+3]*snarl
 }
}
const {exp}=Math
const eyes=[]
for(const sign of [-1,1]){
 const eye=group(head,.035*sign,.001,.106)
 eyes.push([light(eye,0,0,.002,.093,.046,0xff220b,.75),light(eye,0,0,.005,.018,.019,0xffd4a7,.98)])
}
// Black rivulets on one cheek and a small crescent metal hairpin.
for(let i=0;i<3;i++)for(let j=0;j<7;j++){
 const pt=n=>[.031+.009*i+.004*sin(n*1.8+i)+.001*n,-.014-.009*n,.108-.0029*n-.003*i]
 rod(head,pt(j),pt(j+1),.0019-.00018*j,0x431a20,5,.00164-.00018*j)
}
const hair=group(head)
// Keep the roots anchored on the skull while the free lengths swing.
// A parted hairline keeps the brow and the eye lights legible in close-up.
const crown=panels(head,[[.136,.002,.01],[.128,.06,.072],[.104,.094,.107],[.075,.114,.127],[.04,.115,.125]],1.66,locks,.011,-PI,PI,96)
for(let i=0;i<=96;i++){
 const v=(4*97+i)*6,a=(i/48-1)*PI
 crown.vertices[v+1]+=.018*exp(-((a+.1)**2)/.09)-.019*abs(sin(a))+.003*sin(9*a)+.002*sin(17*a)
}
panels(hair,[[.11,.068,.075],[.058,.109,.116],[.004,.114,.129],[-.064,.116,.125],[-.133,.122,.112,-.025],[-.22,.142,.106,-.036],[-.295,.14,.092,-.062],[-.379,.134,.086,-.086],[-.394,.105,.063,-.099],[-.432,.084,.042,-.115],[-.458,.018,.003,-.132]],1.12,locks,.032,.626,PI*2-.626,76)
const strands=[]
for(let i=0;i<62;i++){
 const sign=i%2?1:-1,n=(i>>1)%24+(i>=48?.43:0)
 const a=sign*((sign<0?.112:.249)+.121*n),x=sin(a),z=cos(a),d=.12+.36*(.5-.5*cos(n*1.62+sign))
 const tuft=group(hair,0,.077,.012)
 const r=.0012+.0023*(.5+.5*cos(13.22*i))
 const chain=[]
 for(let j=0;j<=12;j++){
  const t=j/12,h=.122-.028*exp(-t*12)+.033*t
  const w=r*(j===12?.018:1-t*t*.864)
  chain.push([-d*t,w,w*.69,h*z*(1-.22*t)-.021*smooth((t-.28)/.67)+.009*sin(n+7*t),h*x+.009*sin(8*t+n)])
 }
 panels(tuft,chain,1.54,[.757+n*.006,.786+n*.006,.033,.974],.018,-PI,PI,6)
 strands.push(tuft)
}
for(let j=0;j<15;j++){
 const pos=n=>[.101,.069-.021*sin(n*PI/15),.029+.023*cos(n*PI/15)]
 rod(hair,pos(j),pos(j+1),.0037*sin((j+.1)*PI/15),0xc6dcde,6,.0037*sin((j+.93)*PI/15)).gain=1.35
}
const sway=pendulum(14,.51,.28),flutter=pendulum(10,.48,.25),swing=pendulum(17,.54,.16)
let prior
export function witness(ride,pose,time){
 site.visible=!!ride&&ride.aisle.opened===2
 if(!site.visible){prior=undefined;return}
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
 head.rotation.set(.35*(1-turn)-.65*turn*(1-rise)-.163*rise-.238*lunge+.203*recoil+.21*fall,
   -1.52*turn*(1-twist)+.103*step,-.09*turn-.081*walk-.069*breath+.18*recoil,'YXZ')
 hair.rotation.set(-.064*rise+.068*lunge+.091*recoil+.43*delayed,.149*stagger+lash,.095*walk+.051*breath)
 for(let i=0;i<strands.length;i++){
  const lock=strands[i]
  lock.rotation.z=(.036+.082*lunge)*sin(time*3.4+i*.94)+.15*stagger
  lock.rotation.x=delayed*(.77+.29*sin(i))+.11*lunge+.082*recoil-.026*sin(time*2.46+.65*i)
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
  const reach=walk*(sign>0?.476:.07)+lunge*(sign>0?.77:1.34)+contact*.19
  const swipe=sign<0?.42*sin(lunge*PI):-.18*lunge
  shoulder.rotation.set(-.06-lean-reach+.09*step*sign,.14*sign,sign*(.116+.169*rise+.28*recoil-.18*lunge)+swipe)
  elbow.rotation.x=-.39-.131*step*sign-.13*walk+.28*lunge-.49*recoil
  hand.rotation.set(-.21+.58*lunge,.29*sign,.087*sign)
  const curl=.37+.123*sin(3.6*time+sign)+.21*(1-rise)+.11*walk
  clutch(lerp(lerp(curl,.02,lunge),.98,Math.min(1,contact+.37*recoil)))
 }
 for(const [outer,inner] of eyes){
  outer.opacity=glare*(1.29+.16*breath)
  inner.opacity=glare;inner.gain=4.2
 }
 expression(.89*lunge+.084*walk+.18*recoil+.027*(1+breath),.56*walk+.61*lunge+.18*recoil)
}
