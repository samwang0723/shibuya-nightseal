import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Run,clampTotal} from './docs/rules.js'
test('the configured length is an integer in 1..81',()=>{
 assert.deepEqual([0,-1,1,8,24.6,81,99,NaN].map(clampTotal),[1,1,1,8,25,81,81,1])
})
test('all round lengths have unique multiplication facts and four unique choices',()=>{
 for(let n=1;n<=81;n++){
  const game=new Run(n)
  const facts=new Set()
  for(let i=0;i<n;i++){
   const {a,b,product,choices}=game.active
   assert(a>=2&&a<=10&&b>=2&&b<=10)
   assert.equal(product,a*b)
   assert(!facts.has(a+','+b));facts.add(a+','+b)
   assert.equal(choices.length,4)
   assert.equal(new Set(choices).size,4)
   assert(choices.includes(product))
   assert.equal(game.unlocked,false)
   assert(game.submit(product))
   assert.equal(game.done,i+1)
  }
  assert(game.unlocked)
  assert.equal(game.submit(1),undefined)
 }
})
test('a miss costs 25, preserves the question and cannot be counted twice',()=>{
 const g=new Run(1),q=g.active,bad=q.choices.find(v=>v!==q.product)
 assert.equal(g.submit(bad),false)
 assert.equal(g.submit(bad),undefined)
 assert.equal(g.hp,75)
 assert.equal(g.active,q)
 assert(!g.unlocked)
 g.submit(q.product)
 assert(g.unlocked)
})
test('an exhausted player cannot open the shelter',()=>{
 const g=new Run(4)
 for(let i=0;i<4;i++){
   const q=g.active
   g.submit(q.choices.find(v=>v!==q.product))
   g.submit(q.product)
 }
 assert.equal(g.errors,4)
 assert.equal(g.hp,0)
 assert.equal(g.done,3)
 assert(!g.unlocked)
})
test('the WebAssembly rasterizer exposes both scene passes and the static depth cache',async()=>{
 const {instance}=await WebAssembly.instantiate(readFileSync('docs/city.wasm'))
 const r=instance.exports
 for(const method of ['begin','cache','texture','draw','finish','matrix','heap','frame'])assert.equal(typeof r[method],'function')
 assert(r.heap()+45000000<r.memory.buffer.byteLength)
 r.begin(800,400,380,0,1,.00063,0)
 r.cache(1)
 r.begin(800,400,380,0,1,.00063,1)
 r.finish(0,0,0,0,0)
 assert(new Uint32Array(r.memory.buffer,r.frame(),1)[0]>0)
})

import {QuestionTimer} from './docs/rules.js'
import {strings,languages} from './docs/locale.js'
import {doorX,landing,bottom,drop,routeStage,floorAt,finishX,boarding,threshold,finalTime} from './docs/path.js'
import {makeSurface,dimensions} from './docs/surface.js'
import {poseAt} from './docs/poses.js'

