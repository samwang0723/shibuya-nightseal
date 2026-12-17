// Bake reference light onto the passenger's original face vertices only.
// Usage from repository root: node tools/project-yuta.mjs OPEN.webp CLOSED.webp
// Input photos are decoded at source size. There is no output raster.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {prepareFace} from '../docs/face-geometry.js'

function sample(file,width,height,digest){
 if(digest)assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),digest,'unexpected source '+file)
 const p=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:64*1024*1024})
 assert.equal(p.length,width*height*3)
 function l(k){return .299*p[k]+.587*p[k+1]+.114*p[k+2]}
 return (x,y,channel)=>{
  const get=channel===undefined?l:k=>p[k+channel]
  const i=Math.floor(x),j=Math.floor(y),k=3*(i+j*width),a=x-i,b=y-j,stride=width*3
  return (1-b)*((1-a)*get(k)+a*get(k+3))+b*((1-a)*get(k+stride)+a*get(k+stride+3))
 }
}
const open=sample(process.argv[2],1254,1254,'a768fdb50b9708048e9f902e787caab9d1d42b5fe86dfb0763cca3dfae4f92d0')
const closed=sample(process.argv[3],864,1536,'61b9760b74b058f9ac652dcb9d74624b29232511a9a304911d8e1284a6c188e7')
const albedo=sample('docs/art/chapter02/yuta-face.webp',4096,4096)
function passenger(){
 const bytes=readFileSync('docs/passenger.bin')
 let pos=0
 const take=(Type,n)=>{
  const row=new Type(bytes.buffer,bytes.byteOffset+pos,n)
  pos+=row.byteLength
  return row
 }
 const [count,total]=take(Uint32Array,2),bind=take(Float32Array,240)
 const rest=take(Int16Array,count*7),skin=take(Uint8Array,count*8),parts=[]
 for(let j=0;j<total;j++){
  const [type,n,size]=take(Uint32Array,3)
  parts.push({type,n,map:take(Uint16Array,3*n),faces:take(Uint16Array,size)})
  pos=(pos+3)&~3
 }
 assert.equal(pos,bytes.length)
 return {count,rest,skin,parts,bind}
}
const mesh=passenger()
const {sockets}=prepareFace(mesh,'yuta')
const {n,map}=mesh.parts.find(p=>p.type===4)
const {max,min,abs,exp,round}=Math
const clamp=x=>max(0,min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const bell=x=>exp(-x*x)
const byte=x=>round(max(0,min(255,x)))
// Fade to the original material at the actual welded boundary, including
// under the jaw where a rectangular UV mask would leave a visible edge.
const exterior=new Set()
for(const part of mesh.parts)if(part.type!==4){
 for(let i=0;i<part.map.length;i+=3)exterior.add(part.map[i])
}
const edge=[]
for(let i=0;i<n;i++)if(exterior.has(map[i*3]))edge.push(map[i*3]*7)
function feather(i){
 const rest=mesh.rest,k=map[3*i]*7,radius=30*11
 let d=radius**2
 for(const j of edge){
  const dd=(rest[k]-rest[j])**2+(rest[k+1]-rest[j+1])**2+(rest[k+2]-rest[j+2])**2
  if(dd<d)d=dd
 }
 return ease(Math.sqrt(d)/radius)
}
const eyeSteps=17
const buffer=Buffer.alloc(16+3*n+eyeSteps*(sockets[0].rows.length+sockets[1].rows.length))
buffer.write('YF02')
buffer.writeUInt32LE(n,4)
sockets.forEach((s,i)=>buffer.writeUInt32LE(s.rows.length,8+4*i))
for(let i=0;i<n;i++){
 const u=map[3*i+1]/65535,v=map[3*i+2]/65535
 const x=(.5-u)*200,y=(.5-v)*240+56,a=abs(x)
 const slot=16+3*i
 const fade=feather(i)*ease((60-a)/12)*ease((y+34)/13)*ease((115-y)/16)
 if(!fade){buffer.fill(128,slot,slot+3);continue}
 // Register both takes to the same lip contour, nasal wings and eyelids.
 const lip=bell(y/12)*bell(x/32)
 const bridge=bell((y-28)/12)*bell(x/18)
 const dx=a-33,lash=67+2.15*(dx/15)**2
 const mark=bell((x-43.2)/8)*bell((y-50.6)/8)
 const faceX=2.5*mark+625.7+x*.644-.5*lip+bridge*.45
 const faceY=1.72*mark+155.85-.664*y+1.65*bridge+.72*lip*(x/24)**2
 const shutX=4.25*mark+431.8+x*.822+.35*lip
 const shutY=-2.2*mark+190.79-.80*y+(137.44-(190.79-.8*67))*bell((y-67)/9)-1.38*bell((y-80)/10)
 const orbital=ease((21-abs(dx))/6)*ease((12-abs(y-lash))/5)
 // Bring register points back to diffuse colour before scene lighting.
 const shade=bell((y-61)/9)*bell(dx/18)
 const cheek=bell((y-40)/19)*bell((a-31)/18)
 const px=u*4096-.5,py=v*4096-.5
 const brow=bell((y-85)/10)*ease((33-abs(dx))/11)
 const nose=bell(x/21)*bell((y-34)/27)
 const influence=fade*(.84-.25*shade-.21*cheek-.39*lip-.45*mark-.44*brow-.24*nose)
 for(let c=0;c<3;c++){
  const upper=closed(shutX,shutY,c),lit=open(faceX,faceY,c)
  const projected=mix(lit,upper,.48+.52*orbital)
  // Leave the high-frequency texture and the existing beauty mark intact.
  const base=(4*albedo(px,py,c)+albedo(px-5,py,c)+albedo(px+5,py,c)+
              albedo(px,py-5,c)+albedo(px,py+5,c))/8
  const value=(projected*1.06+17+shade*16)/max(28,base)
  const gain=mix(value,min(.92,value),brow)
  buffer[slot+c]=byte(128*mix(1,gain,influence))
 }
}
// The open-eye photograph belongs only on the moving corneal strips.
// A closed lid completely covers them, so the pupil never prints twice.
let k=16+3*n
for(const s of sockets)for(const {top} of s.rows){
 const x=mesh.rest[top*7]/30,dx=x-s.x*1000
 const X=(s.x>0?646.5:604.62)+dx*.638
 for(let j=0;j<eyeSteps;j++){
  const t=j/(eyeSteps-1)
  const Y=110.45+5.31*(t-.5)*max(0,1-(dx/15)**2)-.035*dx*Math.sign(x)
  buffer[k++]=byte(open(X,Y))
 }
}
assert.equal(k,buffer.length)
writeFileSync('docs/yuta-light.bin',buffer)
console.log('Face and corneal vertices',n,sockets.map(s=>s.rows.length),buffer.length)
