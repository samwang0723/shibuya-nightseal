// Welded vertex space is independent of material boundaries and UV seams.
// All GPU batches and the software rasterizer share the same split indices.
import {mesh} from './engine.js?v=27'
import {polish} from './finish.js?v=27'
export async function surfaceMesh(name,rig=false,version=18){
 const file=await fetch('./'+name+'.bin?v='+version)
 if(!file.ok)throw Error('Missing mesh '+name)
 const bytes=await file.arrayBuffer()
 let offset=0
 function read(Type,count){
  const array=new Type(bytes,offset,count)
  offset+=array.byteLength
  return array
 }
 const [count,total]=read(Uint32Array,2)
 const clip=typeof rig==='function'?rig(read):null
 const bind=rig&&!clip?read(Float32Array,15*16):null
 const rest=clip?read(Int16Array,count*4):rig?read(Int16Array,count*7):read(Float32Array,count*3)
 const skin=rig?read(Uint8Array,count*8):null
 const parts=[]
 for(let i=0;i<total;i++){
  const [type,n,length]=read(Uint32Array,3)
  const map=read(Uint16Array,3*n),faces=read(Uint16Array,length)
  offset=(offset+3)&~3
  parts.push({type,n,map,faces})
 }
 if(bytes.byteLength!==offset)throw Error('Invalid mesh '+name)
 return {count,clip,bind,rest,skin,parts}
}
export function buildSurface(root,data,albedo,finishes){
 const vertices=new Float32Array(data.count*6)
 const Index=data.count>65535?Uint32Array:Uint16Array
 const indices=new Index(data.parts.reduce((n,p)=>n+p.faces.length,0))
 const welded={vertices,indices,flags:0}
 let offset=0
 const draws=data.parts.map(({type,n,map,faces})=>{
  const o=mesh(root,new Float32Array(n*6),faces,albedo,0xffffff,finishes[type])
  o.normals=new Float32Array(n*3)
  const a=o.vertices
  for(let j=0;j<n;j++){
   a[j*6+3]=map[j*3+1]/65535
   a[j*6+4]=map[j*3+2]/65535
   a[j*6+5]=1
  }
  for(let k=0;k<faces.length;k++)indices[offset++]=map[3*faces[k]]
  return {o,map,type}
 })
 function update(){
  // Resolve area-weighted normals before UV splits. The neck, cap and
  // garment seams never get independent skin transforms or hard edges.
  polish(welded,0)
  const normal=welded.normals
  for(const {o,map} of draws){
   const a=o.vertices,b=o.normals
   for(let j=0;j<map.length;j+=3){
    const k=map[j]*3
    a[j*2]=vertices[k*2];a[j*2+1]=vertices[k*2+1];a[j*2+2]=vertices[k*2+2]
    b[j]=normal[k];b[j+1]=normal[k+1];b[j+2]=normal[k+2]
   }
  }
 }
 if(!data.bind&&!data.clip){
  for(let j=0;j<data.rest.length;j+=3){
   vertices[2*j]=data.rest[j];vertices[2*j+1]=data.rest[j+1];vertices[2*j+2]=data.rest[j+2]
  }
  update()
 }
 return {vertices,draws,update}
}
