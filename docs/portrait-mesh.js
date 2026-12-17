// Bind-space subdivision. Keep the on-disk scans compact and retain the
// original indices (finger tables and attachment points refer to them).
// Edges are keyed twice: once for the physical surface, once per UV chart.
const {min,max,abs}=Math
const edge=(i,j)=>min(i,j)*0x100000+max(i,j)

function midpointWeights(src,dst,a,b,k){
 // The interior of a face is usually rigid. Only merge influences in
 // the band running into the neck, retaining the four strongest bones.
 if(src[a]===src[b]&&src[a+4]===255&&src[b+4]===255){
  dst[k]=src[a];dst[k+4]=255
  return
 }
 const weights=new Map()
 for(const p of [a,b])for(let j=0;j<4;j++){
  const id=src[p+j],w=src[p+4+j]
  if(w)weights.set(id,(weights.get(id)||0)+w)
 }
 const blend=Array.from(weights).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const sum=blend.reduce((n,item)=>n+item[1],0)
 let remaining=255
 for(let j=0;j<blend.length;j++){
  dst[k+j]=blend[j][0]
  remaining-=dst[k+4+j]=Math.round(blend[j][1]*255/sum)
 }
 dst[k+4]+=remaining
}

export function refinePortrait(data,role,stride,unit,[mouth,, ,eyes,span,front,cx]){
 const {rest,skin,parts,count}=data
 const scale=unit/1000,mid=new Map(),endpoints=[]
 const normals=new Float32Array(count*3)
 const satsuki=role==='satsuki',abbot=role==='abbot'
 // The densest source scans already sample eyelids at sub-mm intervals.
 // Preserve these short edges and spend the remaining work on cheeks,
 // the nose and the silhouette. Satsuki has a clean, uniform new patch.
 const limit=role==='yuta'?.99:abbot?1.42:role==='oda'?1.24:satsuki?0:role==='hero'?.8:1.1
 function select(a,b){
  const i=a*stride,j=b*stride
  const x=abs((rest[i]+rest[j])/(2*scale)-cx)
  const y=(rest[i+1]+rest[j+1])/(2*scale)
  const z=(rest[i+2]+rest[j+2])/(2*scale)
  if(x>58||y<mouth-33||y>eyes+26||z<front-1)return
  const dx=rest[i]-rest[j],dy=rest[i+1]-rest[j+1],dz=rest[i+2]-rest[j+2]
  const feature=abs(x-span)<18&&abs(y-eyes)<12||x<24&&abs(y-mouth)<11
  const len=limit*scale*(feature?.91:1)
  if(dx*dx+dy*dy+dz*dz<=len*len)return
  const key=edge(a,b)
  if(mid.has(key))return
  mid.set(key,count+mid.size);endpoints.push(a,b)
 }
 for(const {type,map,faces} of parts){
  if(satsuki&&type!==1)continue
  for(let k=0;k<faces.length;k+=3){
   const a=map[faces[k]*3],b=map[faces[k+1]*3],c=map[faces[k+2]*3]
   const i=a*stride,j=b*stride,h=c*stride
   if(rest[i+1]<(mouth-50)*scale||rest[i+1]>(eyes+46)*scale||rest[i+2]<(front-18)*scale)continue
   const u=rest[j]-rest[i],v=rest[j+1]-rest[i+1],w=rest[j+2]-rest[i+2]
   const x=rest[h]-rest[i],y=rest[h+1]-rest[i+1],z=rest[h+2]-rest[i+2]
   const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x
   for(let l=k;l<k+3;l++){
    const t=3*map[faces[l]*3]
    normals[t]+=nx;normals[t+1]+=ny;normals[t+2]+=nz
   }
   select(a,b);select(b,c);select(c,a)
  }
 }
 if(!mid.size)return
 data.count=count+mid.size
 if(data.count>=0x100000)throw Error('Oversized portrait')
 const pos=data.rest=new Float32Array(data.count*stride)
 pos.set(rest)
 if(skin){data.skin=new Uint8Array(8*data.count);data.skin.set(skin)}
 for(let i=0;i<normals.length;i+=3){
  const x=normals[i],y=normals[i+1],z=normals[i+2]
  const s=1/(Math.sqrt(x*x+y*y+z*z)||1)
  normals[i]*=s;normals[i+1]*=s;normals[i+2]*=s
 }
 for(let i=0;i<mid.size;i++){
  const a=endpoints[i*2],b=endpoints[i*2+1],id=count+i
  const u=a*stride,v=b*stride,k=id*stride
  for(let d=0;d<stride;d++)pos[k+d]=(rest[u+d]+rest[v+d])*.5
  if(skin)midpointWeights(skin,data.skin,8*a,8*b,8*id)
  if(abbot)pos[k+3]=max(rest[u+3],rest[v+3])
  // Symmetric tangent-plane correction, limited to 0.12 mm. Do not
  // round hard creases, the metal frame or the abbot's painted smile.
  if(abbot)continue
  let bend=0,dot=0
  for(let d=0;d<3;d++){
   const n=normals[3*a+d],m=normals[3*b+d]
   bend+=(rest[v+d]-rest[u+d])*(m-n)
   dot+=n*m
  }
  if(dot<.8)continue
  const h=min(.06*scale,max(-.06*scale,bend*.052))
  for(let d=0;d<3;d++)pos[k+d]+=h*(normals[3*a+d]+normals[3*b+d])
 }
 for(const part of parts){
  const {faces,map,n}=part,cache=new Map(),uv=[],tri=[]
  function split(a,b){
   const id=mid.get(edge(map[a*3],map[b*3]))
   if(id===undefined)return -1
   const pair=edge(a,b)
   if(!cache.has(pair)){
    cache.set(pair,n+uv.length/3)
    uv.push(id,(map[3*a+1]+map[3*b+1]+1)>>1,(map[3*a+2]+map[3*b+2]+1)>>1)
   }
   return cache.get(pair)
  }
  for(let k=0;k<faces.length;k+=3){
   let a=faces[k],b=faces[k+1],c=faces[k+2]
   let x=split(a,b),y=split(b,c),z=split(c,a)
   if(x<0&&y<0&&z<0){tri.push(a,b,c);continue}
   if(x>=0&&y>=0&&z>=0){tri.push(a,x,z,x,b,y,z,y,c,x,y,z);continue}
   // Rotate until the first edge splits and the last does not.
   while(x<0||z>=0){[a,b,c]=[b,c,a];[x,y,z]=[y,z,x]}
   tri.push(a,x,c)
   if(y<0)tri.push(x,b,c)
   else tri.push(x,b,y,x,y,c)
  }
  if(!uv.length)continue
  part.n=n+uv.length/3
  const Chart=data.count>65535?Uint32Array:Uint16Array
  part.map=new Chart(map.length+uv.length)
  part.map.set(map);part.map.set(uv,map.length)
  part.faces=part.n>65535?new Uint32Array(tri):new Uint16Array(tri)
 }
}
