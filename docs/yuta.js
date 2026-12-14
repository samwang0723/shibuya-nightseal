// Lying in the aisle. Local +Z points toward the ceiling, +Y to the head.
// Face and left index performance are baked from the separate male MPFB rig.
import {group,mesh,tex,art,rod,PI,smooth} from './engine.js?v=14'
import {readMesh} from './grasp.js?v=14'
const {sin,cos,pow,abs}=Math
const data=await readMesh('yuta'),cloth=tex(art.yuta)
const denim=[.504,.536,.746,.767],sweat=[.504,.01,.747,.52],jeans=[.504,.784,.746,.997]
const skin=[.813,.058,.957,.545],hair=[.015,.86,.482,.992],welt=[.762,.75,.99,.803],leather=[.76,.819,.995,.997]
function part(offset){
 const [n,t]=new Uint32Array(data,offset,2)
 const rest=new Float32Array(data,offset+8,n*9)
 const indices=new Uint16Array(data,offset+8+n*36,3*t)
 return {rest,indices,next:offset+8+n*36+t*6}
}
const skull=part(0),digits=part(skull.next)
function mount(parent,{rest,indices},side=1){
 const a=new Float32Array(rest.length/9*6)
 for(let j=0,k=0;j<rest.length;j+=9,k+=6){
  a.set(rest.subarray(j,j+6),k);a[k]*=side
 }
 return mesh(parent,a,indices,cloth,0xffffff,128)
}
import {garment} from './garment.js?v=14'
const form=garment.bind(null,cloth)
function line(p,a,b,r,c,d=r){
 const o=rod(p,a,b,r,c,9,d);o.flags=128
}
export function makeYuta(site,shadow){
 const bed=group(site,.267,.124,.086)
 bed.rotation.x=-PI/2
 const face=group(bed,0,.643,.017)
 // Bind the resting lids directly to the MPFB head, including the socket
 // walls. The old separate eye patches intersected the brows in profile.
 const surface=mount(face,skull).vertices
 for(let k=0;k<surface.length;k+=6){
  const x=surface[k],u=abs(x),y=surface[k+1],z=surface[k+2]
  if(z<.055)continue
  const a=smooth((u-.005)/.011)*smooth((.062-u)/.014)*smooth((.024-abs(y))/.012)
  if(a<=0)continue
  const dome=Math.exp(-(((u-.031)/.017)**2+((y-.002)/.010)**2))
  const lid=.094-.21*(u-.03)-6*y*y+.0038*dome
  surface[k+2]+=(lid-z)*a
  surface[k+5]+=(.89+.056*dome+.036*y/.024-.031*(u-.03)/.02-surface[k+5])*a
 }
 // Lay damp bangs in short, irregular sweeps away from the lashes.
 form(face,hair,[[.127,.003,.003],[.121,.044,.068],[.107,.073,.097],[.08,.088,.116],[.066,.092,.12],[.057,.089,.112],[.049,.088,.105],[.047,.087,.101]],.04,60)
 form(face,hair,[[.081,.085,.115],[.046,.096,.12],[.01,.094,.115],[-.031,.089,.118],[-.069,.082,.082],[-.105,.052,.05]],.04,60,.79,PI*2-.79)
 for(let i=0;i<121;i++){
  const a=1.38*sin(i*15.37),l=.052+.022*sin(37*i)+.037*a*a+.012*cos(31*i)
  const w=.00088+.0042*(1+cos(i*1.51))*.5,drift=.137*sin(i*6.953)+.196*Math.sign(a)+.084
  const fringe=Array.from({length:7},(_,k)=>{
   const f=k/6,b=a+drift*f+.08*sin(f*PI+i),r=w*(1.018-f**2.3)
   return [.079-l*f,r,r*.47,(.083+.006*sin(PI*f))*sin(b),(.106+.021*sin(PI*(.19+.69*f))+.004*sin(i*9)+.003*cos(12*i))*cos(b)]
  })
  form(face,hair,fringe,0,7)
 }
 const torso=group(bed),seated=group(bed),poses=[]
 form(torso,denim,[[.532,.052,.051],[.527,.096,.082],[.495,.158,.1],[.428,.177,.121],[.274,.166,.129],[.164,.148,.116],[.047,.17,.128],[-.006,.164,.133],[-.031,.156,.118],[-.043,.114,.085],[-.048,.045,.034],[-.049,.0001,.0001]],.036)
 const edge=[[.512,.082,.086],[.481,.174,.117],[.436,.214,.128],[.379,.205,.14],[.294,.19,.148],[.229,.18,.133],[.176,.183,.135],[.135,.19,.14],[.072,.181,.146],[.019,.183,.145],[-.008,.183,.14],[-.026,.174,.134],[-.029,.161,.126]]
 form(torso,sweat,edge,.043,48,.295,2*PI-.295)
 form(torso,sweat,[[.502,.129,.105],[.543,.131,.128,0,-.019],[.555,.136,.137,0,-.023],[.55,.151,.148,0,-.025],[.528,.162,.153,0,-.017],[.496,.159,.152,0,-.008],[.473,.143,.141],[.445,.118,.122]],.029,58,.68,2*PI-.68)
 // A closed rib-knit waistband and continuous pelvis cover the open
 // rings of both upper legs, in the supine and seated configurations.
 form(torso,jeans,[[.061,.129,.081],[.026,.171,.111],[-.02,.182,.119],[-.068,.18,.118],[-.113,.167,.105],[-.136,.12,.074],[-.143,.003,.004]],.018,44)
 form(torso,denim,[[.013,.17,.129],[.006,.173,.135],[-.012,.17,.136],[-.03,.165,.129],[-.035,.159,.109]],.009,48)
 form(torso,denim,[[.54,.061,.071,0,.011],[.529,.085,.086],[.516,.101,.096],[.508,.104,.095]],.005)
 for(const s of [-1,1]){
  const rim=edge.map(([y,w,d])=>[s*w*.297,y,d*.97])
  for(let i=1;i<rim.length;i++)line(torso,rim[i-1],rim[i],.0063,0x202030)
 }
 for(const side of [-1,1]){
  const zip=([y,w,d])=>[side*w*.29,y,d*1.008]
  for(let i=1;i<edge.length;i++)line(torso,zip(edge[i-1]),zip(edge[i]),.0021,0x997a55)
  line(torso,[side*.096,.51,.117],[side*.115,.337,.147],.004,0x141925)
  line(torso,[side*.115,.337,.147],[side*.115,.315,.15],.004,0xb9986a)
  const leg=group(bed,side*.094,.05,-.017)
  leg.rotation.z=side*.079
  form(leg,jeans,[[0,.091,.101],[-.156,.1,.106],[-.31,.086,.095],[-.394,.063,.084],[-.442,.067,.079],[-.48,.061,.068],[-.54,.069,.077],[-.627,.067,.072],[-.768,.052,.064],[-.805,.06,.064],[-.853,.048,.054]],.06)
  const shoe=group(leg,0,-.883,-.031)
  shoe.rotation.y=side*.38
  form(shoe,leather,[[.082,.038,.052],[.044,.055,.078,0,.02],[-.009,.053,.131,0,.071],[-.045,.062,.143,0,.08]],.03)
  form(shoe,welt,[[-.04,.062,.145,0,.081],[-.063,.063,.146,0,.081],[-.07,.06,.145,0,.079]],.006)
  // Project the tread in the sole plane instead of collapsing its UVs
  // to a point at the centre of a conical cap.
  const outsole=form(shoe,leather,[[-.066,.061,.145,0,.08],[-.071,.059,.144,0,.079],[-.073,.055,.14,0,.079],[-.073,0,0,0,.079]],0,48).vertices
  for(let j=0;j<outsole.length;j+=6){
   outsole[j+3]=(3584+outsole[j]*8070)/4096
   outsole[j+4]=(1880+(outsole[j+2]-.079)*992)/2732
   outsole[j+5]=1.24
  }
  for(let i=0;i<5;i++)line(shoe,[-.032,.056-i*.012,.08+i*.022],[.032,.052-i*.012,.089+i*.022],.002,0x9e9994)
  const arm=group(bed);arm.scale.x=side
  const knee=group(seated,.095*side)
  knee.rotation.y=.138*side
  const thigh=group(knee);thigh.rotation.x=-1.56
  form(thigh,jeans,[[.062,.079,.089],[0,.098,.109],[-.19,.09,.103],[-.355,.086,.091],[-.43,.061,.072]],.04)
  const shin=group(knee,0,-.008,.39)
  shin.rotation.x=-.089
  form(shin,jeans,[[.057,.055,.065],[0,.078,.08],[-.132,.069,.079],[-.34,.062,.071],[-.381,.06,.065]],.051)
  const sleeve=group(seated,.188*side,.42)
  sleeve.rotation.x=-.32
  form(sleeve,sweat,[[.074,.003,.003],[.068,.039,.038],[.049,.062,.068],[.02,.074,.08],[0,.079,.086],[-.153,.066,.075],[-.25,.063,.069],[-.31,.05,.041]],.049)
  const elbow=group(sleeve,0,-.26)
  elbow.rotation.set(-1.171,-side*.314,0,'YXZ')
  form(elbow,sweat,[[.049,.044,.047],[0,.074,.067],[-.13,.066,.068],[-.197,.049,.054],[-.21,.055,.061],[-.232,.047,.057]],.055)
  form(elbow,skin,[[-.217,.035,.038],[-.287,.036,.028]],.007)
  poses.push({arm,leg,elbow,shoe,shin,side})
  form(arm,sweat,[[.493,.018,.05,.157],[.468,.068,.086,.193],[.427,.081,.092,.197],[.295,.06,.07,.235,-.025],[.231,.067,.072,.255,-.041],[.189,.059,.062,.264,-.044],[.158,.07,.07,.274,-.046],[.116,.062,.064,.286,-.049],[.093,.066,.066,.293,-.051],[.061,.055,.06,.298,-.052],[.022,.052,.057,.306,-.053]],.053)
  form(arm,skin,[[.048,.046,.044,.301,-.059],[-.074,.036,.039,.328,-.077],[-.112,.031,.032,.341,-.093],[-.136,.027,.021,.346,-.094],[-.15,.021,.014,.35,-.097]],.006)
 }
 const left=group(bed,.351,-.153,-.112)
 const hand=mount(left,digits)
 const right=group(bed,-.351,-.153,-.112)
 mount(right,digits,-1)
 for(let j=0;j<2;j++)for(let k=0;k<36;k++){
  const pt=i=>[-.01+.030*sin(i*PI/18),.036+j*.005+.003*sin(i*PI/18+j),.019+.030*cos(i*PI/18)]
  line(left,pt(k),pt(k+1),.0026,0x9d2019)
 }
 // Four keratin beds share their nearest nail vertices' displacement.
 const nails=[]
 for(const [x,y,z] of [[-.036,-.165,.007],[.001,-.174,.003],[.024,-.163,.006],[.042,-.132,.009]]){
  const bed=group(left,x,y,z)
  const nail=form(bed,welt,[[.006,.0034,.00032],[.004,.005,.0011],[-.003,.0052,.0015,0,-.0014],[-.006,.0038,.0011,0,-.0031],[-.0063,.0006,.0004,0,-.0038]],0,16)
  nail.color=0xd3b0a8
  let nearest=Infinity,key
  for(let j=0;j<digits.rest.length;j+=9){
   const d=Math.hypot(x-digits.rest[j],y-digits.rest[j+1],z-digits.rest[j+2])
   if(d<nearest){nearest=d;key=j}
  }
  nails.push({bed,x,y,z,key})
 }
 shadow(site,.265,.14,1.37,3.67)
 shadow(site,.27,.16,1.06,2.77)
 shadow(site,.621,.329,.28,.51)
 for(const [dx,dz] of [[-.036,.14],[0,.15],[.023,.14],[.041,.115]])shadow(site,.618+dx,.239+dz,.059,.177)
 return (time,sec,bench)=>{
  const holder=bench||site
  if(holder!==bed.parent){
   holder.add(bed)
   seated.visible=!!bench
   for(const {leg,arm,elbow,shoe,shin,side} of poses){
    arm.visible=leg.visible=!bench
    const wrist=side>0?left:right
    if(bench){
     shin.add(shoe);shoe.position.set(0,-.39,-.031)
     shoe.rotation.x=-.04;shoe.rotation.y=.108*side
     elbow.add(wrist);wrist.position.set(side*.004,-.276,.01)
     wrist.rotation.set(.717,-.081*side,.045*side)
    }else{
     leg.add(shoe);shoe.position.set(0,-.883,-.031)
     shoe.rotation.set(0,side*.38,0)
     bed.add(wrist);wrist.position.set(side*.351,-.153,-.112)
     wrist.rotation.set(0,0,0)
    }
   }
  }
  seated.visible=!!bench
  if(bench){
   bed.position.set(-.321,.523,0);bed.rotation.set(.034,0,-.066)
   face.rotation.set(.164+.024*sin(2.23*time),.164,-.128)
   torso.position.z=.007*sin(time*2.23)
   return
  }
  bed.position.set(.267,.124,.086);bed.rotation.set(-PI/2,0,0)
  face.rotation.set(0,0,0)
  torso.position.z=.0047*sin(2.23*time)
  face.rotation.y=.285+.027*sin(2*time)+.14*smooth((sec-14)/2.3)
  const tap=Math.max(0,...[15.99,16.254].map(t=>sin(PI*smooth((sec-t+.231)/.231))))
  const rest=digits.rest
  for(const {bed,key,x,y,z} of nails){
   bed.position.set(x+rest[key+6]*tap,y+rest[key+7]*tap,z+rest[key+8]*tap)
   bed.rotation.x=key===nails[0].key?-.61*tap:0
  }
  for(let j=0,k=0;j<rest.length;j+=9,k+=6){
   for(let m=0;m<3;m++)hand.vertices[k+m]=rest[j+m]+rest[j+6+m]*tap
  }
 }
}
