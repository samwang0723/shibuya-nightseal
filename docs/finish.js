// Optional smooth normals for the close-up cast and coachwork. Legacy meshes
// retain their baked vertex values, as does the CPU rasterizer.
import {mesh} from './engine.js?v=26'
export const SKIN=256,CLOTH=512,PAINT=1024,GLASS=2048,METAL=4096
export function polish(o,finish=CLOTH){
 const p=o.vertices,q=o.indices,v=o.normals||new Float32Array(p.length/2)
 v.fill(0)
 for(let k=0;k<q.length;k+=3){
  const a=q[k]*6,b=q[k+1]*6,c=q[k+2]*6
  const u=p[b]-p[a],w=p[b+1]-p[a+1],t=p[b+2]-p[a+2]
  const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
  const X=w*z-t*y,Y=t*x-u*z,Z=u*y-w*x
  for(let i=k;i<k+3;i++){
   const j=3*q[i];v[j]+=X;v[j+1]+=Y;v[j+2]+=Z
  }
 }
 for(let i=0;i<v.length;i+=3){
  const f=1/(Math.hypot(v[i],v[i+1],v[i+2])||1)
  v[i]*=f;v[i+1]*=f;v[i+2]*=f
 }
 o.normals=v;o.flags|=finish
 return o
}
// Parametric surfaces can have different tessellation densities by direction.
export function grid(parent,n,m,sample,c,finish=PAINT,tex=0){
 const v=[],ix=[]
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  const [x,y,z,l=1,u=0,w=0]=sample(j/n,i/m),k=v.length/6
  v.push(x,y,z,u,w,l)
  if(i&&j)ix.push(k-2-n,k-1-n,k,k-2-n,k,k-1)
 }
 const o=mesh(parent,v,ix,tex,c)
 return finish?polish(o,finish):o
}
