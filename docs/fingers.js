import {hand,mesh,group,PI,lerp,smooth} from './engine.js?v=6'
const TAU=2*PI
// Profile sampled along the proximal, middle and distal phalanges. Each
// successive ring advances down the curved centreline, so knuckles stay
// closed across the full range of motion, including contact with the seal.
export function finger(parent,index){
 const rows=index?[
  [385,455,34],[352,465,33],[314,472,30],[273,480,27],[253,483,29],
  [239,486,28],[221,488,24],[194,493,23],[177,495,23.8],[155,494,22],
  [141,491,19],[130,491,12],[123,491,.33]
 ]:[
  [374,391,35],[342,405,33],[310,414,27],[273,423,26],[245,428,27],
  [232,431,26],[213,439,24],[184,445,23.5],[158,450,24],[137,453,25],
  [118,456,21],[109,456,15],[102,456,.33]
 ]
 const n=32,distal=index?177:157,mid=index?254:241,ties=[194,200,206]
 const data=[],tri=[],path=[]
 const add=(y,x,r)=>{
  let start=data.length/6
  const f=1-smooth((y-305)/72)
  path.push({x,y,r,start})
  for(let i=0;i<n;i++){
   const a=TAU*i/n,dx=Math.sin(a),l=Math.cos(a)
   const k=start+i,b=start+(i+1)%n
   const shade=(.68+.34*l-.126*dx)*(1+.035*(1-f))
   data.push(0,0,0,(x+dx*r*.78)/1536,Math.max(index?136:116,y)/1024,shade)
   if(start)tri.push(k-n,b-n,k,b-n,b,k)
  }
 }
 for(let j=0;j<rows.length-1;j++){
  const a=rows[j],b=rows[j+1]
  for(let i=0;i<3;i++){
   const t=i/3
   const y=lerp(a[0],b[0],t)
   const knot=ties.reduce((b,c)=>b+1.7*Math.exp(-Math.pow((y-c)/5,2)),0)
   add(y,lerp(a[1],b[1],t),lerp(a[2],b[2],t)+knot)
  }
 }
 add(...rows.at(-1))
 const shape=mesh(parent,data,tri,hand,0xffffff,0),tip=group(parent)
 const vertices=shape.vertices
 // Cords sit on the curved finger surface. Each follows the adjacent
 // skin rings, including splay, instead of rotating with the palm.
 const cords=ties.map(y=>{
  const row=path.findIndex(v=>v.y<y)
  const t=(path[row-1].y-y)/(path[row-1].y-path[row].y)
  const data=[],idx=[]
  for(let j=0;j<10;j++)for(let i=0;i<n;i++){
   const p=j*n+i,q=j*n+(i+1)%n,b=j*TAU/10
   const spec=Math.pow(Math.max(0,Math.cos(b-.55)),9)*.48
   const light=(.66+.31*Math.cos(b)+spec)*(1+.094*Math.sin(2.3*i+b*3))
   data.push(0,0,0,0,0,light)
   const a=(p+n)%(n*10),c=(q+n)%(n*10)
   idx.push(p,q,a,q,c,a)
  }
  const ribbon=mesh(parent,data,idx,0,0x851121)
  return {row,t,vertices:ribbon.vertices}
 })
 const sine=Array.from({length:n},(_,i)=>Math.sin(TAU*i/n))
 const cosine=Array.from({length:n},(_,i)=>Math.cos(TAU*i/n))
 const profile=Array.from({length:10},(_,i)=>[.0013+.00283*Math.cos(i*TAU/10),.00287*Math.sin(i*TAU/10)])
 function bend(flex,splay){
  let x=(rows[0][1]-342)*.001,y=(594-rows[0][0])*.001,z=.012
  let ci=cords.length-1
  for(let j=0;j<path.length;j++){
   const r=path[j],a=flex*(.68*smooth((365-r.y)/53)+.93*smooth((mid+21-r.y)/42)+.58*smooth((distal+14-r.y)/28))
   const angle=splay*smooth((371-r.y)/57)
   const ca=Math.cos(a),sa=Math.sin(a),cs=Math.cos(angle),ss=Math.sin(angle)
   if(j){
    const prev=path[j-1],dx=(r.x-prev.x)*.001,dy=(prev.y-r.y)*.001
    x+=cs*dx-ss*dy*ca;y+=ss*dx+cs*dy*ca;z+=dy*sa
   }
   for(let k=0;k<n;k++){
    const R=r.r*.001,side=R*sine[k],depth=R*.946*cosine[k],v=(r.start+k)*6
    vertices[v]=x+cs*side+ss*sa*depth
    vertices[v+1]=y+ss*side-cs*sa*depth
    vertices[v+2]=z+ca*depth
   }
   while(ci>=0&&cords[ci].row===j){
    const {vertices:thread,t}=cords[ci--]
    for(let k=0;k<n;k++){
     const v=(r.start+k)*6,w=v-n*6
     const px=lerp(vertices[w],vertices[v],t),py=lerp(vertices[w+1],vertices[v+1],t),pz=lerp(vertices[w+2],vertices[v+2],t)
     for(let m=0;m<10;m++){
      const b=(m*n+k)*6,dr=profile[m][0],along=profile[m][1]-.0045*sine[k]+.002*cosine[k]
      const side=dr*sine[k],up=ca*along-sa*dr*cosine[k]
      thread[b]=px+cs*side-ss*up
      thread[b+1]=py+ss*side+cs*up
      thread[b+2]=pz+sa*along+ca*dr*cosine[k]
     }
    }
   }
  }
  tip.position.set(x,y,z)
 }
 return {bend,tip}
}

