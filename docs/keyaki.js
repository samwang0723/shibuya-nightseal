import {lacquer} from './oda.js?v=20'
import {waveSize,enemyType} from './wave.js?v=20'
import {prepareActions} from './infected-motion.js?v=20'
import {zombie} from './infected.js?v=20'
import {fleet} from './traffic.js?v=20'
import {patrol} from './patrol.js?v=20'
// A continuous walk in the local frame of the platform. Local X runs
// along the route, local Z is the passenger's right. Y=0 at street level.
import {box,city,main,view,group,xy,flat,mesh,indexedVariant,art,tex,rod,light,glow,PI,cam,smooth,dims,quality,materials} from './engine.js?v=20'
import {road,storm} from './city.js?v=20'
import {surfaces} from './interior.js?v=20'
import {transferHall,seats} from './arrival.js?v=20'
import {witness} from './witness.js?v=20'
import {flights,tread,riser,stairs,height,top,shots,streetAction,avenuePoint,finish,corner,barricade} from './avenue-path.js?v=20'
const U=PI/2,{sin,cos,min,max}=Math
const paint=tex(art.keyaki)
const rect=(a,b,c,d)=>[a/4096,b/4096,c/4096,d/4096]
const stone=rect(5,1353,2033,2714),a2=rect(2053,1353,4090,1626),ticket=rect(2053,1648,4090,1920)
const hills=rect(2053,1940,4090,2167),mark=rect(2055,2190,3073,2718)
const office=rect(3043,3,4094,1330)
const hall=tex(art.hall),tile=rect(3,3,2045,2045)
const steel=0x839198
function surface(p,x,y,z,w,h,uv,tint=0xffffff,tx=paint){
 const patch=xy(p,x,y,z,w,h,tx,tint,0,uv)
 patch.rotation.x=-U
 return patch
}
function sign(p,x,y,z,w,uv,h=w*.139){
 box(p,x,y,z,.117,h+.049,w+.045,0x1b2730)
 xy(p,x-.063,y,z,w,h,paint,0xfff8ec,-U,uv).gain=1.18
}
function stairsWell(p,start,h,last){
 const len=stairs*tread
 for(let i=0;i<stairs;i++){
  const x=start+tread*i,y=h+(i+1)*riser
  const step=surface(p,x+tread/2,y,2.01,3.07,tread+.002,rect(3,3586,2045,4094),0xe4e9ef,hall)
  step.rotation.order='YXZ';step.rotation.y=U
  xy(p,x,y-riser/2,2.01,3.07,riser+.003,hall,0x859196,-U,rect(5,3860,2044,4092))
  box(p,x+.011,y+.003,2.01,.022,.009,3.064,0xb3b3a1)
 }
 for(const d of [-1,1]){
  const z=2.01+d*1.541
  for(let i=0;i<3;i++){
   const x=start+len*(i+.5)/3
   for(let j=0;j<(last?1:2);j++)
    xy(p,x,h+(last?1.5:1.29+3.21*j),z,len/3+.003,3.21,hall,0xbeceda,d<0?0:PI,rect(4,4,1124,2044))
  }
  for(const r of [.775,.96]){
   const Z=z-.116*d
   rod(p,[start-.36,h+r,Z],[start,h+r,Z],.027,steel,12)
   rod(p,[start,h+r,Z],[start+len,h+r+height,Z],.027,0xdce0df,12)
   rod(p,[start+len,h+r+height,Z],[start+len+.428,h+r+height,Z],.027,steel,12)
   for(let i=0;i<=6;i++){
    const x=start+len*i/6,y=h+r+height*i/6
    rod(p,[x,y,Z],[x,y-.102,z],.014,0x454e54)
   }
  }
  for(let i=0;i<4;i++){
   const x=start+len*(i+.48)/4,y=h+height*(i+.48)/4
   box(p,x,y+.409,z-d*.018,.42,.093,.042,0xffedb0).gain=1.39
   light(p,x,y+.41,z-d*.058,1.16,.6,0xffcc82,.45)
  }
 }
 if(!last){
  const ceiling=box(p,start+len/2,h+height/2+3.19,2,.01+Math.hypot(len,height),.16,3.15,0x35445a)
  ceiling.rotation.z=Math.atan2(height,len)
  for(let i=1;i<=3;i++)box(p,start+len*i/4,h+height*i/4+2.94,2,.211,.074,1.926,0xf3f8e6).gain=1.6
 }else{
  for(const d of [-1,1]){
   const z=2.01+1.56*d
   box(p,start+len*.51,.36,z,len+.34,.72,.151,0x475862)
   for(let i=0;i<=5;i++)box(p,start+len*i/5,1.532,z,.111,3.12,.14,steel)
   box(p,start+len*.5,2.953,z,len+.27,.236,.169,0x436f69)
   box(p,start+len*.5,2.821,z,len,.042,.098,0xfff3d5).gain=1.44
  }
  for(let i=0;i<16;i++){
   const a=-PI*.5+i*PI/16,b=a+PI/16
   const z=t=>2.01+1.56*sin(t),y=t=>3.06+.618*cos(t)
   const x=start+len+.117
   rod(p,[x,y(a),z(a)],[x,y(b),z(b)],.069,steel)
   box(p,start+len/2,(y(a)+y(b))/2,(z(a)+z(b))/2,len+.211,.025,Math.hypot(y(a)-y(b),z(a)-z(b))+.008,0x224343).rotation.x=Math.atan2(y(a)-y(b),z(b)-z(a))
  }
  sign(p,top,2.656,2.01,2.28,a2)
 }
}
function concourse(p){
 const b=flights[0]+stairs*tread,end=flights[1]
 stairsWell(p,flights[0],-2*height,false)
 stairsWell(p,end,-height,true)
 sign(p,4.055,-2*height+2.48,2,2.58,a2)
 sign(p,b+.98,-height+2.493,2,2.653,ticket)
 sign(p,end-.33,-height+2.471,2,2.45,a2)
 // Close the return walls on both sides where the stairs narrow.
 const apron=group(p,0,-height*2)
 for(const d of [-1,1]){
  const z=2.01+2.29*d
  for(const [x,y] of [[5.65,0],[b,height],[end,height]]){
   xy(apron,x,y+1.56,z,1.52,3.16,hall,0xb1c3c3,-U,rect(8,5,947,2044))
   box(apron,x-.036,y+.28,z,.074,.56,1.52,0x233746)
   box(apron,x-.039,y+1.53,z,.08,.13,1.52,0x245047)
   box(apron,x-.072,y+1.53,z-.693*d,.157,3.11,.138,steel)
  }
 }
 box(apron,5.62,2.907,2.01,.148,.503,3.07,0x334452)
 // End of the platform behind the player.
 box(apron,-9.54,1.55,1.83,.14,3.13,7.2,0x2b3547)
 box(apron,-1.93,2.91,-.112,15.11,.827,.157,0x2b3547)
 const q=group(p,0,-height)
 const span=end-b
 for(let i=0;i<2;i++){
  const x=b+span*(i+.5)/2
  for(const d of [-1,1]){
   surface(q,x,0,2.01+d*1.113,span/2+.002,2.228,rect(2051,3,4093,2045),0xccd6de,hall)
   const turn=d<0?0:PI
   xy(q,x,1.525,2.01+d*2.216,span/2+.003,3.05,hall,0xdce6f0,turn,tile)
   const cx=x+(i?.6:-.6)
   if(i===(d<0?0:1)){
    box(q,cx,1.635,2.01+d*2.171,1.237,.655,.08,0x1a2530)
    xy(q,cx,1.635,2.01+d*2.125,1.195,.617,paint,0xebffd8,turn,mark)
   }
   box(q,x,.104,2.01+d*2.193,span/2,.208,.051,0x27323b)
   box(q,x,2.915,2.01+d*2.189,span/2,.059,.094,0x56686b)
   box(q,x,1.525,2.01+d*2.177,.032,3.05,.058,0x707f83)
   const panel=surface(q,x,3.012,2.01+d*1.11,span/2+.003,2.223,rect(3,2051,2045,3069),0xb1bfc9,hall)
   panel.rotation.x=U
   const z=2.01+d*.96
   box(q,x,2.972,z,span/2,.071,.219,0x465157)
   for(const dir of [-1,1]){
    box(q,x+dir*span/8,2.929,z,span/4-.082,.034,.139,0xf3fbe8).gain=1.35
    light(q,x+dir*span/8,2.902,z,1.19,.26,0xd9fff5,.23)
   }
  }
 }
 for(let i=0;i<6;i++)surface(q,b+span*(i+.5)/6,.006,2.01,span/6,.317,rect(2,3074,2046,3582),0xd3bf92,hall)
 for(const d of [-1,1])for(let i=0;i<2;i++){
  const z=2.01+d*(.608+1.068*i)
  flat(q,14.69,.008,z,2.62,.857,glow,0x020409,8).opacity=.76
  // Recess the base and the face so the aluminium trim catches light.
  box(q,14.69,.061,z,1.693,.119,.282,0x111621)
  box(q,14.69,.521,z,1.819,.837,.318,0x526168)
  for(const k of [-1,1]){
   xy(q,14.69,.52,z+k*.162,1.818,.836,hall,0xe3edf5,k<0?PI:0,rect(2050,2050,4094,3070))
   const face=xy(q,14.69+.914*k,.485,z,.319,.904,hall,0xeefaff,k*U,rect(2050,3074,2430,4094))
   face.gain=1.07
   box(q,14.69,.93,z+k*.156,1.798,.019,.021,0xadb3ae)
   box(q,14.69,.118,z+k*.16,1.788,.025,.016,0x192227)
  }
  box(q,14.69,.934,z,1.791,.042,.322,0x141f23)
  surface(q,14.69,.958,z,1.793,.307,rect(2948,3074,4092,4092),0xd6e4ea,hall)
  const pad=group(q,14.03,.982,z)
  pad.rotation.z=.106
  box(pad,0,0,0,.304,.049,.285,0x182128)
  const glass=surface(pad,0,.027,0,.278,.268,rect(2434,3315,2942,3840),0xffffff,hall)
  glass.rotation.order='YXZ';glass.rotation.y=-U;glass.gain=1.34
  light(q,13.73,.817,z,.36,.31,0x4ef7b6,.4)
 }
 // The stopped silver train stays behind the tactile strip.
 for(let i=-5;i<=1;i++){
  const x=3.22*i
  box(p,x,-2*height+1.25,-1.609,3.221,2.49,3.005,0x737f87)
  box(p,x,-2*height+.79,-.09,3.221,.184,.044,0x378276)
  for(const d of [-1,1]){
   box(p,x+d*.782,-2*height+1.568,-.091,1.311,1.038,.09,0x0c1b28)
   xy(p,x+d*.782,-2*height+1.568,-.038,1.243,.946,surfaces,0x445567,0,[.045,.52,.452,.958])
   box(p,x+d*.782,-2*height+1.904,-.025,1.128,.023,.025,0xe3e4c8)
  }
 }
}
const grove=tex(art.grove),paving=tex(art.paving),showcase=tex(art.showcase)
function rail(p,a,b,r){
 const o=rod(p,a,b,r,0xe0ebff,16)
 o.tex=lacquer
 const v=o.vertices
 for(let i=0;i<v.length;i+=6){
  const u=v[i+3]
  v[i+3]=u;v[i+4]=.002+.492*v[i+4]
  v[i+5]*=.84+1.26*sin(PI*u)**2+3.2*cos(PI*u+.51)**48
 }
 return o
}
// A single strip per taper, with the section kept perpendicular to its
// tangent even when the bough turns. Branches grow from points on the
// parent curve. The canopy is anchored to their smaller lateral shoots.
function tree(p,x,z,rand){
 const root=group(p,x,0,z),wind=group(root,0,3),wood=[],indices=[],sprays=[],leaves=[]
 const coarse=[]
 const phase=rand()*6.28,scale=.93+rand()*.22
 function limb(start,az,length,rise,r,tip,n,steps,arc,turn){
  const a=cos(az),b=sin(az),phi=rand()*6.28
  function point(t){
   const u=t*(length+arc*(1-t)),v=turn*sin(PI*t)+.13*turn*sin(2*PI*t)
   return [start[0]+a*u-b*v,start[1]+t*(rise-.39*arc*(1-t)),start[2]+b*u+a*v]
  }
  const first=wood.length/6
  for(let j=0;j<=steps;j++){
   const t=j/steps,[X,Y,Z]=point(t),s=point(t-.001),e=point(t+.001)
   const dx=e[0]-s[0],dy=e[1]-s[1],dz=e[2]-s[2],len=Math.hypot(dx,dy,dz)
   const A=dx/len,B=dy/len,D=dz/len,f=1/(1+B)
   const radius=tip+(r-tip)*(1-t)**.85
   for(let k=0;k<=n;k++){
    const h=k/n,th=h*PI*2,id=wood.length/6
    const ridge=.089*cos(5*th+phi+2*t)+.051*sin(8*th+phi-1.8*t)
    const rad=radius*(1+ridge*(1+1.37*(1-t)**4)),u=rad*cos(th),v=rad*sin(th)
    const along=A*u+D*v
    const shade=.54+.21*sin(th-.65)+ridge+.22*t+.09*cos(th*2+phi)
    wood.push(X+u-f*along*A,Y-along,Z+v-f*along*D,
     .003+h*Math.min(.494,1.75*r),.997-t*Math.min(.494,.167*Math.hypot(length,rise)),shade)
    if(k&&j)indices.push(id-n-2,id-n-1,id,id-n-2,id,id-1)
   }
  }
  // Reuse the same bark UVs and branch tips. Only fine twigs inside
  // the distant canopy disappear. Keep all leaf clusters and their wind.
  if(n>=5)for(let j=0;j<steps;j+=2)for(let k=0;k<n;k+=2){
   const a=first+j*(n+1)+k,b=a+min(2,n-k),d=min(2,steps-j)*(n+1)
   coarse.push(a,b,b+d,a,b+d,a+d)
  }
  return point
 }
 function frond([X,Y,Z],az,tilt,size,brightness){
  const k=Math.floor(rand()*4),u0=.25*(k%2),v0=.25*(k>>1),base=sprays.length/6
  const a=cos(az),b=sin(az),w=size*(.42+.16*rand())
  // A slight fold keeps the whole spray from disappearing edge-on.
  const cant=rand()-.5,flip=rand()<.5
  for(let j=0;j<3;j++)for(const v of [0,1]){
   const s=j-1,h=size*(v-.024),u=w*s,d=cos(tilt)*h-.19*Math.abs(u)
   sprays.push(X+a*d-b*u,Y-3+h*sin(tilt)+cant*u-.16*Math.abs(u),Z+b*d+a*u,
     u0+.0007+.2486*(flip?1-j*.5:j*.5),v0+.2493-.2486*v,brightness*(.67+.44*v+.07*s))
  }
  for(const i of [base,base+2])leaves.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 const trunk=limb([0,.19,0],phase,.44,4.83*scale,.342,.119,18,17,-.19,.23)
 const boughs=8
 for(let i=0;i<boughs;i++){
  const a=phase+i*2.4+rand()*.38,t=i/(boughs-1)
  const base=trunk(.427+.573*t),len=(2.86-1.41*t+rand()*.95)*scale
  const main=limb(base,a,len,(1.62+1.39*t+rand()*1.3)*scale,.164-.054*t,.033,10,8,.86,.71*(rand()-.5))
  for(let j=0;j<5;j++){
   const side=(j%2?1:-1),b=a+side*(j===4?.18:.53+rand()*.79)
   const twig=limb(main(.32+j*.169),b,.76+.84*rand(),.65+1.26*rand(),.054-.004*j,.007,5,4,.29,.3*(rand()-.5))
   for(let k=0;k<3;k++){
    const c=b+(k-1)*.92,tip=twig(.42+.29*k)
    const secondary=limb(tip,c,.34+rand()*.46,.16+rand()*.59,.021,.004,4,2,.18,.1*(rand()-.5))
    const size=(1.13+.85*rand())*scale,shade=(.74+.28*rand()+.11*t)*(.83+.12*k)
    frond(secondary(.24),c,.11+rand()*.67,size,shade)
    frond(secondary(.81),c+side*(.74+rand()),-.28+rand()*1.29,size*.82,shade*1.12)
    if(k===1)frond(twig(.21),c-side*.99,-.32+rand()*.52,size*.79,.78)
   }
  }
 }
 const trunkMesh=mesh(root,wood,indices,grove,0x9faeb7)
 const crown=mesh(wind,sprays,leaves,grove,0xa5b8bb,1)
 const far=mesh(root,[],coarse,grove,trunkMesh.color)
 // The distant index buffer addresses the same immutable vertex stream.
 far.v=trunkMesh.v;far.n=trunkMesh.n;far.vertices=trunkMesh.vertices
 crown.resident=trunkMesh.resident=far.resident=true
 trunkMesh.reflectionMesh=far
 return (s,time,i)=>{
  far.visible=quality==='auto'&&Math.hypot(x-s,z-2)>17
  trunkMesh.visible=!far.visible
  wind.rotation.z=.006*sin(time*1.37+i)+.003*cos(time*2.93+i*3)
 }
}
function plantBed(hedge,rand){
 for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
  const a=j*.27-.28
  const bush=xy(hedge,i*.411,.217+rand()*.081,a,.87+rand()*.283,.65+rand()*.24,grove,
   j===1?0x95b598:0x809b83,(rand()-.5)*.78,rect(2050,4,4094,2044),262145)
  bush.rotation.x=(1-j)*.61
 }
 for(const side of [-1,1])xy(hedge,side*.93,.221,0,.98,.746,grove,0x90a799,U,rect(2050,4,4094,2044),262145)
}
// Cloth is fixed at the hanger. The lower hem trails in the wind.
function pennant(p,v,phase){
 const va=[],tri=[],width=9
 const start=v<0?.501:.751
 for(let row=0;row<=12;row++)for(let i=0;i<=width;i++){
  const q=row/12,u=i/width,n=va.length/6
  va.push(0,3.76-q*1.323,v*.399+(u-.5)*.653,start+u*.248,.501+q*.498,1)
  if(i&&row)tri.push(n-width-2,n-width-1,n,n-width-2,n,n-1)
 }
 const o=mesh(p,va,tri,grove,0xb7ccdc),a=o.vertices
 return time=>{
  for(let n=0;n<a.length;n+=6){
   const q=(a[n+4]-.501)*2,u=a[n+2]
   const f=u*24+phase+time*2.8-q*6.7
   a[n]=q*(.071*sin(time*1.6-q*3.8+phase)+.023*cos(f)+.081)
   a[n+5]=.82+q*.122*cos(f)+.054*cos(f*2.3)
  }
 }
}
// Distant landmark over the Roppongi crossing. Taper each truss section
// independently so its silhouette survives the low mobile render scale.
function landmark(parent){
 const frame=group(parent,125,-1,-10)
 // Overlap the feet with the distant skyline. Use the same 4K office
 // glass as the avenue, at several setbacks to keep the parallax.
 for(const [x,z,h,w] of [[112,-10,4,19],[103,-14,5.1,6],[101,-5,4.7,6],[93,-19,9,8],[95,-1,12,8]]){
  xy(parent,x,h/2-.15,z,w,h+.4,paint,0x536977,-U,office)
  for(let j=0;j<5;j++)box(parent,x-.02,h*.8,z+j*.67-1.45,.055,.113,.38,j%3?0xffbe79:0x97cdee).gain=1.5
 }
 for(let i=0;i<2;i++)flat(parent,102+i*12,0,-9,14.5,16,road,0xffffff,2).noReflect=true
 const levels=[[0,5],[3,3.15],[6,2.06],[9,1.41],[12,1.09],[14, .87],[16,.57],[18,.42]]
 for(let i=1;i<levels.length;i++){
  const [a,u]=levels[i-1],[b,v]=levels[i],tint=i===5||i===7?0xffedcb:0xff4a0b
  for(const l of [-1,1])for(const r of [-1,1]){
   const truss=(x,y,w)=>{const o=rod(frame,x,y,w,tint,5);o.gain=2.6}
   truss([u*l,a,u*r],[v*l,b,v*r],.142)
   truss([u*l,a,u*r],[v*l,b,-v*r],.055)
   if(r===1){
    truss([u*l,a,u],[u*l,a,-u],.071)
    const mid=(v+u)*.5
    truss([mid*l,(a+b)/2,mid],[mid*l,(a+b)/2,-mid],.054)
    truss([mid,(a+b)/2,mid*l],[-mid,(a+b)/2,mid*l],.054)
   }
  }
 }
 for(const [y,w] of [[9,4.5],[16,2.04]]){
  box(frame,0,y,0,w,.82,w,0x48251f)
  for(const n of [-1,1])box(frame,0,y+n*.37,0,w+.14,.12,w+.14,0xffae4b).gain=3
 }
 for(let i=0;i<6;i++)rod(frame,[0,18+i,0],[0,19+i,0],.21-.023*i,i%2?0xff4e17:0xffefae).gain=3
 for(const h of [24,16,9])light(frame,-.5,h,0,3,3,0xff3214,1.3)
 return frame
}
function* buildStreet(root,branch=false){
 let seed=branch?7202:21041
 const random=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 const street=group(root),trees=[],flags=[]
 street.visible=false
 // Surface level is y=0, so the real reflected camera follows the road.
 for(let i=-2;i<=6;i++){
  const x=top+5+i*10
  const wet=flat(street,x,0,-9,10.01,16,road,0xffffff,2);wet.noReflect=true
  for(const z of [-15.62,-12.14,-8.78,-5.79,-2.21])for(const d of [-1,1]){
   box(street,x+2.5*d,.011,z,3.08,.014,.064,0xaebcb8)
  }
  for(const d of [-1,1]){
   if(!branch&&d>0&&(i===3||i===4)){
    flat(street,x,0,2.08,10.01,6.16,road,0xffffff,2).noReflect=true
    continue
   }
   const z=d<0?-20:2
   if(branch||i>=0||d<0){
    for(let j=0;j<3;j++){
     const f=x+(j-1)*3.333
     for(let k=0;k<2;k++){
      const pavement=surface(street,f,.042,z+(k-.5)*3,3.335,3.001,[j%2, k,1-j%2,1-k],0x8e9fad,paving)
      pavement.flags=16384;pavement.noReflect=true
     }
     if(d>0){
      const line=z-.71
      const guide=surface(street,f,.052,line,3.331,.306,[.09,.23,.991,.312],0xeda340,paving)
      guide.gain=1.49
      for(let w=-2;w<=2;w++)box(street,f,.059,line+w*.057,3.31,.012,.025,0xb48d48)
      for(let k=-5;k<6;k++)box(street,f+.303*k,.061,line,.016,.013,.308,0x69573a)
     }
    }
   }
   box(street,x,.035,z-d*3.01,10,.12,.237,0x516069)
   const front=group(street,x,0,z+3.14*d)
   front.rotation.y=d===1?PI:0
   const tall=10+8*random()
   box(front,0,tall*.5,-2.866,9.992,tall,4,0x253442)
   xy(front,0,tall*.5+2.53,-.078,9.969,tall-5.06,paint,i%3?0x8caebb:0x7b869b,0,office)
   const design=((i+(d>0?0:1))%4+4)%4
   const v=[1,0,3,2][design]*.25
   const panel=xy(front,0,2.226,-.818,9.979,4.426,showcase,0xfff6ec,0,[.002,v+.001,.998,v+.249],131072)
   panel.gain=(d>0?1:.74)*[.92,1.02,.84,.87][design]
   for(const side of [-1,1]){
    box(front,side*4.987,2.24,-.416,.059,4.47,.907,0x36322f)
    box(front,side*.062,1.36,.103,.035,2.71,.097,0x50483d)
   }
   box(front,0,.05,-.376,9.98,.029,.978,0x917057)
   box(front,0,4.38,-.327,9.98,.043,1.12,0x97765d)
   box(front,0,2.719,.087,2.592,.051,.117,0x514337)
   for(let j=-4;j<=4;j+=2)rod(front,[j,4.32,-.35],[j,4.385,-.35],.11,0xffd997,16).gain=1.5
   for(const shift of [-4.955,-3.455,-1.296,1.296,3.455,4.955]){
    box(front,shift,2.237,.039,.055,4.37,.206,0x2b2b2d)
    box(front,shift-.022,2.238,.146,.009,4.34,.007,0xebca96)
   }
   for(const u of [-1,1]){
    box(front,u*.123,1.286,.087,.028,.862,.07,0xd8c097)
    box(front,u*1.91,.137,.021,3.8,.134,.191,0x151920)
   }
   box(front,0,4.348,.114,9.98,.045,.229,0xffdaad).gain=1.4
   for(let j=0;j<4;j++){
    const v=(j-1.5)*2.47
    light(front,v,3.911,.234,3.41,2.78,0xffc684,.262)
    const pool=flat(front,v,.065,1.02,3.003,4.4,glow,0xffb14e,4)
    pool.opacity=.289
   }
   box(front,0,4.877,.164,10.026,.944,.634,0x33343e)
   box(front,0,4.37,.21,10.13,.075,.722,0xe1c8aa)
   const id=[0,3,2,1][design],flag=!branch&&i===2&&d>0
   xy(front,0,4.88,.488,flag?7.99:4.383,.823,paint,0xfce2ad,0,flag?hills:rect(3091,2187+id*135,4091,2310+id*135)).gain=1.243
   if(flag){
    // Stone corner pier, projecting store sign and the landmark's vertical ribs.
    const pier=group(front,4.09,0,.883)
    box(pier,0,4.94,0,1.81,9.89,1.42,0x696e70)
    for(let y=.29;y<9.9;y+=.475)box(pier,0,y,0,1.815,.013,1.429,0x383439)
    for(let j=0;j<4;j++)box(pier,-.862+.58*j,4.94,0,.024,9.89,1.444,0x343c45)
    for(const side of [-1,1]){
     box(pier,.919*side,3.46,0,.149,5.04,1.19,0x171f24)
     box(pier,1.01*side,3.46,0,.021,5.01,1.13,0xecc89d).gain=1.51
     const print=xy(pier,1.04*side,3.45,0,4.87,.99,paint,0xfef2db,side*U,hills)
     print.rotation.order='YXZ';print.rotation.z=-U
     light(pier,1.19*side,2.4,0,1.7,3.8,0xffb952,.5)
    }
   }else if(i%2===0){
    box(front,-.09,3.46,.54,5.35,.089,1.11,0x1e2631)
    box(front,-.09,3.41,1.057,5.35,.027,.059,0xffd585).gain=1.4
    for(const side of [-1,1])box(front,side*1.01,1.7,.241,.052,3.41,.146,0x263746)
   }
   for(let j=1;j<9;j++)box(front,j*1.16-5.18,(tall+5.342)/2,-.025,.066,tall-5.34,.273,0x5c6269)
   if(branch||i>=0||d<0){
    const curb=z-d*2.385
    // Keep the sightline from the stair landing to the first car clear.
    const centre=x+(d>0&&i%2===0?-2.23:i===1?.46:-1.14)
    yield
    trees.push(tree(street,centre,curb,random))
    box(street,centre,.194,curb,2.35,.309,.861,0x35484b)
    box(street,centre,.362,curb,2.411,.048,.962,0x736f63)
    // Low groundcover inside each planter.
    const hedge=group(street,centre,.366,curb)
    plantBed(hedge,random)
    const pole=group(street,x+(d>0&&i%2===0?4.29:1.82),0,curb)
    rod(pole,[0,0,0],[0,4.91,0],.071,0x324854,10,.041)
    rod(pole,[0,4.91,0],[0,4.94,-d*1.341],.055,0x5d6767)
    box(pole,0,4.874,-d*1.33,.41,.075,.714,0xb9e8ff).gain=1.55
    light(pole,0,4.74,-d*1.33,3.21,2.41,0xbae4ff,.78)
    for(const v of [-1,1]){
     rod(pole,[0,3.77,0],[0,3.77,v*.779],.021,steel)
     flags.push(pennant(pole,v,random()*6.28))
    }
    const railZ=curb+.592*d
    // Interrupt the rail for the zebra crossing. Cap each post and pin
    // both horizontal tubes to the same posts.
    const start=i===2?x+3.2:x-4.99,end=i===1?x+2.31:x+4.99
    for(const y of [.32,.756])rail(street,[start,y,railZ],[end,y,railZ],.029)
    const count=Math.ceil((end-start)/2.52)
    for(let j=0;j<=count;j++){
     const b=start+(end-start)*j/count
     if(j===0&&i>0&&i!==2)continue
     rail(street,[b,.041,railZ],[b,.803,railZ],.052)
     rod(street,[b,.801,railZ],[b,.827,railZ],.054,0x253641,12,.002)
     for(const y of [.618,.677])rod(street,[b,y,railZ],[b,y+.036,railZ],.053,0xcdcec3,12)
     rod(street,[b,.044,railZ],[b,.095,railZ],.084,0x293039,12,.074)
    }
   }
  }
  yield
 }
 let cross,tower,sideBuild
 if(branch){
  tower=landmark(street)
  for(let i=0;i<13;i++)box(street,69,.018,-1.74-1.194*i,5.5,.009,.527,0xc3cccb)
 }else{
  const bend=group(root,corner-9,0,5.15-(top-20))
  bend.rotation.y=-U
  sideBuild=buildStreet(bend,true)
  for(let i=0;i<13;i++)box(street,45,.018,-1.74-1.194*i,5.384,.009,.527,0xb3bfbe)
  for(let k=0;k<2;k++){
   const x=40.48+k*10
   rod(street,[x,0,-.64],[x,5.03,-.64],.077,0x26343e)
   rod(street,[x,4.67,-.64],[x,4.67,-5.29],.064,0x535e68)
   box(street,x,4.446,-5.11,.321,.449,1.313,0x142232)
   for(let h=0;h<=2;h++){
    const z=-5.52+.41*h
    rod(street,[x-.168,4.446,z],[x-.222,4.446,z],.124,h?0x22322e:0xff372e,16)
    if(!h)light(street,x-.241,4.466,z,1.57,1.25,0xff2c1c,.852)
   }
  }
 }
 const parked=branch?fleet()(street):null
 const cars=branch?[]:[[32.6,-4.4,.34],[40,-13,.52],[53,-4,.294],[69,-10,-.3]]
  .map(args=>patrol(street,...args))
 for(const d of [-1,1])for(let i=0;i<6;i++){
  if(branch&&(d<0||i===2||i===3||i===4))continue
  const x=d>0?89:4
  xy(street,x,8+.5*i,-28+7*i,7.12,18+1.04*i,paint,0x798a99,-d*U,office)
 }
 return (s,time,path)=>{
  if(sideBuild&&path.s>=top){
   const step=buildSlice(sideBuild)
   if(step.done){cross=step.value;sideBuild=null}
  }
  if(cross)cross(cam.position.x-(5.15-(top-20)),time,path)
  if(tower)tower.visible=path.fourth
  street.visible=branch?path.s>36:s>15&&cam.position.x<36
  if(!street.visible)return
  if(parked&&parked(s,path.fourth)&&path.safe){
   if(path.fourth||path.s<finish-5)materials.road(false)
   else if(path.s>=finish)materials.road(true)
  }
  for(const flap of flags)flap(time)
  for(const [i,tree] of trees.entries())tree(s,time,i)
  for(const update of cars)update(s,time)
 }
}
let root,walkway,scene,saved,skyMount
export function leaveAvenue(){
 if(!saved)return
 for(const m of pool)m.p.visible=false
 transferHall(null);seats.visible=true;root.visible=false
 skyMount.add(storm)
 for(const [o,v] of saved)o.visible=v
 saved=null
}
// Horizontal field with padding for arms, shadows and camera roll.
// Do not use the bind-pose bounds of a moving skeleton.
function inView(x,z,r,yaw){
 const dx=x-cam.position.x,dz=z-cam.position.z
 const forward=-dx*sin(yaw)-dz*cos(yaw)
 const side=dx*cos(yaw)-dz*sin(yaw)
 const slope=dims.w/(2*dims.f)+.18
 return forward>=-r&&Math.abs(side)<forward*slope+r*Math.hypot(1,slope)
}
// Never drain the generator in one frame when the player reaches the gates.
function buildSlice(build){
 const end=performance.now()+3
 let step
 do{step=build.next()}while(!step.done&&performance.now()<end)
 return step
}
export function onAvenue(path,time,mobs,yaw){
 if(!path.safe)materials.avenue(path.s)
 if(!root){
  prepareActions()
  root=group(city);root.rotation.y=U;root.visible=false
  walkway=group(root,0,-2*height)
  concourse(root)
  // Build in small slices while underground. Never show partial rows.
  const build=buildStreet(root)
  scene=(s,time,path)=>{
   const step=buildSlice(build)
   if(step.done){scene=step.value;scene(s,time,path)}
  }
 }
 const entering=!saved
 if(entering){
  saved=[...city.children,...main.children,view].map(o=>[o,o.visible])
  for(const [o] of saved)o.visible=false
  skyMount=storm.parent;city.add(storm)
  root.visible=true
 }
 const guide=avenuePoint(path.guide)
 const guideVisible=path.fight>=0||inView(guide.x,guide.z,4,yaw)
 transferHall(walkway,path,time,guideVisible)
 seats.visible=path.s<12&&inView(3.92,0,2,yaw)
 if(entering||seats.visible)witness({seated:true},{},time)
 scene(path.s,time,path)
 storm.position.copy(cam.position);storm.rotation.y=.023*sin(time*.18)
 const t=path.fight
 for(let i=0;i<mobs.length;i++){
  const m=mobs[i],dead=t>=0?smooth((t-shots[i])/.69):0
  m.p.visible=path.s>23&&!path.safe&&dead<1
  if(!m.p.visible)continue
  const x=-1.98-i*1.25+min(1.93,max(0,t)*.48),z=-38.76-i*.62+max(0,t)*.82
  if(!inView(x,z,2,yaw)){m.p.visible=false;continue}
  m.p.position.set(x,0,z)
  m.p.rotation.y=Math.atan2(1.56-x,-36-z)
  const age=max(0,t)
  m.pose(time+i*.47,t<0?.08:.94,t>shots[i]-.6?.68:0,dead,0,0,0,
   {cycle:age*.64+i*.39,pace:t<0?0:.95,clock:time+i*2.1,hit:-1})
 }
 if(path.safe)drawWave(path.wave,mobs,time,yaw)
 return path.wave?{kick:0,flash:1-smooth(path.wave.since/.14)}:streetAction(t)
}
const pool=[],origin=avenuePoint(barricade)
function drawWave(w,mobs,time,yaw){
 // Keep the full-resolution actors for the closest of each kind.
 // Warm the remaining one per frame after the initial encounter.
 while(pool.length<waveSize){
  const i=pool.length,m=zombie(enemyType(i),true)
  m.p.visible=false;pool.push(m)
  if(!w)break
 }
 for(const m of pool)m.p.visible=false
 if(!w)return
 const nearest=[null,null,null]
 for(const e of w.enemies){
  if(!e.by&&e.depth<5.4&&e.depth<(nearest[e.type]?.depth??Infinity))nearest[e.type]=e
 }
 for(const e of w.enemies){
  const dead=e.by?Math.min(1,(w.time-e.died)/.9):0
  if(dead>=1)continue
  const m=nearest[e.type]===e?mobs[e.type]:pool[e.id]
  const x=origin.x+e.depth,z=origin.z+e.side
  if(!inView(x,z,1.35,yaw))continue
  m.p.visible=true;m.p.position.set(x,0,z)
  m.p.rotation.y=Math.atan2(cam.position.x-x,cam.position.z-z)
  const attack=e.hit>=0?smooth(e.hit/.2)*(1-smooth((e.hit-.42)/.51)):0
  m.pose(time+e.id*.61,.09+.91*smooth(e.pace/.84),attack,dead,max(0,e.hit),0,e.id%2,e)
 }
}
