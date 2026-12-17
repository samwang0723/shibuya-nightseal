import {Matrix4, Group, Vector3, Euler, Quaternion} from './lib/three.core.min.js'
export {Group,Vector3,Euler,Quaternion}
export const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export function smooth(x){x=clamp(x);return x*x*(3-2*x)}
export const lerp=(a,b,t)=>a+(b-a)*t
let seed=388474
export function rnd(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
export const city=new Group(),main=new Group(),view=new Group(),cam=new Group(),mirror=new Matrix4().makeScale(1,-1,1)
import {makeSurface,profiles,mobileDevice} from './surface.js?v=27'
import {createGPU} from './gpu.js?v=27'
const mobile=mobileDevice(navigator)
let gpu
try{gpu=createGPU()}catch(e){console.warn('Using the software graphics path',e)}
export let quality='auto'
try{
 const saved=localStorage.getItem('nightseal-quality')
 if(profiles.includes(saved))quality=saved
}catch{}
export function setQuality(next){
 if(!profiles.includes(next))return
 quality=next
 try{localStorage.setItem('nightseal-quality',next)}catch{}
 resize()
}
export const accelerated=()=>!!gpu
export const can=document.querySelector('#world')
const surface=makeSurface(can,document.createElement('canvas'))
export const {ctx,present}=surface
const hospital=new URLSearchParams(location.search).get('chapter')==='6'
const compact=hospital&&(mobile||!!gpu)
const binary=compact?'./hospital/scene.wasm?v=36':'./city.wasm?v=18'
const compiled=await WebAssembly.instantiate(await (await fetch(binary)).arrayBuffer())
// Reserve room for the third chapter after the new head and finger meshes.
// Growing after creating the typed views would detach the live scene.
const heap=compiled.instance.exports.memory
const reserve=(compact?192:mobile?384:464)*1024*1024-heap.buffer.byteLength
if(reserve>0)heap.grow(Math.ceil(reserve/65536))
const api=compiled.instance.exports, memory=api.memory.buffer, matrix=new Float32Array(memory,api.matrix(),16)
let base=api.heap(),nt=1,screen
function alloc(size){const a=base;base+=(size+3)&~3;if(base>=memory.byteLength)throw Error('scene memory exhausted');return a}
export function canvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw?.(c.getContext('2d',{willReadFrequently:true}),w,h);return c
}
import {stream} from './materials.js?v=33'
export const art={}
const entries=new Map()
let received=0
const progress=document.getElementById('loadProgress')
const districtArt=new Set(['roppongi','master','bluebird','aerial','airliner','neon','cement','bars','marche','karaoke','hakata'])
import {uenoArt,hospitalArt,faceArt} from './materials.js?v=33'
const inUeno=new URLSearchParams(location.search).get('chapter')==='5'
const artNames=hospital?hospitalArt:inUeno?uenoArt:['store','distance','mudra','thunder','infected-suited','infected-female','infected-overalls','train','spells','aisle','arcade','depot','surfaces','evacuees','car','claw','sky','vinyl','satsuki','cast','passenger','yuta-face','oda','keyaki','grove','paving','showcase','lock','hero','ronin','rainbound','oda-prop','lacquer','officer','sedan','hall',...districtArt]
// Keep simultaneous image decode jobs bounded even when the cache is hot.
const pendingArt=artNames.values()
// Explicitly closable source images keep the hospital's mobile footprint
// independent of the browser's decoded image retention heuristic.
export async function loadImage(url){
 if(hospital&&typeof createImageBitmap==='function'){
  const response=await fetch(url)
  if(!response.ok)throw Error('Missing art: '+url)
  try{return await createImageBitmap(await response.blob())}catch{}
 }
 const image=new Image()
 image.src=url
 await image.decode()
 return image
}
async function loadArt(){
 for(const name of pendingArt){
  art[name]=await loadImage('./art/'+name+'.webp?v='+(faceArt[name]?54:name==='hero'||name==='ronin'?47:23))
  if(progress)progress.value=++received/artNames.length
 }
}
await Promise.all(Array.from({length:mobile?4:8},loadArt))
export function tex(src,mask=false,mips=true){
  if(!src&&(hospital||inUeno))return 0
  const no=nt++,w=src.width,h=src.height
  let c=canvas(w,h,x=>x.drawImage(src,0,0)),lev=0
  if(mask){
    let x=c.getContext('2d'),d=x.getImageData(0,0,w,h),p=d.data
    for(let i=0;i<p.length;i+=4){
      const edge=p[i+1]-Math.max(p[i],p[i+2])
      if(edge>56){p[i]=p[i+1]=p[i+2]=p[i+3]=0}
      else if(edge>1)p[i+1]=Math.max(p[i],p[i+2])
    }
    x.putImageData(d,0,0)
  }
  const name=Object.keys(art).find(k=>art[k]===src)
  if(name)entries.set(name,{id:no,mask:name==='grove'?2:mask})
  // When WebGL holds the full level, the fixed WASM heap only needs
  // smaller recovery mips. Reserve aircraft space on CPU-only devices too.
  const recovery=mobile||gpu||districtArt.has(name)
  while(c.width>=2&&c.height>=2){
    const first=c.width===w,keep=!recovery||!mips||Math.max(c.width,c.height)<=512
    if(keep||(first&&gpu)){
      const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      if(first)gpu?.upload(no,w,h,a)
      if(keep){
        const ptr=alloc(a.length)
        new Uint8Array(memory,ptr,a.length).set(a)
        api.texture(no,lev++,ptr,c.width,c.height)
      }
    }
    if(!mips||lev>=10)break
    const prev=c
    c=canvas(prev.width>>1,prev.height>>1,(x,w,h)=>x.drawImage(prev,0,0,w,h))
    prev.width=prev.height=1
  }
  c.width=c.height=1
  return no
}
// Wayfinding remains visible across the five streaming boundaries. The
// low level is also available on software devices with a fixed WASM heap.
export async function letteringTexture(){
 const img=new Image()
 img.src=gpu&&!mobile?'./art/chapter01/wayfinding.webp?v=18':'./art/wayfinding.webp?v=18'
 await img.decode()
 const low=canvas(1536,1024,(c,w,h)=>{
  c.imageSmoothingQuality='high'
  c.drawImage(img,0,0,w,h)
 })
 const id=tex(low)
 low.width=low.height=1
 if(gpu&&!mobile){
  // Reuse the first transfer slab before streaming begins. Upload RGB5_A1
  // just once instead of keeping a canvas and a full RGBA mip chain in JS.
  const w=img.width,h=img.height
  const band=canvas(w,64),ctx=band.getContext('2d',{willReadFrequently:true})
  const slab=new Uint8ClampedArray(memory,api.stripe(),w*64*4)
  for(let y=0;y<h;y+=64){
   const dh=Math.min(64,h-y)
   ctx.drawImage(img,0,y,w,dh,0,0,w,dh)
   slab.set(ctx.getImageData(0,0,w,dh).data)
   api.pack(0,y*w,w*dh,0)
  }
  gpu.upload(id,w,h,new Uint16Array(memory,api.material(0),w*h))
  band.width=band.height=1
 }
 return id
}
export const hand=tex(art.mudra,true),store=tex(art.store),far=tex(art.distance),train=tex(art.train)
export const portrait=tex(art.cast),satsuki=tex(art.satsuki)
export const glow=tex(canvas(128,128,(x,w)=>{
 const g=x.createRadialGradient(64,64,0,64,64,64)
 for(const [u,a] of [[0,1],[.09,.79],[.23,.4],[.44,.15],[.72,.046],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
 x.fillStyle=g;x.fillRect(0,0,w,w)
}))
export function group(root=main,x=0,y=0,z=0){
 const o=new Group();root.add(o);o.position.set(x,y,z);return o
}
// Immutable topology is shared across repeated cylinders, quads, grids,
// and mirrored clothing. Compare actual indices before reusing an offset.
const topology=new Map()
function elements(ia){
 let buf=topology.get(ia.length)
 if(buf&&buf.every((value,k)=>value===ia[k]))return buf
 buf=new Uint32Array(memory,alloc(4*ia.length),ia.length)
 buf.set(ia)
 if(!topology.has(ia.length))topology.set(ia.length,buf)
 return buf
}
export function mesh(root,va,ia,tex=0,color=0xffffff,flags=0){
 const o=group(root),v=alloc(va.length*4),indices=elements(ia),i=indices.byteOffset
 o.vertices=new Float32Array(memory,v,va.length);o.vertices.set(va)
 o.indices=indices
 Object.assign(o,{v,i,n:va.length/6,count:ia.length,tex,flags,opacity:1,color})
 return o
}
export function indexedVariant(source,ia){
 const o=group(source.parent),indices=elements(ia)
 for(const key of ['v','n','vertices','tex','color','flags','opacity'])o[key]=source[key]
 Object.assign(o,{indices,i:indices.byteOffset,count:indices.length})
 return o
}
export function xy(root,x,y,z,w,h,tex=0,color=0xffffff,rot=0,uv=[0,0,1,1],flags=0){
 const [a,b,c,d]=tex.uv??uv
 const o=mesh(root,[-w/2,h/2,0,a,b,1,w/2,h/2,0,c,b,1,w/2,-h/2,0,c,d,1,-w/2,-h/2,0,a,d,1],[0,1,2,0,2,3],tex.id??tex,color,flags)
 o.position.set(x,y,z);o.rotation.y=rot;return o
}
export function reletter(o,plate){
 if(o.plate===plate)return
 const [a,b,c,d]=plate.uv
 o.plate=plate
 o.tex=plate.id
 const v=o.vertices
 v[3]=v[21]=a;v[9]=v[15]=c
 v[4]=v[10]=b;v[16]=v[22]=d
}
export function flat(root,x,y,z,w,h,t=0,color=0xffffff,flags=0){
 const o=xy(root,x,y,z,w,h,t,color,0,undefined,flags);o.rotation.x=-PI/2;return o
}
export function box(root,x,y,z,w,h,d,color,t=0){
 const p=[],i=[]
 function side(a,b,l){
  const k=p.length/6,corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
  for(const [u,v] of corners)p.push(...a.map((s,j)=>(s+b[j]*u+l[j]*v)*[w,h,d][j]*.5),(u+1)/2,(1-v)/2,a[1]==1?1:a[0]?.84:a[1]?.35:.68)
  i.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(let n of [-1,1]){
  side([0,0,n],[n,0,0],[0,1,0]);side([n,0,0],[0,0,-n],[0,1,0]);side([0,n,0],[1,0,0],[0,0,-n])
 }
 const o=mesh(root,p,i,t,color);o.position.set(x,y,z);return o
}
export function rod(parent,a,b,r,color,sides=7,r2=r){
 const va=[],ia=[],start=new Vector3(...a),end=new Vector3(...b),dir=end.sub(start),h=dir.length()
 for(let j=0;j<=sides;j++){
  const u=j/sides,x=Math.cos(u*2*PI),z=Math.sin(u*2*PI),l=.68+.32*Math.cos(2*PI*(u-.1))
  va.push(x*r,0,z*r,u,1,l,x*r2,h,z*r2,u,0,l);const k=j*2
  if(j)ia.push(k-2,k-1,k,k-1,k+1,k)
 }
 let o=mesh(parent,va,ia,0,color);o.position.copy(start);o.quaternion.setFromUnitVectors(new Vector3(0,1,0),dir.normalize());return o
}
export function light(root,x,y,z,w,h,color,power=.6){
 const o=xy(root,x,y,z,w,h,glow,color,0,undefined,4);o.billboard=true;o.opacity=power;return o
}
const mat=new Matrix4(),rv=new Matrix4(),inverse=new Matrix4()
const queues=[[],[],[],[]]
function collect(root,ref=false){
 for(const q of queues)q.length=0
 root.traverseVisible(o=>{
   if(!o.v||!o.opacity||ref&&o.noReflect)return
   queues[o.flags&4?3:o.flags&8?2:o.flags&2?1:0].push(o)
 })
}
export const dims={w:0,h:0,f:0,aspect:1,scale:1}
export function resize(scale=1){
 const dpr=mobile?Math.min(devicePixelRatio,(gpu?1600:800)/Math.max(innerWidth,innerHeight)):devicePixelRatio
 Object.assign(dims,surface.resize(innerWidth,innerHeight,dpr,scale,!!gpu,mobile&&!gpu?'auto':quality))
 const {w,h}=dims
 screen=new ImageData(new Uint8ClampedArray(memory,api.frame(),w*h*4),w,h)
}
resize()
function render(root,inv,pass,avenue=false){
 collect(root,!pass)
 // Cull static city meshes against their bounding spheres. Avoid touching
 // dynamic hand and actor vertices, which can deform outside the bind pose.
 if(root===city){
  const e=inv.elements,f=dims.f,ax=.5*dims.w/f,ay=.5*dims.h/f
  const sx=Math.sqrt(1+ax*ax),sy=Math.sqrt(1+ay*ay)
  for(const q of queues){
   let n=0
   for(const o of q){
    if(o.radius===undefined){
     const v=o.vertices
     let r=0
     for(let i=0;i<v.length;i+=6)r=Math.max(r,v[i]**2+v[i+1]**2+v[i+2]**2)
     o.radius=Math.sqrt(r)*Math.max(o.scale.x,o.scale.y,o.scale.z)+.02
    }
    const m=o.matrixWorld.elements,x=m[12],y=m[13],z=m[14],r=o.radius
    const d=-(e[2]*x+e[6]*y+e[10]*z+e[14])
    if(d+r<.057||Math.abs(e[0]*x+e[4]*y+e[8]*z+e[12])>d*ax+r*sx||
       Math.abs(e[1]*x+e[5]*y+e[9]*z+e[13])>d*ay+r*sy)continue
    o.depth=d
    q[n++]=o
   }
   q.length=n
  }
  if(!gpu)queues[0].sort((a,b)=>a.depth-b.depth)
 }
 if(gpu)for(const k of [0,3])queues[k].sort((a,b)=>a.tex-b.tex||a.flags-b.flags)
 for(const q of queues)for(const o of q){
  mat.multiplyMatrices(inv,o.matrixWorld)
  if(o.billboard){
    let e=mat.elements;e[0]=o.scale.x;e[1]=e[2]=e[4]=e[6]=e[8]=e[9]=0;e[5]=(pass?1:-1)*o.scale.y;e[10]=1
  }
  let c=o.color,g=(o.gain??1)/255
  if(gpu){
   const draw=!pass&&quality==='auto'&&o.reflectionMesh||o
   draw.streamLocal=avenue&&pass!==2&&draw.n>=1000
   gpu.push(draw,mat.elements,(c>>16)*g,((c>>8)&255)*g,(c&255)*g,draw.opacity)
  }
  else{
   matrix.set(mat.elements)
   const flags=o.tex===glow?o.flags|32:o.flags
   api.draw(o.v,o.n,o.i,o.count,o.tex,flags,(c>>16)*g,((c>>8)&255)*g,(c&255)*g,o.opacity)
  }
 }
}
export const materials=stream(api,memory,entries,()=>gpu,mobile)
let cacheKey=''
// Third chapter hides entire neighbourhoods and the first-person rig.
// Update transforms only on visible paths, including newly revealed nodes.
function updateVisible(node){
 if(!node.visible)return
 if(node.matrixAutoUpdate)node.updateMatrix()
 if(node.matrixWorldAutoUpdate){
  if(node.parent)node.matrixWorld.multiplyMatrices(node.parent.matrixWorld,node.matrix)
  else node.matrixWorld.copy(node.matrix)
  node.matrixWorldNeedsUpdate=false
 }
 for(const child of node.children)updateVisible(child)
}
export function paint(time,flash=0,tint=[255,211,128],hurt=0,indoors=false,stable=false,ride=null,avenue=false,focus=-1,wave=null){
 if(avenue){updateVisible(city);updateVisible(main)}
 else main.updateMatrixWorld()
 // Paired seals, wrist mounts and the magic circle share this camera space.
 if(view.visible)view.updateMatrixWorld()
 cam.updateMatrixWorld();inverse.copy(cam.matrixWorld).invert()
 const {w,h,f}=dims,key=stable?[w,h,materials.revision,document.documentElement.lang,...inverse.elements].join(','):''
 if(gpu){
  try{
   if(!avenue)city.updateMatrixWorld()
   for(let i=indoors?1:0;i<2;i++){
    const camera=i?inverse:rv.multiplyMatrices(inverse,mirror)
    gpu.begin(i,w,h,f,i?(indoors?.0003:.00063):.00077,ride,cam.matrixWorld.elements,avenue&&!view.visible,avenue&&quality==='auto'&&dims.scale<.95,focus>0)
    render(city,camera,i,avenue);render(main,camera,i,avenue);gpu.draw()
   }
   if(view.visible){gpu.begin(2,w,h,h,0);render(view,rv.identity(),2);gpu.draw()}
   gpu.post(ctx,w,h,flash,tint,hurt,focus,wave)
   return
  }catch(e){
   console.warn('Switching to software rendering',e)
   gpu=null;cacheKey=''
   materials.fallback()
   resize(.62)
   return
  }
 }
 api.cabin(ride?ride.light:-1,ride?.red||0,ride?.beam||0,ride?.aimX||0,ride?.aimY||0,ride?.travelLight||0)
 const mayCache=!compact&&stable&&w*h<=2100000
 const cached=mayCache&&key===cacheKey
 if(!cached&&!avenue)city.updateMatrixWorld()
 for(let i=indoors?1:0;i<2;i++){
   const camera=i?inverse:rv.multiplyMatrices(inverse,mirror)
   api.begin(w,h,f,time,i,i?(indoors?.0003:.00063):.00077,cached?1:0)
   if(!cached){render(city,camera,i);if(mayCache)api.cache(1)}
   render(main,camera,i)
 }
 cacheKey=key
 api.begin(w,h,h,time,2,0,0)
 render(view,rv.identity(),2)
 api.finish(flash,...tint,hurt)
 ctx.putImageData(screen,0,0)
}
export function project(x,y,z){
 const v=new Vector3(x,y,z).applyMatrix4(inverse),k=-dims.f/v.z
 return {x:dims.w*.5+v.x*k,y:dims.h*.5-v.y*k,k}
}

// Streaming material for the fire simulation. A stable address lets the
// rasterizer sample the field without uploading another atlas every frame.
export function liveTexture(w,h){
 const id=nt++,ptr=alloc(w*h*4)
 api.texture(id,0,ptr,w,h)
 const pixels=new Uint8ClampedArray(memory,ptr,w*h*4)
 gpu?.upload(id,w,h,pixels,true)
 return {id,pixels}
}
