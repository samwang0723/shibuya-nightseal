// Hospital model study. Coordinates are landmarks in the 16:9 camera reference.
// Each material rectangle is tied to its physical surface, including moving doors.
import {group,mesh,xy,PI,rod,box,light,canvas,tex,smooth,clamp,lerp} from '../engine.js?v=33'
import {floorAfter} from './binding.js?v=34'
import {roofArt,stairsArt,labArt} from './maps.js?v=34'
const W=1672,H=941
function panel(parent,map,x,y,z,w,h,[l,t,r,b],yaw=0,tint=0xffffff){
 return xy(parent,x,y,z,w,h,map,tint,yaw,[l/W,t/H,r/W,b/H],16)
}
function floor(parent,map,x,y,z,w,h,crop,tint){
 const m=panel(parent,map,x,y,z,w,h,crop,0,tint)
 m.rotation.x=-PI/2;m.noReflect=true
 return m
}
// Tessellate in depth for a stable projection under camera translation.
function strip(parent,map,rows,sample,cols=1){
 const v=[],ix=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const [x,y,z,u,t,l=1]=sample(i/cols,j/rows)
  v.push(x,y,z,u/W,t/H,l)
  const k=j*(cols+1)+i
  if(i&&j)ix.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
 }
 const o=mesh(parent,v,ix,map,0xffffff,16)
 o.noReflect=true
 return o
}
export function gate(parent,x,z,outside){
 const frame=group(parent,x,0,z),pivots=[]
 const X=u=>(u-844)*1.47/192,Y=v=>(726-v)*3.06/361
 function front(l,t,r,b,d=0){
  return panel(frame,roofArt,(X(l)+X(r))/2,(Y(t)+Y(b))/2,d,X(r)-X(l),Y(t)-Y(b),[l,t,r,b])
 }
 for(const s of [-1,1]){
  const pivot=group(frame,1.47*s,0,0),a=-s*.734
  pivots.push(pivot)
  box(pivot,a,1.53,-.042,1.466,3.056,.081,0x202c31)
  for(const face of [-1,1]){
   const u=face*s<0?652:844
   panel(pivot,roofArt,a,1.53,face>0?.002:-.084,1.468,3.06,[u,365,u+192,726],face<0?PI:0,
    face<0?0x455059:outside?0xffffff:0x9cc8d5)
   const bar=group(pivot,a,1.288,face>0?.044:-.125)
   bar.rotation.y=face<0?PI:0
   box(bar,0,0,0,1.24,.076,.082,0x36434a)
   panel(bar,roofArt,0,0,.043,1.24,.079,[671,569,826,580])
  }
 }
 for(const s of [-1,1]){
  const a=group(frame,1.481*s,0,0)
  box(a,0,1.54,-.171,.035,3.1,.36,0x1f3035)
 }
 if(outside){
  front(355,277,652,726);front(1036,277,1330,726);front(652,277,1036,365)
  // Replace the synthetic directory with the actual route, keeping the metal border.
  const sign=tex(canvas(450,692,c=>{
   const metal=c.createLinearGradient(0,0,450,50)
   metal.addColorStop(0,'#314546');metal.addColorStop(.82,'#7c9092');metal.addColorStop(1,'#687e80')
   c.fillStyle=metal;c.fillRect(0,0,450,692)
   c.fillStyle='#101d21';c.textAlign='center';c.font='bold 55px sans-serif'
   c.fillText('東京総合病院',225,66,396)
   c.font='bold 24px sans-serif';c.fillText('TOKYO GENERAL HOSPITAL',225,101,396)
   c.fillRect(11,120,428,7);c.textAlign='left'
   for(const [j,[f,name]] of [['RF','屋上ヘリポート'],['11F','病棟'],['10F','病棟'],['9F','手術室'],['8F','中央研究室'],['7F','集中治療室']].entries()){
    c.font='bold 41px sans-serif';c.fillText(f,24,188+j*87)
    c.font='bold 38px sans-serif';c.fillText(name,137,188+j*87,290)
    c.fillRect(11,211+87*j,428,2)
   }
  }))
  xy(frame,X(538.5),Y(523),.011,X(595)-X(482),Y(440)-Y(606),sign,0xffffff,0,undefined,16)
  // Recessed doorway and return walls. The soffit projects towards the camera.
  for(const s of [-1,1]){
   box(frame,2.64*s,1.9,-1.76,2.3,3.8,3.509,0x1b282d)
   panel(frame,roofArt,3.8*s,1.9,-1.757,3.52,3.81,[1038,280,1329,725],s*PI/2,0xa9acaf)
   panel(frame,roofArt,1.484*s,1.53,-1.91,3.6,3.05,[372,340,546,724],-s*PI/2,0x242d31)
   const unit=group(frame,5.08*s,0,-.46)
   box(unit,0,1.156,-.83,2.33,2.307,1.65,0x243136)
   panel(unit,roofArt,0,1.157,.002,2.34,2.314,s<0?[114,422,354,724]:[1337,422,1635,724])
  }
  box(frame,0,4.13,-.846,8.12,.68,5.52,0x223037)
  panel(frame,roofArt,0,4.13,1.925,8.133,.685,[260,118,1417,202])
  strip(frame,roofArt,8,(u,t)=>[lerp(-1,1,u)*lerp(3.8,4.06,t),3.788,t*1.92,
   lerp(lerp(355,260,t),lerp(1330,1417,t),u),lerp(278,202,t)])
  panel(frame,roofArt,0,1.68,-3.502,7.58,3.39,[361,282,1325,724],PI,0x202632)
  box(frame,0,1.91,-3.4,3.18,3.823,.17,0x080f14)
  box(frame,0,3.423,-1.66,3.1,.718,3.30,0x101b21)
  panel(frame,stairsArt,0,1.56,-3.31,3.17,3.13,[548,68,1295,541],0,0x4a3745)
  floor(frame,stairsArt,0,.007,-1.66,3.04,3.34,[548,573,881,705],0x3b292b)
  light(frame,0,3.48,.097,2.05,1.21,0x57ec88,.13)
  light(frame,2.53,2.94,.13,1.41,1.58,0xff1909,.4)
  rod(frame,[3.34,4.42,0],[3.34,5.27,0],.022,0x213339)
  const pavement=strip(frame,roofArt,28,(u,t)=>{
   const k=1-.49*t,x=(u-.5)*12.6
   const px=844+x*128/k
   return [x,.019,5.74*t,px<2?4-px:px>1670?3340-px:px,727+211*t*.51/k,1-.36*t]
  },54)
  // Blend the apron into the existing helicopter pad along the open edges.
  pavement.flags|=8
  pavement.coverage=Float32Array.from({length:pavement.n},(_,k)=>{
   const x=pavement.vertices[6*k],z=pavement.vertices[6*k+2]
   return smooth((6.30-Math.abs(x))/.74)*smooth((5.74-z)/1.09)
  })
 }else{
  for(const s of [-1,1]){
   panel(frame,stairsArt,3.28*s,2,0,3.63,4.01,s<0?[0,5,523,462]:[887,190,1222,478])
   panel(frame,roofArt,1.525*s,1.53,.013,.111,3.06,[637,365,651,726])
  }
  front(650,277,1038,365,.012)
  xy(frame,2.085,1.61,.014,.852,.526,marker(floorAfter(7)),0xffffff,0,undefined,8|16)
  panel(frame,stairsArt,0,4.23,0,10.22,.91,[542,99,1300,201])
  floor(frame,stairsArt,0,.001,3.03,10.3,6.07,[549,570,887,710],0x929494)
 }
 return p=>pivots.forEach((o,i)=>o.rotation.y=(i?-1:1)*p*1.49)
}

