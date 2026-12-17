import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {monkHands} from '../docs/monk-hands.js'
import {Vector3} from '../docs/lib/three.core.min.js'

function clip(role){
 const src=readFileSync('docs/'+role+'.bin')
 const [,,n,...lengths]=new Uint32Array(src.buffer,src.byteOffset,7)
 let offset=src.byteOffset+28
 return lengths.map(length=>{
  const values=new Float32Array(src.buffer,offset,length*n*12)
  offset+=values.byteLength
  return frame=>values.slice(n*12*frame,n*12*(frame+1))
 })
}
function point(pose,bone,[x,y,z]){
 const k=bone*12,u=1.9/256
 return new Vector3(...[k,k+4,k+8].map(j=>u*(x*pose[j]+y*pose[j+1]+z*pose[j+2])+pose[j+3]))
}
for(const role of ['master','abbot']){
 const teacher=role==='abbot',source=clip(role),gesture=monkHands(role)
 const joints=teacher?
  [[9,[98,205,-6]],[10,[116,205,-4]],[11,[120,205,-4]],[28,[-98,205,-5]],[29,[-116,205,-4]],[30,[-120,205,-4]]]:
  [[9,[99,207,-4]],[10,[115,207,-2]],[11,[120,207,-2]],[28,[-99,207,-4]],[29,[-115,207,-2]],[30,[-120,207,-2]]]
 test(role+' keeps authored actions intact',()=>{
  for(const a of teacher?[1,3]:[1,2,3]){
   const original=source[a](15),posed=original.slice()
   gesture(posed,a,.5,2,a===1?'bow':'gate')
   assert.deepEqual(posed,original)
  }
 })
 test(role+' flexes both hands around attached wrists and knuckles',()=>{
  const action=teacher?1:0,original=source[action](20),pose=original.slice()
  const variations=[new Set(),new Set()]
  for(let i=0;i<100;i++){
   pose.set(original)
   gesture(pose,action,20/30,4+i/20,'uWord')
   for(const [j,p] of joints)assert(point(pose,j-1,p).distanceTo(point(pose,j,p))<.00001)
   for(const [h,wrist] of [9,28].entries()){
    const tip=point(pose,wrist+3,[h?-126:126,205,-3])
    const palm=point(pose,wrist,joints[h*3][1])
    variations[h].add(Math.round(tip.distanceTo(palm)*10000))
   }
   assert.deepEqual(pose.subarray(0,7*12),original.subarray(0,7*12))
   assert.deepEqual(pose.subarray(44*12),original.subarray(44*12))
  }
  for(const samples of variations)assert(samples.size>8)
 })
}
