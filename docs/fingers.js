// First person rig. Each mesh has its own painted UVs, measured hand outline,
// finger lengths and wrist pivot. The 4K atlas keeps every source texel.
import {hand,mesh,group,PI,clamp,lerp,smooth,Vector3} from './engine.js?v=7'
import {fingers} from './hand-bones.js?v=7'
const layout=[
 // atlas origin, wrist centre, model scale, atlas quarter turn, tip, sleeve direction
 [16,12,391,961,.000486,0,540,33,-1],
 [960,12,466,963,.000486,0,376,27,1],
 [1880,12,546,1128,.00056,0,240,85,1],
 [2800,12,461,896,.000478,0,524,47,1],
 [16,1820,331,853,.000486,1,680,83,-1],
 [1880,1820,552,854,.000486,1,143,190,1]
]
const response=await fetch('./hand-mesh.bin?v=7')
if(!response.ok)throw Error('Missing first-person geometry')
const source=new Int16Array(await response.arrayBuffer())
let cursor=0
export function readRig(parent,k){
 const [ox,oy,wx,wy,s,rot,tx,ty,side]=layout[k]
 const root=group(parent),N=source[cursor++],F=source[cursor++],lo=source[cursor++],hi=source[cursor++]
 const raw=source.subarray(cursor,cursor+=7*N)
 const tris=source.subarray(cursor,cursor+=3*F)
 const vertices=[],indices=[],moves=[],hem=k===0?1727:1774
 const half=(hi-lo)/2,centre=(lo+hi)/2
 let closest=Infinity,anchor=0
 function point(x,y,z,u,v,l){
   const U=rot?1774-v:u,V=rot?u:v
   vertices.push(x,y,z,(ox+U)/4096,(oy+V)/2732,l)
 }
 // Sculpted front and back skins share a contour at the outer edge.
 for(let back=0;back<=1;back++)for(let i=0;i<N;i++){
   const j=i*7,x=raw[j],y=raw[j+1],z=raw[j+2+back],joint=raw[j+4]
   const v=vertices.length,dist=(x-tx)**2+(y-ty)**2
   if(!back&&dist<closest){anchor=v;closest=dist}
   const weight=raw[j+6]*.001,length=raw[j+5]*.001
   const Z=z*s,scale=s*(1-Z*.53)
   const X=(x-wx)*scale,Y=(wy-y)*scale
   const base=(back?.47:1)-smooth((y-hem+355)/355)*.16
   // Blend the last painted fold into the same elliptical section as
   // the first sleeve ring, including the seam UV and its normal.
   const hemWeight=smooth((y-hem+120)/102)
   const across=clamp((x-centre)/half,-1,1)
   const round=Math.sqrt(1-across*across)*(back?-1:1)
   point(lerp(X,(x-wx)*s,hemWeight),lerp(Y,(wy-y)*s,hemWeight),
     lerp(Z,round*half*s*.63,hemWeight),x+.5,y+.5,lerp(base,.66+.18*round,hemWeight))
   if(k===2&&y<770) moves.push({v,X,Y,Z,b:-1,w:smooth((744-y)/634),a:x*.009+y*.003,base})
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
 // Complete the garment behind its painted hem using a tapered 3D tube.
 // Its far end must stay offscreen even in the overhead flame pose.
 const ring=32
 for(let j=0;j<=28;j++){
   const d=j*.061,cy=(wy-hem+14)*s-d,cx=(centre-wx)*s+side*d*.235
   const r=half*s*(1+.29*smooth(d/.8))
   const offset=vertices.length/6
   for(let n=0;n<=ring;n++){
     const a=n*2*PI/ring,x=Math.sin(a),z=Math.cos(a)
     const stitch=.006*Math.sin(a*8.0+d*2.7)*smooth(d/.19)
     point(cx+x*(r+stitch),cy+side*.18*x*r*smooth(d/.3),z*(r*.63+stitch),
       centre+x*half*(.978-.13*smooth(d/.15)),hem-76+(j%2?-57:57)+x*7,(.66+.18*z)*(1-.45*smooth(d/.71)))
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
   const dx=chain[i+1][0]-x,dy=y-chain[i+1][1],len=Math.hypot(dx,dy)
   return {x:(x-wx)*s,y:(wy-y)*s,ax:dx/len,ay:dy/len,sn:0,cs:1}
 }))
 const tip=new Vector3()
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
   tip.set(out[anchor],out[anchor+1],out[anchor+2])
 }
 return {root,shape,tip,pose}
}