export function laboratory(root){
 const back=-10.64,inside=-17.48,top=4.75
 // Single-point perspective solved from both floor stripes and the steel table.
 // Mirror the extreme out-of-frame edges in the blind spot beside the entry.
 const mirror=(px,n)=>n-1-Math.abs(Math.abs(px-1)%(2*n-4)-n+2)
 function project(x,y,z,l=1){
  const f=1110/(12.5-z)
  return [x,y,z,mirror(838+x*f,W),mirror(467+(2.24-y)*f,H),l]
 }
 function run(a,b,c,d,near=10.33,far=back,shade=1){
  strip(root,labArt,66,(u,t)=>project(lerp(a,c,u),lerp(b,d,u),lerp(far,near,t),shade),12)
 }
 function end(x,y,w,h,z){
  const [,,,l,t]=project(x-w/2,y+h/2,z),[,,,r,b]=project(x+w/2,y-h/2,z)
  panel(root,labArt,x,y,z,w,h,[l,t,r,b])
 }
 run(-4.86,0,4.86,0)
 run(-4.86,top,4.86,top)
 for(const s of [-1,1]){
  run(s*4.86,0,s*4.86,top)
  const x=s*3.55
  // Register the counter lip at the actual height of the photographed worktop.
  // The front and the backsplash must share horizontal coordinates along it.
  const counter=s<0?1.51:1.62
  run(x,.005,x,counter,6.97,-7.21)
  run(x,counter,s*4.86,counter,6.97,-7.21)
  panel(root,labArt,s*4.204,counter/2,6.978,1.31,counter,s<0?[32,628,280,846]:[1305,560,1489,687],0,0x85878a)
  // Entrance to the separate cold room. Project the two open glass wings onto
  // their own planes, so the frames move past the lens during collection.
  end(s*3.33,top/2,3.06,top,back)
  run(s*1.80,0,s*1.80,3.36,back,inside)
  strip(root,labArt,16,(u,t)=>project(s*(1.8+.68*t),u*3.36,back+t*2.02))
 }
 end(0,(3.36+top)/2,3.6,top-3.36,back)
 floor(root,labArt,0,0,(back+inside)/2,3.6,back-inside,[755,562,922,575])
 run(-1.8,3.36,1.8,3.36,back,inside)
 panel(root,labArt,0,1.68,inside,3.6,3.36,[757,425,920,508])
 // The table in the plate occupies its own depth, in front of the cyan back wall.

 floor(root,labArt,0,1.136,-14.28,2.43,1.28,[788,510,886,517])
 for(const s of [-1,1]){
  panel(root,labArt,0,1.084,-14.28+.63*s,2.435,.104,[787,514,890,521])
  panel(root,labArt,1.21*s,1.084,-14.28,1.28,.104,[787,514,890,521],s*PI/2)
  for(const d of [-1,1]){
   const x=s*1.106,z=-14.28+d*.53
   panel(root,labArt,x,.52,z,.085,1.04,[787,517,794,558])
   panel(root,labArt,x,.52,z,.078,1.04,[787,517,794,558],PI/2)
  }
 }
 light(root,0,3.15,-13.6,3.45,2.14,0x4cfff4,.11)
}
// Floors change after each pair of flights. The number is typeset separately,
// allowing the same photographed sign face to serve four distinct landings.
const markers=new Map()
function marker(level){
 if(!markers.has(level)){
  const face=canvas(304,156,c=>{
   c.fillStyle='#1c191a';c.font='900 152px sans-serif';c.textAlign='center'
   c.fillText(level+'F',152,137,256)
  })
  markers.set(level,tex(face))
 }
 return markers.get(level)
}
export function flights(root){
 const reds=[],map=stairsArt
 const rail=(g,a,b,r=.017,c=0x414040)=>rod(g,a,b,r,c,10)
 function landing(g,y,z,level){
  const base=group(g,0,y,z)
  // The landing wall wraps to meet the wall on the following half turn.
  panel(base,map,0,1.705,0,4.65,3.41,[543,59,1301,544])
  panel(base,map,1.055,.303,.005,2.535,.613,[704,438,879,539])
  if(level!==11){
   panel(base,map,-.56,1.259,.006,.67,.576,[884,323,978,412],0,0xffe8da)
   xy(base,-.56,1.255,.012,.832,.519,marker(level),0xffffff,0,undefined,8|16)
  }
  box(base,-1.84,.746,.081,.703,1.49,.176,0x481618)
  panel(base,map,-1.84,.746,.175,.709,1.492,[554,338,688,566])
  floor(base,map,-1.157,.001,1.253,2.331,2.516,[552,572,883,711])
  floor(base,map,1.157,.001,1.253,2.331,2.516,[883,572,552,711],0x9eabb1)
  box(base,0,-.108,1.253,4.657,.21,2.516,0x181f24)
 }
 for(let i=0;i<8;i++){
  const fly=group(root,0,-1.7*i,0)
  fly.rotation.y=i*PI
  landing(fly,-1.7,-4.6,floorAfter(i))
  for(let j=0;j<10;j++){
   const y=-.17*(j+1),z=2.1-.42*(j+.5)
   const [l,t,r,b]=[[227,861,1106,927],[286,819,1051,864],[335,789,1018,825],[368,765,986,797]][j%4]
   floor(fly,map,-1.15,y,z,2.317,.421,[l,t+6,r,b])
   panel(fly,map,-1.15,y+.085,z+.21,2.317,.171,[l,b-11,r,b],0,0x918588)
   floor(fly,map,-1.15,y-.17,z,2.317,.421,[l,t+7,r,b-8],0x404954)
   panel(fly,map,.005,y-.066,z,.422,.473,[606,451,668,518],PI/2,0x473e43)
   for(let k=0;k<2;k++){
    const dz=z+k*.21-.105
    rail(fly,[-.081,y,dz],[-.081,.94-(2.1-dz)*1.7/4.2,dz],.013,0x6f7374)
   }
  }
  // Map the long unbroken return onto the inclined wall. The upper crop
  // follows the fire pipes. Keep the handrail in 3D to avoid duplicate rails.
  strip(fly,map,32,(u,t)=>{
   const z=lerp(4.615,-4.615,t),s=clamp((2.1-z)/4.2)
   return [-2.3,u*3.41-s*1.7,z,lerp(2,537,t),lerp(464,2,u)]
  })
  for(const x of [-2.19,-.081]){
   rail(fly,[x,.941,2.1],[x,-.759,-2.1],.032,0x6b5956)
   rail(fly,[x,.968,2.1],[x,-.732,-2.1],.005,0xf18f77)
   if(x<-1){
    rail(fly,[x,.94,2.1],[x,.94,3.65],.031)
    rail(fly,[x,-.759,-2.1],[x,-.759,-3.69],.031)
    for(let j=0;j<5;j++){
     const y=.851-j*.395,z=1.89-j*.977
     rail(fly,[x,y,z],[-2.312,y-.08,z],.018)
    }
   }
  }
  rail(fly,[-.081,.113,2.1],[-.081,-1.587,-2.1])
  rail(fly,[-.081,.94,2.1],[-.081,.94,2.24],.031)
  rail(fly,[-.081,.94,2.24],[.081,.94,2.24],.031)
  rail(fly,[-.081,0,2.24],[-.081,.94,2.24],.031)
  const red=light(fly,-2.176,1.104,-3.072,2.04,2.16,0xff260e,.47)
  red.flags|=64;reds.push(red)
  floor(fly,map,-1.15,3.12,3.35,2.319,2.506,[390,7,1141,66])
 }
 const head=group(root);head.rotation.y=PI
 landing(head,0,-4.6,11)
 floor(root,map,0,3.22,0,4.65,9.25,[379,2,1141,68])
 // Close the unpaired edges of the top and bottom storeys.
 for(const [x,y] of [[2.312,1.61],[-2.312,-12.02]]){
  panel(root,map,x,y,0,9.25,4.22,[1668,183,1367,412],-Math.sign(x)*PI/2)
 }
 floor(root,map,0,-13.61,0,4.64,4.2,[543,577,884,710])
 return reds
}
