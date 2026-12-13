import {finger,forearm,folded} from './fingers.js?v=6'
import {zombieArm} from './claws.js?v=6'
import {main,view,mesh,group,glow,xy,flat,light,tex,canvas,hand,skin,PI,lerp,smooth,clamp,dims,Vector3} from './engine.js?v=6'
const unit=.001
// Each anatomical segment is lofted along its centerline. The rings follow
// the character atlas, with UVs projected onto the curved surface.
export function volume(parent,origin,rows,t,thick=1,zOffset=0,shade=.32,atlas={width:1536,height:1024}){
 const v=[],idx=[],n=t===hand?40:20
 for(let j=0;j<rows.length;j++){
   const [y,left,right,z=0]=rows[j],r=(right-left)/2,c=left+r
   for(let k=0;k<=n;k++){
    const th=k/n*2*PI-PI/2,xx=c+Math.sin(th)*r,front=Math.cos(th)
    const f=(1-shade*(1-front)*.65)*(1-.67*clamp((y-1024)/400))
    let su=xx,sv=y
    if(y>1024){
      const rightSleeve=origin[0]>800
      su=(rightSleeve?1338:196)+Math.sin(th)*(rightSleeve?158:174)
      sv=1023-118*(1-Math.cos((y-1024)*.009))*.5
    }
    v.push((xx-origin[0])*unit,(origin[1]-y)*unit,(z+zOffset+r*front*thick)*unit,su/atlas.width,sv/atlas.height,f)
    if(k&&j){let a=j*(n+1)+k;idx.push(a,a-1,a-n-1,a-1,a-n-2,a-n-1)}
   }
 }
 return mesh(parent,v,idx,t,0xffffff,1)
}
function joint(parent,old,x,y,z=0){return group(parent,(x-old[0])*unit,(old[1]-y)*unit,z*unit)}
const defs=[
 {x:273,head:[274,89],eyes:[[-16,4],[25,1]],torso:[[130,236,323],[157,208,357],[192,159,389],[293,169,382],[390,185,379],[459,155,389],[536,145,399],[552,149,398]],face:[[9,256,290],[25,223,314],[46,207,335],[84,206,336],[115,221,328],[155,246,309],[179,262,301]],arms:[[[178,145,191],[219,127,186],[314,91,158],[354,76,147],[436,52,118],[496,41,88],[540,36,104],[606,34,95]],[[169,361,394],[230,365,423],[330,381,441],[369,391,455],[452,414,483],[497,448,486],[548,423,489],[610,434,490]]],legs:[[[466,164,277],[571,140,263],[707,123,224],[762,109,212],[888,91,196],[950,82,168],[1006,73,144],[1018,71,126]],[[442,287,385],[571,280,406],[707,306,397],[765,326,426],[877,333,441],[949,354,430],[997,367,474],[1015,387,474]]]},
 {x:771,head:[775,102],eyes:[[-17,2],[23,-4]],torso:[[169,694,849],[207,663,887],[283,680,868],[350,684,871],[474,650,894],[528,658,890],[547,664,886]],face:[[12,753,789],[39,717,829],[95,702,849],[139,692,853],[177,697,854],[213,713,846],[242,726,822],[271,746,797]],arms:[[[185,665,701],[244,634,695],[338,613,666],[382,596,653],[466,568,632],[507,562,599],[548,553,613],[614,549,597]],[[192,850,884],[246,858,915],[337,874,932],[405,890,967],[478,917,982],[514,943,984],[570,923,988],[616,938,977]]],legs:[[[495,671,768],[578,661,761],[690,644,725],[743,626,711],[893,610,667],[950,611,660],[989,582,658],[1015,584,654]],[[487,781,878],[571,782,895],[682,812,890],[747,834,900],[882,866,925],[951,876,929],[993,866,949],[1017,891,944]]]},
 {x:1271,head:[1276,85],eyes:[[-20,2],[23,-1]],torso:[[134,1238,1312],[177,1172,1363],[229,1154,1390],[357,1183,1367],[407,1166,1387],[490,1155,1394],[547,1143,1405]],face:[[8,1264,1298],[22,1244,1316],[45,1229,1327],[83,1218,1338],[124,1231,1322],[162,1246,1308],[186,1261,1296]],arms:[[[183,1163,1203],[229,1129,1201],[320,1109,1158],[381,1080,1130],[463,1059,1099],[508,1052,1108],[557,1051,1117],[594,1060,1106]],[[178,1341,1371],[221,1333,1401],[312,1372,1428],[381,1405,1459],[470,1450,1486],[520,1437,1498],[572,1448,1497],[586,1468,1497]]],legs:[[[447,1167,1266],[562,1141,1265],[686,1122,1227],[764,1106,1227],[864,1076,1200],[948,1094,1169],[991,1065,1166],[1016,1067,1161]],[[454,1274,1392],[583,1284,1402],[706,1305,1415],[752,1314,1426],[859,1349,1453],[950,1375,1442],[994,1368,1475],[1014,1370,1478]]]}
]
const shadow=tex(canvas(128,128,(c)=>{
 let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#01060aff');g.addColorStop(.4,'#010305c7');g.addColorStop(1,'#01020700');c.fillStyle=g;c.fillRect(0,0,128,128)
}))
const center=r=>[(r[1]+r[2])*.5,r[0]]
export function zombie(type){
 const d=defs[type],p=group(),bones=group(p),root=[d.x,490],spine=group(bones,0,.53,0),body=group(spine)
 const size=type===1?1.76:1.91
 bones.scale.setScalar(size)
 volume(body,root,d.torso,skin,.59)
 const head=joint(body,root,...d.head,33)
 const lip=[140,148,136][type]
 const contours=d.face.map(row=>row.slice())
 for(const y of [lip-6,lip+9]){
  const ix=contours.findIndex(r=>r[0]>y)
  const a=contours[ix-1],b=contours[ix],q=(y-a[0])/(b[0]-a[0])
  contours.splice(ix,0,[y,lerp(a[1],b[1],q),lerp(a[2],b[2],q)])
 }
 const face=volume(head,d.head,contours,skin,type===1?.81:1.02,12)
 const rest=face.vertices.slice()
 const focusPoint=new Vector3()
 function mouth(){
  return head.localToWorld(focusPoint.set(.006,(d.head[1]-lip)*.001,.062))
 }
 const eyes=[]
 for(let [x,y] of d.eyes){
  const e=light(head,x*.001,-y*.001,.086,.054,.041,0xff1e0a,.86)
  let pupil=light(head,x*.001,-y*.001,.087,.015,.011,0xffbb84,1.5);eyes.push(e)
 }
 const arms=d.arms.map((rows,i)=>zombieArm(body,root,rows,type,i)),legs=[]
 for(const rows of d.legs){
   const a=center(rows[0]),b=center(rows[2])
   const thigh=joint(spine,root,...a),shin=joint(thigh,a,...b)
   volume(thigh,a,rows.slice(0,3),skin,1)
   volume(shin,b,rows.slice(2).map((q,i)=>[...q,i>=4?43:0]),skin,.9)
   legs.push([thigh,shin])
 }
 const sh=flat(p,0,.016,0,1.9,.94,shadow,0x020508,8);sh.noReflect=true;sh.opacity=.92
 const all=[];bones.traverse(o=>{if(o.tex===skin)all.push(o)})
 function pose(t,walk=0,strike=0,dead=0,swipe=0,bite=0,side=0){
  let f=t*(3.6+type*.47)+type*2.3,s=Math.sin(f),a=clamp(strike),fall=smooth(dead)
  spine.rotation.z=.043*s+.025*Math.sin(t*1.2)
  spine.position.y=.524+walk*.026*Math.cos(f*2)+Math.sin(2*t)*.005
  body.rotation.set(.068+.085*walk+.24*a-fall*.57,.12*s,.015*Math.cos(t*4))
  head.rotation.set(-.04+.12*Math.sin(f+.2)-.21*a,.14*Math.sin(f*.53),.11*Math.sin(t*2.7)+[.17,-.23,-.093][type])
  for(let i=0;i<2;i++){
    const k=i?1:-1,u=k*s,[arm,elbow]=arms[i],[thigh,shin]=legs[i]
    arm.rotation.set(-.27-.26*walk*u-.18*Math.sin(f*.65+i)-a*(i?1.17:1.43),-k*.28*a,k*(-.11+.076*Math.cos(f+i)-a*.2+.35*fall))
    elbow.rotation.x=-.14-.24*Math.max(0,u)-.11*a
    thigh.rotation.x=u*walk*.46
    shin.rotation.x=Math.max(0,Math.cos(f)*k)*walk*.53
    eyes[i].opacity=.92+.22*Math.sin(t*5)
  }
  const reach=smooth(swipe/.39)*(1-smooth((swipe-.43)/.48))
  const swing=smooth((swipe-.13)/.31)-smooth((swipe-.51)/.44)
  if(swipe){
   const sign=side?1:-1,[upper,elbow]=arms[side]
   upper.rotation.x-=reach*.28
   upper.rotation.y+=sign*(.91*reach-1.55*swing)
   upper.rotation.z+=sign*.47*reach
   elbow.rotation.x=-.45*reach
   body.rotation.y+=sign*(.37*reach-.61*swing)
   head.rotation.z-=sign*.22*swing
  }
  const leap=smooth(bite/.71),snap=smooth((bite-.71)/.24)
  for(let i=0;i<2;i++)arms[i][2](a,Math.max(snap,i===side?swing:0),t+i)
  const gape=reach*.36+leap*(1-snap)
  for(let i=0;i<face.vertices.length;i+=6){
   const weight=smooth((rest[i+4]*1024-lip+5)/13)
   face.vertices[i+1]=rest[i+1]-.022*gape*weight
   face.vertices[i+2]=rest[i+2]-.007*gape*weight
  }
  head.rotation.x+=-.35*leap+.64*snap
  head.rotation.z+=.28*leap
  bones.position.set(0,fall*-.33+.052*reach,-fall*1.6+.96*reach+.86*leap);bones.rotation.x=-fall*1.29
  bones.scale.setScalar(size*(1-smooth((dead-.5)*2)))
  sh.opacity=.92*(1-fall)
  for(const m of all){m.gain=.82+.18*a+.38*fall;m.color=fall>.15?0xff915e:0xd4e6eb}
 }
 return {p,pose,type,mouth}
}
// The first-person rig uses a separate camera, so walking into a storefront
// cannot push the player's fingers through the wall.
const wrist=[342,594],L=group(view),R=group(view),B=group(view)
function leftHand(parent){
 const palm=group(parent)
 const back=volume(palm,wrist,[[334,385,487],[348,373,493],[365,352,496],[386,336,500],[409,312,501],[433,299,500],[456,293,504],[490,294,502],[520,288,489],[555,282,458],[579,270,434],[603,262,414],[644,250,397]],hand,.42,-4,.38)
 // The far thumb crosses the two curled fingers and is drawn in front
 // of the palm. Keep the contact region under the knuckle while curling.
 const fist=group(palm)
 folded(fist,wrist,[[493,400,1,3,120],[489,392,7,19,137],[472,379,11,29,149],[442,368,12,31,163],[416,365,10,29,180],[394,372,1,21,191],[366,399,-16,7,197]])
 folded(fist,wrist,[[508,436,4,3,122],[509,422,10,16,136],[497,407,12,26,148],[471,398,17,31,161],[439,396,16,30,176],[415,395,5,24,192],[390,408,-14,10,198]])
 folded(fist,wrist,[[465,428,36,2,62],[471,429,40,15,69],[483,433,42,23,83],[503,445,41,29,101],[521,460,35,32,133],[525,477,25,34,155],[516,503,9,37,177],[486,531,-2,33,189],[455,541,-7,21,193],[433,540,-14,2,204]])
 const joints=[finger(palm,0),finger(palm,1)]
 const sleeve=forearm(parent)
 // Thumb and folded knuckles tighten against the palm during release.
 const skin=back.vertices.slice()
 const weights=[]
 for(let i=0;i<skin.length;i+=6){
  const u=skin[i+3]*1536,v=skin[i+4]*1024
  const y=smooth((v-346)/52)*smooth((562-v)/79)
  const thumb=y*smooth((u-448)/77),fold=y*smooth((408-u)/90)
  if(thumb+fold>0)weights.push([i,thumb,fold])
 }
 function clench(pressure){
  fist.position.set(-pressure*.015,pressure*.012,pressure*.009)
  for(const [i,a,b] of weights){
   back.vertices[i]=skin[i]+pressure*(-.019*a+.009*b)
   back.vertices[i+1]=skin[i+1]+pressure*(.02*a-.009*b)
   back.vertices[i+2]=skin[i+2]+pressure*(.011*a+.007*b)
  }
 }
 return {palm,joints,sleeve,clench}
}
const left=leftHand(L),right=leftHand(B)
const rw=[1195,747]
const grip=group(R),gripSleeve=forearm(R,true)
volume(grip,rw,[[528,1090,1150],[547,1078,1191],[570,1064,1229],[614,1061,1246],[673,1033,1260],[706,1069,1267],[756,1108,1287],[798,1120,1300]],hand,.41,-3)
const paper=group(grip,-.144,.143,.044)
const cardV=[],cardI=[]
for(let j=0;j<=18;j++){
 const d=j/18
 for(let k=0;k<2;k++){
   const u=932+192*k-83*d,v=10+k*24+d*597
   cardV.push((u-1051)*.001,(604-v)*.001,.012*Math.sin(PI*d),u/1536-550/4096,v/1024*2731/2732,1.05)
 }
 let i=j*2;if(i>0)cardI.push(i-2,i-1,i,i,i-1,i+1)
}
const card=mesh(paper,cardV,cardI,hand,0xffffff,1)
light(paper,-.064,.318,.04,.49,.92,0xff950c,.22)
folded(grip,rw,[[1058,563,-46,4,121],[1062,552,-27,17,148],[1079,543,-10,22,172],[1097,539,0,27,191],[1112,538,4,30,201],[1129,539,6,31,229],[1155,548,4,27,245],[1185,579,-9,11,269]],true)
for(let j=0;j<3;j++){
 const d=j*28
 folded(grip,rw,[[987+d*.36,605+d,-15,4,78],[1000+d*.36,608+d,-8,16,119],[1018+d*.36,613+d,3,21,144],[1035+d*.36,615+d,5,22,163],[1068+d*.36,610+d,0,17,192],[1080+d*.36,604+d,-9,6,198]])
}
folded(grip,rw,[[998,551,58,2,58],[1006,552,62,16,65],[1016,558,66,26,80],[1032,572,69,29,99],[1048,590,67,28,132],[1060,605,63,30,154],[1074,619,58,32,187],[1083,631,48,32,201],[1096,651,40,32,230],[1109,668,31,34,247],[1128,689,9,29,260],[1140,701,-1,8,264]],true)
const shine=[light(view,-.3,0,-.77,.36,.58,0xffba42,.2),light(view,.3,0,-.77,.36,.58,0xffba42,.2)]
const palette=[0xffaa25,0x49bcff,0xff4015]
import {poseAt} from './poses.js'
export const tips=[{},{}]
const rigLight=[L,R,B].map(p=>{
 const parts=[];p.traverse(m=>{if(m.tex===hand)parts.push(m)})
 return parts
})
export function hands(t,spell,clock,bob,lower,hurt,swap=0){
 const a=dims.aspect,h=clamp(a/1.32,.66,1.12),spread=Math.min(.362*a,.76)
 const join=smooth(clock/.72)*(1-smooth((clock-.97)/.43)),thrust=smooth((clock-.91)/.24)*(1-smooth((clock-1.41)/.57))
 R.visible=spell===0;B.visible=!R.visible
 for(let i=0;i<2;i++){
  const side=i?1:-1,p=i?(spell?B:R):L,k=(i?1.3:0)
  const home=[side*spread+.014*bob+side*.004*Math.sin(t*1.6+k),
   (i&&!spell?-.368:-.314)+.0075*Math.sin(t*1.92+k)+Math.abs(bob)*.012-lower*.235-hurt*.09-swap*(i?.708:.092),
   i?-1.06:-1.04,side*(-.055+.018*Math.sin(t*1.24+k)-swap*.15),side*.035,0,.035]
  const [x,y,z,roll,twist,bend,curl]=poseAt(spell,i,clock,home)
  const scale=(i&&!spell?.562:.627)*h
  p.position.set(x,y,z)
  p.scale.set(p===B?-scale:scale,scale,scale)
  p.rotation.set(bend*.26,twist*.65,roll*.63,'ZXY')
  const rig=i?right:left
  const palm=p===R?grip:rig.palm
  palm.rotation.set(bend*.74,(p===B?-1:1)*twist*.35,(p===B?-1:1)*roll*.37,'ZXY')
  const sleeve=p===R?gripSleeve:rig.sleeve
  sleeve.rotation.x=.007*Math.sin(t*2+k)+.018*thrust
  sleeve.position.y=.003*bob-.004*join
  if(p!==R)rig.clench(.062+.032*Math.sin(t*2.7+k)+curl*.8+thrust*.2)
  if(p!==R)rig.joints.forEach((digit,j)=>{
   const flex=-.058-curl*(j?1.08:.925)-.021*Math.sin(t*2.7+k+j*.49)
   digit.bend(flex,(j?-1:1)*(.011+(.036+.058*spell)*thrust+.044*curl))
  })
  const l=shine[i];l.color=palette[spell];l.position.set(x*.77-side*.049,y*.74+.136,-.72)
  l.opacity=(spell?.059:.011)+join*.13+thrust*.108
  for(const part of rigLight[i?(spell?2:1):0])part.gain=1+join*.035+thrust*.079
  p.updateMatrixWorld(true)
  const tip=p===R?paper:rig.joints[0].tip
  const v=tip.matrixWorld.elements,dist=p===R?.52:0,depth=-v[14]-dist*v[6]
  tips[i].x=dims.w/2+dims.h*(v[12]+dist*v[4])/depth
  tips[i].y=dims.h*(.5-(v[13]+dist*v[5])/depth)
 }
 paper.rotation.z=.032*Math.sin(t*2)-.073*join
 paper.rotation.x=.07*Math.sin(t*2.1)-.14*join
 paper.scale.setScalar(1-smooth((clock-.91)/.16)+smooth((clock-1.87)/.39))
 paper.visible=paper.scale.x>.001
 for(let j=0;j<19;j++)for(let k=0;k<2;k++)card.vertices[(2*j+k)*6+2]=.012*Math.sin(PI*j/18)+(.017+.027*thrust)*Math.sin(t*(2.5+join*5)+j*.24+k*.5)*(1-j/18)
}
