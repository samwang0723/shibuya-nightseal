// Both original Meshy tracks, in metres. All 34 joints (including the
// spine, clavicles and toes) deform the same welded surface as the cutscene.
import {Matrix4,Quaternion,Vector3} from './lib/three.core.min.js'
import {fitStride} from './oda-stride.js?v=43'
import {fitCollar} from './officer-fit.js?v=43'
import {readMesh} from './grasp.js?v=27'
const bytes=await readMesh('officer-motion')
const [count,n,running,walking]=new Uint32Array(bytes,0,4)
let nextByte=16
function take(Type,length){
 const values=new Type(bytes,nextByte,length)
 nextByte+=values.byteLength
 return values
}
const parent=take(Int32Array,n),inverse=take(Float32Array,16*n)
const clips=[running,walking].map(frames=>({frames,values:take(Float32Array,7*n*frames)}))
const position=take(Int16Array,3*count),weights=take(Uint8Array,8*count)
if(nextByte!==bytes.byteLength)throw Error('Invalid Oda animation')
const hipBind=new Matrix4().fromArray(inverse).invert()
const rest=new Vector3().setFromMatrixPosition(hipBind)
fitCollar(position,3,16000,rest)
export function locomotion(data,hip,limbs){
 if(count!==data.count)throw Error('Oda skin does not match motion')
 const bones=Array.from({length:n},(_,i)=>({
  world:new Matrix4(),skin:new Matrix4(),inverse:new Matrix4().fromArray(inverse,i*16)
 }))
 const a=new Vector3(),b=new Vector3(),q=new Quaternion(),r=new Quaternion(),unit=new Vector3(1,1,1)
 const origin=new Matrix4(),cuff=new Matrix4(),local=new Matrix4()
 const anchor=new Matrix4().makeTranslation(rest.x,rest.y,rest.z)
 const wrists=limbs.map(({elbow},i)=>({
  elbow,joint:i===0?18:8,arm:i===0?3:9,
  bind:new Matrix4().multiplyMatrices(anchor,new Matrix4().fromArray(data.bind,(i===0?4:10)*16).invert())
 }))
 const fit=fitStride()
 let amount=0,level=0
 function sample(track,seconds,weight,scale=1,floor=0){
  amount=weight;level=floor
  for(const w of wrists)w.elbow.matrixAutoUpdate=true
  if(weight<=0)return
  const {frames,values}=clips[track]
  const frame=(seconds*30)%(frames-1),base=Math.floor(frame),fraction=frame-base
  for(let i=0;i<n;i++){
   const k=(base*n+i)*7,j=k+7*n
   a.fromArray(values,k).lerp(b.fromArray(values,j),fraction)
   q.fromArray(values,k+3).slerp(r.fromArray(values,j+3),fraction)
   const node=bones[i]
   node.world.compose(a,q,unit)
   if(parent[i]>=0)node.world.premultiply(bones[parent[i]].world)
  }
  if(scale!==1){
   fit(bones,26,scale)
   fit(bones,30,scale)
  }
  for(const node of bones)node.skin.multiplyMatrices(node.world,node.inverse)
 }
 function apply(out,transforms){
  if(amount<=0)return
  // Express the source clip in the performance hip's space so that the
  // return to the breathing/acting rig can blend without a mesh swap.
  hip.updateMatrix()
  origin.copy(hip.matrix).invert()
  origin.multiply(local.makeTranslation(0,level,0))
  for(const node of bones)node.skin.premultiply(origin)
  for(const w of wrists){
   cuff.multiplyMatrices(bones[w.joint].skin,w.bind)
   local.copy(transforms[w.arm].world).invert().multiply(cuff)
   const m=w.elbow.matrix.elements
   for(let k=0;k<16;k++)m[k]+=(local.elements[k]-m[k])*amount
   w.elbow.matrixAutoUpdate=false
   w.elbow.matrixWorldNeedsUpdate=true
  }
  for(let i=0,k=0,j=0,h=0;i<count;i++,k+=6,j+=8,h+=3){
   const x=position[h]/16000,y=position[h+1]/16000,z=position[h+2]/16000
   let X=0,Y=0,Z=0,sum=0
   for(let l=0;l<4;l++){
    const weight=weights[j+l+4]
    if(!weight)break
    const m=bones[weights[j+l]].skin.elements
    X+=weight*(m[0]*x+m[4]*y+m[8]*z+m[12])
    Y+=weight*(m[1]*x+m[5]*y+m[9]*z+m[13])
    Z+=weight*(m[2]*x+m[6]*y+m[10]*z+m[14])
    sum+=weight
   }
   out[k]+=amount*(X/sum-out[k])
   out[k+1]+=amount*(Y/sum-out[k+1])
   out[k+2]+=amount*(Z/sum-out[k+2])
  }
 }
 // Match the coat's exact blend, including turns and transitions out of a run.
 function attachment(dst,scripted,joint){
  dst.copy(scripted)
  if(amount>0){
   local.multiplyMatrices(bones[joint].skin,anchor)
   for(let k=0;k<16;k++)dst.elements[k]+=(local.elements[k]-dst.elements[k])*amount
  }
  return dst.elements
 }
 return {sample,apply,attachment,get full(){return amount===1}}
}
