import {liveTexture,clamp,rnd,lerp,PI,xy,group,smooth} from './engine.js?v=25'

// Advect a turbulent, curling temperature field through the rising plume.
// Each slice has its own phase, depth and travel time around the target.
const w=144,h=192,fields=[liveTexture(w,h),liveTexture(w,h)]
const noise=new Float32Array(256*256)
for(let size=8;size<=128;size*=2){
 const seed=Array.from({length:size*size},()=>rnd()-.5)
 const sample=(x,y)=>seed[(y%size)*size+x%size]
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  const x=i*size/256,y=j*size/256,u=x|0,v=y|0,a=smooth(x-u),b=smooth(y-v)
  const above=lerp(sample(u,v),sample(u+1,v),a),below=lerp(sample(u,v+1),sample(u+1,v+1),a)
  noise[i+256*j]+=lerp(above,below,b)*Math.pow(8/size,.67)
 }
}
function fbm(x,y){return noise[((y&255)<<8)+(x&255)]}
function burn(t,field,phase){
 const p=field.pixels
 for(let j=0,k=0;j<h;j++){
  const v=1-j/h,y=v*125-t*113+phase,a=t*5-v*7+phase
  const offset=(Math.sin(a)*.14+Math.sin(a*1.74)*.053)*v
  for(let i=0;i<w;i++,k+=4){
   const x=i*.95+phase*11
   const curl=fbm(x*.62+73,y*.73)
   const n=fbm(x+curl*23,y+curl*16)+.26*fbm(x*1.48,y*1.8)
   const dx=(i/w-.5)*2+offset+curl*v*.52,dy=(v-.244)*1.14
   const r=1-(dx*dx*(1.65+v*1.83)+dy*dy*1.26+v*.24)
   const power=r+.61*n+.11*curl
   const alpha=clamp((power-.235)*3.2)*clamp(v*9)*clamp((1-v)*8)*clamp((r+.16)*3.8)
   p[k]=clamp((power-.173)*2.44)*255
   p[k+1]=clamp((power-.44)*1.56)*235
   p[k+2]=clamp((power-.78)*2.27)*171
   p[k+3]=alpha*255
  }
 }
}
export function makeFire(root){
 const plume=group(root)
 const slices=Array.from({length:11},(_,i)=>{
  const o=xy(plume,0,0,0,1,1.41,fields[i%2].id,0xffffff,0,undefined,4)
  o.billboard=true
  return o
 })
 return function update(t,spell,origin,dest){
  plume.visible=spell===2&&t>.47&&t<2.33
  if(!plume.visible)return
  burn(t,fields[0],0);burn(t,fields[1],69)
  for(let i=0;i<slices.length;i++){
   const o=slices[i],trail=i/10
   const f=smooth((t-.93-trail*.28)/.43),b=smooth((t-1.28-trail*.17)/.33)
   const u=1-smooth((t-1.642-trail*.246)/.44)
   const angle=i*2.4+t*(1+trail),r=(.04+.047*trail)*Math.sin(f*PI)+b*.69*Math.sqrt(trail)
   const start=smooth((t-.47-trail*.55)/.31)
   o.position.lerpVectors(origin,dest,f)
   o.position.x+=Math.cos(angle)*r
   o.position.z+=Math.sin(angle)*r+.014
   o.position.y+=.064*f+(.22+trail*.7)*b+(1-u)*.55-.66*b*trail
   const size=(.16+.46*f+.54*b)*(1-.42*trail)*start
   o.scale.set(size,(.58+.51*f+.5*b)*size,1)
   o.opacity=(i===0?.72:.105+.175*f)*(1-.24*b)*u*start
  }
 }
}
