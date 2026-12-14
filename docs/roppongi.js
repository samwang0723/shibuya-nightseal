// Six photographic plates. Rectify each facade on its own plane, leaving
// doors, projecting signs, returns and railings at separate depths.
import {art,tex,group,flat,xy,box,rod,light,PI,store,mesh} from './engine.js?v=22'
import {road} from './city.js?v=22'
const U=PI/2
// Source landmarks in 460-wide survey coordinates, clockwise from top left.
const shops=[
 ['karaoke',345,[78,114,340,0,348,340,66,290]],
 ['bars',306,[73,24,319,26,319,245,73,245]],
 ['marche',345,[65,137,401,28,419,341,58,274]],
 ['hakata',307,[146,87,315,83,347,291,115,296]],
 ['bars',306,[326,4,459,1,459,270,326,262]]
]
function shopfront(p,t,x,y,z,w,h,rot,[name,height,q]){
 // Square-to-quad homography. Interpolate on a dense grid so WebGL and
 // the fallback renderer both undo the original oblique camera angle.
 const [a,b,c,d,e,f,g,j]=q,dx=c-e,dy=d-f,rx=g-e,ry=j-f
 const s=a-c+e-g,tv=b-d+f-j,det=dx*ry-dy*rx
 const l=(s*ry-tv*rx)/det,m=(dx*tv-dy*s)/det
 const v=[],ix=[],n=16
 for(let r=0;r<=n;r++)for(let col=0;col<=n;col++){
  const u=col/n,k=r/n,D=1+l*u+m*k,i=v.length/6
  const X=(a+(c*(1+l)-a)*u+(g*(1+m)-a)*k)/D
  const Y=(b+(d*(1+l)-b)*u+(j*(1+m)-b)*k)/D
  v.push((u-.5)*w,(.5-k)*h,0,X/460,Y/height,1-.2*k**7)
  if(col&&r)ix.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
 }
 const o=mesh(p,v,ix,t[name],0xfff6f0,16)
 o.position.set(x,y,z);o.rotation.y=rot;o.gain=name==='bars'?1.38:1.03
}
function lamp(p,x,z,side){
 const pole=group(p,x,0,z)
 rod(pole,[0,0,0],[0,6.66,0],.075,0x39434d,9,.05)
 rod(pole,[0,6.61,0],[0,6.97,-side*.65],.05,0x3c4146)
 rod(pole,[0,6.97,-side*.65],[0,6.97,-side*1.48],.05,0x545456)
 box(pole,0,6.96,-side*1.58,.36,.13,.85,0x26303b)
 box(pole,0,6.88,-side*1.58,.33,.048,.8,0xffdeb2).gain=2.4
 light(pole,0,6.84,-side*1.58,4.3,4.3,0xffad51,.86)
}
function strip(p,x,z,k,t,side){
 const h=[5.6,5.3,3.6,4.1,3,4,5,3.6][k],w=h/[4.1,5.5,3.25,4.4,3,4.2,4.2,3][k]
 const panel=group(p,x,3.85+h/2+(k===0?.14:0),z-side*(.47+w/2))
 const tint=[0xff110a,0x0b8aff,0xff3428,0xffe69f,0x2fffe2,0xff874a,0x6351ff,0xff301b][k]
 box(panel,0,0,0,.23,h+.14,w+.09,0x171d27)
 for(const a of [-1,1]){
  box(panel,0,a*h*.4,side*(w/2+.22),.135,.125,.58,0x22232b)
  xy(panel,a*.125,0,0,w,h,t.neon,0xffffff,a*U,[k/8+.001,.002,(k+1)/8-.001,.731],16).gain=1.45
  light(panel,-.16,a*h*.23,0,w*2.45,h*.91,tint,.26)
 }
}
export function district(parent){
 const p=group(parent,0,0,-9)
 const t=Object.fromEntries(['roppongi','neon','bars','marche','karaoke','hakata','cement'].map(k=>[k,tex(art[k])]))
 // The tower and its neighbours share one photographic horizon.
 const horizon=mesh(p,[
  0,58.4,-28.1,0,0,1, 0,58.4,62.9,1,0,1,
  0,13.36,-28.1,0,.88,1, 0,13.36,62.9,1,.88,1,
  0,-.23,-28.1,0,1,1, 0,-.23,62.9,1,1,1
 ],[0,1,3,0,3,2,2,3,5,2,5,4],t.roppongi,0xfffaff,24|4194304)
 horizon.position.x=159;horizon.gain=1.19
 // A hazy continuation beneath the skyline, with a second crossing
 // in the distance so the road does not end abruptly against the plate.

 // A low orange canopy light catches the damp edges of the piers.
 for(const side of [-1,1]){
  light(p,85,4.73,side*6.4,4,5,0xff813a,.36)
  for(let row=0;row<3;row++){
   const x=86+row*20,z=side*(19+row*2)
   const height=[37,24,34][(row+(side===1?1:0))%3]
   const u=side===1?.765:.064
   xy(p,x,height/2,z,10,height,t.roppongi,0xa0c0d9,-U,[u,.419,u+.053,.733],16).gain=1.61
   xy(p,x+5,height/2,z-side*4.97,10,height,t.roppongi,0xa0c0d9,side>0?PI:0,[u+.054,.419,u+.106,.733],16).gain=1.24
   light(p,x,height,z-side*4.88,.92,.92,0xff1e0b,.75)
  }
 }
 for(let x=106;x<156;x+=12){
  for(const side of [-1,1]){
   lamp(p,x,side*7.74,side)
   xy(p,x,3.18,side*5,.41,.32,0,0xff2408,-U,undefined,16).gain=2
   light(p,x,3.18,side*5,3.5,3.5,0xfc3712,1.44)
   light(p,x,1,side*3.3,1.7,1.58,0xffd49e,.58)
  }
 }
 for(let i=0;i<15;i++){
  const x=29+i*9.55
  flat(p,x,0,0,9.56,16,road,0xffffff,2|8388608).noReflect=true
  for(const z of [-7.57,-4,-.08,.08,4,7.57]){
   const edge=Math.abs(z)>7||Math.abs(z)<1
   flat(p,x,.009,z,edge?9.55:4.1,.087,0,edge?0x77755d:0x88919e)
  }
 }
 for(const x of [48,69.8,99]){
  for(let j=0;j<16;j++)flat(p,x,.016,j-7.5,4.56,.475,0,0x81888b)
  flat(p,x-3.4,.025,0,.25,15.4,0x96989a)
 }
 for(const side of [-1,1]){
  const curb=side*8,rot=side>0?PI:0
  let left=23
  for(let j=0;j<15;j++){
   const i=j+(side>0?2:0),k=[3,4,2,0,1,3,4,2,0,1,3,0,1,4,2][i%15]
   const width=[10,12.4,8.7,7.6,6.5][k],x=left+width/2
   const z=side*(11.2+[.12,1.37,.61,.92,.21,1.04,.2][i%7])
   const h=[5.8,5.5,4.9,6.4,6][k],high=[18,24,13,20,28,16,34][i%7]
   shopfront(p,t,x,h/2+.12,z,width+.02,h,rot,shops[k])
   // Chapter 1 upper floors retain their balconies, utility ducts and wiring.
   const floors=Math.max(1,Math.ceil(((x>75?high*.61:high)-h-.12)/8.4))
   const roof=h+.12+floors*8.4
   for(let floor=0;floor<floors;floor++){
    const y=h+.12+floor*8.4
    const band=((i*3+floor)%5)*.2
    xy(p,x,y+4.2,z,width+.02,8.42,store,0xb4c5da,rot,[band+.006,.006,band+.192,.445])
    box(p,x,y,z-side*.17,width,.166,.49,0x22222b)
   }
   box(p,x,roof,z+side*3,width,.15,6.18,0x1b2632)
   for(const a of [-1,1]){
    xy(p,x+a*(width/2-.009),roof/2,z+side*3,6,roof,t.cement,0x2a3245,a*U)
    box(p,x+a*(width/2-.097),h/2,z-side*.07,.19,h+.3,.28,0x161b24)
   }
   box(p,x,h+.08,z-side*.47,width,.18,1.08,0x0e151b)
   box(p,x,.067,side*10.5,width,.134,5,0x393e4d,t.cement)
   box(p,x,.091,curb,width,.18,.19,0x696b79)
   for(let r=0;r<2;r++)box(p,x,.42+r*.46,curb,width,.047,.044,0x435261)
   for(let r=0;r<5;r++)box(p,left+r*width/5,.54,curb,.067,.93,.067,0x34404d)
   if(j%3!==1||j===4)strip(p,left+(j===4?width+2.83:.31),z,(side>0?[4,5,3,2,0,7,4,6]:[2,0,5,1,6,4,7,3])[j%8],t,side)
   if(j%2===1)lamp(p,x,curb,side)
   light(p,x,3,z-side*.51,width,5,k===4?0x4664ea:0xff8a43,.14)
   left+=width
  }
 }
 // A skewed expressway deck and its underside, with open traffic lanes.
 const viaduct=group(p,88,0,0)
 viaduct.rotation.y=-.40;viaduct.rotation.x=-.061
 for(const d of [-1,1]){
  const z=d*6.93
  box(viaduct,0,2.71,z,2.8,5.44,1.62,0xb2aaa4,t.cement)
  box(viaduct,0,5.46,z,6.8,.96,2.53,0xaaa295,t.cement)
  // Drainage stacks and formwork joints are on the pier surfaces.
  for(const a of [-1,1]){
   const edge=z+a*.725
   rod(viaduct,[-1.461,0,edge],[-1.461,5.1,edge],.073,0x85817e,9)
   for(let h=.68;h<5;h+=1.19)box(viaduct,-1.466,h,edge,.169,.042,.18,0x303638)
  }
  for(let h=1.6;h<5;h+=1.16)box(viaduct,-1.406,h,z,.016,.021,1.61,0x383837)
  for(let j=0;j<3;j++)box(viaduct,0,4.62+j*.147,z,3.5+j*1.23,.152,1.87+j*.27,0x717782,t.cement)
  for(let i=0;i<7;i++){
   const b=box(viaduct,-1.43,.54,z+(i-3)*.224,.067,1.21,.177,i%2?0x111112:0xffba2f)
   b.rotation.x=.236
  }
 }
 box(viaduct,0,7,0,8.04,.92,39,0x7b8da1,t.cement)
 for(let j=0;j<6;j++)box(viaduct,-3.58+j*1.41,6.23,0,.49,.91,39,0x28343e,t.cement)
 for(const y of [5.99,6.16,6.35,7.41])
  rod(viaduct,[-4.07,y,-17],[-4.07,y,17],.063,0x677671)
 for(let j=-9;j<=9;j++){
  const z=j*2
  box(viaduct,0,6.05,z,7.94,.22,.26,0x44515b)
  box(viaduct,-4.02,8.1,z,.08,1.61,.088,0x7f898c)
  box(viaduct,-4.103,6.19,z,.13,.55,.085,0x424241)
  if(Math.abs(j)%3===2){
   box(viaduct,-3.67,5.691,z,.22,.061,1.29,0xffdfb6).gain=1.83
   light(viaduct,-3.69,5.62,z,2.91,1.56,0xff9a47,.95)
  }
  if(j%3===0){
   box(viaduct,-4.14,7,z,.1,.124,.24,0xfa2305).gain=3
   light(viaduct,-4.24,7,z,2.12,1.68,0xff270a,.93)
  }
 }
 for(let j=0;j<6;j++)box(viaduct,-4,7.52+.25*j,0,.063,.043,39,0x5e7180)
 xy(viaduct,-4.24,6.7,-1.88,5.82,1.55,t.neon,0xffffff,-U,[0,.734,1,1],16).gain=1.26
 for(const side of [-1,1]){
  const s=group(p,58,0,side*7.7)
  rod(s,[0,0,0],[0,5.47,0],.08,0x455360)
  box(s,0,5.33,-2*side,.1,.12,4.05,0x4f555d)
  box(s,0,5.07,-3.43*side,.29,.55,1.59,0x13191f)
  for(let i=-1;i<=1;i++){
   const z=-3.43*side+.47*i
   rod(s,[-.15,5.06,z],[-.22,5.06,z],.172,i===1?0xff0b01:0x233639,14).gain=1.75
   if(i===1)light(s,-.27,5.06,z,3.19,3.19,0xff0803,.99)
  }
 }
 return p
}
