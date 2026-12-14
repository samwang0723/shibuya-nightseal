// Six photographic plates. Rectify each facade on its own plane, leaving
// doors, projecting signs, returns and railings at separate depths.
import {art,tex,group,flat,xy,box,rod,light,PI,store,mesh} from './engine.js?v=23'
import {road} from './city.js?v=23'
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
export function district(parent,tree){
 const p=group(parent,0,0,-9)
 const t=Object.fromEntries(['roppongi','neon','bars','marche','karaoke','hakata','cement'].map(k=>[k,tex(art[k])]))
 // The tower and its neighbours share one photographic horizon.
 const horizon=mesh(p,[
  0,45.7,-28.79,0,0,1, 0,45.7,62.21,1,0,1,
  0,6.25,-28.79,0,.88,1, 0,6.25,62.21,1,.88,1,
  0,-.23,-28.79,0,1,1, 0,-.23,62.21,1,1,1
 ],[0,1,3,0,3,2,2,3,5,2,5,4],t.roppongi,0xfffaff,24|4194304)
 horizon.position.x=159;horizon.gain=.84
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
  if(i!==3)flat(p,x,.008,0,9.55,.087,t.cement,0xbe9237,33554432)
  for(const z of [-7.57,7.57])flat(p,x,.009,z,9.55,.08,t.cement,0x8e928c,33554432)
 }
 for(const x of [56.18,96]){
  for(let j=0;j<16;j++)flat(p,x,.016,j-7.5,3.81,.495,t.cement,0xc7b8a9,33554432)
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
    xy(p,x,y+4.2,z,width+.02,8.42,store,0x857c7a,rot,[band+.006,.006,band+.192,.445])
    box(p,x,y,z-side*.17,width,.166,.49,0x22222b)
   }
   box(p,x,roof,z+side*3,width,.15,6.18,0x1b2632)
   for(const a of [-1,1]){
    xy(p,x+a*(width/2-.009),roof/2,z+side*3,6,roof,t.cement,0x2a3245,a*U)
    box(p,x+a*(width/2-.097),h/2,z-side*.07,.19,h+.3,.28,0x161b24)
   }
   box(p,x,h+.08,z-side*.47,width,.18,1.08,0x0e151b)
   box(p,x,.067,side*10.5,width,.134,5,0x645c54,t.cement)
   box(p,x,.091,curb,width,.18,.19,0x62666b,t.cement)
   if(x>72||side>0&&x>64)for(let r=0;r<2;r++)box(p,x,.42+r*.46,curb,width,.047,.044,0x435261)
   if(x>72||side>0&&x>64)for(let r=0;r<5;r++)box(p,left+r*width/5,.54,curb,.067,.93,.067,0x34404d)
   if(x>83&&j%3!==1)strip(p,left+(j===4?width+2.83:.31),z,(side>0?[4,5,3,2,0,7,4,6]:[2,1,5,1,6,4,7,3])[j%8],t,side)
   if(j%2===1&&x>81)lamp(p,x,curb,side)
   light(p,x,3,z-side*.51,width,5,k===4?0x4664ea:0xff8a43,.14)
   left+=width
  }
 }
 crossing(p,t,tree)
 return p
}
// The reviewed view sits just before the crossing, looking along +X.
// Keep the sightline under the far girder clear all the way to the tower.
function crossing(p,t,tree){
 const steel=0x373731,stone=0x968474
 const deck=group(p,56.48,0,0)
 deck.rotation.y=.53
 for(const z of [-13.2,15.3]){
  box(deck,0,2.65,z,2.58,5.3,1.42,stone,t.cement)
  box(deck,0,5.21,z,5,.73,2.09,0x8a8176,t.cement)
 }
 box(deck,0,6.19,0,6.8,.51,42,stone,t.cement)
 box(deck,-3.36,6.73,0,.24,1.28,42,0xb3a394,t.cement)
 for(let j=0;j<5;j++){
  const x=3.32-j*1.68
  box(deck,x,5.663,0,.21,.72,42,0x937f64,t.cement)
  for(const y of [5.31,5.98])box(deck,x,y,0,.42,.062,42,steel)
 }
 for(const y of [5.38,5.49,5.82,7.49,7.81])
  rod(deck,[-3.59,y,-20],[-3.59,y,20],.04,0x575651)
 for(let j=-9;j<=9;j++){
  const z=j*2+1.06
  box(deck,0,5.73,z,6.64,.39,.134,steel)
  box(deck,-3.49,6.66,z,.055,1.41,.07,0x5f5144)
  box(deck,-3.49,7.57,z,.053,.76,.05,0x594d3c)
  for(const x of [1.64,3.32]){
   box(deck,x-.13,5.66,z,.069,.69,.17,0x443c35)
   for(let k=0;k<5;k++)box(deck,x-.18,5.41+k*.13,z,.056,.054,.059,0x221e19)
  }
  if(j%4===0){
   rod(deck,[2.88,5.97,z],[2.88,5.28,z],.037,0x544934)
   box(deck,2.88,5.27,z,.555,.094,.44,0x553825)
   box(deck,2.88,5.207,z,.5,.045,.361,0xffc664).gain=2.3
   light(deck,2.84,5.15,z,3.68,2.43,0xff800d,1.22)
  }
 }
 // Steel utility conduits and pipe hangers run down the whole span.
 for(const x of [1.68,3.36]){
  for(const y of [5.22,5.115])rod(deck,[x-.27,y,-17],[x-.27,y,17],.041,0x65594a,10)
  for(let j=-8;j<=8;j++){
   const z=j*1.82
   box(deck,x-.27,5.21,z,.118,.366,.045,0x272323)
   box(deck,x-.28,5.08,z,.21,.052,.051,0x534131)
  }
 }
 for(const beam of deck.children)if(beam.tex===t.cement)beam.flags|=67108864
 // Four facets around the corner of the izakaya and the konbini. The
 // first chapter shop atlas stays in its original UV orientation.
 for(const side of [-1,1]){
  const left=side<0,x=left?60.3:63.85,z=side*8.72,rot=left?0:PI
  const uv=left?[.202,.696,.398,.996]:[.414,.639,.587,.998]
  const hue=left?0xffb07a:0x85e4ed
  box(p,x+4.45,6.95,z+side*2.47,8.88,13.9,4.9,0x342f2d,t.cement)
  for(const [a,b,w,r] of [[x+4.45,z,8.91,rot],[x-.014,z+side*2.46,4.95,-U]]){
   const face=group(p,a,0,b);face.rotation.y=r
   xy(face,0,2.028,.038,w,3.78,store,hue,0,uv,16).gain=left?.81:1.21
   xy(face,0,8.921,.038,w,10.04,store,0x746965,0,left?[.186,.009,.402,.451]:[.403,.01,.601,.484])
   box(face,0,3.82,.19,w+.16,.148,.57,0x221f1f)
   for(let j=-1;j<=1;j+=2)box(face,j*(w/2-.048),1.97,.071,.102,3.7,.174,0x242025)
   if(left){
    for(let k=-1;k<=1;k++){
     box(face,k*w*.3,3.671,.39,.126,.063,.099,0xffc67a).gain=1.6
     light(face,k*w*.3,3.603,.421,1.37,1.08,0xff8027,.72)
    }
   }else{
    for(const [h,d,c] of [[3.65,.56,0xd7f5fa],[3.72,.28,0x0fad89],[3.465,.082,0x3964aa]])
     box(face,0,h,h===3.65?.26:.27,w,d,.244,c).gain=1.34
    for(let k=-2;k<=2;k++)box(face,k*w*.19,1.81,.103,.066,3.22,.085,0x56666c)
   }
  }
  if(!left)continue
  for(const x0 of [x+.15,x+4.15,x+7.95]){
   box(p,x0,1.9,z+.127,.132,3.63,.18,0x291a13)
   for(const h of [.32,3.51])box(p,x0,h,z+.128,.146,.13,.207,0x151114)
  }
  for(const h of [3.58,3.69,3.82])box(p,x+4.4,h,z+.44,8.92,.077,.78,0x241b15)
  for(const m of [0,1,2])for(const h of [0,1]){
   box(p,x+6.64+m*.43,.27+h*.374,z+.37,.419,.34,.37,0x712215,t.cement)
   box(p,x+6.64+m*.43,.34+h*.374,z+.57,.21,.057,.02,0x170f0b)
  }
  const paper=group(p,x+1.72,2.58,z+1.09)
  rod(paper,[0,-.417,0],[0,.417,0],.279,0xc58a50,16)
  for(const a of [-1,1])rod(paper,[0,a*.437,0],[0,a*.465,0],.243,0x301b10,14)
  xy(paper,-.265,0,.167,.595,.86,t.neon,0xffe6c6,-1.02,[.798,.735,.999,.997],16).gain=1.08
  light(paper,-.26,0,.036,2.7,2.38,0xff7718,.25)
  for(const a of [0,.14])rod(p,[x+.31+a,.1,z+.31],[x+.31+a,5.41,z+.31],a?.034:.071,0x776157,12)
  for(let j=0;j<8;j++)box(p,x+.31,.41+.62*j,z+.31,.221,.038,.184,0x49372a)
 }
 const karaoke=group(p,78,5.82,-8.96)
 box(karaoke,0,0,0,.21,3.52,.83,0x1d151f)
 xy(karaoke,-.113,0,0,.79,3.47,t.neon,0xddf5ff,-U,[.126,.004,.249,.728],16).gain=1.4
 light(karaoke,-.23,0,0,3.4,6.76,0xff0073,.66)
 const panel=group(p,64.05,4.45,7.77)
 box(panel,0,0,0,.265,2.37,.81,0x232a32)
 xy(panel,-.138,0,0,.74,2.28,t.neon,0xacc7d0,-U,[0,.733,.124,.999],16).gain=1.21
 light(panel,-.21,0,0,2.35,4.45,0x60e8ff,.18)
 const stop=group(p,70.5,.14,6.95)
 for(const x of [-2,0,2])rod(stop,[x,0,.54],[x,2.69,.54],.042,0x677471)
 box(stop,0,2.694,0,4.48,.094,1.58,0x344549)
 box(stop,0,2.638,-.59,4.26,.037,.12,0xaffff6).gain=1.4
 box(stop,-2,1.82,.54,.153,1.02,.624,0x0c1c24)
 xy(stop,-2.081,1.82,.54,.591,.97,t.neon,0x97cccd,-U,[.126,.735,.31,.997])
 let seed=956
 for(const [x,z,k] of [[69.18,7.81,.59],[75.9,7.83,.45],[72.56,-7.91,.39],[87,7.84,.67]]){
  const bed=group(p,x,.112,z)
  bed.scale.setScalar(k)
  const sway=tree(bed,0,0,()=>((seed=Math.imul(seed,48271)>>>0)/4294967296))
  sway(0,0,0)
 }
 for(const [x,h,z,q] of [[67.3,5.39,-7.55,.674],[76.26,4.58,-5.78,.432]]){
  rod(p,[x,0,z],[x,h+.4,z],.057,0x565a56)
  const v=[x-.08,h,z,q,.866,1],ix=[]
  for(let j=0;j<=32;j++){
   const a=j*PI/16,u=Math.cos(a),k=Math.sin(a)
   v.push(x-.08,h+.485*k,z+.485*u,q+.112*u,.866-.112*k,1)
   if(j)ix.push(0,j,j+1)
  }
  mesh(p,v,ix,t.neon,0xbab4aa)
 }
 const signal=group(p,77.5,0,-10.88)
 rod(signal,[0,0,0],[0,5.03,0],.071,0x39414a)
 rod(signal,[0,4.92,0],[0,5.28,2.56],.066,0x434441)
 rod(signal,[0,5.28,2.56],[0,5.28,8.1],.063,0x3a3c3f)
 box(signal,0,4.93,7.32,.305,.589,1.83,0x121619)
 for(let j=-1;j<=1;j++)rod(signal,[-.16,4.93,7.32+.539*j],[-.279,4.93,7.32+.539*j],.192,j===1?0xff0a03:0x222322,16).gain=2
 light(signal,-.32,4.93,7.859,3.83,3.83,0xff0503,1.52)
}