test('the full deck contains all 81 ordered pairs from 2×2 through 10×10',()=>{
 const facts=new Run(81).problems
 for(let a=2;a<=10;a++)for(let b=2;b<=10;b++)assert(facts.some(q=>q.a===a&&q.b===b))
 assert(facts.some(q=>q.product===100))
})
test('each countdown expires only once, even after an unusually long frame',()=>{
 const timer=new QuestionTimer()
 assert.equal(timer.remaining,10)
 assert.equal(timer.advance(9.99),false)
 assert.equal(timer.advance(.01),true)
 assert.equal(timer.advance(11),false)
 assert.equal(timer.remaining,0)
 const retry=new QuestionTimer()
 assert.equal(retry.advance(22),true)
})
test('timeouts and mistakes share health, preserve progress and are counted separately',()=>{
 const g=new Run(2)
 const q=g.active
 g.timeout()
 assert.equal(g.hp,75)
 assert.equal(g.active,q)
 g.submit(q.choices.find(v=>v!==q.product))
 assert(g.submit(q.product))
 g.timeout()
 g.timeout()
 assert.equal(g.done,1)
 assert.equal(g.timeouts,3)
 assert.equal(g.hp,0)
 assert.equal(g.errors,1)
 assert.equal(g.submit(g.active.product),undefined)
 assert.equal(g.timeout(),undefined)
 assert(!g.unlocked)
})
test('all language variants include the same placeholders, controls, scenes and endings',()=>{
 assert.deepEqual(languages,['zh-Hant','zh-Hans','ja','en'])
 const vars=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort()
 for(const [key,values] of Object.entries(strings)){
   assert.equal(values.length,4,key)
   for(const v of values){assert(v.trim(),key);assert.deepEqual(vars(v),vars(values[0]),key)}
 }
 const html=readFileSync('docs/index.html','utf8')
 for(const m of html.matchAll(/data-(?:label|msg)="(.*?)"/g))assert(strings[m[1]],m[1])
 for(let i=0;i<3;i++){assert(strings['story'+i]);assert(strings['scene'+i]);assert(strings['spell'+i])}
 for(const key of ['skip','lost','win','seconds','timeout','aboard'])assert(strings[key])
 for(const file of ['Iansui','WenKai-extra'])assert.equal(readFileSync('docs/fonts/'+file+'.woff2').toString('ascii',0,4),'wOF2')
})
test('the escape follows a continuous descent and the train only closes after boarding',()=>{
 assert.equal(Math.abs(floorAt(doorX+landing)),0)
 assert(Math.abs(floorAt(doorX+bottom)+drop)<1e-8)
 const stages=new Set()
 for(let x=0;x<finishX;x+=.05){
  stages.add(routeStage(x))
  assert(Math.abs(floorAt(x+.05)-floorAt(x))<.028)
 }
 assert.deepEqual([...stages],[0,1,2,3,4])
 assert.equal(boarding(0).open,0)
 let prev=finishX
 for(let i=0;i<=finalTime*100;i++){
  const {x,open,glance,departure}=boarding(i*.01)
  if(departure>0)assert.equal(open,0)
  if(glance>0)assert(x>threshold+1)
  assert(x>=prev)
  if(Math.abs(x-threshold)<.7)assert.equal(open,1)
  prev=x
 }
 assert(boarding(finalTime).x>threshold+1)
 assert.equal(boarding(finalTime).open,0)
})
test('resolution changes only resize the staging canvas while moving',()=>{
 let resizeCount=0,shown=0
 function surface(){
  let width=0,height=0
  return {getContext:()=>({drawImage:()=>shown++}),get width(){return width},get height(){return height},
   set width(v){resizeCount++;width=v},set height(v){resizeCount++;height=v}}
 }
 const front=surface(),back=surface(),buffer=makeSurface(front,back)
 buffer.resize(844,390,3,1,true)
 assert.equal(front.width,0)
 buffer.present()
 const width=front.width
 for(const factor of [.83,.63,.55,.79,1]){
  const before=resizeCount
  const d=buffer.resize(844,390,3,factor,true)
  assert(d.w*d.h<=3800000)
  assert.equal(front.width,width)
  assert.equal(resizeCount,before+2)
  buffer.present()
  assert.equal(resizeCount,before+2)
 }
 assert.equal(shown,6)
 for(const [w,h] of [[390,844],[844,390],[667,375],[2560,1440],[1600,1200]]){
  const d=buffer.resize(w,h,3,1,false)
  assert(d.w*d.h<=2100000)
  assert.equal(d.w%8+d.h%8,0)
 }
})
test('hand poses follow continuous, distinct tracks and return to rest',()=>{
 const rest=[.49,-.32,-1.04,0,.035,0,0]
 for(let i of [0,1]){
  const poses=new Set()
  for(let spell=0;spell<3;spell++){
   let prev=rest
   poses.add(JSON.stringify(poseAt(spell,i,.61,rest)))
   for(let frame=0;frame<=236;frame++){
    const pose=poseAt(spell,i,frame/100,rest)
    for(let j=0;j<7;j++)assert(Math.abs(pose[j]-prev[j])<.16)
    prev=pose
   }
   assert.deepEqual(prev,rest)
  }
  assert.equal(poses.size,3)
 }
})
test('manual resolution profiles preserve the field of view within the raster limits',()=>{
 for(const [profile,width,height] of [['1080p',1920,1080],['1440p',2560,1440],['4k',3840,2160]]){
  for(const gpu of [false,true]){
   assert.deepEqual(dimensions(1280,720,1,profile,gpu),{width,height})
   for(const [w,h] of [[844,390],[390,844],[1920,1080],[1363,936],[1024,1024]]){
    const res=dimensions(w,h,3,profile,gpu)
    assert(res.width*res.height<=width*height)
    assert.equal((res.width%8)+(res.height%8),0)
    assert(Math.abs(res.width/res.height*h/w-1)<.008)
   }
  }
 }
 assert.deepEqual(dimensions(844,390,3,'4k'),{width:3840,height:1776})
})
test('the full UHD raster survives all passes and writes the last pixel',async()=>{
 const {instance:{exports:r}}=await WebAssembly.instantiate(readFileSync('docs/city.wasm'))
 const output=new Uint32Array(r.memory.buffer,r.frame(),3840*2160)
 for(const p of [0,1,2])r.begin(3840,2160,2100,0,p,.0006,0)
 r.finish(0,0,0,0,0)
 assert.equal(output.at(-1)>>>24,255)
 assert.equal(output[0]>>>24,255)
})
test('all fifteen full-size atlases have 4096 columns and fit their texture slots',()=>{
 for(const name of ['mudra','creatures','claw','evacuees','distance','store','aisle','arcade','depot','surfaces','train','car','spells','sky','vinyl']){
  const data=readFileSync('docs/art/4k/'+name+'.webp')
  assert.equal(data.toString('ascii',8,12),'WEBP')
  const i=data.indexOf(Buffer.from([0x9d,1,42]))
  assert(i>0,name)
  assert.equal(data.readUInt16LE(i+3)&16383,4096,name)
  const h=data.readUInt16LE(i+5)&16383
  assert(h>=1365&&h<=(name==='claw'?4096:2732),name)
 }
})

