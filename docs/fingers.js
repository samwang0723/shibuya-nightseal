// First person rig. Each mesh has its own painted UVs, measured hand outline,
// finger lengths and wrist pivot. The 4K atlas keeps every source texel.
import {hand,mesh,group,PI,clamp,lerp,smooth,Vector3} from './engine.js?v=23'
import {fingers} from './hand-bones.js?v=23'
const layout=[
 // atlas origin, wrist centre, model scale, atlas quarter turn, tip, sleeve direction
 [16,12,391,961,.000486,0,540,33,-1],
 [960,12,466,963,.000486,0,376,27,1],
 [1880,12,546,1128,.00056,0,240,85,1],
 [2800,12,461,896,.000478,0,524,47,1],
 [16,1820,331,853,.000486,1,680,83,-1],
 [1880,1820,552,854,.000486,1,143,190,1]
]
const response=await fetch('./hand-mesh.bin?v=18')
if(!response.ok)throw Error('Missing first-person geometry')
const source=new Int16Array(await response.arrayBuffer())
const starts=[]
for(let k=0,offset=0;k<6;k++){
 starts.push(offset)
 offset+=4+7*source[offset]+3*source[offset+1]
}
export function readRig(parent,k,data=source){
 let cursor=data===source?starts[k]:0
 const grip=data!==source,blade=k<2
 const height=y=>y+(blade?Math.max(0,485-y)*(k===0?.13:.15):0)
 const [ox,oy,wx,wy,s,rot,tx,ty,side]=layout[k]
 const root=group(parent),N=data[cursor++],F=data[cursor++],lo=data[cursor++],hi=data[cursor++]
 const raw=data.subarray(cursor,cursor+=7*N)
 const tris=data.subarray(cursor,cursor+=3*F)
 const vertices=[],indices=[],moves=[],hem=k===0?1727:1774
 const half=(hi-lo)/2,centre=(lo+hi)/2
 let closest=Infinity,anchor=0
 // Pick the nearest vertices in source UV space, before bone deformation.
 const pins=(k===0?[[472,63],[540,16]]:k===2?[[166,513]]:[]).map(([x,y])=>({x,y,d:Infinity,v:0}))
 function point(x,y,z,u,v,l){
   const U=rot?1774-v:u,V=rot?u:v
   vertices.push(x,y,z,(ox+U)/4096,(oy+V)/2732,l)
 }
 // Sculpted front and back skins share a contour at the outer edge.
 for(let back=0;back<=1;back++)for(let i=0;i<N;i++){
   const j=i*7,x=raw[j],y=raw[j+1],z=raw[j+2+back],joint=raw[j+4]
   const v=vertices.length,dist=(x-tx)**2+(y-ty)**2
   if(!back&&dist<closest){anchor=v;closest=dist}
   if(!back)for(const pin of pins){
     const d=(x-pin.x)**2+(y-pin.y)**2
     if(d<pin.d){pin.d=d;pin.v=v}
   }
   const weight=raw[j+6]*.001,length=raw[j+5]*.001
   const Z=z*s,scale=s*(1-Z*.53)
   const X=(x-wx)*scale,Y=(wy-height(y))*scale
   const base=(back?.47:1)-smooth((y-hem+355)/355)*.16
   // Blend the last painted fold into the same elliptical section as
   // the first sleeve ring, including the seam UV and its normal.
   const hemWeight=smooth((y-hem+120)/102)
   const across=clamp((x-centre)/half,-1,1)
   const round=Math.sqrt(1-across*across)*(back?-1:1)
   point(lerp(X,(x-wx)*s,hemWeight),lerp(Y,(wy-y)*s,hemWeight),
     lerp(Z,round*half*s*.63,hemWeight),x+.5,y+.5,lerp(base,.66+.18*round,hemWeight))
   if(!grip&&k===2&&y<770) moves.push({v,X,Y,Z,b:-1,w:smooth((744-y)/634),a:x*.009+y*.003,base})
   else if(weight>0&&joint>=0){
     const m=Math.min(2,Math.floor(length))
     moves.push({v,X,Y,Z,b:joint,w:weight,a:length,m,base})
   }
 }
 const boundary=new Map()
 function edge(a,b){
   const rev=b*N+a
   if(!boundary.delete(rev))boundary.set(a*N+b,[a,b])
 }
 for(let j=0;j<tris.length;j+=3){
   const a=tris[j],b=tris[j+1],c=tris[j+2]
   indices.push(a,c,b,N+a,N+b,N+c)
   edge(a,b);edge(b,c);edge(c,a)
 }
 for(const [a,b] of boundary.values())indices.push(a,b,a+N,a+N,b,b+N)
 // Fit a bent continuation from the existing forearm to the
 // elbow. Keep the painted cuff and the bevel of the seam unchanged.
 const ring=32,hemX=(centre-wx)*s,hemY=(wy-hem+14)*s
 const rows=[]
 for(let j=0;j<=30;j++){
   const d=j*.032,offset=vertices.length/6,f=smooth(d/.24)
   const r=half*s*(1-.17*f+.065*smooth((d-.32)/.34))
   const row=[]
   rows.push(row)
   for(let n=0;n<=ring;n++){
     const a=n*2*PI/ring,x=Math.sin(a),z=Math.cos(a)
     const crease=Math.sin(39*d+x*2.7+z)*.048+Math.cos(a*6+d*5)*.026
     const fold=1+crease*f
     row.push([vertices.length,x*r*fold,z*r*(.63+.16*f)*fold])
     const v=hem-15-(1-Math.cos(18*d))*66
     point(hemX+x*r,hemY-d,z*r*.63,centre+x*half*(.968-.27*smooth(d/.09)),v,
       (.66+.18*z+crease*f*2.7)*(1-.45*smooth(d/.49)))
     if(j&&n){
       const p=offset+n,b=p-ring-1
       indices.push(b-1,b,p,p,b-1,p-1)
     }
   }
 }
 const shape=mesh(root,vertices,indices,hand,0xffffff,1),out=shape.vertices
 // Forward kinematics in each digit's own hinge frame. Transform the three
 // segments in order so a bend at the base carries the distal joints with it.
 const bones=fingers[k].map(chain=>chain.slice(0,3).map(([x,y],i)=>{
   const dx=chain[i+1][0]-x,dy=height(y)-height(chain[i+1][1]),len=Math.hypot(dx,dy)
   return {x:(x-wx)*s,y:(wy-height(y))*s,ax:dx/len,ay:dy/len,sn:0,cs:1}
 }))
 const contact=new Vector3(),tip=new Vector3(),target=new Vector3()
 function sleeve(){
   // Aim the trailing sleeve at the corresponding shoulder, in view space.
   // Carry the cross section around the elbow instead of sliding the UVs.
   target.set(k===3?.61:side*.47,-.78,-.6)
   root.worldToLocal(target)
   const turn=clamp(Math.atan2(target.x-hemX,hemY-target.y),-1.41,1.41)
   const depth=clamp((target.z*.55),-.24,.48)
   let x=hemX,y=hemY
   for(let j=0;j<rows.length;j++){
     // Match the foreshortened release painting. Start tangential to
     // the cuff, add volume down the outside of the elbow, then widen
     // toward the camera. Leave the painted hand and wrist untouched.
     const release=k===3
     const width=release?1+.84*smooth(j/7)+.46*smooth((j-6)/8):1
     const a=lerp(release?0:side*.16,turn,smooth(j/(release?13:10))),sn=Math.sin(a),cs=Math.cos(a)
     if(j){x+=sn*.032;y-=cs*.032}
     for(const [v,u,z] of rows[j]){
       out[v]=x+cs*u*width;out[v+1]=y+sn*u*width;out[v+2]=z*Math.sqrt(width)+depth*smooth(j/30)
     }
   }
 }
 function pose(flex,t,throwing){
   for(let j=0;j<bones.length;j++)for(let i=0;i<3;i++){
     const angle=-flex*(k>=4?.61:k===3?.68:1)*[.6,.84,.48][i]*(1+Math.sin(j*12+t*2)*.053)
     const b=bones[j][i];b.sn=Math.sin(angle);b.cs=Math.cos(angle)
   }
   for(const r of moves){
     const {v,X,Y,Z,b,w,a}=r
     if(b<0){
       out[v]=X+w*.011*Math.sin(3*t+.52)
       out[v+2]=Z+w*(.016+.028*throwing)*Math.sin(3.1*t+a)
       out[v+5]=r.base*(1+throwing*.74*w)
       continue
     }
     let x=X,y=Y,z=Z
     for(let j=r.m;j>=0;j--){
       const {x:cx,y:cy,ax,ay,sn,cs}=bones[b][j]
       const d=(x-cx)*ax+(y-cy)*ay
       const f=(cs-1)*d-sn*z
       z=sn*d+cs*z;x+=f*ax;y+=f*ay
     }
     out[v]=lerp(X,x,w);out[v+1]=lerp(Y,y,w);out[v+2]=lerp(Z,z,w)
     out[v+5]=r.base*(1-.17*flex*w*clamp(a/2.2))
   }
   if(pins.length){
     contact.set(0,0,0)
     for(const {v} of pins){contact.x+=out[v];contact.y+=out[v+1];contact.z+=out[v+2]}
     contact.multiplyScalar(1/pins.length)
   }
   tip.set(out[anchor],out[anchor+1],out[anchor+2])
 }
 return {root,shape,tip,contact,pose,sleeve}
}
