// A continuous walk in the local frame of the platform. Local X runs
// along the route, local Z is the passenger's right. Y=0 at street level.
import {box,city,main,view,group,xy,flat,mesh,art,tex,rod,light,glow,PI,cam,smooth} from './engine.js?v=10'
import {road,storm} from './city.js?v=10'
import {surfaces} from './interior.js?v=10'
import {transferHall} from './arrival.js?v=10'
import {witness} from './witness.js?v=10'
import {flights,tread,riser,stairs,height,top,shots,streetAction} from './avenue-path.js?v=10'
const U=PI/2,{sin,cos,min,max}=Math
const paint=tex(art.keyaki)
const rect=(a,b,c,d)=>[a/4096,b/2732,c/4096,d/2732]
const stone=rect(5,1353,2033,2714),a2=rect(2053,1353,4090,1626),ticket=rect(2053,1648,4090,1920)
const hills=rect(2053,1940,4090,2167),mark=rect(2055,2190,3073,2718)
const office=rect(3043,3,4094,1330)
const glass=i=>rect(i*760+3,4,(i+1)*760-3,1337)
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
  surface(p,x+tread/2,y,2.01,tread+.004,3.07,stone,0x939eab)
  xy(p,x,y-riser/2,2.01,3.07,riser+.003,paint,0x929fa3,-U,stone)
  box(p,x+.022,y+.003,2.01,.047,.012,3.064,0xded3ad)
  box(p,x+.091,y+.003,2.01,.016,.011,3.064,0x233043)
  box(p,x+.161,y+.007,2.01,.142,.012,.202,0xd6aa53)
 }
 for(const d of [-1,1]){
  const z=2.01+d*1.541
  for(let i=0;i<3;i++){
   const x=start+len*(i+.5)/3
   xy(p,x,h+.5*height+(last?0:1.4),z,len/3+.004,last?3.2:6.42,paint,0xbcc4bd,d<0?0:PI,stone)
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
   xy(apron,x,y+1.56,z,1.52,3.16,paint,0xb1c3c3,-U,stone)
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
 for(let i=0;i<4;i++){
  const x=b+(end-b)*(i+.5)/4
  surface(q,x,0,2.01,(end-b)/4+.006,4.48,stone,0x899092)
  box(q,x,3.08,2.01,(end-b)/4+.006,.12,4.53,0x5f686c)
  for(const d of [-1,1]){
   xy(q,x,1.547,2.01+d*2.216,(end-b)/4+.003,3.13,paint,0xbcc3bf,d<0?0:PI,stone)
   box(q,x,2.986,2+d*.915,1.592,.079,.163,0xfcf9dd).gain=1.47
   box(q,x,1.45,2.01+d*2.18,(end-b)/4+.01,.122,.1,0x267c6e)
   if(i===0||i===3)xy(q,x,1.625,2.01+d*2.099,1.538,.806,paint,0xebffd8,d<0?0:PI,mark)
  }
 }
 for(let i=0;i<35;i++)box(q,b+.212*i,.009,2,.166,.012,.29,0xffbb53)
 for(const d of [-1,1])for(let i=0;i<2;i++){
  const z=2+d*(.608+1.068*i)
  box(q,14.69,.466,z,1.785,.931,.269,0x70858c)
  box(q,14.69,.863,z,1.824,.203,.317,0x243546)
  box(q,13.768,.808,z,.02,.079,.178,0x49ffc9).gain=1.51
  box(q,14.21,.97,z,.304,.014,.222,0x51d3ee)
  light(q,13.726,.83,z,.61,.48,0x4ef7b6,.51)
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
// Zelkova silhouettes use individual forked trunks and batched leaf geometry.
// Each crown gets its own wind phase. There are no photographic backdrops.
function tree(p,x,z,rand){
 const root=group(p,x,0,z)
 const tip=[.24*rand(),2.71+.56*rand(),.3*rand()]
 rod(root,[0,0,0],tip,.252,0x353335,12,.141)
 for(let i=0;i<9;i++){
  const a=i*2.4
  rod(root,[.32*sin(a),.012,.32*cos(a)],[.11*sin(a),.89,.11*cos(a)],.062,0x30292a,6,.038)
 }
 const verts=[],indices=[]
 for(let i=0;i<9;i++){
  const a=i*2.399,d=1.08+rand()*1.34
  const elbow=[d*sin(a)*.61,tip[1]+.68+rand()*.8,d*cos(a)*.61]
  rod(root,tip,elbow,.102,0x302d2c,8,.057)
  for(let j=0;j<3;j++){
   const b=a+(j-1)*.42
   const l=[d*sin(b),elbow[1]+.86+rand()*1.46,d*cos(b)]
   rod(root,elbow,l,.059,0x232429,6,.014)
   for(let k=0;k<80;k++){
    const q=verts.length/6,theta=rand()*6.283,r=Math.sqrt(rand()),w=.089+.198*rand(),h=.203*rand()
    const X=l[0]+1.5*r*cos(theta),Y=l[1]+(rand()-.48)*2+cos(r*1.5)*.42,Z=l[2]+1.72*r*sin(theta)
    const f=.27+.71*rand()+.56*max(0,5.88-Y)
    verts.push(X-w,Y+h,Z-.104,0,0,f,X,Y-.084,Z-.151,0,0,f*.67,X+w,Y-h,Z+.12,0,0,f*1.24,X+.16,Y+.061,Z+.192,0,0,f*.66)
    indices.push(q,q+1,q+2,q,q+2,q+3)
   }
  }
 }
 return mesh(root,verts,indices,0,0x244744)
}
function street(root){
 let seed=21041
 const random=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 const street=group(root),trees=[],signals=[]
 // Surface level is y=0, so the real reflected camera follows the road.
 for(let i=-2;i<=6;i++){
  const x=top+5+i*10
  const wet=flat(street,x,0,-9,10.01,16,road,0xffffff,2);wet.noReflect=true
  for(const z of [-15.62,-12.14,-8.78,-5.79,-2.21])for(const d of [-1,1]){
   box(street,x+2.5*d,.011,z,3.08,.014,.064,0xaebcb8)
  }
  for(const d of [-1,1]){
   const z=d<0?-20:2
   if(i>=0||d<0){
    for(let j=0;j<3;j++){
     const f=x+(j-1)*3.333
     surface(street,f,.042,z,3.343,6.01,stone,0x839198)
     const patch=flat(street,f,.044,z,3.341,5.998,glow,0x173e53,4);patch.opacity=.39
    }
   }
   box(street,x,.035,z-d*3.01,10,.12,.237,0x94a2a2)
   const front=group(street,x,0,z+3.14*d)
   front.rotation.y=d===1?PI:0
   const tall=10+8*random()
   box(front,0,tall*.5,-2.089,9.992,tall,4,0x253442)
   xy(front,0,tall*.5+2.53,-.078,9.969,tall-5.06,paint,i%3?0x8caebb:0x7b869b,0,office)
   for(let j=0;j<4;j++){
    const v=(j-1.5)*2.47
    const panel=xy(front,v,2.238,.088,2.44,4.24,paint,0xffffff,0,glass((j+4+Math.abs(i)+d)%4))
    panel.gain=.82+random()*.34
    box(front,v-1.234,2.36,.14,.079,4.72,.175,0x756e65)
    box(front,v,4.344,.114,2.454,.048,.229,0xfde1b4).gain=1.57
    light(front,v,3.911,.234,3.41,2.78,0xffbd62,.354)
    const pool=flat(front,v,.054,1.02,2.77,3.62,glow,0xffb34a,4)
    pool.opacity=.46
   }
   box(front,0,4.877,.164,10.026,.944,.634,0x33343e)
   box(front,0,4.37,.21,10.13,.075,.722,0xe1c8aa)
   const id=Math.abs(i+d+1)%4,flag=i===2&&d>0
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
   if(i>=0||d<0){
    const curb=z-d*2.385
    trees.push(tree(street,x-(i===1?-.46:1.14),curb,random))
    box(street,x-(i===1?-.46:1.14),.194,curb,2.35,.309,.861,0x35484b)
    box(street,x-(i===1?-.46:1.14),.362,curb,2.411,.048,.962,0x736f63)
    // Low groundcover inside each planter.
    const hedge=group(street,x-(i===1?-.46:1.14),.366,curb)
    const leaf=[],cells=[]
    for(let k=0;k<205;k++){
     const x=sin(k*32.117)*.966,z=cos(k*13.107)*.303,y=.082+.144*(1+sin(k*8.249)),t=leaf.length/6
     leaf.push(x,.002,z,0,0,.24,x+.063,y*.56,z+.042,0,0,.62,x+.121*cos(k),y,z+.086*sin(k),0,0,1.59,x-.061,y*.49,z-.031,0,0,.8)
     cells.push(t,t+1,t+2,t+2,t+3,t)
    }
    mesh(hedge,leaf,cells,0,0x33564c)
    const pole=group(street,x+1.82,0,curb)
    rod(pole,[0,0,0],[0,4.91,0],.071,0x324854,10,.041)
    rod(pole,[0,4.91,0],[0,4.94,-d*1.341],.055,0x5d6767)
    box(pole,0,4.874,-d*1.33,.41,.075,.714,0xb9e8ff).gain=1.55
    light(pole,0,4.74,-d*1.33,3.21,2.41,0xbae4ff,.78)
    for(const v of [-1,1]){
     rod(pole,[0,3.77,0],[0,3.77,v*.779],.021,steel)
     xy(pole,0,3.104,v*.398,.647,1.25,paint,0xf2fefc,-U,mark)
    }
    if(i!==2){
     for(const y of [.266,.623])rod(street,[x-4.59,y,curb-.375*d],[x+2.91,y,curb-.375*d],.023,0x4d5f64)
    }
    for(let j=0;j<4;j++){
     const b=x+(j-2)*2.5+.41
     rod(street,[b,0,curb-.375*d],[b,.611,curb-.375*d],.062,0x44505a)
     rod(street,[b,.505,curb-.375*d],[b,.559,curb-.375*d],.064,0xc3c4ba)
    }
   }
  }
 }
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
 for(const [x,z,yaw] of [[31,-5,.08],[40,-13,.42],[55,-3,-.16],[69,-9,.36]]){
  const car=group(street,x,.361,z)
  car.rotation.y=yaw
  box(car,0,.225,0,4.71,.69,1.886,0x203244)
  box(car,0,.33,0,4.68,.338,1.901,0xc4c9c9)
  box(car,.193,.847,0,2.817,.692,1.714,0x102332)
  box(car,.193,1.193,0,2.879,.078,1.786,0xaabec3)
  box(car,0,1.263,0,.41,.131,1.306,0x9b2422)
  for(const d of [-1,1]){
   for(const u of [-1,1])rod(car,[u*1.431,.019,d*.788],[u*1.431,.019,d*.994],.36,0x0a131e,14)
   box(car,-2.352,.256,d*.669,.084,.136,.363,0xe5f6ff)
   light(car,-2.53,.246,d*.68,1.39,.614,0x92c8ff,.59)
   signals.push(light(car,-.18,1.391,d*.452,3.47,1.96,0xff331e,.55))
  }
 }
 for(const d of [-1,1])for(let i=0;i<6;i++){
  const x=d>0?89:4
  xy(street,x,8+.5*i,-28+7*i,7.12,18+1.04*i,paint,0x798a99,-d*U,office)
 }
 return (s,time)=>{
  street.visible=s>15
  if(!street.visible)return
  for(const [i,tree] of trees.entries())tree.rotation.z=.017*sin(time*1.69+i)
  for(const [i,l] of signals.entries())l.opacity=.04+1.63*max(0,cos(time*8.6+PI*i+i*.21))**6
 }
}
let root,walkway,scene,saved,skyMount
export function leaveAvenue(){
 if(!saved)return
 transferHall(null);root.visible=false
 skyMount.add(storm)
 for(const [o,v] of saved)o.visible=v
 saved=null
}
export function onAvenue(path,time,mobs){
 if(!root){
  root=group(city);root.rotation.y=U;root.visible=false
  walkway=group(root,0,-2*height)
  concourse(root);scene=street(root)
 }
 if(!saved){
  saved=[...city.children,...main.children,view].map(o=>[o,o.visible])
  for(const [o] of saved)o.visible=false
  skyMount=storm.parent;city.add(storm)
  root.visible=true
 }
 transferHall(walkway,path,time)
 witness({seated:true},{},time)
 scene(path.s,time)
 storm.position.copy(cam.position);storm.rotation.y=.023*sin(time*.18)
 const t=path.fight
 for(let i=0;i<mobs.length;i++){
  const m=mobs[i],dead=t>=0?smooth((t-shots[i])/.69):0
  m.p.visible=path.s>23&&!path.safe&&dead<1
  if(!m.p.visible)continue
  const x=-1.98-i*1.25+min(1.93,max(0,t)*.48),z=-38.76-i*.62+max(0,t)*.82
  m.p.position.set(x,0,z)
  m.p.rotation.y=Math.atan2(1.56-x,-36-z)
  m.pose(time,.87,t>shots[i]-.6?.68:0,dead)
 }
 return streetAction(t)
}