import {packPixels} from './docs/texture-worker.js'
import {stream} from './docs/materials.js'
test('worker pixels match the WASM fallback for opaque and keyed art',async()=>{
 const {instance:{exports:r}}=await WebAssembly.instantiate(readFileSync('docs/city.wasm'))
 const n=4096,src=new Uint8Array(r.memory.buffer,r.stripe(),n*4)
 for(let i=0;i<src.length;i++)src[i]=(i*113+(i>>5))&255
 const worker=new Uint16Array(n+5)
 for(let mask of [0,1]){
  packPixels(src,worker,5,mask)
  r.pack(0,5,n,mask)
  assert.deepEqual(worker.subarray(5),new Uint16Array(r.memory.buffer,r.material(0)+10,n))
 }
})

test('staged loading keeps six levels, does no work at the gates, and recovers after a restart',async t=>{
 const names=['evacuees','mudra','store','creatures','distance','sky','claw','depot','arcade','surfaces','aisle','train','vinyl','car']
 const entries=new Map(names.map((name,id)=>[name,{id}]))
 const levels=new Set(),transfers=[]
 const original=new Map(['Worker','OffscreenCanvas','fetch'].map(name=>[name,globalThis[name]]))
 t.after(()=>{for(const [key,val] of original)if(val===undefined)delete globalThis[key];else globalThis[key]=val})
 globalThis.fetch=async url=>({ok:true,blob:async()=>url.split('/').pop().split('.')[0]})
 globalThis.OffscreenCanvas=class {}
 globalThis.Worker=class {
  postMessage({blob}){
   transfers.push(blob)
   setImmediate(()=>this.onmessage({data:{w:4096,h:1,pixels:new Uint16Array(4096)}}))
  }
 }
 const device={
  demote(id){levels.delete(names[id])},
  async promote(id,w,h,pixels,valid){
   if(!valid())return false
   levels.add(names[id])
   return true
  }
 }
 const s=stream({stripe:()=>0,material:()=>0,linkHD:()=>{}},new ArrayBuffer(2097152),entries,()=>device)
 async function ready(){
  for(let i=0;!s.ready&&i<60;i++)await new Promise(r=>setImmediate(r))
  assert(s.ready)
  assert.equal(levels.size,6)
 }
 s.area(0);await ready()
 assert(levels.has('sky')&&levels.has('evacuees'))
 s.fight();await ready()
 assert(levels.has('claw'))
 s.clear();await ready()
 s.area(.1,true);await ready()
 const before=transfers.length
 for(const x of [7.5,7,11.3,10.9,14.5,14,19,25,31,37]){s.area(x,true);await ready()}
 assert.deepEqual(transfers.slice(before),['train','vinyl','car'])
 assert.deepEqual(levels,new Set(['vinyl','mudra','train','car','surfaces','arcade']))
 s.area(5,true);s.area(0);await ready()
 assert.deepEqual(levels,new Set(names.slice(0,6)))
})

