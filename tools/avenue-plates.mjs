// Offline orthographic renders of the actual in-game geometry. Run from
// the project root with Node and ImageMagick. No browser or GL required.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {Group,Vector3} from '../docs/lib/three.core.min.js'
const src=f=>readFileSync('docs/'+f+'.js','utf8')
const engine=src('engine'),street=src('keyaki')
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1))
// Share geometry builders with the live scene, substituting an offline
// storage backend in place of the GPU buffers.
const builders=[
 slice(engine,'export function group','// Immutable'),
 'function mesh(root,vertices,indices,tex=0,color=0xffffff,flags=0){return Object.assign(group(root),{vertices,indices,tex,color,flags})}',
 slice(engine,'export function xy','export function reletter'),
 slice(engine,'export function rod','export function light'),
 slice(street,'const rect=', 'const stone='),
 'const {PI,sin,cos,min,max}=Math,grove=1,lacquer=2',
 slice(street,'function rail(','function plantBed('),
 'return {tree,rail,rod}'
].join('\n').replaceAll('export function','function')
const {tree,rail,rod}=Function('Group','Vector3',builders)(Group,Vector3)
function render(name,make,texture,W,H,angle,tilt){
 const root=new Group()
 root.rotation.set(tilt,angle,0)
 make(root)
 root.updateMatrixWorld(true)
 const tris=[],tex=execFileSync('magick',['docs/art/chapter03/'+texture+'.webp','-depth','8','rgba:-'],{maxBuffer:70e6})
 const low=new Vector3(Infinity,Infinity,Infinity),high=low.clone().negate()
 root.traverse(o=>{
  if(!o.vertices)return
  const p=[],v=o.vertices
  for(let i=0;i<v.length;i+=6){
   const point=new Vector3().fromArray(v,i).applyMatrix4(o.matrixWorld)
   low.min(point);high.max(point)
   p.push(Object.assign(point,{u:v[i+3],v:v[i+4],light:v[i+5]}))
  }
  for(let i=0;i<o.indices.length;i+=3){
   tris.push([p[o.indices[i]],p[o.indices[i+1]],p[o.indices[i+2]],o])
  }
 })
 const frame=Buffer.alloc(W*H*4),depth=new Float32Array(W*H).fill(-Infinity)
 const scale=.952*Math.min(W/(high.x-low.x),H/(high.y-low.y)),cx=(high.x+low.x)/2,cy=(high.y+low.y)/2
 for(const [a,b,c,o] of tris){
  const ax=W/2+scale*(a.x-cx),ay=H/2+scale*(cy-a.y)
  const bx=scale*(b.x-a.x),by=scale*(a.y-b.y),dx=scale*(c.x-a.x),dy=scale*(a.y-c.y)
  const det=bx*dy-by*dx
  if(Math.abs(det)<.000001)continue
  const x0=Math.ceil(ax+Math.min(0,bx,dx)),x1=Math.floor(ax+Math.max(0,bx,dx))
  const y0=Math.ceil(ay+Math.min(0,by,dy)),y1=Math.floor(ay+Math.max(0,by,dy))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const j=((x-ax)*dy-(y-ay)*dx)/det,k=((y-ay)*bx-(x-ax)*by)/det,i=1-j-k
   if(i<0||j<0||k<0)continue
   const z=a.z*i+b.z*j+c.z*k,n=y*W+x
   if(z<=depth[n])continue
   const u=a.u*i+b.u*j+c.u*k,v=a.v*i+b.v*j+c.v*k
   const t=4*(Math.min(4095,Math.floor(4096*u))+4096*Math.floor((tex.length/16384-1)*v))
   if((o.flags&1)&&tex[t+3]<128)continue
   const shade=i*a.light+j*b.light+k*c.light
   for(let h=0;h<3;h++){
    const tint=(o.color>>(16-8*h))&255
    frame[n*4+h]=Math.min(255,shade*tint*(o.tex?tex[t+h]/206:1))
   }
   depth[n]=z;frame[n*4+3]=255
  }
 }
 execFileSync('magick',['-size',W+'x'+H,'-depth','8','rgba:-','-quality','95','docs/omote/assets/'+name+'.webp'],{input:frame})
}
let seed=1759
render('tree',p=>tree(p,0,0,()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)),'grove',4096,4096,.4,0)
render('rail',p=>{
 for(const y of [.32,.756])rail(p,[-1.21,y,0],[1.21,y,0],.029)
 for(const x of [-1.21,1.21]){
  rail(p,[x,.041,0],[x,.803,0],.052)
  rod(p,[x,.801,0],[x,.827,0],.054,0x253641,12,.002)
  for(const y of [.618,.677])rod(p,[x,y,0],[x,y+.036,0],.053,0xcdcec3,12)
  rod(p,[x,.044,0],[x,.095,0],.084,0x293039,12,.074)
 }
},'lacquer',4096,2160,-.46,.215)