// Sleeve space runs down the forearm, not vertically in screen space. Every
// turn of the wrap has a rolled edge and a shallow lead into the next turn.
export function forearm(parent,grip=false){
 const root=group(parent),side=grip?1:-1,rate=grip?.394:.334
 const N=48,points=[],tri=[]
 let previous=-1
 function row(distance,r,depth,material,shade,tilt=0,phase=0,v=0){
  // A close wrap, then a short gap of skin before the turned-back lining.
  distance-=Math.min(.284,Math.max(0,distance))*.32
  const taper=.824+.113*smooth((.049-distance)/.06)+.176*smooth((distance-.162)/.081)
  r*=taper;depth*=taper
  const index=points.length/6
  for(let i=0;i<=N;i++){
   const a=TAU*i/N-PI,u=Math.sin(a),z=Math.cos(a)
   const fold=material===1?.0039*Math.sin(7*a+phase)+.0014*Math.sin(15*a-phase):material===2?.006*Math.sin(7*a+phase)+.003*Math.sin(11*a-phase):0
   const across=(r+fold)*u,along=distance+across*tilt
   const x=side*(rate*along+(grip?.009:0))+across,y=-along+side*rate*across
   const front=Math.max(0,z)
   let s,t,f=shade*(.39+.57*front+.14*Math.max(0,-u))
   if(material===0){
    s=(grip?1405:139)+u*87;t=396+distance*510
   }else{
    s=[0,12,486,986][material]+(i/N)*[0,445,457,527][material]
    t=845+166*v
    if(material===3)f*=.65+.36*Math.pow(front,9)+.77*Math.pow(Math.max(0,z*.82-u*.572),35)
    else f+=.17*(1-front)**3
    if(material===2&&distance<.373)f*=1.37
   }
   points.push(x,y,(depth+fold)*z+Math.min(.29,Math.max(0,distance-.32)*.33),s/1536,t/1024,f)
   if(previous>=0&&i){
    const b=index+i,c=previous+i;tri.push(c-1,c,b-1,c,b,b-1)
   }
  }
  previous=index
 }
 // Exposed skin bridges the wrist flexion and continues to the rolled sleeve.
 for(const [d,w,h,l] of [[-.049,.047,.027,.88],[0,.076,.038,.98],[.037,.089,.051,.72],[.12,.096,.057,.51],[.217,.106,.066,.91],[.25,.109,.073,.81],[.294,.117,.08,.91],[.345,.122,.09,.48]])
  row(d,w,h,0,l)
 for(let i=0;i<7;i++){
  previous=-1
  const d=-.006+i*.034,tilt=side*(i<3?.091:i<5?-.047:.035)
  for(const [o,l,f] of [[-.005,-.008,.43],[0,.001,.76],[.005,.003,1.38],[.011,.002,1.1],[.031,.001,.83],[.039,0,.64],[.043,-.006,.39]]){
   row(d+o,.098+i*.003+l,.062+i*.0029+l,1,f,tilt,i*.51,(o+.005)/.048)
  }
 }
 previous=-1
 for(const [d,r,k] of [[0,-.006,.52],[.002,.002,1.43],[.005,.003,.82],[.024,.003,.98],[.026,.003,.64],[.028,.003,1.25],[.030,-.006,.51]])
  row(.107+d,.119+r,.083+r,3,k,side*.035,0,d/.031)
 // Folded indigo haori. Offset the seam so the layers have a visible lip.
 previous=-1
 for(const [d,r,k] of [[.284,.108,.38],[.289,.135,.75],[.298,.151,1.35],[.311,.157,1.14],[.323,.155,.74],[.334,.16,1.04],[.382,.163,.82],[.396,.17,1.18],[.404,.164,.48],[.414,.171,.99],[.449,.175,.93],[.463,.164,.36]]){
  row(d,r,r*.78,2,k*1.28,side*.078,d*8,(d-.284)/.18)
 }
 for(let i=0;i<=32;i++){
  const d=.472+i*.071,r=.167+.065*Math.min(i/9,1)+.004*Math.sin(1.51*i)
  row(d,r,.79*r,2,(1-.4*Math.min(i/9,1))*(1+.07*Math.sin(i*1.97)),side*.078,d*6,.5+.48*Math.cos(i*1.43))
 }
 mesh(root,points,tri,hand)
 return root
}

// Folded digits are swept in the x/y plane across the palm. The cross
// section remains normal to the centreline, including around the thumb.
export function folded(parent,origin,path,tie=false){
 const points=[],tri=[],N=26
 for(let j=0;j<path.length;j++){
  const [x,y,z,r,v]=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(j+1,path.length-1)]
  const t=Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let i=0;i<=N;i++){
   const angle=i*TAU/N,side=Math.sin(angle),face=Math.cos(angle),d=r*side
   const lit=(.58+.42*face-.11*side)*(j===0||j===path.length-1?.77:1)
   const u=136+side*37,w=tie?v:v<194?v:v+44
   points.push((x+d*Math.sin(t)-origin[0])*.001,(origin[1]-y+d*Math.cos(t))*.001,(z+face*r*.91)*.001,u/1536,w/1024,lit)
   if(i&&j){const k=j*(N+1)+i;tri.push(k,k-1,k-N-1,k-1,k-N-2,k-N-1)}
  }
 }
 return mesh(parent,points,tri,hand)
}