test('the message, transit story and preview have four subtitle tracks',()=>{
 for (const key of ['story-1','story0','story1','story2','breath','departed','strange','knock','seven','preview','stopping','ahead','blackout','sweep']){
   assert.equal(strings[key].length,languages.length)
   assert(strings[key].every(s=>s.trim().length>0))
 }
 const html=readFileSync('docs/index.html','utf8')
 assert.doesNotMatch(html,/<video|<source|blackout[.]mp4/)
 assert.match(html,/id="enterTrain"/)
 assert.match(html,/id="leaveTrain"/)
 assert.doesNotMatch(readFileSync('docs/game.js','utf8'),/movie|[.]mp4|cinema/)
 for (const key of ['bell','run','shop','master','close','last','strange','ghost','stop','light','son','reply','wait','hurt','arrive','police']){
   assert(readFileSync('docs/voice/'+key+'.mp3').byteLength>5000,key)
 }
})
test('a skipped voice never plays after slow decoding, and pause keeps the offset',async t=>{
 const orig=[globalThis.window,globalThis.fetch]
 t.after(()=>{if(orig[0]===undefined)delete globalThis.window;else globalThis.window=orig[0];globalThis.fetch=orig[1]})
 const starts=[],pending={}
 const param={setTargetAtTime(){},value:0}
 const node=()=>({gain:param,frequency:param,Q:param,connect(){},start(){}})
 class Audio {
  state='running'; currentTime=0; sampleRate=8
  createDynamicsCompressor(){return {threshold:{},ratio:{},connect(){}}}
  createGain(){return node()}
  createBiquadFilter(){return node()}
  createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  createBufferSource(){return {...node(),start(t,offset){if(this.buffer.id)starts.push([this.buffer.id,offset])},stop(){}}}
  decodeAudioData(id){return {id,duration:4}}
  resume(){return Promise.resolve()}
 }
 const ctx=new Audio()
 globalThis.window={AudioContext:class{constructor(){return ctx}}}
 globalThis.fetch=url=>new Promise(done=>{
   const id=url.split('/').pop().split('.')[0]
   pending[id]=()=>done({ok:true,arrayBuffer:async()=>id})
 })
 const sound=await import('./docs/sound.js?test')
 t.mock.method(globalThis,'setInterval',()=>0)
 ctx.state='suspended'
 sound.unlock()
 ctx.state='running'
 const tick=()=>new Promise(r=>setImmediate(r))
 sound.say('bell');sound.say('run')
 pending.bell();await tick()
 assert.deepEqual(starts,[])
 pending.run();await tick()
 ctx.currentTime=.75;sound.audioState(true,0)
 ctx.currentTime=5;sound.audioState(false,0)
 assert.deepEqual(starts,[['run',0],['run',.75]])
 sound.say('shop');sound.say(null);pending.shop();await tick()
 assert.equal(starts.length,2)
})

