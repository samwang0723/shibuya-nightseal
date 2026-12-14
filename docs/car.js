import {group,PI,art,tex,xy,mesh,box,rod,light,train,glow} from './engine.js?v=23'
import {gate,span,boarding} from './path.js?v=23'
import {halfCar,bridge,spacing,doorFraction} from './crossing.js?v=23'
import {omote} from './arrival.js?v=23'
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
// Wrap the cutout from the cabin face to the outside of the coach. Each
// radial sample shares its two neighbours, including across the corners.
function windowGlass(p,z,left,right,top,bottom,lo=z-.004,hi=z+.004){
 const w=right-left,h=top-bottom,x=(left+right)/2,y=(top+bottom)/2
 const r=Math.min(.081,w*.17),n=10,count=4*(n+1)
 const rim=[],tri=[],glass=[x,y,z,0,0,1],fan=[]
 for(let k=0;k<4;k++)for(let j=0;j<=n;j++){
  const angle=(k+j/n)*S,c=Math.cos(angle),s=Math.sin(angle)
  const cx=(k===0||k===3?right-r:left+r),cy=k<2?top-r:bottom+r
  // The outer ring meets the square aperture and laps the sheet metal.
  const outer=(r+.009)/Math.max(Math.abs(c),Math.abs(s))
  const section=[[outer,hi,.42],[r+.004,hi,.46],[r,hi+.002,1],[r-.007,hi,.18],
   [r-.015,z,.1],[r-.007,lo,.16],[r,lo-.002,.87],[r+.004,lo,.46],[outer,lo,.42]]
  const a=k*(n+1)+j,b=(a+1)%count
  for(let i=0;i<section.length;i++){
   const [radius,depth,shade]=section[i]
   rim.push(cx+radius*c,cy+radius*s,depth,0,0,shade)
   const u=a*section.length+i,v=b*section.length+i
   if(i)tri.push(u-1,v-1,v,u-1,v,u)
  }
  glass.push(cx+(r-.014)*c,cy+(r-.014)*s,z,0,0,1)
  fan.push(0,a+1,b+1)
 }
 mesh(p,rim,tri,0,0xc3a88a)
 mesh(p,glass,fan,0,0x7499ae,8).opacity=.105
 xy(p,x,top-h*.12,z,w*.88,.024,glow,0xffda9b,0,undefined,4).opacity=.4
 xy(p,x,top-h*.21,z,w-.04,.32*h,glow,0xb5defe,0,undefined,4).opacity=.105
}
function seatBay(seat,cab,near){
 const edges=[0,538,998,1536],holes=[[164,505],[573,963],[1032,1374]]
 const pos=x=>(x/1536-.5)*5.69
 for(let i=0;i<3;i++){
  const [a,b]=holes[i],bounds=[edges[i],a,b,edges[i+1]],xs=bounds.map(pos)
  frame(seat,0,cab,xs,[2.47,1.826,1.017,.08],[bounds[0],a-14,b+14,bounds[3]],[1,127,329,511],0xffeadd)
  if(near){
   // The side wall covers the sliding door pockets but not the windows.
   const outside=[2,24,509,i===2?580:533]
   frame(seat,-.095,train,xs,[2.365,1.826,1.017,-.086],outside,[395,410,723,1023],0xffffff)
  }
  windowGlass(seat,near?-.044:0,xs[1],xs[2],1.826,1.017,near?-.099:-.004,.004)
 }
}
function doorPanel(p,cab,d,near){
 const xs=[-.338,-.196,.196,.338],ys=[2.36,2.052,1.028,.073]
 if(near){
  frame(p,.015,train,xs,ys,d<0?[596,623,736,768]:[768,796,908,940],[399,427,714,964],0xffffff)
 }
 const side=near?-d:d,uv=side<0?[529,573,725,768]:[768,809,960,1006]
 frame(p,near?-.017:0,cab,xs,ys,near?uv.reverse():uv,[518,547,841,1022],0xffefd6)
 windowGlass(p,0,-.196,.196,2.052,1.028,near?-.021:-.004,near?.019:.004)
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
function carriageFloor(p,vinyl){
 // Separate floor sheets maintain the grain scale along the full aisle.
 for(let i=-2;i<=2;i++){
  const x=i*2.59
  const mat=xy(p,x-(i===2?.057:i===-2?-.057:0),.093,-1.534,Math.abs(i)===2?2.477:2.591,3.072,vinyl,0xffe6c7)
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
// Beyond the glass the bore slides past the stationary camera and carriage.
// Only the repeating service bays move. Their phase freezes at the final stop.
function bore(parent,surfaces){
 const tunnel=group(parent),bays=[],sides=[]
 for(const sign of [-1,1]){
   const side=group(tunnel,0,0,-1.54+sign*2.43)
   sides.push(side)
   side.rotation.y=sign>0?PI:0
   xy(side,0,1.45,0,86,4,0,0x081119)
   for(const y of [.89,.978,1.063,1.94,2.04])
    rod(side,[-38,y,.31],[38,y,.31],.032,0x344753)
   for(let k=-6;k<=6;k++){
     const bay=group(side)
     bays.push([bay,k,sign])
     xy(bay,0,1.4,.04,8.02,3.34,surfaces,0x203446,0,[.005,.51,.495,.995])
     for(let x of [-3.89,-1.89,.11,2.11]){
      box(bay,x,1.42,.15,.18,3.24,.2,0x101718)
      box(bay,x-.063,1.42,.268,.027,3.24,.04,0x46535b)
     }
     box(bay,0,1.68,.23,1.91,.174,.125,0x202a2d)
     xy(bay,0,1.68,.301,1.76,.075,0,0xc7f9ff).gain=1.6
     light(bay,0,1.68,.34,4.6,1.77,0x61dbff,1.16)
     light(bay,0,1.68,.35,5.8,.19,0xd1ffff,.72)
     xy(bay,2.1,1.27,.278,.1,.16,0,0xff761d)
   }
 }
 return ride=>{
  tunnel.visible=!!ride
  sides[1].visible=!ride?.platform
  if(ride)for(const [bay,k,sign] of bays){
   bay.position.x=k*8-sign*(ride.distance%8)
   bay.visible=Math.abs(bay.position.x-sign*(ride.aisle?.s||0))<16
  }
 }
}
function fittings(p){
 const fixtures=group(p),whites=group(fixtures),emergency=group(fixtures)
 for(const d of [-1,1]){
  for(let i=-3;i<=3;i++){
   const x=i*1.825,z=-1.53+d*.48
   box(fixtures,x,2.426,z,1.82,.068,.163,0x64676b)
   box(whites,x,2.39,z,1.746,.029,.114,0xfff5de).gain=2
   const l=xy(whites,x,2.359,z,2.63,.84,glow,0xffe6b4,0,undefined,4)
   l.opacity=.5;l.rotation.x=S
  }
  for(const x of [-5.42,-2.35,.81,4.08]){
   const z=-1.53+d*1.15
   box(fixtures,x,2.355,z,.57,.145,.19,0x343234)
   box(emergency,x,2.303,z,.475,.082,.197,0xff4423).gain=2.3
   light(emergency,x,2.276,z,1.73,.79,0xff1a0b,1.51)
   light(emergency,x,2.291,z,1.79,.09,0xff6031,1.62)
  }
  const end=d*6.31
  box(fixtures,end,2.179,-1.53,.09,.142,.73,0x29262b)
  box(emergency,end-.05*d,2.18,-1.53,.038,.079,.639,0xff4523).gain=2.4
  light(emergency,end-.09*d,2.18,-1.53,2.76,1.28,0xff1705,1.67)
  light(emergency,end-.09*d,2.18,-1.53,3.25,.16,0xff5b23,1.35)
 }
 emergency.traverse(o=>{if(o.v)o.flags|=64})
 return ride=>{
  fixtures.visible=!!ride
  whites.visible=!!ride&&ride.light>.55
  emergency.visible=!!ride&&ride.red>.05
 }
}
// Door-facing end of a longitudinal bench. Local z grows towards the
// aisle. The seat ends inside the moulding, clear of both door leaves.
function divider(seat,sign,railZ){
 const p=group(seat,sign*2.762,0,0)
 const line=[[.005,.166],[.48,.166],[.543,.181],[.583,.223],[.596,.291],
  [.61,.58],[.607,.764],[.592,.813],[.561,.862],[.414,1.039],[.352,1.099],
  [.297,1.129],[.229,1.144],[.058,1.144],[.021,1.13],[.005,1.105]]
 // Concentric bevels round both faces of the pressed shell. The outer
 // stainless channel follows the same profile, including the top return.
 function shell(rings,color){
  const va=[],ia=[],n=line.length
  for(const [j,[x,k,l]] of rings.entries()){
   for(let i=0;i<n;i++){
    const [a,b]=line[i],z=.304+(a-.304)*k,y=.626+(b-.626)*k
    va.push(sign*x,y,z,0,0,l*(.58+y*.24+z*.12))
    const m=j*n+i,f=j*n+(i+1)%n
    if(j)ia.push(m-n,f-n,f,m-n,f,m)
   }
  }
  mesh(p,va,ia,0,color)
 }
 shell([[-.037,0,.98],[-.037,.939,.99],[-.035,.974,.78],[-.029,.992,1.34],[-.02,1,.97],
  [.02,1,.72],[.029,.992,1.27],[.035,.974,.88],[.037,.94,1.03],[.037,0,1.04]],0x978f80)
 shell([[-.029,.996,.74],[-.023,1.006,1.32],[-.016,1.011,1.71],[.015,1.011,.78],
  [.024,1.006,1.55],[.029,.996,.83]],0xa6aaa9)
 // The grab pole runs from the side of the shell into the overhead strap
 // rail. Two rounded bends keep the grip free of the cushion and doorway.
 const path=[[.594,.634],[.617,.634],[.639,.64],[.655,.656],[.663,.681],
  [.663,1.33],[.661,1.416],[.637,1.605],[.637,1.699],[railZ,2.105],[railZ,2.162]]
 const v=[],tri=[]
 for(let i=0;i<path.length;i++){
  const [z,y]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
  const angle=Math.atan2(b[0]-a[0],b[1]-a[1])
  for(let j=0;j<12;j++){
   const t=j*PI/6,X=Math.cos(t),Y=Math.sin(t)
   v.push(.017*X,y-.017*Y*Math.sin(angle),z+.017*Y*Math.cos(angle),0,0,.64+.22*Y+.86*Math.pow(X,12))
   const m=i*12+j,n=i*12+(j+1)%12
   if(i)tri.push(m-12,m,n,n-12,m-12,n)
  }
 }
 mesh(p,v,tri,0,0xcad2d1)
 box(p,0,.136,.247,.058,.088,.471,0x393831)
 rod(p,[0,.634,.589],[0,.634,.625],.03,0x7a7770,12)
 rod(p,[-.042,2.162,railZ],[.042,2.162,railZ],.032,0x858985,12)
 for(const [z,y] of [[.092,1.053],[.074,.269],[.481,.284]]){
  rod(p,[sign*.036,y,z],[sign*.041,y,z],.011,chrome,9,.006)
 }
}
function bench(seat,cab,end,railZ){
 const offset=-end*.060,w=5.574
 box(seat,offset,.284,.249,w,.357,.48,0x564839)
 box(seat,offset,.142,.482,w,.087,.036,0x211d1c)
 // The end trims on the old wall painting are occluded by the solid
 // upholstery. Sample only the cushion fabric, wrapping it over the nose.
 const va=[],ia=[]
 const rows=[[.026,.983,164,.79],[.066,.972,165,1.04],[.094,.943,168,.98],
  [.123,.84,179,.86],[.156,.591,201,.83],[.171,.542,204,.67],
  [.178,.521,208,.6],[.245,.52,210,.86],[.451,.531,215,.99],
  [.526,.521,217,1.05],[.567,.508,219,1],[.59,.483,221,.86],
  [.591,.444,224,.72],[.574,.422,226,.64],[.455,.414,227,.4]]
 for(const [j,[z,y,v,l]] of rows.entries())for(const d of [-1,1]){
  va.push(offset+d*w/2,y,z,(d<0?32:734)/768,v/512,l)
  const m=j*2
  if(j&&d>0)ia.push(m-2,m-1,m,m,m-1,m+1)
 }
 mesh(seat,va,ia,cab,0xf2ffed)
 divider(seat,end,railZ)
}
// Metal vestibule surrounds. At the front, the recessed door leaves
// slide into the jambs. The rear opening is the far side of the bellows.
function bulkhead(car,side,cab,closed){
 const frame=group(car,halfCar*side,0,-1.54)
 frame.rotation.y=-side*S
 if(closed){
  xy(frame,0,1.273,0,3.11,2.39,cab,0xc0aa8f,0,u(126,257,644,511))
  return
 }
 for(const d of [-1,1]){
  const x=d*1.061
  const l=d<0?119:506
  xy(frame,x,1.273,.025,.964,2.39,cab,0xd2b99f,0,u(l,257,l+143,511))
  xy(frame,x,1.273,-.029,.964,2.39,cab,0x685c50,0,u(l,257,l+143,511))
  box(frame,d*.594,1.127,0,.047,2.089,.133,0x554939)
  box(frame,d*.618,1.127,.069,.022,2.089,.038,0xe2c09d)
  box(frame,d*.676,1.211,.056,.006,1.927,.014,0x534338)
  box(frame,d*1.055,.145,.044,.881,.09,.037,0x51473c)
 }
 xy(frame,0,2.312,0,1.2,.31,cab,0x958573,0,u(291,257,460,276))
 box(frame,0,2.181,0,1.29,.12,.11,0x706558)
 box(frame,0,2.117,0,1.174,.03,.107,0x151615)
 box(frame,0,.097,.012,1.25,.024,.2,0xb3a798)
 if(side===1)return
 const leaves=[]
 for(const d of [-1,1]){
  const leaf=group(frame,0,.022,0)
  leaf.scale.set(.855,.89,1)
  doorPanel(leaf,cab,d,false)
  // Recessed pull, centred on the stile beside the window.
  for(const z of [-1,1]){
   box(leaf,-d*.269,1.18,z*.008,.077,.279,.017,0x918470)
   box(leaf,-d*.269,1.18,z*.018,.054,.26,.011,0x221e1a)
   rod(leaf,[-d*.281,1.082,z*.021],[-d*.281,1.272,z*.021],.008,0xffcc91,9)
  }
  leaves.push([leaf,d])
 }
 return f=>{for(const [leaf,d] of leaves)leaf.position.x=d*(.288+.597*f)}
}
function connector(car){
 const passage=group(car,-halfCar,0,-1.54)
 passage.rotation.y=S
 box(passage,0,.046,-bridge/2,1.32,.103,bridge+.12,0x504f51)
 box(passage,0,2.175,-bridge/2,1.37,.14,bridge+.025,0x2b2c30)
 for(const d of [-1,1]){
  box(passage,d*.667,1.11,-bridge/2,.11,2.19,bridge+.03,0x10121a)
  for(let i=0;i<12;i++){
   const z=-bridge*(i+.5)/12
   box(passage,d*.611,1.11,z,.065,2.09,.05,0x3a3736)
   box(passage,d*.573,1.11,z,.013,2.08,.025,0x615a52)
  }
  rod(passage,[d*.529,.898,-.03],[d*.529,.898,.03-bridge],.018,chrome,10)
  for(const z of [-.06,.06-bridge])rod(passage,[d*.529,.898,z],[d*.64,.898,z],.019,chrome,10)
 }
 for(let i=0;i<14;i++)box(passage,0,.099,-bridge*(i+.5)/14,1.16,.008,.013,0x21201a)
 for(const z of [-.027,.027-bridge])box(passage,0,.114,z,1.149,.008,.046,0xc19442)
}

function coach(p,cab,surfaces,vinyl,index){
 const doors=[],inside=group(p),loops=[],power=fittings(p)
 const slide=bulkhead(inside,-1,cab,index===2)
 bulkhead(inside,1,cab,index===0)
 if(slide)connector(inside)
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
 // Keep the square signs off the mirrored and stretched pillar UVs.
 for(const [y,v] of [[1.965,416],[1.77,462]]){
  xy(p,.886,y,.002,.158,.158,train,0xffffff,0,[961/1536,v/1024,1003/1536,(v+42)/1024])
 }
 box(p,0,.052,-.048,1.41,.091,.344,chrome)
 box(inside,0,2.414,-3.012,1.4,.118,.084,0x8c7359)
 carriageFloor(inside,vinyl)
 const roof=xy(inside,0,2.463,-1.55,12.718,3.03,surfaces,0xffcc90,0,[.504,.004,.998,.496])
 roof.rotation.x=-S
 for(const d of [-1,1]){
  for(let k of [0,1]){
   const seat=group(p,d*3.517,0,k?-3.014:-.1)
   seat.rotation.y=k?0:PI
   seatBay(seat,cab,!k)
   bench(seat,cab,k?-d:d,.687)
  }
  const z=d===1?-2.327:-.787
  rod(inside,[-6.36,2.162,z],[6.36,2.162,z],.021,chrome,8)
  for(let i=-9;i<=9;i++){
   const x=i*.668
   if(Math.abs(i)<2)continue
   const handle=group(inside,x,2.162,z)
   loops.push([handle,i*.68+d])
   box(handle,0,-.11,0,.036,.226,.019,0xbd9c78)
   const a=[0,-.21,0],b=[-.076,-.351,0],c=[.076,-.351,0]
   for(const [h,l] of [[a,b],[a,c],[c,b]])rod(handle,h,l,.012,0xf4d7a4,7)
   if(i%3===0)light(inside,x,2.383,z,2.42,1.08,0xff9b4f,.21)
  }
 }
 return (t,ride)=>{
  const a=ride?.aisle
  p.visible=!index||!!ride&&index<=(a?.opened||0)+1
  if(!p.visible)return
  power(ride)
  if(slide)slide(a?doorFraction(a,index):0)
  if(t||ride)for(const [handle,phase] of loops){
   handle.rotation.z=ride?ride.swing*(1+.08*Math.sin(phase)):0
   handle.rotation.x=ride?.063*ride.speed*Math.sin(ride.t*5+phase):0
  }

  const open=ride?ride.open||0:index?0:boarding(t).open
  for(const [leaf,d] of doors)leaf.position.x=d*(.336+.712*open)
 }
}
export function lastTrain(station,surfaces,arcade,stationName){
 const p=group(station,0,0,-gate-span),cab=tex(art.car),vinyl=tex(art.vinyl)
 const wall=tunnel(p,surfaces,arcade,stationName),runBore=bore(p,surfaces)
 const stationStop=omote(p,surfaces)
 const cars=[0,1,2].map(i=>coach(group(p,-i*spacing),cab,surfaces,vinyl,i))
 return (t,ride)=>{
  const {departure}=boarding(t)
  p.position.x=-departure;wall.position.x=departure;wall.visible=!ride
  runBore(ride);stationStop(ride)
  for(const car of cars)car(t,ride)
  return departure
 }
}
