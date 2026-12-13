// Oda. Head coordinates in metres, +Z toward the face. The cap and
// shoulder radio are separate from the head and chest respectively.
import {group,mesh,tex,art,box,rod,xy,light,PI,lerp,smooth} from './engine.js?v=10'
import {garment} from './garment.js?v=10'
import {makeClutch,readMesh} from './grasp.js?v=10'
import {partnerFrame} from './avenue-path.js?v=10'
const {sin,cos,abs,max,exp}=Math
export const atlas=tex(art.oda)
const form=garment.bind(null,atlas)
const shell=[.506,.006,.754,.586],shirt=[.766,.004,.901,.585],leather=[.916,.004,.993,.581],skin=[.426,.301,.463,.661]
const bytes=await readMesh('oda')
const [n,f]=new Uint32Array(bytes,0,2)
const rest=new Float32Array(bytes,8,n*8),index=new Uint16Array(bytes,8+32*n,f*3)
function wire(parent,a,b,r,c,r2=r){
 const o=rod(parent,a,b,r,c,10,r2);o.flags=128;return o
}
function patch(p,pts,color){
 const v=[],t=[]
 for(const [x,y,z,l=1] of pts){
  v.push(x,y,z,0,0,l)
  if(v.length>12)t.push(0,v.length/6-2,v.length/6-1)
 }
 return mesh(p,v,t,0,color,128)
}
function headRig(parent){
 const face=mesh(parent,new Float32Array(n*6),index,atlas,0xffffff,128)
 const skinV=face.vertices
 for(let i=0;i<n;i++)skinV.set(rest.subarray(8*i,8*i+6),6*i)
 // The visor casts a soft contact shadow. One warm side and a cool rim
 // keep the cheek planes readable in fluorescent light.
 for(let k=0;k<skinV.length;k+=6){
  const x=skinV[k],y=skinV[k+1]
  skinV[k+5]*=(.95-.22*smooth((y+.011)/.04)+.136*sin(46*x)+.13*smooth((abs(x)-.059)/.012))*(.74+.26*smooth((y+.106)/.064))
 }
 const eyes=[]
 for(const side of [-1,1]){
  // An independent curved cornea for each eye closes on a separate blink.
  const v=[],t=[]
  for(let j=-14;j<=14;j++)for(let i=-24;i<=24;i++){
   const a=i/24,b=j/14,x=.029+.024*a,y=.016*b
   const e=a*a+b*b
   const z=.1007-.00375*a-.005*e-.0025*e**3,k=v.length/6
   v.push(x*side*1.039,y,z,(1024+x*side*10000)/4096,(1170-y*10000)/2732,1.11-.15*e)
   if(i>-24&&j>-14)t.push(k-50,k-49,k,k-50,k,k-1)
  }
  const eye=mesh(parent,v,t,atlas,0xffffff,128)
  eyes.push([eye.vertices,v])
  // Short sideburns against the ear.
  for(let i=0;i<15;i++){
   const x=.068+.008*sin(.133*i),z=.059-.0031*i
   wire(parent,[x*side,.045,z],[side*(x+.002),-.009-.013*sin(.27*i),z+.008],.004,0x201d20,.0008)
  }
 }
 form(parent,leather,[[.123,.002,.003],[.105,.063,.08],[.076,.087,.109],[.024,.091,.115],[-.037,.086,.105],[-.081,.055,.075]],.054,54,.964,PI*2-.964)
 const cap=group(parent,0,.049,-.009)
 cap.rotation.x=-.098
 form(cap,shell,[[.103,.004,.011,0,.012],[.099,.061,.08,0,.018],[.089,.104,.123,0,.013],[.077,.113,.138,0,.009],[.07,.112,.137,0,.008],[.046,.094,.117],[.039,.093,.119],[.008,.092,.119],[.001,.09,.118]],.009,64)
 form(cap,leather,[[.038,.095,.12],[.034,.096,.12],[.008,.094,.12],[.003,.092,.119]],0,64)
 const v=[],ix=[]
 for(let j=0;j<=9;j++)for(let i=0;i<=60;i++){
  const u=i/30-1,r=j/9,k=v.length/6,x=.087*u
  const y=.01-.014*r-.012*u*u,z=.059+(.061+.068*r)*Math.sqrt(1-u*u)
  v.push(x,y,z,.92+.032*(1+u),r*.55,1.27+.67*r+.53*sin(u*PI))
  if(i&&j)ix.push(k-62,k-61,k,k-62,k,k-1)
 }
 mesh(cap,v,ix,atlas,0x9baabd,128)
 const crest=group(cap,0,.057,.142)
 wire(crest,[0,0,-.01],[0,0,.003],.018,0x61472e)
 for(let k=0;k<18;k++){
  const a=PI*k/9,x=sin(a),y=cos(a)
  wire(crest,[x*.006,y*.006,.004],[x*.017,y*.017,.003],.0027,k%2?0xb28847:0xffda86,.0014)
 }
 wire(crest,[0,0,.004],[0,0,.008],.0078,0xe6bb62)
 for(let i=-18;i<18;i++){
  const pt=q=>[.095*sin(q*.071),.019-.004*cos(q*.071),.121*cos(q*.071)]
  wire(cap,pt(i),pt(i+1),.0022,0xc89952)
 }
 return (speech,concern,blink,shift)=>{
  face.gain=1.1
  for(let i=0,j=0;i<rest.length;i+=8,j+=6){
   skinV[j+1]=rest[i+1]-.011*rest[i+6]*speech+.0033*rest[i+7]*concern
   skinV[j+2]=rest[i+2]-.005*rest[i+6]*speech
  }
  for(const [dst,src] of eyes)for(let k=0;k<src.length;k+=6){
   const a=src[k+1],q=smooth((.013-abs(a))/.008)
   dst[k+1]=a*(1-.94*blink*q)
   dst[k+3]=src[k+3]-.004*shift*q*smooth((.052-abs(src[k]))/.015)
   dst[k+5]=(1.02-.24*blink)*src[k+5]
  }
 }
}
const reflective=0xcad2c9
function jacket(chest){
 form(chest,shell,[[.603,.074,.083],[.575,.13,.095],[.536,.217,.124],[.516,.23,.128],[.431,.214,.144],[.308,.193,.142],[.26,.188,.134],[.214,.172,.136],[.162,.184,.142],[.112,.169,.131],[.092,.172,.131],[.045,.191,.132],[-.055,.203,.138]],.035,52)
 form(chest,skin,[[.683,.048,.061],[.611,.062,.065],[.565,.068,.071],[.505,.076,.087]],.005)
 form(chest,shirt,[[.617,.076,.085],[.558,.089,.103],[.499,.087,.129]],.003)
 form(chest,leather,[[.138,.179,.143],[.135,.185,.146],[.078,.185,.147],[.076,.18,.145]],0)
 box(chest,0,.105,.15,.082,.051,.011,0x716654)
 box(chest,0,.105,.158,.068,.038,.008,0x202731)
 wire(chest,[0,.145,.147],[0,.429,.148],.0036,0x88949a)
 patch(chest,[[-.088,.54,.119],[.088,.54,.119],[0,.413,.147]],0x677b95)
 patch(chest,[[-.024,.548,.13],[.024,.548,.13],[.015,.515,.141],[.023,.432,.15],[0,.412,.15],[-.023,.432,.15],[-.015,.515,.141]],0x151925)
 for(const side of [-1,1]){
  const p=group(chest);p.scale.x=side
  patch(p,[[.016,.547,.133],[.078,.593,.056],[.101,.534,.115],[.047,.489,.148]],0x7b899e)
  patch(p,[[.092,.59,.081],[.162,.534,.104],[.121,.513,.128],[.143,.484,.126],[.013,.398,.157]],0x202d43)
  const shoulder=box(p,.165,.556,.009,.114,.019,.086,0x172738)
  shoulder.rotation.z=-.23
  wire(p,[.135,.558,.035],[.135,.58,.035],.009,0xc39756)
  for(let i=0;i<3;i++)box(p,.168+i*.012,.562-i*.003,.009,.005,.005,.061,0x989576)
  const pocket=group(p,.1,.328,.135);pocket.rotation.y=.275
  box(pocket,0,0,0,.132,.109,.026,0x162635)
  box(pocket,0,.041,.016,.135,.039,.008,0x28384c)
  box(pocket,0,.089,.013,.142,.022,.009,reflective)
  box(pocket,0,.086,.019,.142,.003,.004,0x878f85)
  wire(pocket,[0,.034,.017],[0,.034,.023],.006,0x818794)
  box(p,.149,.093,.112,.064,.091,.052,0x141f2d)
 }
 // Back of the duty jacket is visible throughout the walk up to A2.
 form(chest,shell,[[.55,.157,.098],[.508,.218,.147],[.458,.218,.154],[.31,.196,.152],[.24,.191,.142]],.021,36,1.89,4.393)
 xy(chest,0,.418,-.166,.28,.055,atlas,0xffffff,PI,[2150/4096,2642/2732,2490/4096,.999])
 for(const sign of [-1,1]){
  wire(chest,[.16*sign,.461,-.112],[.105*sign,.236,-.119],.004,0x465368)
  wire(chest,[.008*sign,.475,-.155],[.17*sign,.471,-.106],.004,0x8796a1)
  box(chest,.116*sign,.095,-.138,.079,.112,.058,0x17212f)
  box(chest,.116*sign,.119,-.167,.081,.031,.008,0x30384a)
 }
 const radio=group(chest,.156,.488,.128)
 radio.rotation.set(.19,.32,-.182)
 box(radio,0,0,0,.065,.087,.044,0x0d1319)
 for(let k=-3;k<4;k++)box(radio,0,k*.009,.023,.049,.004,.002,0x56616b)
 box(radio,-.018,.037,.023,.009,.004,.003,0x53bfae)
 for(let i=0;i<24;i++){
  const point=k=>[.177+.011*sin(k*1.8),.464-.014*k,.122-.0009*k]
  wire(chest,point(i),point(i+1),.004,0x121616)
 }
 for(const [x,a,b] of [[-.1,2060,2680],[.1,3000,3510]]){
  xy(chest,x,.366,.16,.114,.037,atlas,0xffffff,.185*Math.sign(x),[a/4096,1630/2732,b/4096,1850/2732])
 }
}
export function officer(parent,handAtlas){
 const body=group(parent),hip=group(body),chest=group(hip),head=group(chest,0,.735,.034)
 const perform=headRig(head),limbs=[]
 jacket(chest)
 for(const side of [-1,1]){
  const thigh=group(hip,.102*side),shin=group(thigh,0,-.436),foot=group(shin,0,-.399)
  form(thigh,shell,[[.052,.073,.081],[.013,.106,.113],[-.098,.106,.115],[-.315,.081,.085],[-.417,.079,.086],[-.489,.048,.055]],.042)
  form(shin,shell,[[.05,.055,.067],[.018,.076,.085],[-.08,.073,.079],[-.129,.077,.085],[-.229,.063,.07],[-.315,.06,.068],[-.33,.068,.067],[-.368,.061,.06]],.047)
  form(foot,leather,[[.16,.048,.064],[.043,.065,.072],[0,.063,.091,0,.021],[-.026,.065,.141,0,.068],[-.066,.065,.14,0,.065],[-.074,.008,.008,0,.061]],.013)
  const arm=group(chest,.211*side,.467),elbow=group(arm,0,-.29,0),hand=group(elbow,0,-.277,0)
  form(arm,shell,[[.079,.025,.028],[.05,.069,.076],[-.006,.083,.092],[-.107,.077,.076],[-.178,.068,.07],[-.25,.071,.072],[-.312,.054,.058]],.034)
  form(arm,leather,[[-.054,.083,.089],[-.135,.078,.081]],.002)
  form(arm,shirt,[[-.068,.084,.091],[-.115,.082,.085]],0)
  form(elbow,shell,[[.039,.05,.052],[.005,.072,.074],[-.047,.074,.073],[-.152,.064,.068],[-.192,.06,.07],[-.226,.053,.063],[-.239,.059,.061],[-.261,.046,.05]],.048)
  form(elbow,leather,[[-.232,.054,.058],[-.279,.045,.049]],.003)
  const fingers=makeClutch(hand,side,handAtlas)
  hand.scale.setScalar(1.065)
  hand.children[0].color=0xb48269;hand.children[0].flags=128
  limbs.push({thigh,shin,foot,arm,elbow,hand,fingers,side})
 }
 // Non-interactive screen prop. Flash, light spill and performance share a beat.
 const prop=group(limbs[0].hand,0,-.067,.035)
 box(prop,0,-.073,0,.04,.205,.056,0x21252c)
 box(prop,0,-.128,.029,.037,.085,.014,0x464a54)
 const flare=light(prop,0,-.218,.01,1.46,1.46,0xff9b58)
 const spark=light(prop,0,-.2,0,.44,.42,0xffffc7)
 function follow(path,time){
  const {t,raise,fall,slump,kick,tired,turn,run,beat,phase,breath,lean,along,lane,y,incline,angle,flash}=partnerFrame(path,time)
  body.position.set(along,y,lane);body.rotation.y=angle
  hip.position.set(0,.904+.026*abs(beat)-fall*.798,0)
  hip.rotation.set(0,.091*beat,.04*beat-.12*slump)
  chest.scale.set(1+.007*breath,1+.012*breath,1+.023*breath)
  chest.rotation.set(lean-.084*kick,-.22*beat+.18*turn-.09*raise,-.074*beat+.158*fall)
  head.rotation.set(-lean+.036*breath+.37*slump+.16*tired-.23*smooth((t-8)/2)*fall,
   -.03*beat+.185*raise+.17*turn+.43*sin(time*1.7)*(1-run)*(1-tired),-.111*slump-.03*breath,'YXZ')
  prop.visible=raise>.31
  flare.opacity=1.13*flash;spark.opacity=2.89*flash
  for(const {thigh,shin,foot,arm,elbow,hand,fingers,side} of limbs){
   const l=side<0,drive=side*beat,air=run*max(0,cos(phase)*side)
   const high=incline*air,fold=fall*(l?.022:.94)
   thigh.rotation.set(-.09+.62*drive-.46*air-1.43*high-(1.48*fall+fold*.49),0,side*(.082+.135*fall))
   shin.rotation.set(.155+.98*air+1.2*high+fold,0,0)
   foot.rotation.x=-shin.rotation.x-thigh.rotation.x+.68*air-(l?1.26:.05)*fall
   arm.rotation.set(-.118-lean-.676*drive+.26*run-raise*1.06-.15*kick+fall*(l?.66:-.78),side*(.08-.52*raise),side*(.134+.11*air+.24*fall))
   elbow.rotation.set(-.273-.91*run-.24*raise-.15*tired+(l?.48:-.26)*fall,-side*(.21+.12*raise),0)
   hand.rotation.set(-.083+.034*breath+.16*kick+.29*fall,side*.23,side*.1)
   fingers(.41+.08*breath+.26*run+.52*raise)
  }
  const talking=t>=.12&&t<2.34||t>6.71&&t<9.86||t>10.7&&t<12.8||t<0&&path.age<3.73
  perform((talking?.43+.25*sin(time*19)+.18*sin(time*34):.07)+tired*.16,.44+.51*tired+.27*raise,
    max(0,1-abs((time%3.73)-1.24)*12),.35*sin(2*time)-.36*raise)
 }
 return (t,time,resting,path=null)=>{
  if(path){follow(path,time);return body.position}
  prop.visible=false
  hip.rotation.set(0,0,0)
  chest.scale.set(1+.007*sin(time*2.57),1+.009*sin(time*2.57),1+.019*sin(time*2.57))
  const walk=smooth((t-21.84)/2.36),pulse=sin(time*2.57)
  const step=sin((t-21.84)*10.27)*sin(walk*PI)
  const lower=smooth((t-25.96)/1.98)*(1-smooth((t-30.86)/1.61))
  const turn=smooth((t-30.13)/2.21),reach=resting?1-turn:0
  const lean=.075+.113*(1-walk)+.24*reach+.016*pulse
  const nod=sin(smooth((t-27.13)/1.52)*PI)
  body.position.set(resting?1.03+.13*turn:.86-.81*walk,0,resting?3.31-.25*turn:3.15-2.86*walk)
  body.rotation.y=resting?lerp(-1.6,-2.82,turn):PI+.45*(1-walk)+.039*step
  hip.position.y=.907-.394*lower+.026*abs(step)
  chest.rotation.set(lean,.077*step,.058*reach+.01*pulse)
  head.rotation.set(-lean+.176*reach+.102*nod+.065*turn+.011*pulse,.207*reach+.123*sin(PI*turn),-.083*reach+.018*pulse-.057*turn,'YXZ')
  for(const {thigh,shin,foot,arm,elbow,hand,fingers,side} of limbs){
   const forward=side===1
   const bend=lower*(forward?1.442:.46)+.052+.27*max(0,side*step)
   thigh.rotation.x=-bend+side*step*.57;thigh.rotation.z=side*(.045+.198*lower)
   shin.rotation.x=lower*(forward?1.49:1.94)+.099+.814*max(0,side*step)
   foot.rotation.x=-shin.rotation.x-thigh.rotation.x
   arm.rotation.set(-.087-lean-side*.56*step-reach*(forward?.4:.99),side*.07,side*(.143+.112*reach))
   elbow.rotation.set(-.291-reach*(forward?.97:.26)-abs(step)*.72,-side*.13,0)
   hand.rotation.set(-.117+.19*reach,.35*side,side*.082)
   fingers(.342+.091*pulse-.152*reach)
  }
  const talk=[[21.36,25.47],[27,30.26],[32.65,35.14]].reduce((v,[a,b])=>v+smooth((t-a)/.2)*smooth((b-t)/.19),0)
  const blink=max(...[22.6,27.5,30.52,32.2,34.2].map(x=>exp(-(((t-x)/.064)**2))))
  perform(talk*(.38+.241*sin(time*18)+.163*sin(time*32)),.5+.36*turn+.12*pulse,blink,.71*reach+.18*sin(time*1.86))
  return body.position
 }
}
