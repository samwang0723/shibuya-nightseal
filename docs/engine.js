import {Matrix4, Group, Vector3, Euler, Quaternion} from './lib/three.core.min.js'
export {Group,Vector3,Euler,Quaternion}
export const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export function smooth(x){x=clamp(x);return x*x*(3-2*x)}
export const lerp=(a,b,t)=>a+(b-a)*t
let seed=388474
export function rnd(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
export const city=new Group(),main=new Group(),view=new Group(),cam=new Group(),mirror=new Matrix4().makeScale(1,-1,1)
import {makeSurface,profiles} from './surface.js?v=4'
import {createGPU} from './gpu.js?v=4'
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
const compiled=await WebAssembly.instantiate(await (await fetch('./city.wasm?v=4')).arrayBuffer())
const api=compiled.instance.exports, memory=api.memory.buffer, matrix=new Float32Array(memory,api.matrix(),16)
let base=api.heap(),nt=1,screen
function alloc(size){const a=base;base+=(size+3)&~3;if(base>=memory.byteLength)throw Error('scene memory exhausted');return a}
export function canvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw?.(c.getContext('2d',{willReadFrequently:true}),w,h);return c
}
import {stream} from './materials.js?v=4'
export const art={}
const entries=new Map()
let received=0
const progress=document.getElementById('loadProgress')
await Promise.all(['store','distance','mudra','creatures','train','spells','aisle','arcade','depot','surfaces','evacuees','car','claw'].map(async name=>{
 const img=new Image();img.src='./art/'+name+'.webp?v=4';await img.decode();art[name]=img
 if(progress)progress.value=++received/13
}))
export function tex(src,mask=false,mips=true){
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
  while(c.width>=2&&c.height>=2){
    let a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,ptr=alloc(a.length)
    if(!lev)gpu?.upload(no,w,h,a)
    new Uint8Array(memory,ptr,a.length).set(a)
    if(!lev){
     const name=Object.keys(art).find(k=>art[k]===src)
     if(name)entries.set(name,{id:no,w,h,source:new Uint8Array(memory,ptr,a.length),mask})
    }
    api.texture(no,lev++,ptr,c.width,c.height)
    if(!mips||lev>=10)break
    c=canvas(c.width>>1,c.height>>1,(x,w,h)=>x.drawImage(c,0,0,w,h))
  }
  return no
}
export const skin=tex(art.creatures,true),hand=tex(art.mudra,true),store=tex(art.store),far=tex(art.distance),train=tex(art.train)
export const glow=tex(canvas(128,128,(x,w)=>{
 const g=x.createRadialGradient(64,64,0,64,64,64)
 for(const [u,a] of [[0,1],[.09,.79],[.23,.4],[.44,.15],[.72,.046],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
 x.fillStyle=g;x.fillRect(0,0,w,w)
}))
export function group(root=main,x=0,y=0,z=0){
 const o=new Group();root.add(o);o.position.set(x,y,z);return o
}
export function mesh(root,va,ia,tex=0,color=0xffffff,flags=0){
 const o=group(root),v=alloc(va.length*4),i=alloc(ia.length*4)
 o.vertices=new Float32Array(memory,v,va.length);o.vertices.set(va)
 o.indices=new Uint32Array(memory,i,ia.length);o.indices.set(ia)
 Object.assign(o,{v,i,n:va.length/6,count:ia.length,tex,flags,opacity:1,color})
 return o
}
export function xy(root,x,y,z,w,h,tex=0,color=0xffffff,rot=0,uv=[0,0,1,1],flags=0){
 const [a,b,c,d]=uv
 const o=mesh(root,[-w/2,h/2,0,a,b,1,w/2,h/2,0,c,b,1,w/2,-h/2,0,c,d,1,-w/2,-h/2,0,a,d,1],[0,1,2,0,2,3],tex,color,flags)
 o.position.set(x,y,z);o.rotation.y=rot;return o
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
 Object.assign(dims,surface.resize(innerWidth,innerHeight,devicePixelRatio,scale,!!gpu,quality))
 const {w,h}=dims
 screen=new ImageData(new Uint8ClampedArray(memory,api.frame(),w*h*4),w,h)
}
resize()
function render(root,inv,pass){
 collect(root,!pass)
 if(gpu)for(const k of [0,3])queues[k].sort((a,b)=>a.tex-b.tex)
 for(const q of queues)for(const o of q){
  mat.multiplyMatrices(inv,o.matrixWorld)
  if(o.billboard){
    let e=mat.elements;e[0]=o.scale.x;e[1]=e[2]=e[4]=e[6]=e[8]=e[9]=0;e[5]=(pass?1:-1)*o.scale.y;e[10]=1
  }
  matrix.set(mat.elements)
  let c=o.color,g=(o.gain??1)/255
  if(gpu)gpu.push(o,mat.elements,(c>>16)*g,((c>>8)&255)*g,(c&255)*g,o.opacity)
  else api.draw(o.v,o.n,o.i,o.count,o.tex,o.flags,(c>>16)*g,((c>>8)&255)*g,(c&255)*g,o.opacity)
 }
}
export const materials=stream(api,memory,entries,()=>gpu)
let cacheKey=''
export function paint(time,flash=0,tint=[255,211,128],hurt=0,indoors=false,stable=false){
 main.updateMatrixWorld();view.updateMatrixWorld();cam.updateMatrixWorld();inverse.copy(cam.matrixWorld).invert()
 const {w,h,f}=dims,key=stable?[w,h,materials.revision,document.documentElement.lang,...inverse.elements].join(','):''
 if(gpu){
  try{
   city.updateMatrixWorld()
   for(let i=indoors?1:0;i<2;i++){
    const camera=i?inverse:rv.multiplyMatrices(inverse,mirror)
    gpu.begin(i,w,h,f,i?(indoors?.0003:.00063):.00077)
    render(city,camera,i);render(main,camera,i);gpu.draw()
   }
   gpu.begin(2,w,h,h,0);render(view,rv.identity(),2);gpu.draw()
   gpu.post(ctx,w,h,flash,tint,hurt)
   return
  }catch(e){
   console.warn('Switching to software rendering',e)
   gpu=null;cacheKey=''
  }
 }
 const mayCache=stable&&w*h<=2100000
 const cached=mayCache&&key===cacheKey
 if(!cached)city.updateMatrixWorld()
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
