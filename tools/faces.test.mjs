import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {articulation,speakerFor} from '../docs/sound.js'
import {prepareFace,expression} from '../docs/face-geometry.js'
import {glints} from '../docs/silver-eyes.js'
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

for(const name of ['master','silver','abbot','rainbound','satsuki','passenger','hero','ronin',
                   'hospital/commuter','hospital/student','hospital/staff']){
 test(name+' has a closed seam, a movable jaw and independent eyelids',()=>{
  const data=scan(name),role=({rainbound:'oda',passenger:'yuta'})[name]||name.split('/').at(-1)
  if(name==='master')assert.equal(data.count,scan('hero').count)
  const raw=data.count
  assert(raw<65536)
  const {stride,unit,rows,links,pose,sockets}=prepareFace(data,role)
  const {rest,parts,count}=data
  assert(links.length>=20&&count>raw+5000&&count<100000)
  let highest=0
  for(const {map,n,faces} of parts){
   assert(n<100000&&map.length===3*n)
   if(n>65535)assert(faces instanceof Uint32Array)
   for(let j=0;j<map.length;j+=3)highest=Math.max(highest,map[j])
   assert(faces.every(i=>i<n))
   assert(map.every((v,i)=>i%3||v<count))
  }
  assert.equal(highest,count-1)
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

// Compare the same anatomical window after the runtime cuts. Whole-body
// counts would allow extra costume triangles to hide a coarse face.
test('the cast meets hero close-up facial density and maintains detailed eyelids and lips',()=>{
 function density(name,role,mouth,eyes,span,front,cx=0){
  const data=scan(name)
  const {stride,unit}=prepareFace(data,role)
  const r=data.rest,mm=1000/(3*unit)
  let face=0,lips=0,eyelids=0
  for(const {map,faces,type} of data.parts){
   if(name==='satsuki'&&type!==1)continue
   for(let i=0;i<faces.length;i+=3){
    const a=stride*map[3*faces[i]],b=stride*map[3*faces[i+1]],c=stride*map[3*faces[i+2]]
    const x=Math.abs((r[a]+r[b]+r[c])*mm-cx)
    const y=(r[a+1]+r[b+1]+r[c+1])*mm,z=(r[a+2]+r[b+2]+r[c+2])*mm
    if(x>=56||y<=mouth-31||y>=eyes+24||z<=front)continue
    face++
    if(x<22&&Math.abs(y-mouth)<10)lips++
    if(Math.abs(x-span)<18&&Math.abs(y-eyes)<12)eyelids++
   }
  }
  return {face,eyelids,lips}
 }
 const hero=density('ronin','ronin',1527,1594,29.2,47,-5)
 assert(hero.face>40000)
 assert(density('hero','hero',1524,1595,31,47,-5).face>40000)
 for(const [name,role,...marks] of [
  ['satsuki','satsuki',579,640,29,58],
  ['master','master',1689,1761,33,65],
  ['silver','silver',1688.7,1759.6,31.35,72],
  ['passenger','yuta',559,626,33,55],
  ['abbot','abbot',1709,1786,36,46],
  ['rainbound','oda',665,745,32,92],
  ['hospital/commuter','commuter',1588,1659,31,34,-1],
  ['hospital/student','student',1407,1473,30,34,-1],
  ['hospital/staff','staff',1458,1525,30,48,-1]
 ]){
  const d=density(name,role,...marks)
  assert(d.face>=hero.face&&d.face>60000,name+' facial surface')
  assert(d.eyelids>=8500&&d.lips>=4700,name+' feature detail')
 }
})
test('portrait batches use the expected atlas and the eyelids retain their skin weights',()=>{
 for(const [name,kind] of [['passenger',4],['abbot',0],['satsuki',1]]){
  const data=scan(name),part=data.parts.find(p=>p.type===kind)
  assert(part&&part.n>2000)
  for(let i=4;i<data.skin.length;i+=8){
   const s=data.skin
   assert.equal(s[i]+s[i+1]+s[i+2]+s[i+3],255,name)
  }
 }
})

test('Satsuki’s chin extends locally, with no drift after speech',()=>{
 const data=scan('satsuki'),base=data.rest
 const {rest,stride,pose,unit}=prepareFace(data,'satsuki'),mm=unit/1000
 let tips=0,locks=0
 for(let i=0;i<base.length;i+=stride){
  const x=Math.abs(base[i]/mm),y=base[i+1]/mm,z=base[i+2]/mm
  const down=(base[i+1]-rest[i+1])/mm,forward=(rest[i+2]-base[i+2])/mm
  assert.equal(rest[i],base[i])
  assert(down>=0&&down<=6&&forward>=0&&forward<=2)
  if(x<3&&y>=546&&y<548&&z>=65){
   assert.equal(down,6);assert.equal(forward,2)
   tips++
  }
  const hair=x>36&&x<43&&z>55&&y>518&&y<570
  if(hair)locks++
  if(hair||y>=570||y<=518||x>=43||z<=36)assert.equal(down+forward,0)
 }
 assert(tips>=2&&locks>100)
 const neutral=rest.slice(),eyes={blink:0,gaze:0,lift:0}
 pose({open:1,round:1},eyes)
 pose(null,eyes)
 assert.deepEqual(rest,neutral)
})

test('Satsuki keeps the front of the eyes and lips facing forward and the jaw stable across expressions',()=>{
 const data=scan('satsuki')
 const {pose,stride}=prepareFace(data,'satsuki')
 const {map,faces}=data.parts.find(p=>p.type===1),r=data.rest
 const front=[]
 for(let i=0;i<faces.length;i+=3){
  const a=stride*map[3*faces[i]],b=stride*map[3*faces[i+1]],c=stride*map[3*faces[i+2]]
  const x=Math.abs((r[a]+r[b]+r[c])/90),y=(r[a+1]+r[b+1]+r[c+1])/90,z=(r[a+2]+r[b+2]+r[c+2])/90
  // The return below the jaw is supposed to face away from the camera.
  // Check its original orientation too, so it cannot turn through the chin.
  if(y<557||y>680||x>48||z<66)continue
  const signed=(r[b]-r[a])*(r[c+1]-r[a+1])-(r[c]-r[a])*(r[b+1]-r[a+1])
  if(y>596||x<25&&y>=568)assert(signed>0,'back-facing feature at rest')
  front.push(a,b,c,Math.sign(signed))
  assert.equal(r[a+3],0,'old jaw displacement would move the animated lip twice')
 }
 assert(front.length/4>64000)
 for(const [open,round,blink,gaze,lift] of [
   [0,0,0,0,0],[1,1,0,1,1],[1,0,0,-1,.58],[.5,.7,.5,-.8,-.3],
   [.85,.3,1,0,.9],[0,0,1,0,0],[0,0,.8,.9,-.3]
 ]){
  pose({open,round},{blink,gaze,lift})
  for(let i=0;i<front.length;i+=4){
   const a=front[i],b=front[i+1],c=front[i+2]
   const area=(r[b]-r[a])*(r[c+1]-r[a+1])-(r[c]-r[a])*(r[b+1]-r[a+1])
   if(area*front[i+3]<=0)assert.fail('fold at '+a+' in blink '+blink)
  }
 }
})

test('Kakuko keeps his original atlas and his frames stay rigid during a blink',()=>{
 const data=scan('abbot')
 assert.deepEqual(data.parts.map(p=>p.type),[0])
 const {pose,rest,stride}=prepareFace(data,'abbot')
 const before=rest.slice()
 pose({open:.92,round:.73},{blink:1,gaze:1,lift:1})
 let frames=0
 for(let i=0;i<rest.length;i+=stride)if(rest[i+3]>.5){
  frames++
  for(let k=0;k<3;k++)assert.equal(rest[i+k],before[i+k])
 }
 assert(frames>5000)
})

test('Yuta’s projected colour matches both eye strips and fades out at the facial seam',()=>{
 const data=scan('passenger'),{sockets}=prepareFace(data,'yuta')
 const {n,map}=data.parts.find(p=>p.type===4)
 const buf=readFileSync('docs/yuta-light.bin')
 assert.equal(buf.toString('ascii',0,4),'YF02')
 assert.equal(buf.readUInt32LE(4),n)
 const exterior=new Set()
 for(const part of data.parts)if(part.type!==4){
  for(let k=0;k<part.map.length;k+=3)exterior.add(part.map[k])
 }
 let boundary=0,coloured=0
 for(let i=0;i<n;i++){
  const offset=16+3*i
  const r=buf[offset],g=buf[offset+1],b=buf[offset+2]
  if(exterior.has(map[3*i])){
   assert(r===128&&g===128&&b===128,'tint reached the boundary')
   boundary++
  }
  if(r!==g||g!==b)coloured++
 }
 assert(boundary>0&&coloured>n/4)
 let pos=16+3*n
 for(const [i,{rows}] of sockets.entries()){
  assert.equal(buf.readUInt32LE(8+4*i),rows.length)
  const end=pos+17*rows.length,eye=buf.subarray(pos,end)
  assert(Math.max(...eye)-Math.min(...eye)>60)
  pos=end
 }
 assert.equal(pos,buf.length)
})

test('Silver Vein keeps the eyelids and lip surface oriented through speech and blinks',()=>{
 const data=scan('silver')
 const {pose,rest}=prepareFace(data,'silver')
 const base=rest.slice(),triangles=[]
 // Check 3D normals. The scan includes real overhangs under the lashes
 // and lips that can turn edge-on in the front projection.
 function normal(v,a,b,c){
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
  const i=v[c]-v[a],j=v[c+1]-v[a+1],k=v[c+2]-v[a+2]
  return [y*k-z*j,z*i-x*k,x*j-y*i]
 }
 for(const {map,faces} of data.parts)for(let i=0;i<faces.length;i+=3){
  const a=map[faces[i]*3]*3,b=map[faces[i+1]*3]*3,c=map[faces[i+2]*3]*3
  const x=Math.abs(base[a]),y=base[a+1]
  if(base[a+2]<.074)continue
  if((Math.abs(x-.03135)<.021&&Math.abs(y-1.760)<.015)||
     (x<.032&&Math.abs(y-1.689)<.016))triangles.push(a,b,c,...normal(base,a,b,c))
 }
 assert(triangles.length/6>20000)
 const draws=data.parts.map(({map,n})=>({map,o:{vertices:new Float32Array(n*6).fill(1)}}))
 const light=glints(draws,base)
 for(const [open,round,blink,gaze,lift] of [
  [1,1,1,1,1],[1,-1,0,-1,-.3],[0,0,1,0,0],[.8,1,0,1,1],[.6,.5,.95,.9,.35]
 ]){
  pose({open,round},{blink,gaze,lift})
  light({blink})
  const shine=draws.some(({o})=>o.vertices.some(x=>x>1.5))
  assert.equal(shine,blink===0)
  for(let i=0;i<triangles.length;i+=6){
   const [x,y,z]=normal(rest,triangles[i],triangles[i+1],triangles[i+2])
   assert(x*triangles[i+3]+y*triangles[i+4]+z*triangles[i+5]>0,'surface turnover at '+triangles[i])
  }
 }
})
