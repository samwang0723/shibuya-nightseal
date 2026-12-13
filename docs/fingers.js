import {hand,mesh,group,PI,lerp,smooth} from './engine.js?v=5'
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
 const n=32,distal=index?177:157,mid=index?254:241,ties=index?[224,309]:[196]
 const data=[],tri=[],path=[]
 const add=(y,x,r)=>{
  let start=data.length/6
  const f=1-smooth((y-305)/72)
  path.push({x,y,r,start})
  for(let i=0;i<n;i++){
   const a=TAU*i/n,dx=Math.sin(a),l=Math.cos(a)
   const k=start+i,b=start+(i+1)%n
   const shade=(.79+.18*l+.052*dx)*(1-.13*(1-f))
   data.push(0,0,0,(x+dx*r*.78)/1536,Math.max(index?139:119,y)/1024,shade)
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
  const ribbon=mesh(parent,data,idx,0,0x961521)
  return {row,t,vertices:ribbon.vertices}
 })
 const sine=Array.from({length:n},(_,i)=>Math.sin(TAU*i/n))
 const cosine=Array.from({length:n},(_,i)=>Math.cos(TAU*i/n))
 const profile=Array.from({length:10},(_,i)=>[.002+.0031*Math.cos(i*TAU/10),.0031*Math.sin(i*TAU/10)])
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
   if(ci>=0&&cords[ci].row===j){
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

function band(p,x,y,r,depth,thickness,mat,tilt){
 const data=[],tri=[],n=36
 for(let j=0;j<=8;j++){
  const b=j*TAU/8
  for(let i=0;i<n;i++){
   const a=i*TAU/n,k=i+j*n,l=(i+1)%n+j*n
   const u=(r+thickness*Math.cos(b))*Math.cos(a)
   data.push(x+u,y+Math.sin(b)*thickness+u*tilt,(depth+thickness*Math.cos(b))*Math.sin(a),0,0,.62+.22*Math.cos(b)+.21*Math.sin(b)+.1*Math.sin(a))
   if(j)tri.push(k-n,l-n,k,l-n,l,k)
  }
 }
 mesh(p,data,tri,0,mat)
}
export function bracelet(parent,right=false){
 const root=group(parent)
 const x=right?.043:-.032,y=right?-.052:-.027,tilt=right?.31:-.33
 band(root,x,y,.118,.054,.0065,0x822318,tilt)
 band(root,x,y+.016,.117,.053,.003,0xe4ad58,tilt)
 band(root,x,y-.038,.118,.054,.004,0xad241c,tilt)
 // Faceted sandalwood beads with small bronze spacers.
 const v=[],ix=[],n=10
 for(let i=0;i<18;i++){
  const a=TAU*i/18,u=.114*Math.cos(a),z=.056*Math.sin(a)
  const base=v.length/6
  for(let j=0;j<=7;j++)for(let k=0;k<n;k++){
   const b=j*PI/7,c=k*TAU/n,s=Math.sin(b),r=.0159
   const l=Math.max(0,Math.sin(c)*s*.65+Math.cos(b)*.67+Math.cos(c)*s*.35)
   const light=.26+.63*l+2.13*Math.pow(l,21)
   v.push(x+u+r*s*Math.cos(c),y-.017+tilt*u+r*Math.cos(b),z+r*s*Math.sin(c),0,0,light)
   const p=base+j*n+k,q=base+j*n+(k+1)%n
   if(j)ix.push(p-n,q-n,p,p,q-n,q)
  }
 }
 mesh(root,v,ix,0,0x773f29)
 return root
}
