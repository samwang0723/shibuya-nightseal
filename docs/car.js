import {group,PI,art,tex,xy,mesh,box,rod,light,train,glow} from './engine.js?v=7'
import {gate,span,boarding} from './path.js?v=7'
const S=PI/2,brass=0xc89f6c,chrome=0x94918a
const u=(a,b,x,y)=>[a/768,b/512,x/768,y/512]

// Map the metal around an opening in eight sections. The exterior and
// interior use different UVs but share the same window bounds in metres.
function frame(p,z,map,X,Y,U,V,tint){
 const points=[],indices=[]
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  points.push(X[j],Y[i],0,U[j]/1536,V[i]/1024,1)
  if(i&&j&&(i!==2||j!==2)){
   const n=i*4+j
   indices.push(n-5,n-4,n,n-5,n,n-1)
  }
 }
 const o=mesh(p,points,indices,map,tint)
 o.position.z=z
}
function windowGlass(p,z,left,right,top,bottom){
 const w=right-left,h=top-bottom,x=(left+right)/2,y=(top+bottom)/2
 const tint=xy(p,x,y,z,w,h,0,0x7499ae,0,undefined,8)
 tint.opacity=.105
 // Dim reflected ceiling bar and a curved glint along the top seal.
 const line=xy(p,x,top-h*.12,z,w*.88,.024,glow,0xffda9b,0,undefined,4)
 line.opacity=.4
 const sheen=xy(p,x,top-h*.21,z,w,.34*h,glow,0xb5defe,0,undefined,4)
 sheen.opacity=.105
 const r=Math.min(.078,w*.135)
 for(const a of [-1,1])for(const b of [-1,1]){
  const v=[x+a*w/2,y+b*h/2,z,0,0,1],indices=[]
  for(let i=0;i<=5;i++){
   v.push(x+a*(w/2-r+r*Math.cos(i*S/5)),y+b*(h/2-r+r*Math.sin(i*S/5)),z,0,0,1)
   if(i>0)indices.push(0,i,i+1)
  }
  mesh(p,v,indices,0,0x121d1e)
 }
}
function seatBay(seat,cab,near){
 const edges=[0,538,998,1536],holes=[[164,505],[573,963],[1032,1374]]
 const pos=x=>(x/1536-.5)*5.69
 for(let i=0;i<3;i++){
  const [a,b]=holes[i],bounds=[edges[i],a,b,edges[i+1]],xs=bounds.map(pos)
  frame(seat,0,cab,xs,[2.47,1.826,1.017,.08],bounds,[1,142,318,511],0xffeadd)
  if(near){
   // The side wall covers the sliding door pockets but not the windows.
   const outside=[i===0?1535:1528,1495,1041,i===2?943:1014]
   frame(seat,-.095,train,xs,[2.365,1.826,1.017,-.086],outside,[395,428,708,1023],0xffffff)
  }
  windowGlass(seat,near?-.044:0,xs[1],xs[2],1.826,1.017)
 }
}
function doorPanel(p,cab,d,near){
 const xs=[-.338,-.196,.196,.338],ys=[2.36,2.052,1.028,.073]
 if(near){
  frame(p,.015,train,xs,ys,d<0?[596,629,731,768]:[768,801,903,940],[399,434,708,964],0xffffff)
 }
 const side=near?-d:d,uv=side<0?[529,584,716,768]:[768,818,951,1006]
 frame(p,near?-.017:0,cab,xs,ys,near?uv.reverse():uv,[518,559,831,1022],0xffefd6)
 windowGlass(p,0,-.196,.196,2.052,1.028)
 box(p,-d*.328,1.218,0,.019,2.27,.054,0x262525)
}
function tunnel(p,surfaces,arcade,stationName){
 // The route diagrams are mounted on the tunnel wall beyond the track,
 // not on the panes. They remain in place as the camera enters the car.
 const wall=group(p,0,0,-4.37)
 for(let i=-2;i<=2;i++){
  const x=i*5.25
  xy(wall,x,1.47,0,5.26,3.6,surfaces,0x577580,0,[.004,.506,.496,.996])
  box(wall,x,1.47,.09,4.31,1.36,.155,0x17262b)
  xy(wall,x,1.498,.174,4.21,1.17,arcade,0xb8ccc1,0,[.352,.505,.773,.707])
  xy(wall,x,.854,.176,4.2,.056,0,0x248978)
  box(wall,x,2.18,.143,4.37,.094,.23,0x778991)
  xy(wall,x,2.137,.265,4.2,.02,0,0xffe1a6)
  light(wall,x,2.085,.23,4.2,.46,0xffdeb9,.25)
  xy(wall,x+2.624,1.56,.14,.885,.285,stationName)
 }
 for(let y of [.42,.54,2.49,2.62])rod(wall,[-13,y,.09],[13,y,.09],.035,0x19262e)
 return wall
}
function carriageFloor(p){
 const vinyl=tex(art.vinyl)
 // Separate floor sheets maintain the grain scale along the full aisle.
 for(let i=-2;i<=2;i++){
  const x=i*2.59
  const mat=xy(p,x,.093,-1.534,2.591,3.072,vinyl,0xffe6c7)
  mat.rotation.x=-S
  if(i<2)box(p,x+1.295,.094,-1.54,.009,.003,3.04,0x292a27)
  for(const d of [-1,1]){
   const shade=xy(p,x,.099,-1.54+d*1.17,3.55,1.02,glow,0x040607,0,undefined,8)
   shade.rotation.x=-S;shade.opacity=i?.84:.29
  }
  const glowPool=xy(p,x,.102,-1.54,3.45,1.63,glow,0xffc776,0,undefined,4)
  glowPool.rotation.x=-S;glowPool.opacity=i?.105:.17
 }
 for(const z of [-2.95,-.14]){
  box(p,0,.096,z,1.43,.017,.316,chrome)
  for(let i=-3;i<=3;i++)box(p,0,.107,z+.04*i,1.39,.009,.016,0x453f38)
  box(p,0,.109,z+(z< -1?.195:-.195),1.43,.012,.063,0xe4a032)
 }
}
export function lastTrain(station,surfaces,arcade,stationName){
 const p=group(station,0,0,-gate-span),cab=tex(art.car),doors=[]
 const inside=group(p)
 const wall=tunnel(inside,surfaces,arcade,stationName)
 for(let i=-1;i<=1;i++){
  xy(p,i*5.93,3.117,0,5.934,1.524,train,0xffffff,0,u(0,0,i?520:768,198))
  if(i)xy(p,i*7.623,1.133,0,2.554,2.465,train,0xc7b19a,0,i>0?u(467,197,768,512):u(0,197,300,512))
 }
 for(const d of [-1,1]){
  const leaf=group(p,d*.336,0,-.044)
  doors.push([leaf,d])
  doorPanel(leaf,cab,d,true)
  doorPanel(group(inside,d*.336,0,-3.02),cab,d,false)
  for(let z of [.017,-.105,-3.004])rod(p,[.679*d,.043,z],[.679*d,2.37,z],.018,brass,8)
  light(p,d*.75,2.234,.026,.34,.34,0xff6c1a,.39)
 }
 box(p,0,.052,-.048,1.41,.091,.344,chrome)
 box(inside,0,2.414,-3.012,1.4,.118,.084,0x8c7359)
 carriageFloor(inside)
 const roof=xy(inside,0,2.463,-1.55,13,3.03,surfaces,0xffcc90,0,[.504,.004,.998,.496])
 roof.rotation.x=-S
 for(const d of [-1,1]){
  xy(inside,d*6.36,1.273,-1.548,3.11,2.39,cab,0xc0aa8f,-d*S,u(126,257,644,511))
  for(let k of [0,1]){
   const seat=group(p,d*3.517,0,k?-3.014:-.1)
   seat.rotation.y=k?0:PI
   const width=5.69
   seatBay(seat,cab,!k)
   box(seat,0,.303,.248,width,.42,.51,0x433826)
   const cushion=xy(seat,0,.522,.304,width,.56,cab,0xd9ddc4,0,u(29,205,740,226))
   cushion.rotation.x=-S
   xy(seat,0,.458,.587,width,.138,cab,0xffffff,0,u(33,211,736,229))
   for(let j of [-1,0,1]){
    const x=j*(width*.5-.09)
    rod(seat,[x,.46,.65],[x,1.98,.65],.021,chrome,10)
    rod(seat,[x,.66,.125],[x,.8,.648],.022,chrome,10)
   }
  }
  const z=d===1?-2.21:-.84
  rod(inside,[-6.36,2.162,z],[6.36,2.162,z],.021,chrome,8)
  for(let i=-9;i<=9;i++){
   const x=i*.668
   if(i===0)continue
   box(inside,x,2.052,z,.036,.226,.019,0xbd9c78)
   const a=[x,1.952,z],b=[x-.076,1.811,z],c=[x+.076,1.811,z]
   for(const [h,l] of [[a,b],[a,c],[c,b]])rod(inside,h,l,.012,0xf4d7a4,7)
   if(i%3===0)light(inside,x,2.383,z,2.42,1.08,0xff9b4f,.21)
  }
 }
 return t=>{
  const {open,departure}=boarding(t)
  p.position.x=-departure;wall.position.x=departure
  for(const [leaf,d] of doors)leaf.position.x=d*(.336+.712*open)
  return departure
 }
}