import {fingers} from './docs/hand-bones.js'
test('six painted poses have independent closed hand skins, valid UV sources and digit weights',()=>{
 const data=readFileSync('docs/hand-mesh.bin')
 let pos=0
 function word(){const n=data.readInt16LE(pos);pos+=2;return n}
 const poses=['seal','right','clasp','release','cupL','cupR']
 assert.deepEqual(fingers.map(d=>d.length),[2,2,0,5,5,5])
 for(const [k,pose] of poses.entries()){
   const png=readFileSync('art-src/mudra/'+pose+'.png')
   const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
   assert.equal(w,k?887:911)
   assert.equal(h,k?1774:1727)
   const n=word(),faces=word(),lo=word(),hi=word()
   assert(n>2000&&n*2+957<65536&&faces>n&&hi>lo)
   const digits=new Set()
   for(let j=0;j<n;j++){
     const x=word(),y=word(),front=word(),back=word(),bone=word(),part=word(),weight=word()
     assert(x>=0&&x<w&&y>=0&&y<h&&front>=back,pose)
     if(pose==='cupL')assert(!(x>=555&&x<=586&&y<46),'left finger matte fragment')
     assert(bone>=-1&&bone<fingers[k].length&&part>=0&&part<=3000&&weight>=0&&weight<=1000)
     if(weight>600)digits.add(bone)
   }
   assert.equal(digits.size,fingers[k].length)
   for(let i=0;i<3*faces;i++){const v=word();assert(v>=0&&v<n)}
 }
 assert.equal(pos,data.length)
})

import {incident,brake,halt,trip,reserve,reach,switchOn,control} from './docs/incident.js'
test('car reaches zero speed before the outage, reserve lighting, phone and beam',()=>{
 const order=[0,brake,halt,trip,reserve,reach,switchOn,control]
 for(let i=1;i<order.length;i++)assert(order[i]>order[i-1])
 assert.equal(incident(brake).speed,1)
 assert.equal(incident(halt).speed,0)
 assert.equal(incident(halt).light,1)
 const dark=incident(trip+.21)
 assert.equal(dark.light+dark.red+dark.raise+dark.beam,0)
 const red=incident(reserve+.43)
 assert(red.red>.8&&red.raise===0&&red.beam===0)
 const hand=incident(switchOn-.01)
 assert.equal(hand.raise,1)
 assert.equal(hand.beam,0)
 assert.equal(incident(control).beam,1)
 assert(incident(control).aimY>incident(switchOn).aimY)
 let prev=incident(0)
 for(let f=1;f<=1200;f++){
   const a=incident(f/60)
   assert(Object.values(a).every(Number.isFinite))
   assert(a.distance>=prev.distance&&a.speed<=prev.speed)
   if(f/60>=halt)assert.equal(a.distance,incident(halt).distance)
   prev=a
 }
 assert(Math.abs(prev.swing)<.0001)
})
test('the phone grip has no talisman geometry or out-of-range faces',()=>{
 const data=readFileSync('docs/phone-grip.bin')
 const n=data.readUint16LE(0),f=data.readUint16LE(2)
 assert(n>1200&&f>n)
 assert.equal(data.length,8+14*n+6*f)
 for(let i=0;i<n;i++)assert(data.readUint16LE(10+14*i)>685)
 for(let i=0;i<3*f;i++)assert(data.readUint16LE(8+14*n+2*i)<n)
})
