import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {articulation,speakerFor} from '../docs/sound.js'
import {prepareFace,expression} from '../docs/face-geometry.js'
import {lines as shrine} from '../docs/ueno/lines.js'
import {lines as hospital} from '../docs/hospital/lines.js'

test('dialogue ownership follows the cast, preserving the two stolen voices',()=>{
 for(const key of ['borrowed','radioEcho','son','hCall','hRoute','arrive','last','stop'])assert.equal(speakerFor(key),undefined)
 for(const [key,{actor}] of Object.entries({...shrine,...hospital})){
  const role={hSaved:'commuter',hHome:'student',hTogether:'staff'}[key]??actor
  if(role!=='station')assert.equal(speakerFor(key),role,key)
 }
 for(const row of readFileSync('tools/dub/takes.txt','utf8').split('\n')){
  const [key,actor]=row.split(' ')
  if(['master','oda','hero','yuta','satsuki','abbot'].includes(actor)&&!['bell','master','borrowed','radioEcho'].includes(key))
   assert.equal(speakerFor(key),actor,key)
 }
})
test('formants drive different lip widths and return to neutral during a pause',()=>{
 for(const hz of [24000,44100,48000]){
  const pcm=new Float32Array(hz)
  for(let i=0;i<hz/2;i++)pcm[i]=.17*Math.sin(2*Math.PI*(i<hz/4?320:1600)*i/hz)
  const take={duration:1,sampleRate:hz,getChannelData:()=>pcm}
  const a=articulation(take,.12),b=articulation(take,.36)
  assert(a.open>.45&&b.open>.4&&a.round>b.round)
  for(const time of [-1,.68,1])assert.equal(articulation(take,time),null)
 }
})

function scan(name){
 const src=readFileSync('docs/'+name+'.bin')
 let pos=0
 const take=(type,n)=>{
  const v=new type(src.buffer,src.byteOffset+pos,n)
  pos+=v.byteLength
  return v
 }
 const [count,total]=take(Uint32Array,2)
 let stride=4
 if(name==='master'||name==='abbot'){
  const [n,...lengths]=take(Uint32Array,5)
  pos+=48*n*lengths.reduce((a,b)=>a+b)
 }else if(name.startsWith('hospital/')){
  const [n]=take(Uint32Array,1)
  pos+=44+n*32
 }else if(name==='hero'){
  const [n,frames]=take(Uint32Array,2)
  pos+=4*(7+n+9+16*n+7*n*(frames+1))
  const [digits]=take(Uint32Array,1)
  pos+=14*digits+2*(digits%2)
 }else if(name==='passenger'||name==='satsuki'){
  pos+=960
  stride=7
 }else stride=3
 const rest=take(stride===3?Float32Array:Int16Array,count*stride)
 const skin=stride===3?null:take(Uint8Array,count*8)
 const parts=[]
 for(let i=0;i<total;i++){
  const [type,n,k]=take(Uint32Array,3)
  parts.push({type,n,map:take(Uint16Array,3*n),faces:take(Uint16Array,k)})
  pos=(pos+3)&~3
 }
 assert.equal(pos,src.byteLength)
 return {count,rest,skin,bind:stride===7,parts}
}

for(const name of ['master','abbot','rainbound','satsuki','passenger','hero','ronin',
                   'hospital/commuter','hospital/student','hospital/staff']){
 test(name+' has a closed seam, a movable jaw and independent eyelids',()=>{
  const data=scan(name),role=({rainbound:'oda',passenger:'yuta'})[name]||name.split('/').at(-1)
  if(name==='master')assert.equal(data.count,scan('hero').count)
  const {stride,unit,rows,links,pose,sockets}=prepareFace(data,role)
  const {rest,parts,count}=data
  assert(links.length>=20&&count<65536)
  for(const {map,n,faces} of parts){
   assert(n<65536&&map.length===3*n)
   assert(faces.every(i=>i<n))
   assert(map.every((v,i)=>i%3||v<count))
  }
  const eyes={blink:0,gaze:0,lift:0}
  pose(null,eyes)
  const initial=rest.slice()
  const gap=rows=>Math.max(...rows.map(({top,bottom})=>(rest[top*stride+1]-rest[bottom*stride+1])/unit))
  assert.equal(gap(rows),0)
  pose({open:1,round:1},eyes)
  assert(gap(rows)>.007&&gap(rows)<.014)
  pose(null,{...eyes,blink:1})
  assert.equal(gap(rows),0)
  assert(rest.some((v,i)=>Math.abs(v-initial[i])/unit>.001))
  assert(rest.every(Number.isFinite))
  if(role==='yuta'){
   assert.equal(sockets.length,2)
   for(const s of sockets)assert.equal(gap(s.rows),0)
  }
  pose(null,eyes)
  assert.deepEqual(rest,initial)
  for(const s of sockets)assert(gap(s.rows)>.004)
 })
}
test('each blink closes the lids, then returns to the held fixation',()=>{
 const a=expression(1.34,0,null)
 assert.equal(a.blink,1)
 assert.equal(expression(1.55,0,null).blink,0)
 assert.equal(expression(1.34,3,null).blink,0)
 assert.equal(expression(1.55,0,null,1).blink,1)
})
