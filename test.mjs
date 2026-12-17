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

import {packPixels,readStrip} from './docs/texture-worker.js'
import {stream,hospitalArt,uenoArt} from './docs/materials.js'
test('the passenger portrait has full, mobile and fallback levels in the train chapter',()=>{
 assert(!uenoArt.includes('yuta-face')&&!hospitalArt.includes('yuta-face'))
 for(const [dir,size] of [['chapter02/',4096],['mobile/',2048],['',1024]]){
  const path='docs/art/'+dir+'yuta-face.webp',data=readFileSync(path)
  assert.equal(data.toString('ascii',8,12),'WEBP',path)
  const format=data.toString('ascii',12,16)
  let w,h
  if(format==='VP8X'){
   w=data.readUIntLE(24,3)+1;h=data.readUIntLE(27,3)+1
  }else if(format==='VP8L'){
   const bits=data.readUInt32LE(21)
   w=(bits&16383)+1;h=((bits>>>14)&16383)+1
  }else{
   assert.equal(format,'VP8 ',path)
   w=data.readUInt16LE(26)&16383;h=data.readUInt16LE(28)&16383
  }
  assert.deepEqual([w,h],[size,size],path)
 }
})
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

test('staged loading switches between street, train and avenue textures, does no work at the gates, and recovers after a restart',async t=>{
 const names=[...new Set(['evacuees','mudra','store','infected-suited','distance','sky','infected-female','infected-overalls','claw','depot','arcade','surfaces','aisle','train','vinyl','car','satsuki','cast','passenger','oda','keyaki','officer','sedan','grove','paving','showcase','lock','hero','ronin','rainbound','lacquer','oda-prop','hall','thunder','yuta-face',...uenoArt,'traffic-kei','traffic-taxi','traffic-sedan','traffic-van'])]
 const entries=new Map(names.map((name,id)=>[name,{id}]))
 const levels=new Set(),transfers=[],urls=[]
 const original=new Map(['Worker','OffscreenCanvas','fetch'].map(name=>[name,globalThis[name]]))
 t.after(()=>{for(const [key,val] of original)if(val===undefined)delete globalThis[key];else globalThis[key]=val})
 globalThis.fetch=async url=>{
  urls.push(url)
  return {ok:true,blob:async()=>url.split('/').pop().split('.')[0]}
 }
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
 async function ready(total=6){
  for(let i=0;!s.ready&&i<60;i++)await new Promise(r=>setImmediate(r))
  assert(s.ready)
  assert.equal(levels.size,total)
 }
 s.area(0);await ready(10)
 assert(levels.has('sky')&&levels.has('evacuees'))
 assert.deepEqual(transfers.slice(0,2),['hero','ronin'])
 for(const name of ['hero','ronin'])assert(urls.includes('./art/chapter01/'+name+'.webp?v=47'))
 s.afterPrologue();await ready(10)
 s.fight();await ready(9);assert(levels.has('thunder'))
 assert(levels.has('claw')&&levels.has('cast'))
 s.clear();await ready(7);assert(levels.has('thunder'))
 s.area(.1,true);await ready(6)
 const before=transfers.length
 for(const x of [7.5,7,11.3,10.9,14.5,14,19,25,31,37]){s.area(x,true);await ready(6)}
 assert.deepEqual(transfers.slice(before),['train','vinyl','car'])
 assert.deepEqual(levels,new Set(['vinyl','mudra','train','car','surfaces','arcade']))
 s.onTrain();await ready(10)
 assert.deepEqual(levels,new Set(['vinyl','mudra','cast','car','passenger','yuta-face','satsuki','surfaces','lock','thunder']))
 assert(urls.includes('./art/chapter02/yuta-face.webp?v=54'))
 s.arrive();await ready(10);assert(levels.has('rainbound')&&levels.has('officer')&&levels.has('oda')&&!levels.has('mudra'))
 assert(levels.has('yuta-face')&&levels.has('cast'))
 assert.equal(transfers.filter(name=>name==='yuta-face').length,1)
 s.avenue();await ready(15);assert(levels.has('oda-prop'));assert(levels.has('hall')&&levels.has('grove')&&levels.has('paving')&&levels.has('showcase')&&levels.has('officer')&&levels.has('sedan')&&levels.has('keyaki')&&levels.has('oda'))
 assert(!levels.has('yuta-face'))
 s.avenue(32.75,7);await ready(15);assert(levels.has('rainbound')&&!levels.has('hall'))
 s.road(false);await ready(16);assert(levels.has('sedan')&&levels.has('mudra'))
 s.road(true);await ready(19)
 assert(!levels.has('sedan')&&names.slice(-4).every(name=>levels.has(name)))
 s.road(false);await ready(16)
 assert(levels.has('sedan')&&names.slice(-4).every(name=>!levels.has(name)))
 s.ueno(false);await ready(uenoArt.length)
 assert(levels.has('abbot')&&urls.includes('./art/chapter05/abbot.webp?v=27'))
 s.ueno(true);s.ueno(true,true);await ready(uenoArt.length)
 assert.equal(transfers.filter(name=>name==='abbot').length,1)
 s.area(5,true);s.area(0);await ready(10)
 assert.deepEqual(levels,new Set([...names.slice(0,8),'hero','ronin']))
})

test('all six player poses use the dedicated first-person mesh, independent of the prologue skeleton',()=>{
 const actor=readFileSync('docs/actors.js','utf8')
 assert.match(actor,/\[0,1,1,1,0,1\]\.map\(\(side,k\)=>readRig\(mount\[side\],k\)\)/)
 assert.doesNotMatch(actor,/shinobi|freeHand|loosePalms/)
 assert.doesNotMatch(readFileSync('docs/engine.js','utf8'),/'shinobi'/)
})

test('the message, transit story and preview have four subtitle tracks',()=>{
 for (const key of ['story-1','story0','story1','story2','breath','departed','strange','knock','seven','preview','stopping','ahead','blackout','sweep','third','z02','upstairs','ticket','hills','trees','takeA2','followOda','keepGoing','entrust','standBack','exhausted','carryOn','nextPart','sitHere','yourTurn']){
   assert.equal(strings[key].length,languages.length)
   assert(strings[key].every(s=>s.trim().length>0))
 }
 const html=readFileSync('docs/index.html','utf8')
 assert.doesNotMatch(html,/<video|<source|blackout[.]mp4/)
 assert.match(html,/id="enterTrain"/)
 assert.match(html,/id="leaveTrain"/)
 assert.doesNotMatch(readFileSync('docs/game.js','utf8'),/movie|[.]mp4|cinema/)
 for (const key of ['bell','run','shop','master','close','last','strange','ghost','stop','light','son','reply','wait','hurt','arrive','police','me','rescue','brother','departed','knuckles','protect','sister','rest','check','follow','hide','knees','keepup']){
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

test('speaker starts or recovers audio in one tap, without persisting a false mute',async t=>{
 const original=globalThis.window
 t.after(()=>{if(original===undefined)delete globalThis.window;else globalThis.window=original})
 let tick,ctx,opened=0
 const param={setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}
 const node=()=>({gain:param,frequency:param,Q:param,connect(){},start(){},stop(){}})
 class Audio {
  state='suspended';currentTime=0;sampleRate=8
  constructor(){ctx=this;opened++}
  createDynamicsCompressor(){return {threshold:{},ratio:{},connect(){}}}
  createGain(){return node()}
  createBiquadFilter(){return node()}
  createOscillator(){return node()}
  createBuffer(){return {getChannelData:()=>new Float32Array(8)}}
  createBufferSource(){return node()}
  async resume(){this.state='running'}
  async suspend(){this.state='suspended'}
  async close(){this.state='closed'}
 }
 globalThis.window={AudioContext:Audio}
 t.mock.method(globalThis,'setInterval',fn=>{tick=fn;return 0})
 const sound=await import('./docs/sound.js?recovery')
 sound.recoverAudio()
 assert.equal(opened,0)
 sound.toggleAudio()
 assert.equal(ctx.state,'running')
 assert.equal(sound.levels.mute,false)
 for(const state of ['interrupted','suspended','closed']){
  ctx.state=state
  sound.recoverAudio({target:{closest:selector=>selector==='#audio'}})
  assert.equal(ctx.state,state)
  sound.toggleAudio()
  assert.equal(ctx.state,'running')
  assert.equal(sound.levels.mute,false)
 }
 assert.equal(opened,2)
 sound.toggleAudio()
 ctx.state='interrupted'
 sound.recoverAudio()
 assert.equal(ctx.state,'interrupted')
 assert.equal(sound.levels.mute,true)
 sound.toggleAudio()
 assert.equal(sound.levels.mute,false)
 ctx.state='suspended'
 for(let i=0;i<10;i++)tick()
 assert.equal(ctx.state,'running')
 ctx.currentTime+=1;tick()
 // A clock that stops despite "running" gets a single suspend/resume.
 for(let i=0;i<10;i++)tick()
 assert.equal(ctx.state,'suspended')
 await Promise.resolve()
 assert.equal(ctx.state,'running')
 ctx.currentTime+=1;tick()
 sound.recoverAudio()
 assert.equal(opened,2)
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

import {redTrial,sealSeconds,editAnswer} from './docs/rules.js'
import {aisle,doors,canOpen,openNext,moveInTrain,doorFraction,carNumber,womanAt} from './docs/crossing.js'
import {encounter,motionTime,guardTime,clearTime} from './docs/encounter.js'
import {pendulum} from './docs/pendulum.js'
import {sealPhase} from './docs/poses.js'
test('doors require proximity and travel, not just an input, in either frame-rate range',()=>{
 for(const fps of [12,30,60,120]){
  const p=aisle(),walk=(t,s=0,f=1)=>{for(let n=0;n<t*fps;n++)moveInTrain(p,1/fps,s,f,0)}
  assert.equal(carNumber(p.s),3)
  for(let i=0;i<2;i++){
   assert(!openNext(p))
   walk(10)
   assert.equal(p.s,doors[i]-.64)
   assert(canOpen(p)&&openNext(p))
   assert(!openNext(p))
   walk(.71)
   assert.equal(p.s,doors[i]-.64)
   assert(doorFraction(p,i)<1)
   walk(1.08)
   assert.equal(carNumber(p.s),2-i)
   assert.equal(doorFraction(p,i),1)
   assert(!p.turn)
  }
  walk(4)
  assert(p.turn>0&&!canOpen(p))
  assert(p.s<womanAt)
  walk(20,0,-1)
  assert.equal(carNumber(p.s),3)
  walk(4,1,0)
  assert(p.x<.51)
 }
})
test('woman in red uses ten distinct typed facts, no distractors and a fresh 20s deadline',()=>{
 const g=redTrial()
 assert.equal(g.problems.length,10)
 assert.equal(new Set(g.problems.map(q=>q.a+','+q.b)).size,10)
 assert(g.problems.every(q=>q.a>=2&&q.b>=2&&q.a<=10&&q.b<=10&&!('choices' in q)))
 const q=g.active,clock=new QuestionTimer(sealSeconds)
 assert.equal(clock.duration,20)
 assert(!clock.advance(19.999))
 assert(clock.advance(.002))
 assert(!clock.advance(22))
 g.timeout();assert.equal(g.hp,75)
 for(const v of [NaN,'',null,-1,3.21,1000])assert.equal(g.submit(v),undefined)
 for(const v of [0,0])assert.equal(g.submit(v),false)
 assert.equal(g.hp,25);assert.equal(g.active,q)
 for(let i=0;i<10;i++){assert(!g.unlocked);assert.equal(g.submit(g.active.product),true)}
 assert(g.unlocked)
 assert.equal(new QuestionTimer().duration,10)
})
test('answer pad accepts 100 and edits without ever interpreting a blank as zero',()=>{
 const enter=(...keys)=>keys.reduce(editAnswer,'')
 assert.equal(enter('1','0','0','0'),'100')
 assert.equal(enter('0','0','1','9','backspace','2'),'12')
 assert.equal(enter('2','delete','e','-','.'),'')
 assert.equal(enter('backspace'),'')
})
test('the head leads the torso, then the player retreats before raising both hands',()=>{
 const pose=(s,t,c=0,h=0)=>encounter(s,t,0,c,h,{x:.4,s:womanAt-3.2})
 const turn=pose('ambush',1),contact=pose('ambush',2.21),guard=pose('ambush',guardTime)
 assert(turn.turn>turn.twist&&turn.twist>turn.rise)
 assert(contact.lunge>.9&&contact.stow<.1&&contact.lift>3)
 assert(guard.s<contact.s&&guard.stow===1&&guard.lift===0)
 assert(pose('strike',.4).z>guard.z+1.5)
 assert(pose('cast',1.7,1.45,8).recoil>.92)
 assert.equal(pose('relief',10,0,10).speed,1)
 assert.equal(pose('relief',clearTime,0,10).speed,0)
 assert(pose('relief',16,0,10).look>.99)
 assert(pose('relief',19,0,10).look===0)
 assert(Math.abs(motionTime(3.5)-motionTime(2.5)-.08)<1e-5)
 for(const distance of [3.04,3.14,3.24]){
  const p=encounter('ambush',3.58,3.58,0,0,{x:.3,s:womanAt-distance})
  assert(Math.abs(womanAt-p.s-p.z-.582)<.002)
  assert(p.lift>3)
 }
 for(let i=0;i<400;i++){
  const p=pose('ambush',i/100)
  assert(womanAt-p.s-p.z>.56)
  assert(p.stow===1||p.lift>=3)
 }
})
test('fabric springs have bounded animation at low FPS and settle after a pause',()=>{
 for(const dt of [.115,1/24,1/60,1/120]){
  const f=pendulum(15,.45,.27)
  f(0,dt)
  for(let i=0;i<2/dt;i++)assert(Math.abs(f(1,dt))<=.27)
  assert(Math.abs(f(1,dt))<.0001)
  assert.equal(f(0,1),0)
 }
})
test('one wrist remains in frame while the opposite hand turns over',()=>{
 for(let i=0;i<2250;i++){
  const l=sealPhase(i/1000,0),r=sealPhase(i/1000,1)
  assert(Math.min(l.dip,r.dip)<.7)
 }
})
test('Blender face has bounded UVs, two distinct expressions and valid triangle indices',()=>{
 const b=readFileSync('docs/red-face.bin')
 const n=b.readUInt32LE(0),f=b.readUInt32LE(4)
 assert(n>20000&&f>40000)
 assert.equal(b.length,8+n*48+f*6)
 const strength=[0,0]
 for(let i=0;i<n;i++){
  const offset=8+i*48
  const x=Array.from({length:12},(_,k)=>b.readFloatLE(offset+k*4))
  assert(x.every(Number.isFinite))
  assert(x[3]>.21&&x[3]<.79&&x[4]>0&&x[4]<1)
  for(let j=0;j<2;j++)strength[j]+=Math.abs(x[7+j*3])
 }
 assert(strength.every(v=>v>.1))
 for(let i=0;i<f*3;i++)assert(b.readUInt16LE(8+n*48+i*2)<n)
})
for(const name of ['crimson-hand','oda-hand','satsuki-hand'])test(name+' keeps shared topology and valid UVs in all poses',()=>{
 const file=readFileSync('docs/'+name+'.bin')
 const n=file.readUInt32LE(0),f=file.readUInt32LE(4)
 assert(name==='crimson-hand'?n>1000&&f>2000:n>6500&&f>13000)
 assert.equal(file.length,8+56*n+6*f)
 const travel=[0,0]
 for(let i=0;i<n;i++){
  const v=Array.from({length:14},(_,k)=>file.readFloatLE(8+56*i+4*k))
  assert(v.every(Number.isFinite))
  assert(v[0]>0&&v[0]<.744&&v[1]>.879&&v[1]<.995)
  for(let j=2;j<14;j+=4){
   assert(Math.hypot(v[j],v[j+1],v[j+2])<.22)
   assert(v[j+3]>0&&v[j+3]<1.3)
   if(j>2)travel[(j-6)/4]+=Math.abs(v[j+2]-v[j-2])
  }
 }
 assert(travel.every(t=>t>1))
 for(let i=0;i<f*3;i++)assert(file.readUInt16LE(8+56*n+2*i)<n)
})
import {frames} from './docs/lettering.js'
test('all shop and station signs have non-overlapping, inset lettering in all languages',()=>{
 for(const key of ['lock','stairs','shelter']){
  for(const text of strings[key])assert(frames[text],text)
 }
 for(const key of ['みどり商店','地下鉄  渋谷駅','渋谷    SHIBUYA','渋谷駅    B1'])assert(frames[key],key)
 const rects=Object.values(frames)
 for(const [i,[l,t,r,b]] of rects.entries()){
  assert(l>=5&&t>=5&&l<r&&t<b&&r<=4091&&b<=2727)
  for(const [x,y,u,v] of rects.slice(0,i))assert(x>=r||y>=b||l>=u||t>=v)
 }
})
test('three Blender bodies have independent bite poses, bounded sleeve UVs and complete meshes',()=>{
 const file=readFileSync('docs/shibuya.bin')
 let offset=0
 for(let person=0;person<3;person++)for(let part=0;part<10;part++){
  const n=file.readUInt32LE(offset),faces=file.readUInt32LE(offset+4)
  offset+=8
  const count=part===1?8:6
  assert(n>100&&faces>n)
  let movement=0
  for(let i=0;i<n;i++){
   const data=Array.from({length:count},(_,j)=>file.readFloatLE(offset+4*j))
   assert(data.every(Number.isFinite))
   for(const uv of data.slice(3,5))assert(uv>=0&&uv<=1)
   if(part>=6)assert(person===2?data[3]<.75:data[3]>.75)
   if(part===1)movement=Math.min(movement,data[6])
   offset+=count*4
  }
  if(part===1)assert(movement<-.018)
  for(let i=0;i<faces*3;i++,offset+=2)assert(file.readUInt16LE(offset)<n)
 }
 assert.equal(offset,file.length)
})

test('Yuta has a separate static face and an articulated index with fixed wrist vertices',()=>{
 const buf=readFileSync('docs/yuta.bin')
 let k=0
 for(const hand of [false,true]){
  const count=buf.readUInt32LE(k),faces=buf.readUInt32LE(k+4)
  k+=8
  assert(count>(hand?6600:17000)&&faces>(hand?13000:34000))
  let raised=0,still=0
  for(let i=0;i<count;i++,k+=36){
   const a=Array.from({length:9},(_,j)=>buf.readFloatLE(k+4*j))
   assert(a.every(Number.isFinite))
   assert(a[3]>(hand?.75:0)&&a[3]<(hand?1:.5)&&a[4]>0&&a[4]<1)
   if(hand)assert(a[2]+.012>0&&a[2]+a[8]+.012>0)
   if(a[8]>.025)raised++
   if(!a[6]&&!a[7]&&!a[8])still++
  }
  assert(hand?raised>20&&still>count/2:still===count)
  for(let i=0;i<faces*3;i++,k+=2)assert(buf.readUInt16LE(k)<count)
 }
 assert.equal(k,buf.length)
})

test('the swipe crosses the frame on impact and the lens returns from Yuta to his sister',()=>{
 const pose=(s,t)=>encounter(s,t,t,0,s==='relief'?10:0,{x:0,s:womanAt-3.15})
 const wind=pose('strike',.21),hit=pose('strike',.39),recover=pose('strike',1.14)
 assert(wind.cut===0&&hit.cut>.4&&hit.lunge>.99&&recover.lunge===0)
 const face=pose('relief',13.5),hand=pose('relief',16),sister=pose('relief',19)
 assert(face.s>hand.s&&hand.s>sister.s)
 assert(face.yaw>hand.yaw&&hand.pitch<sister.pitch)
 for(let i=0;i<clearTime*100-1;i++){
  const p=pose('relief',i/100),q=pose('relief',(i+1)/100)
  if(!!p.seated!==!!q.seated){assert(p.fade>.99&&q.fade>.99);continue}
  for(const name of ['x','y','s','yaw','pitch'])assert(Math.abs(p[name]-q[name])<.033,name)
 }
})

test('Oda is an independent face with valid UVs, indices and two expression channels',()=>{
 const data=readFileSync('docs/oda.bin')
 const n=data.readUInt32LE(0),f=data.readUInt32LE(4)
 assert(n>=42000&&f>=84000)
 assert.equal(8+32*n+6*f,data.length)
 let jaw=0,brow=0
 for(let i=0;i<n;i++){
  const a=Array.from({length:8},(_,j)=>data.readFloatLE(8+32*i+j*4))
  assert(a.every(Number.isFinite))
  assert(a[3]>0&&a[3]<.5&&a[4]>0&&a[4]<1)
  jaw+=a[6];brow+=a[7]
 }
 assert(jaw>1&&brow>1)
 for(let i=0;i<f*3;i++)assert(data.readUInt16LE(8+32*n+2*i)<n)
})
test('the train reaches its mark and comes to a halt before anyone boards',()=>{
 const pose=t=>encounter('relief',t,t,0,10,{x:0,s:womanAt-3})
 for(let t=17.2;t<26;t+=.02){
  const p=pose(t)
  assert(p.platform&&p.remaining>=0)
  if(p.open>0)assert(p.speed<1e-5&&p.remaining<1e-4)
 }
 assert(Math.abs(pose(18).remaining-12.216)<.001&&pose(23).open===1&&pose(27).seated)
})
import {flights,top,ambush,elevation,advanceGuide,checkpoint,lookout,leadStart,walk as ascend,partnerFrame,release as recovered,shots,finish as endOfWalk} from './docs/avenue-path.js'
test('the two flights lead from the platform through the gates and out, with a single encounter',()=>{
 const p={x:0,s:0,pace:1,distance:0,safe:false}
 assert.equal(elevation(0),2*elevation(14))
 assert.equal(elevation(top),0)
 for(const d of flights)assert(elevation(d+.5)>elevation(d))
 for(let i=0;i<800;i++){
  const old=elevation(p.s)
  const active=ascend(p,1,0,0,.05)
  assert(elevation(p.s)>=old&&elevation(p.s)-old<.09)
  if(active){assert.equal(p.s,ambush);break}
 }
 assert.equal(p.s,ambush)
 p.safe=true
 for(let i=0;i<250;i++)assert(!ascend(p,1,0,0,.05))
 assert.equal(p.s,endOfWalk)
})
test('the guide runs independently and holds at both destinations',()=>{
 const p={s:0,x:0,distance:0,pace:0,safe:false,fight:-1,guide:leadStart}
 const q={...p}
 for(let i=0;i<400;i++){
  const before=p.guide
  ascend(p,i<110?1:-1,0,0,.05,true)
  advanceGuide(p,.05);advanceGuide(q,.05)
  assert.equal(p.guide,q.guide)
  assert(p.guide>=before&&p.guide<=checkpoint)
  assert.equal(partnerFrame(p,i/20).along,p.guide)
 }
 assert.equal(p.s,-.44)
 assert.equal(p.guide,checkpoint)
 assert.equal(partnerFrame(p,20).run,0)
 p.fight=6
 advanceGuide(p,1)
 assert.equal(p.guide,checkpoint)
 p.fight=-1;p.safe=true;p.guide=checkpoint+.43
 for(let i=0;i<180;i++)advanceGuide(p,.05)
 assert.equal(p.guide,lookout)
 assert.equal(partnerFrame(p,40).run,0)
})
test('Oda retains all source joints, two closed clips and normalized influences',()=>{
 const bytes=readFileSync('docs/officer-motion.bin')
 const {buffer,byteOffset}=bytes
 const [count,n,run,walk]=new Uint32Array(buffer,byteOffset,4)
 assert.deepEqual([count,n,run,walk],[readFileSync('docs/officer.bin').readUInt32LE(),34,20,32])
 let start=16+4*n+64*n
 for(const frames of [run,walk]){
  const values=new Float32Array(buffer,byteOffset+start,frames*n*7)
  assert(values.every(Number.isFinite))
  for(let k=0;k<n*7;k++)assert(Math.abs(values[k]-values[(frames-1)*n*7+k])<.0001)
  start+=values.byteLength
 }
 start+=6*count
 assert.equal(start+8*count,bytes.length)
 for(let k=start;k<bytes.length;k+=8){
  let sum=0
  for(let j=0;j<4;j++){assert(bytes[k+j]<n);sum+=bytes[k+j+4]}
  assert(Math.abs(sum-255)<=2)
 }
})
test('Oda breathes, runs, responds, sits, then gets back up',()=>{
 const pose=t=>partnerFrame({s:32.75,guide:9,distance:20,pace:1,age:1,fight:t},t)
 for(const q of shots)assert(pose(q).flash>.98&&pose(q).raise>.985)
 assert(pose(7).fall>.99&&pose(8).slump>.99&&pose(8).tired>.99)
 assert.notEqual(pose(9).breath,pose(8).breath)
 assert(pose(-1).run===1&&pose(recovered).fall===0&&pose(recovered).slump===0)
})
test('the guide clears the gate and resumes the same trail after resting',()=>{
 const p={s:0,distance:0,pace:1,fight:-1,safe:false}
 for(let s=0;s<ambush;s+=.02){
  const pos=partnerFrame({...p,s,guide:s+leadStart},s/3.19)
  if(Math.abs(pos.along-14.69)<1.1)assert(Math.abs(pos.lane-2)<.26)
  assert.equal(pos.y,elevation(pos.along))
 }
 const end=partnerFrame({...p,s:ambush,fight:recovered},24)
 const resume=partnerFrame({...p,s:ambush,safe:true,pace:0},24)
 for(const k of ['lane','along','angle','lean','y'])assert(Math.abs(end[k]-resume[k])<.001,k)
})

import {gaitClock,footPlant,gait,bendLeg,tread,riser,stairs,ground} from './docs/avenue-path.js'
test('every riser gets a centred, stationary contact with alternating boots',()=>{
 for(const start of flights){
  let lastSide=0
  for(let j=0;j<stairs;j++){
   const s=start+(j+.5)*tread
   const side=Math.floor(gaitClock(s))%2?1:-1
   assert.notEqual(lastSide,side);lastSide=side
   for(const foot of [footPlant(s-.071,side),footPlant(s+.071,side)]){
    assert(foot.planted)
    assert(Math.abs(foot.x-s)<1e-7)
    assert(Math.abs(foot.y-elevation(start)-(j+1)*riser)<1e-7)
    assert.equal(foot.toe,0)
   }
  }
 }
})
test('both feet stay in reach through transitions and clear the stairs in swing',()=>{
 for(let s=0;s<endOfWalk;s+=.007){
  const {feet,height}=gait(s,1)
  for(const [i,{ahead,ankle,toe}] of feet.entries()){
   const {x,y}=footPlant(s,i?1:-1)
   assert(y>=ground(x)-.001)
   const [hip,knee,foot]=bendLeg(ahead,height-ankle,toe)
   assert(Math.abs(.436*Math.cos(hip)+.399*Math.cos(hip+knee)-height+ankle)<1e-6)
   assert(Math.abs(.436*Math.sin(hip)+.399*Math.sin(hip+knee)+ahead)<1e-6)
   assert(Math.abs(hip+knee+foot-toe)<1e-7)
  }
 }
})
test('the gait settles on stopping and the arms counter the leading leg',()=>{
 for(const s of [1,5.98,9,13,21.27,25,36]){
  const g=gait(s,0)
  assert.equal(Math.abs(g.beat)+Math.abs(g.sway),0)
  assert(Math.abs(g.feet[0].ankle-g.feet[1].ankle)<1e-6)
 }
 for(let i=0;i<10;i++){
  const g=gait(top+i*.816,1)
  assert(g.beat*(g.feet[1].ahead-g.feet[0].ahead)>0)
 }
})

test('published clay study is standalone, untextured and matches the downloadable version',()=>{
 const b=readFileSync('docs/oda/oda-clay.glb')
 assert(b.equals(readFileSync('production/oda-review/oda-clay.glb')))
 assert(readFileSync('docs/oda/Oda-White-Model.zip').equals(readFileSync('production/oda-review/Oda-White-Model.zip')))
 assert.equal(b.toString('ascii',0,4),'glTF')
 assert.equal(b.readUInt32LE(4),2)
 assert.equal(b.readUInt32LE(8),b.length)
 const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 assert(!doc.images&&!doc.textures&&!doc.buffers[0].uri)
 assert.equal(doc.meshes.length,12)
 let triangles=0
 for(const {primitives} of doc.meshes)for(const p of primitives){
  assert.equal(doc.accessors[p.attributes.NORMAL].count,doc.accessors[p.attributes.POSITION].count)
  assert.equal(p.attributes.TEXCOORD_0,undefined)
  triangles+=doc.accessors[p.indices].count/3
 }
 assert(triangles>150000)
 const count=name=>doc.accessors[doc.meshes.find(m=>m.name===name).primitives[0].indices].count/3
 assert(count('Face')>90000 && count('MPFB Suit')>16000)
 assert(count('Hand 1')>12000 && count('Hand 1')===count('Hand -1'))
 assert(count('Brim')>2000)
})

test('fitted suit has valid two-bone weights and in-bounds UVs and indices',()=>{
 const data=readFileSync('docs/oda-suit.bin')
 const n=data.readUInt32LE(0),f=data.readUInt32LE(4)
 assert(n>8500&&f>16000)
 assert.equal(data.length,8+48*n+6*f)
 const joints=new Set()
 for(let i=0;i<n;i++){
  const v=Array.from({length:12},(_,j)=>data.readFloatLE(8+48*i+4*j))
  assert(v.every(Number.isFinite))
  for(const j of v.slice(0,2)){
   assert(Number.isInteger(j)&&j>=0&&j<9)
   joints.add(j)
  }
  assert(v[2]>=0&&v[2]<=.5)
  assert(v[9]>=0&&v[9]<=1&&v[10]>=0&&v[10]<=1)
 }
 assert.equal(joints.size,9)
 for(let i=0;i<f*3;i++)assert(data.readUInt16LE(8+48*n+2*i)<n)
})

for (const name of ['officer','satsuki','passenger','sedan','sedan-far'])test(name+' has complete UV batches, bounded triangles and a valid rest pose',()=>{
 const bytes=readFileSync('docs/'+name+'.bin')
 const n=bytes.readUInt32LE(0),parts=bytes.readUInt32LE(4)
 assert(n>(name==='sedan-far'?3500:20000)&&n<65536)
 assert.equal(parts,name==='passenger'?5:4)
 let offset=8
 if(!name.startsWith('sedan')){
  const matrices=new Float32Array(bytes.buffer,bytes.byteOffset+offset,15*16)
  assert(matrices.every(Number.isFinite))
  offset+=matrices.byteLength+n*14
  for(let i=0;i<n;i++){
   const k=i*8+offset
   const sum=bytes[k+4]+bytes[k+5]+bytes[k+6]+bytes[k+7]
   assert(sum>=253&&sum<=257)
   assert(bytes.subarray(k,k+4).every(j=>j<15))
  }
  offset+=n*8
 }else{
  const positions=new Float32Array(bytes.buffer,bytes.byteOffset+offset,n*3)
  assert(positions.every(Number.isFinite))
  offset+=positions.byteLength
 }
 let triangles=0
 for(let i=0;i<parts;i++){
  const kind=bytes.readUInt32LE(offset),count=bytes.readUInt32LE(offset+4),len=bytes.readUInt32LE(offset+8)
  offset+=12
  assert.equal(kind,i)
  assert(count<65536&&count>0)
  assert(len>0&&len%3===0)
  const uvIndices=new Uint16Array(bytes.buffer,bytes.byteOffset+offset,3*count)
  for(let j=0;j<uvIndices.length;j+=3)assert(uvIndices[j]<n)
  offset+=count*6
  const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+offset,len)
  assert(indices.every(index=>index<count))
  offset=(offset+len*2+3)&~3
  triangles+=len/3
 }
 assert.equal(offset,bytes.length)
 assert.equal(triangles,{officer:90603,satsuki:129009,passenger:117436,sedan:52108,'sedan-far':9638}[name])
})

test('the archived Shinobi download preserves its walking skeleton and all four source clips',()=>{
 const src=readFileSync('docs/hero/Shinobi.glb')
 assert.equal(src.toString('ascii',0,4),'glTF')
 assert.equal(src.readUInt32LE(8),src.length)
 const size=src.readUInt32LE(12),glb=JSON.parse(src.subarray(20,20+size))
 assert.equal(glb.skins[0].joints.length,24)
 assert.deepEqual(glb.animations.map(a=>a.name),['Running','Walking','Block1','Block2'])
 assert.equal(glb.images.length,3)
 for(const img of glb.images){
  const v=glb.bufferViews[img.bufferView]
  assert(v.byteOffset+v.byteLength<=glb.buffers[0].byteLength)
 }
})
test('the character pack supplies all four independent views for each body',()=>{
 for(const name of ['tama','rai','fox','master','mudo','kai','mio']){
  for(const side of ['','-left','-rear','-right']){
   const file=readFileSync('production/concepts/turnarounds/'+name+side+'.png')
   assert.equal(file.toString('ascii',1,4),'PNG')
   const w=file.readUInt32BE(16),h=file.readUInt32BE(20)
   if(name==='fox'||!side)assert.deepEqual([w,h],[1254,1254])
   else assert(h===887&&w>380&&w<1000)
  }
 }
})

import {flightClock} from './docs/avenue-path.js'
test('the escape run anchors alternate boots every two risers and keeps the knees in reach',()=>{
 for(const start of flights){
  const base=flightClock(start)
  for(let i=0;i<stairs/2;i++){
   const s=start+(2*i+1.5)*tread
   const foot=footPlant(s,(base+i)%2?1:-1,false,true)
   assert(foot.planted)
   assert(Math.abs(foot.x-s)<1e-6)
   assert(Math.abs(foot.y-ground(s))<1e-6)
  }
 }
 for(let s=0;s<endOfWalk;s+=.014){
  const {height,feet}=gait(s,1,false,true)
  assert(height>.81&&height<1)
  for(const {ahead,ankle} of feet){
   assert(Math.hypot(ahead,height-ankle)<.835)
   assert(ankle+elevation(s)>=ground(s+ahead)+.073)
  }
 }
})
test('sprint speeds up both flights and the aisle without bypassing doors or the encounter',()=>{
 for(const from of [0,6,14,19,29]){
  const delta=fast=>{
   const p={s:from,x:0,distance:0,safe:false}
   ascend(p,1,0,0,.1,fast)
   return p.distance
  }
  assert(delta(true)>1.5*delta(false))
 }
 const p={s:ambush-.05,x:0,distance:0,safe:false}
 assert(ascend(p,1,0,0,.1,true));assert.equal(p.s,ambush)
 const a=aisle(),b=aisle()
 moveInTrain(a,.1,0,1,0,true);moveInTrain(b,.1,0,1,0)
 assert(a.s>b.s)
 for(let i=0;i<60;i++)moveInTrain(a,.05,0,1,0,true)
 assert.equal(a.s,doors[0]-.64)
 assert(openNext(a))
})


test('transparent foliage never inherits opaque pixels from a previous strip',()=>{
 const row=new Uint8ClampedArray(4),texels=new Uint16Array(2)
 const ctx={
  clearRect(){row.fill(0)},
  drawImage(bitmap,x,y){if(bitmap[y][3])row.set(bitmap[y])},
  getImageData:()=>({data:row})
 }
 const leaves=[[37,85,53,255],[0,0,0,0]]
 for(let y=0;y<2;y++)packPixels(readStrip(ctx,leaves,y,1,1,2),texels,y,2)
 assert(texels[0]>0)
 assert.equal(texels[1],0)
})

import {newWave,advanceWave,reserveTarget,resolveSeal,totalDown,waveSize,maxAssists} from './docs/wave.js'
import {avenuePoint,heading,bendEnd,barricade,escapeEnd,roppongiEnd} from './docs/avenue-path.js'
test('road bends to the right and the encounter gates both exits',()=>{
 const p={s:endOfWalk,x:0,distance:0,safe:true,extended:true,fight:-1,guide:checkpoint}
 assert(heading(p.s)===0)
 for(let i=0;i<500;i++){
  const prev=avenuePoint(p.s)
  ascend(p,1,0,0,.025,true);advanceGuide(p,.025)
  const point=avenuePoint(p.s)
  assert(Math.hypot(point.x-prev.x,point.z-prev.z)<=.104001)
 }
 assert.equal(p.s,barricade)
 assert.equal(heading(p.s),-Math.PI/2)
 assert.equal(avenuePoint(p.s).z,avenuePoint(bendEnd).z)
 assert.equal(p.guide,barricade+2.3)
 const partner=partnerFrame(p,0)
 assert(partner.localX> -avenuePoint(p.s).z+1.5)
 p.cleared=true
 for(let i=0;i<200;i++)ascend(p,1,0,0,.05,true)
 assert.equal(p.s,escapeEnd)
 p.fourth=true
 for(let i=0;i<200;i++)ascend(p,1,0,0,.05,true)
 assert.equal(p.s,roppongiEnd)
})
test('twenty identities share a single count and a seal cannot be stolen by an assist',()=>{
 const w=newWave()
 assert.equal(w.enemies.length,20)
 assert.equal(totalDown(w),0)
 const locked=reserveTarget(w)
 assert.equal(locked,reserveTarget(w))
 let last=0
 for(let n=0;n<6000;n++){
  const victim=advanceWave(w,.01)
  if(!victim)continue
  assert.notEqual(victim,locked)
  assert(w.time-last>=1.999&&w.time-last<=4.011)
  last=w.time
 }
 assert.equal(w.oda,maxAssists)
 assert.equal(w.oda,12)
 assert.equal(resolveSeal(w),locked)
 assert.equal(resolveSeal(w),null)
 while(totalDown(w)<waveSize){
  assert(reserveTarget(w));assert(resolveSeal(w))
 }
 assert.equal(w.hero,8)
 assert(w.enemies.every(e=>e.by&&Number.isFinite(e.died)))
 assert.equal(reserveTarget(w),null)
 assert.equal(totalDown(newWave()),0)
})
test('Oda leaves the last enemy for the player even after fast answers',()=>{
 const w=newWave()
 for(let i=0;i<19;i++){reserveTarget(w);resolveSeal(w)}
 for(let i=0;i<500;i++)assert.equal(advanceWave(w,.02),null)
 assert.equal(totalDown(w),19)
 reserveTarget(w);resolveSeal(w)
 assert.equal(totalDown(w),20)
})

test('parked models have two grounded LODs with valid UV references and triangle indices',()=>{
 for(const [kind,length] of Object.entries({van:3.79,sedan:4.79,kei:3.4,taxi:4.43})){
  let previous=Infinity
  for(const suffix of ['','-far']){
   const data=readFileSync('docs/traffic-'+kind+suffix+'.bin')
   const n=data.readUInt32LE(0),start=8+12*n
   assert.equal(data.readUInt32LE(4),1)
   const positions=new Float32Array(data.buffer,data.byteOffset+8,n*3)
   const x=positions.filter((_,i)=>i%3===0),y=positions.filter((_,i)=>i%3===1)
   assert(Math.abs(Math.min(...y))<.02)
   assert(Math.abs(Math.max(...x)-Math.min(...x)-length)<.05)
   const corners=data.readUInt32LE(start+4),indices=data.readUInt32LE(start+8)
   assert(corners>0&&corners<65536&&indices>0&&indices<previous&&indices%3===0)
   previous=indices
   const uv=start+12,tri=uv+6*corners
   assert.equal(data.length,Math.ceil((tri+2*indices)/4)*4)
   for(let j=uv;j<tri;j+=6)assert(data.readUInt16LE(j)<n)
   for(let j=tri;j<tri+2*indices;j+=2)assert(data.readUInt16LE(j)<corners)
  }
 }
})

test('the horde mixes speeds and stops advancing foot cycles while blocked',()=>{
 const w=newWave()
 for(let i=0;i<20;i++)advanceWave(w,.025)
 assert(w.enemies.some(e=>e.pace>2.7))
 assert(w.enemies.some(e=>e.pace>.9&&e.pace<1.8))
 assert.equal(new Set(w.enemies.map(e=>e.cycle)).size,waveSize)
 const e=reserveTarget(w)
 const {depth,cycle}=e
 for(let i=0;i<40;i++)advanceWave(w,.025)
 assert.equal(e.depth,depth)
 assert.equal(e.cycle,cycle)
 assert(e.pace<.001)
 w.attacker=e;w.hitAt=w.time
 advanceWave(w,.05)
 assert(Math.abs(e.hit-.05)<1e-6)
 assert(w.enemies.every(other=>other===e||other.hit<0))
})

import {mobileDevice} from './docs/surface.js'
test('mobile budgets include desktop-mode iPad and exclude desktop Safari',()=>{
 assert(mobileDevice({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'}))
 assert(mobileDevice({platform:'MacIntel',maxTouchPoints:5}))
 assert(mobileDevice({userAgent:'Android'}))
 assert(!mobileDevice({platform:'MacIntel',maxTouchPoints:0}))
})

test('mobile keeps street upgrades out of the gates and cancels uploads on GPU loss',async t=>{
 const requests=[],levels=new Set(),published=[]
 const saved=new Map(['Worker','OffscreenCanvas','fetch'].map(key=>[key,globalThis[key]]))
 t.after(()=>{for(const [key,value] of saved)if(value===undefined)delete globalThis[key];else globalThis[key]=value})
 globalThis.fetch=async url=>{
  requests.push(url)
  const file=readFileSync('docs/'+url.split('?')[0])
  return {ok:true,blob:async()=>file}
 }
 globalThis.OffscreenCanvas=class {}
 globalThis.Worker=class {
  postMessage({width,maxHeight}){
   setImmediate(()=>this.onmessage({data:{w:width,h:maxHeight,pixels:new Uint16Array(1)}}))
  }
 }
 let device={
  demote(name){levels.delete(name)},
  async promote(name,w,h,pixels,valid){
   if(!valid())return false
   levels.add(name);published.push([w,h]);return true
  }
 }
 const entries={get:name=>name?{id:name}:undefined}
 const s=stream({stripe:()=>0,linkHD:()=>{}},new ArrayBuffer(2097152),entries,()=>device,true)
 async function ready(count){
  for(let i=0;!s.ready&&i<60;i++)await new Promise(r=>setImmediate(r))
  assert(s.ready)
  assert.equal(s.loaded,count)
  assert.equal(levels.size,count)
 }
 s.prefetch()
 assert.equal(requests.length,0)
 s.area(0);assert.equal(requests.length,1);assert(!s.blocking);await ready(5)
 assert.deepEqual(requests.slice(0,2),['./art/mobile/hero.webp?v=47','./art/mobile/ronin.webp?v=47'])
 assert(levels.has('hero')&&levels.has('ronin'))
 s.afterPrologue();await ready(4)
 assert(levels.has('mudra')&&!levels.has('hero')&&!levels.has('ronin'))
 s.fight();await ready(6);assert(levels.has('thunder'))
 s.clear();await ready(7);assert(levels.has('thunder'))
 for(const x of [5,8,11.5,15]){s.area(x,true);await ready(6)}
 s.onTrain();await ready(7)
 assert.deepEqual(levels,new Set(['lock','car','cast','satsuki','yuta-face','mudra','thunder']))
 s.arrive();await ready(6);assert(levels.has('cast')&&levels.has('yuta-face')&&levels.has("rainbound"))
 const before=requests.length
 s.avenue();await ready(6)
 assert.deepEqual(levels,new Set(['hall','oda','officer','yuta-face','cast','satsuki']))
 assert.equal(requests.filter(url=>url==='./art/mobile/yuta-face.webp?v=54').length,1)
 assert.equal(requests.length,before+1)
 for(const x of [5.65,11.52,14.69,15,16,18.84])s.avenue(x)
 assert.equal(requests.length,before+1)
 s.avenue(18.85);await ready(5);assert(!levels.has('cast')&&!levels.has('yuta-face'))
 assert(levels.has('grove')&&levels.has('paving'))
 s.avenue(17);assert(s.ready)
 s.avenue(32.75,7);await ready(5);assert(levels.has('rainbound')&&!levels.has('officer'))
 s.road(false);await ready(6)
 s.road(true);await ready(6)
 s.fourth();await ready(5)
 assert(levels.has("roppongi")&&levels.has("grove")&&levels.has("store"))
 s.fourth(false,false,true);await ready(6)
 assert(levels.has("cast")&&levels.has("mudra"))
 s.fourth(true);await ready(6)
 assert(levels.has('master')&&levels.has('thunder'))
 s.fourth(true,true);await ready(5)
 assert(levels.has("bluebird")&&levels.has("aerial"))
 assert(levels.has("hero"))
 const cabin=requests.length
 s.fourth(true,true,false,true);await ready(5)
 assert(levels.has('rainbound')&&levels.has('ronin')&&!levels.has('hero')&&!levels.has('officer'))
 s.ueno(false);await ready(6);assert(levels.has('abbot')&&levels.has('rainbound')&&levels.has('hero')&&levels.has('ronin'))
 s.ueno(true);await ready(6);assert(levels.has('abbot')&&levels.has('ronin')&&levels.has('prajna')&&!levels.has('hero'))
 s.ueno(true,true);await ready(6);assert(levels.has('abbot')&&levels.has('hero')&&!levels.has('prajna'))
 s.ueno(false);await ready(6);assert(levels.has('abbot')&&levels.has('hero')&&levels.has('ronin'))
 assert.equal(requests.filter(url=>url==='./art/mobile/abbot.webp?v=27').length,1)
 s.hospital('air');await ready(6);assert(levels.has('rainbound')&&levels.has('ronin')&&!levels.has('hero')&&!levels.has('officer'))
 assert(!levels.has('abbot'))
 assert.equal(requests.slice(cabin).filter(url=>url.includes('/ronin.webp')).length,1)
 s.hospital('roof');await ready(6);assert(levels.has('hero')&&levels.has('officer')&&!levels.has('ronin')&&!levels.has('rainbound'))
 s.hospital('stair');await ready(6);assert(!levels.has('hero')&&!levels.has('ronin'))
 s.hospital('lab',true);await ready(6);assert(levels.has('hero')&&!levels.has('coldcase'))
 s.hospital('lab');await ready(6);assert(levels.has('officer')&&levels.has('rainbound'))
 assert(levels.has('coldcase')&&!levels.has('hero'))
 assert(requests.filter(url=>/\/(ronin|hero)\.webp/.test(url)).every(url=>url.endsWith('?v=47')))
 s.hospital('dawn');await ready(6)
 assert.deepEqual(levels,new Set(['commuter','student','staff','paving','keyaki','bars']))
 for(const name of ['commuter','student','staff'])assert(requests.includes('./art/mobile/'+name+'.webp?v=41'))
 assert(requests.every(url=>url.startsWith('./art/mobile/')))
 assert(published.every(([w,h])=>w===2048&&h===2048))
 const n=published.length
 s.avenue();device=null;levels.clear();s.fallback()
 await ready(0)
 s.avenue(24);await ready(0)
 assert.equal(published.length,n)
})

import {challenge,hitHero,hitMaster,startAttack} from './docs/duel.js'
test('master alternates spells, grants a single automatic lightning counter at 30 and caps damage',()=>{
 const b=challenge(),hero=new Run(10)
 assert.equal(b.hp,100)
 for(let i=1;i<=10;i++){
  startAttack(b)
  assert.equal(b.attack,i%2?'illusion':'burning')
  assert.equal(hitHero(b,hero),i===7)
  assert.equal(hero.hp,100-10*i)
  if(i===7)hitMaster(b,1)
 }
 assert.equal(b.hp,70)
 for(const [spell,hp] of [[0,60],[2,40],[1,10],[2,0]]){
  hitMaster(b,spell)
  assert.equal(b.hp,hp)
 }
 assert.equal(challenge().counter,false)
})
test('Roppongi sends ten enemies and leaves at least five for the player',()=>{
 const w=newWave(10,5)
 for(let i=0;i<900;i++)advanceWave(w,.05)
 assert.equal(w.oda,5)
 for(let i=0;i<5;i++){assert(reserveTarget(w));resolveSeal(w)}
 assert.equal(totalDown(w),10)
 assert.equal(reserveTarget(w),null)
})
test('master skin and full GLB collapse duration are present',()=>{
 const src=readFileSync('docs/master.bin')
 assert.deepEqual([8,12,16,20,24].map(i=>src.readUInt32LE(i)),[52,32,96,81,69])
})

import {Attack,loadoutFor,lightning,spellName,spells} from './docs/combat.js'
test('spell slots and shortcuts follow the loadout, not the gesture or damage order',()=>{
 for(const chapter of [1,2,3,4]){
  const slots=loadoutFor(chapter,chapter===2)
  assert.equal(slots.map(s=>s.key).join(''),chapter===2?'qwe':'123')
  for(const {index} of slots)assert(strings[spellName(index,chapter===4)])
 }
 assert.deepEqual(loadoutFor(5,false,['fire','seal']).map(s=>spells[s.index].damage),[20,10])
 assert.equal(spellName(lightning,true,true),'counter')
 assert.throws(()=>loadoutFor(4,true,['fire','fire']))
 assert.throws(()=>loadoutFor(4,false,['typo']))
})
test('all spells release, impact and recover exactly once across pauses and skipped frames',()=>{
 const events=[]
 const a=new Attack((key,slot)=>events.push([key,slot]),i=>events.push(['damage',i]))
 for(const {index} of loadoutFor(1)){
  for(const frames of [[0,.32,1.2,1.2,1.8,1.8,2.79,3],[4,5]]){
   events.length=0
   a.start(index)
   assert.equal(frames.filter(t=>a.advance(t)).length,1)
   assert.deepEqual(events,['seal','launch','damage','hit'].map(e=>[e,index]))
   assert.equal(a.clock,0)
  }
 }
 a.start(0);a.advance(.2);a.start(lightning)
 events.length=0;a.advance(4)
 assert.deepEqual(events,[['launch',lightning],['damage',lightning],['hit',lightning]])
})
import {summons,flight,cabin,departure,flightTime,duelAt,skyCut,finishAt} from './docs/sequence.js'
test('dialogue has localized captions, voice and no overlap before the next shot',()=>{
 for(const [shots,end] of [[summons,duelAt],[flight,finishAt]]){
  for(const [i,[t,key,duration]] of shots.entries()){
   assert(t+duration<=(shots[i+1]?.[0]??end))
   assert.equal(strings[key].length,languages.length)
   assert(readFileSync('docs/voice/'+key+'.mp3').length>5000)
  }
 }
 assert.equal(flightTime(departure),cabin)
 assert.equal(flightTime(cabin+1),cabin)
 assert(Math.abs(flightTime(skyCut)-cabin-3.12)<.0001)
})
test('open airframe and both rotors have complete vertex and index buffers',()=>{
 const buffer=readFileSync('docs/bluebird.bin')
 let pos=0
 for(const part of ['body','rotor','fan']){
  const n=buffer.readUInt32LE(pos),k=buffer.readUInt32LE(pos+4)
  assert(n>0&&k>0&&k%3===0,part)
  pos+=8
  for(let j=0;j<n*6;j++,pos+=4)assert(Number.isFinite(buffer.readFloatLE(pos)),part)
  for(let j=0;j<k;j++,pos+=4)assert(buffer.readUInt32LE(pos)<n,part)
 }
 assert.equal(pos,buffer.length)
})

import {doorTravel,boardingPose,boardingBeats,doorClose,steps,deck,closeShot,recessInsert,heroMetres,cabinPoint,cabinYaw,seatLanes,seatBack,treadDepth} from './docs/sequence.js'
test('Bluebird slides aft, holds clear of boarding, then seats before liftoff',()=>{
 assert.equal(doorTravel(0),0)
 const travel=doorTravel(4)
 assert(travel>2.312)
 for(let i=1;i<=Math.round(cabin*100);i++){
  const t=i/100,z=doorTravel(t)
  assert(z>=0&&z<=travel)
  if(t<=3.56)assert(z>=doorTravel(t-.01))
  if(t>=3.56&&t<=doorClose)assert.equal(z,travel)
  if(t>doorClose)assert(z<=doorTravel(t-.01))
 }
 for(const t of [doorClose+1.04,cabin,cabin+5,departure,skyCut,finishAt])assert.equal(doorTravel(flightTime(t)),0)
})
test('Bluebird passengers plant alternate feet on the two steps and enter through the open doorway',()=>{
 for(const hero of [false,true]){
  const at=s=>boardingPose(boardingBeats[+hero]+s,hero)
  const leading=hero?0:1
  for(const [time,foot,x,y] of [[.28,leading,...steps[0]],[.66,1-leading,...steps[1]],[1.17,leading,-1.03,deck],[1.62,1-leading,-.54,deck]]){
   for(const d of [0,.012,.026]){
    const pose=at(time+d),sole=pose.feet[foot]
    assert(Math.abs(pose.x+sole.ahead-x)<.0001)
    assert(Math.abs(pose.y+sole.up-y)<.0001)
   }
  }
  const seated=boardingPose(closeShot,hero)
  assert.equal(seated.sit,1)
  assert.equal(seated.y,deck)
  // The route faces +X at the door. End facing the nose (-Z).
  assert.equal(seated.heading,Math.PI/2)
  assert.deepEqual({x:seated.x,z:seated.z},cabinPoint(seatBack,seatLanes[+hero]))
  for(let i=0;i<=Math.round(doorClose*100);i++){
   const t=i/100,p=boardingPose(t,hero),q=boardingPose(t,!hero)
   assert(Math.hypot(p.x-q.x,p.z-q.z)>.8)
   if(p.x>=-2.05&&p.x<=-.75){
    assert.equal(doorTravel(t),2.34)
    assert(Math.abs(p.z)<.63)
    assert(p.lean>.18)
   }
   if(p.s<0)continue
   for(const f of p.feet){
    assert(Math.hypot(f.ahead-(hero?0:.022),p.hipHeight-f.up)<(hero?.768*heroMetres:.803),String(t))
   }
  }
 }
})
test('the hero has a stationary supporting foot throughout the helicopter climb',()=>{
 // Sample between the authored landing beats. A check at touchdown alone
 // misses an early takeoff of the trailing boot and a sideways slide.
 const contacts=[[-.19,.28,1,-2.54,0],[.28,.66,0,...steps[0]],
  [.66,1.17,1,...steps[1]],[1.17,1.62,0,-1.03,deck]]
 for(const [start,end,foot,x,y] of contacts){
  const count=Math.ceil((end-start)*240)
  let line
  for(let frame=0;frame<=count;frame++){
   const s=start+(end-start)*frame/count
   const pose=boardingPose(boardingBeats[1]+s,true)
   const support=pose.feet[foot]
   assert(Math.abs(pose.y+support.up-y)<1e-6,'early toe-off at '+s)
   assert(Math.abs(pose.x+support.ahead-x)<1e-6,'sliding sole at '+s)
   const lateral=pose.z-support.lateral
   line??=lateral
   assert(Math.abs(lateral-line)<.001,'lateral drift at '+s)
  }
 }
})
test('side glazing follows the fuselage and the seated row faces forward',()=>{
 assert.equal(cabinYaw,-Math.PI/2)
 assert.deepEqual(cabinPoint(.19,-1.004),{x:1.004,z:.19})
 assert.deepEqual(cabinPoint(.19,1.183),{x:-1.183,z:.19})
 for(const hero of [true,false]){
  const t=boardingBeats[+hero]
  for(let j=0;j<=240;j++){
   const {hipHeight,feet}=boardingPose(t+j/120,hero)
   for(const f of feet){
    const r=Math.hypot(f.ankle-(hero?0:.022),hipHeight-f.up)
    assert(r>.235&&r<(hero?.768*heroMetres:.803),'Knee reach '+[hero,j,r])
   }
  }
 }
 for(const [a,b] of [[.442,.325],[.44,.326],[.4351,.367]]){
  for(const d of [0,.03,.07,.1,.12,1])assert(bendLeg(d,0,0,a,b).every(Number.isFinite))
 }
})
test('the imported cabin insert stays below the finished floor at all four boots',()=>{
 const data=readFileSync(new URL('./docs/bluebird.bin',import.meta.url))
 const n=data.readUInt32LE(0),count=data.readUInt32LE(4)
 const pos=new Float32Array(data.buffer,data.byteOffset+8,n*6)
 const ix=new Uint32Array(data.buffer,data.byteOffset+8+n*24,count)
 // Sample the triangles, including those whose vertices lie outside the lane.
 function top(x,z){
  let height=-Infinity
  for(let j=0;j<count;j+=3){
   const a=6*ix[j],b=6*ix[j+1],c=6*ix[j+2]
   const u=pos[b]-pos[a],v=pos[b+2]-pos[a+2],r=pos[c]-pos[a],s=pos[c+2]-pos[a+2]
   const det=u*s-v*r
   if(Math.abs(det)<1e-10)continue
   const dx=x-pos[a],dz=z-pos[a+2],k=(dx*s-dz*r)/det,m=(u*dz-v*dx)/det
   if(k<0||m<0||m+k>1)continue
   const y=(1-k-m)*pos[a+1]+k*pos[b+1]+m*pos[c+1]
   if(y<1.6)height=Math.max(height,y)
  }
  return height
 }
 assert(top(-.16,.44)>deck+.1)
 recessInsert(pos)
 // Test against the real sloping shell under the second tread.
 const [x2,y2]=steps[1]
 for(const z of [-.61,-.405,-.22,-.12,.13]){
  for(const x of [x2-treadDepth/3,x2,x2+treadDepth/2]){
   const y=top(x,z)
   assert(Number.isFinite(y)&&y<y2-.05,'Hull above upper step '+[x,z,y])
  }
 }
 for(const lane of seatLanes)for(const side of [-.19,.19]){
  const {x,z}=cabinPoint(-.16,lane+side)
  assert(top(x,z)<=deck,'Seat footwell '+[x,z])
 }
 for(const z of [-.56,-.29,.26,.62])for(const x of [-.36,-.22,-.11,0]){
  const y=top(x,z)
  assert(Number.isFinite(y)&&y<=deck,'Hull intrusion at '+[x,z,y])
 }
})

import {readThunder,thunderPose} from './docs/thunder.js'
import {Group,Vector3} from './docs/lib/three.core.min.js'
test('thunder uses two sealed UV meshes with independent thumb anchors',()=>{
 const data=readFileSync('docs/thunder.bin')
 const hands=readThunder(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
 for(const [i,{vertices,indices,tip}] of hands.entries()){
  // Only UV seams split a position. Rejoin them before counting edge use.
  const positions=new Map(),edges=new Map(),ids=[]
  for(let j=0;j<vertices.length;j+=6){
   const [x,y,z,u,v]=vertices.subarray(j,j+5)
   assert(Number.isFinite(x+y+z)&&u>=0&&u<=1&&v>=0&&v<=1)
   const key=[x,y,z].join(',')
   if(!positions.has(key))positions.set(key,positions.size)
   ids.push(positions.get(key))
  }
  assert(positions.size>10000&&ids.length<65536)
  for(let j=0;j<indices.length;j+=3){
   for(let a=0;a<3;a++){
    const m=ids[indices[j+a]],n=ids[indices[j+(a+1)%3]]
    assert(m!==undefined&&n!==undefined&&m!==n)
    const key=Math.min(m,n)*65536+Math.max(m,n)
    const edge=edges.get(key)||0
    edges.set(key,edge+(m<n?1:4))
   }
  }
  // Exactly one traversal in either direction, no open edges or extra faces.
  for(const edge of edges.values())assert.equal(edge,5)
  const nail=new Vector3().fromArray(vertices,tip*6)
  assert(nail.x*(i?1:-1)>0&&Math.abs(nail.x)<.02&&nail.z>.12&&Math.abs(nail.y+.1)<.02)
 }
 assert.throws(()=>readThunder(data.buffer.slice(data.byteOffset,data.byteOffset+data.length-2)))
})
test('thunder closes without crossing, holds the opening, then separates without exposing sleeve ends',()=>{
 const data=readFileSync('docs/thunder.bin')
 const hands=readThunder(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
 const hand=new Group(),point=new Vector3()
 for(let frame=0;frame<=142;frame++){
  const t=frame/60
  const tips=[]
  for(const [i,{vertices,tip}] of hands.entries()){
   const pose=thunderPose(t,i)
   assert.equal(Boolean(pose),sealPhase(t,i).palm)
   if(!pose)continue
   const {x,y,z,pitch,yaw,roll,size}=pose
   hand.position.set(x,y,z);hand.rotation.set(pitch,yaw,roll,'ZXY');hand.scale.setScalar(size)
   hand.updateMatrix()
   const side=i?1:-1
   let closest=Infinity,hem=-Infinity
   for(let k=0;k<vertices.length;k+=6){
    point.fromArray(vertices,k).applyMatrix4(hand.matrix)
    closest=Math.min(closest,point.x*side)
    if(vertices[k+1]<-1.353)hem=Math.max(hem,-point.y/point.z)
   }
   assert(closest>=0&&hem<-.5)
   if(t>=.66&&t<=1.017)assert(closest<.001)
   point.fromArray(vertices,tip*6).applyMatrix4(hand.matrix)
   tips.push(-point.x/point.z)
  }
  if(t>=.66&&t<=1.017)assert(tips[1]-tips[0]>.008&&tips[1]-tips[0]<.014)
  if(t>=1.2&&t<=1.28)assert(tips[1]-tips[0]>.32)
 }
})

import {bank,lessons} from './docs/ueno/lesson.js'
import {lines as uenoLines} from './docs/ueno/lines.js'
test('Ueno always teaches three distinct characters before the three reading questions',()=>{
 assert.equal(bank.length,30)
 const inventory=new Map()
 for(const [text,chars,readings] of bank){
  assert.equal(text.split('□').length,2)
  assert.equal(new Set(chars).size,4)
  assert.equal(new Set(readings.split(' ')).size,4)
  for(const sound of readings.split(' '))assert.match(sound,/^[ㄅ-ㄩ]{1,3}[ˊˇˋ]?$/)
  inventory.set(chars[0],readings.split(' ')[0])
 }
 assert.equal(inventory.size,bank.length)
 let seed=314159
 for(let j=0;j<200;j++){
  const deck=lessons(()=>((seed=seed*16807%2147483647)/2147483647))
  assert.equal(new Set(deck.map(q=>q.glyph)).size,6)
  deck.forEach((q,i)=>{
   assert.equal(q.strong,i>=3)
   assert.equal(q.answer,i>=3?inventory.get(q.glyph):q.glyph)
   assert(q.choices.includes(q.answer))
  })
 }
})
test('All 17 Japanese Ueno lines have four subtitle variants and audio',()=>{
 assert.equal(Object.keys(uenoLines).length,17)
 for(const [key,{actor,text,duration}] of Object.entries(uenoLines)){
  assert(['abbot','oda','hero'].includes(actor))
  assert.equal(text.length,4)
  assert(text.every(s=>s.trim().length>0))
  // v51 uses 160 kb/s CBR. The full file, including tags, must fit the shot.
  for(const track of ['ja','en']){
   const bytes=readFileSync(new URL(voiceFile(key,track)))
   assert(bytes.length>6400&&bytes.length/20000<duration,track+' '+key)
  }
 }
})
test('Ueno hand anchors stay on their own side with the ink toward the first-person camera',()=>{
 for(const name of ['kotodama','prajna']){
  const buf=readFileSync('docs/'+name+'.bin')
  assert.equal(buf.toString('ascii',0,4),'THR1')
  let pos=4
  for(const sign of [-1,1]){
   const n=buf.readUInt32LE(pos),count=buf.readUInt32LE(pos+4),tip=buf.readUInt32LE(pos+8)
   pos+=12
   assert(tip<n&&n>10000&&n<65536&&count%3===0)
   const x=buf.readFloatLE(pos+tip*18),y=buf.readFloatLE(pos+tip*18+4),z=buf.readFloatLE(pos+tip*18+8)
   if(name==='prajna')assert(x*sign>.43&&y>.7&&z<-.21)
   else if(sign<0)assert(x>.04&&y>.46)
   else assert(x>.26&&y>.59)
   pos+=18*n
   for(let i=0;i<count;i++,pos+=2)assert(buf.readUInt16LE(pos)<n)
   pos=(pos+3)&~3
  }
  assert.equal(pos,buf.length)
 }
})

import {pressure,waveImpact} from './docs/ueno/shockwave.js'
import {palmFlight,palmImpact} from './docs/ueno/palm-flight.js'
test('Kotodama reaches the projected target on the cue and expands from there without a glyph',()=>{
 for(const [x,y] of [[.8,.46],[.58,.33],[1.17,.55]]){
  const at=t=>pressure(t,.65,.5,x,y)
  assert.equal(at(0),null)
  assert.equal(at(2.15),null)
  const release=at(.53),flight=at(1.03),hit=at(waveImpact)
  assert.equal(release.x,.65)
  assert(Math.abs(flight.x-x)<Math.abs(release.x-x))
  assert.equal(hit.x,x)
  assert.equal(hit.y,y)
  assert(hit.power===1&&hit.flight===1)
  for(let i=1;i<77;i++){
   const echo=at(waveImpact+i*.01)
   assert(echo.x===x&&echo.y===y)
   assert(echo.radius>hit.radius&&echo.power<hit.power)
  }
 }
})
test('Prajna forms in front of the player and pushes to contact before dissipating',()=>{
 for(const [x,y,d] of [[.18,-.1,3.8],[0,.16,4.3],[-.08,.03,2.28]]){
  const at=t=>palmFlight(t,x,y,d)
  assert.equal(at(0),null)
  assert.equal(at(1.16),null)
  const launch=at(.45),push=at(.57),hit=at(palmImpact)
  assert(launch.depth<push.depth&&push.depth<hit.depth)
  assert(launch.size>hit.size&&hit.size>=.59)
  assert.equal(hit.alpha,1)
  assert.equal(hit.x,x)
  assert.equal(hit.y,y)
  assert(at(.95).alpha<1)
 }
})

import {ink} from './docs/ueno/ink.js'
test('Archived Kotodama brush sources remain readable',()=>{
 assert.deepEqual(Object.keys(ink).sort(),bank.map(([,chars])=>chars[0]).sort())
 assert.equal(new Set(Object.values(ink)).size,bank.length)
 for(const d of Object.values(ink)){
  assert.match(d,/^M/)
  assert.doesNotMatch(d,/NaN|Infinity/)
 }
})

import {album,chapterMusic,shrineMusic,hospitalMusic,loopSeconds,createScore,musicURL} from './docs/score.js'
test('each encounter keeps its cue across questions and casts, all six chapters have separate scores',()=>{
 for(const state of ['ready','carReady','meet','lost','win','fallen','avenueEnd','echo'])assert.equal(chapterMusic(state),null)
 const wave={wave:{}},tower={...wave,fourth:true},master={fourth:true,master:{}}
 const cases=[
  [1,'shibuya',['story','escape','boarding']],
  [1,'seals',['hunt','quiz','cast','attack']],
  [2,'blackout',['blackout']],
  [2,'crimson',['ambush','quiz','cast','strike'],null,true],
  [2,'mercy',['relief'],null,true],
  [3,'avenue',['avenue','cover'],{}],
  [3,'horde',['rush','quiz','cast'],wave],
  [4,'tower',['crossfade','avenue','rush','cast'],tower],
  [4,'duel',['summon','quiz','cast','strike'],master],
  [4,'flight',['evac'],master],
  [5,'shrine',['arrive','uWhich','uName','board','depart']],
  [5,'practice',['uWord','trial','cast','uPulse','uSound','uPalm']],
  [6,'signal',['ring','torch','stairs','descend','hKnock','collect','board']],
  [6,'onyx',['breach','lab','rise','king','fall']],
  [6,'reprieve',['hTruth','cure','mist','heal','hSaved']]
 ]
 assert.equal(chapterMusic('crossfade',{cleared:true}),'tower')
 assert.equal(shrineMusic('title'),null)
 assert.equal(shrineMusic('end'),null)
 assert.deepEqual(cases.map(c=>c[1]),Object.keys(album))
 for(const [chapter,id,states,route,duel] of cases){
  for(const state of states)assert.equal(chapter===6?hospitalMusic(state):chapter===5?shrineMusic(state):chapterMusic(state,route,duel),id,state)
  assert.equal(album[id][0],chapter)
  const bytes=readFileSync(new URL(musicURL(id))).length
  // 160 kbps CBR with 200 ms on each side and a few frames of MP3 metadata.
  assert(Math.abs(bytes/20000-loopSeconds(id)-.4)<.13,id)
 }
})

test('the score ignores stale responses, resumes on the beat and waits while paused',async t=>{
 const pending={},starts=[],stops=[]
 t.mock.method(globalThis,'fetch',(url,{signal})=>new Promise(done=>{
  const id=new URL(url).pathname.split('/').at(-1).split('.')[0]
  pending[id]={signal,finish:()=>done({ok:true,arrayBuffer:async()=>id})}
 }))
 const ctx={
  currentTime:0,
  decodeAudioData:async id=>({id,duration:loopSeconds(id)+.4}),
  createGain(){return {connect(){},gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}}}},
  createBufferSource(){return {connect(){},start(at,offset){starts.push({at,offset,id:this.buffer.id})},stop(at){stops.push(at)}}}
 }
 const score=createScore(ctx,{})
 const first=score.select('shibuya'),second=score.select('blackout')
 assert(pending.shibuya.signal.aborted)
 pending.blackout.finish();await second
 pending.shibuya.finish();await first
 score.select('blackout')
 assert.deepEqual(starts.map(s=>s.id),['blackout'])
 ctx.currentTime=starts[0].at+loopSeconds('blackout')+2
 score.pause(true)
 ctx.currentTime+=6
 score.pause(false)
 assert.equal(stops.length,1)
 assert(Math.abs(starts[1].offset-2.2)<1e-6)
 const third=score.select('crimson')
 score.pause(true)
 pending.crimson.finish();await third
 assert.equal(starts.length,2)
 score.pause(false)
 assert.equal(starts[2].id,'crimson')
 score.select(null)
 score.pause(true);score.pause(false)
 assert.equal(starts.length,3)
 assert.equal(stops.length,3)
})

import {voiceFile} from './docs/locale.js'
function checkVoiceTracks(id){
 const [traditional,simplified,japanese,english]=languages.map(lang=>voiceFile(id,lang))
 assert.equal(traditional,simplified)
 assert(simplified.endsWith('/voice/zh-Hans/'+id+'.mp3?v=50'))
 assert(japanese.endsWith('/voice/'+id+'.mp3?v=51'))
 assert(english.endsWith('/voice/en/'+id+'.mp3?v=51'))
 for(const url of [simplified,japanese,english])assert(readFileSync(new URL(url)).length>4000,url)
}
test('four subtitle languages share three voice tracks including Oda’s recovery and the diversion',()=>{
 const spoken=new Set(readFileSync('tools/dub/takes.txt','utf8').split('\n')
  .filter(row=>row&&!row.startsWith('#')).map(row=>row.split(' ')[0]))
 assert.equal(spoken.size,64)
 for(const key of ['surrounded','breather','overrun',...[...flight,...summons].map(row=>row[1])])assert(spoken.has(key),key)
 assert(flight.findIndex(row=>row[1]==='divert')>flight.findIndex(row=>row[1]==='seekAbbot'))
 for(const id of spoken)checkVoiceTracks(id)
 assert.throws(()=>voiceFile('../not-a-take','en'))
 assert.throws(()=>voiceFile('callBack','unknown'))
})

import * as hospital from './docs/hospital/chapter.js'
import {lines as wardLines} from './docs/hospital/lines.js'
test('hospital: seven encounters over eight flights, Oda covers three, and both doors open only at the bottom',()=>{
 const {route,wave,confirm,puzzle}=hospital
 const w=wave('stairs')
 const flights=[]
 for(const {key,i} of route){
  if(key==='descend')flights.push(i)
  if(key==='hKnock')break
  if(key==='cover'){
   assert.equal(confirm(w,0,puzzle(w,0).answer),'partner')
   assert.equal(confirm(w,null,null,true),'next')
  }else if(key==='stairs'){
   assert.equal(confirm(w,null,null,true),'resist')
   assert.equal(confirm(w,1,puzzle(w,1).answer),i===6?'win':'next')
  }
 }
 assert.equal(w.done,7);assert.equal(w.assists,3)
 assert.deepEqual(flights,[0,1,2,3,4,5,6,7])
 assert.equal(confirm(w,0,0),'stop')
})
test('hospital: twenty ward enemies, followed by three pairs of word and palm, no legacy damage',()=>{
 const {wave,puzzle,confirm,needs}=hospital
 const lab=wave('lab')
 for(let i=0;i<20;i++){
  const spell=i%5,q=puzzle(lab,spell)
  assert.equal(new Set(q.choices).size,4)
  assert.equal(confirm(lab,spell,q.answer),i===19?'win':'next')
 }
 const boss=wave('king')
 for(let j=0;j<6;j++){
  const spell=3+j%2
  assert.equal(needs(boss),spell)
  for(let other=0;other<5;other++)if(other!==spell){
   assert.equal(confirm(boss,other,puzzle(boss,other).answer),'resist')
   assert.equal(boss.done,j)
  }
  const q=puzzle(boss,spell)
  assert(q.line.includes('□'))
  if(spell===4)assert.match(q.answer,/[ㄅ-ㄩ]/u)
  else assert.equal(q.glyph,q.answer)
  assert.equal(confirm(boss,spell,q.answer),j===5?'win':'next')
 }
 assert.equal(boss.life,4)
})
test('hospital king telegraphs alternating attacks, counts one hit per contact and stops after defeat',()=>{
 const {wave,attackPose,strike}=hospital
 const w=wave('king')
 assert.equal(attackPose(4,0).raise,0)
 assert(attackPose(6.6,0).warning)
 assert.notEqual(attackPose(6.8,0).side,attackPose(13.8,0).side)
 for(const at of [7,14,20]){
  assert.equal(strike(w,at-.31,at+.11),'hurt')
  assert.equal(strike(w,at+.11,at+.22),undefined)
 }
 assert.equal(w.life,1)
 assert.equal(strike(w,6.9,7),'lost')
 assert.equal(strike(w,6.98,7),undefined)
 w.life=4;w.done=6
 assert.equal(strike(w,6.98,7),undefined)
 assert.equal(w.life,4)
})
test('hospital: all 20 cues have four subtitle languages and three tracks, and treatment precedes the city flyover',()=>{
 const keys=hospital.route.map(a=>a.key)
 const plot=['ring','hCall','mark','landing','hDown','torch','stairs','hPush','breach','hSee','lab','rise','king','fall','collect','return','board','hTruth','cure','hClear','lift','mist','heal','hSaved','hTogether','end']
 for(let i=1;i<plot.length;i++)assert(keys.indexOf(plot[i])>keys.indexOf(plot[i-1]))
 assert.equal(Object.keys(wardLines).length,20)
 for(const [key,line] of Object.entries(wardLines)){
  assert(keys.includes(key));assert.equal(line.text.filter(Boolean).length,4)
  checkVoiceTracks(key)
 }
 assert.equal(wardLines.hSaved.text[0],'終於得救了！')
})

import {cuffBoundary,inkCoordinates,coverage,floorAfter,labScale,tippedStool,caseRestY} from './docs/hospital/binding.js'
test('hospital: the officer wrist connects to one closed 40-edge ring on every hand pose',()=>{
 const rig=readFileSync('docs/oda-hand.bin')
 const n=rig.readUInt32LE(0),tri=rig.readUInt32LE(4)
 const ix=new Uint16Array(rig.buffer,rig.byteOffset+8+n*56,tri*3)
 const data=new Float32Array(rig.buffer,rig.byteOffset+8,n*14)
 const v=new Float32Array(n*6)
 const positions=[]
 for(let pose=0;pose<3;pose++){
  for(let j=0;j<n;j++){
   const base=14*j+2+pose*4
   v.set(data.subarray(base,base+3),6*j)
  }
  const edges=cuffBoundary(v,ix),next=new Map(edges)
  assert.equal(next.size,40)
  const start=edges[0][0]
  let p=start
  for(let i=0;i<40;i++){
   assert(next.has(p))
   if(pose===0)positions[p]=v.slice(p*6,p*6+3)
   for(let a=0;a<3;a++)assert(Math.abs(positions[p][a]-v[6*p+a])<.00001)
   const q=next.get(p)
   next.delete(p);p=q
  }
  assert.equal(p,start)
 }
})
test('hospital: wrist-first ink follows the back of the hand and clears in reverse',()=>{
 const values=[.068,0,-.058,-.102].map(y=>inkCoordinates(0,y,.018))
 assert(values.every(([u,v,a])=>u>0&&u<1&&v>0&&v<1&&a===1))
 for(const t of [0,.18,.36,.53,.61,.8,.99]){
  const opacity=values.map(([,v,a])=>coverage(t,v,a))
  assert(opacity.every((a,i)=>!i||a<=opacity[i-1]))
  if(t===0||t===.99)assert(opacity.every(a=>a===(t?1:0)))
 }
 assert.equal(inkCoordinates(0,-.01,-.02)[2],0)
 assert.equal(inkCoordinates(0,.136,.01)[2],0)
 assert.deepEqual(Array.from({length:8},(_,i)=>floorAfter(i)),[11,11,10,10,9,9,8,8])
})

test('hospital lab: an overturned stool rests on both its cushion and a caster',()=>{
 const {angle,lift}=tippedStool()
 const {seatRadius,footRadius,stoolHeight,roller,rimDrop}=labScale
 const height=(x,y)=>lift+x*Math.sin(angle)+y*Math.cos(angle)
 assert(Math.abs(height(-seatRadius,stoolHeight-rimDrop))<1e-6)
 assert(Math.abs(height(roller-footRadius,roller)-roller)<1e-6)
 assert(stoolHeight<labScale.worktop&&labScale.worktop<.96)
 assert(labScale.wall-labScale.bench>.7&&labScale.wall-labScale.bench<1)
})
test('hospital lab: the Meshy case is grounded, centred and within the table footprint',()=>{
 const data=readFileSync('docs/hospital/coldcase.bin')
 const n=data.readUInt32LE(0)
 assert.equal(data.readUInt32LE(4),1)
 const points=new Float32Array(data.buffer,data.byteOffset+8,n*3)
 let lowest=Infinity,highest=0,width=0
 for(let i=0;i<points.length;i+=3){
  width=Math.max(width,Math.abs(points[i])*2)
  assert(Math.abs(points[i])<labScale.tableWidth/2)
  assert(Math.abs(points[i+2])<labScale.tableDepth/2)
  lowest=Math.min(lowest,points[i+1]+caseRestY)
  highest=Math.max(highest,points[i+1])
 }
 assert(Math.abs(lowest-labScale.tableHeight)<1e-6)
 assert(Math.abs(width-.60)<1e-5)
 assert(Math.abs(highest-.271)<.001)
 assert.equal(data.readUInt32LE(8+12*n+8),90000)
})
test('hospital: the 52-joint patient contains six native animation clips and valid skinning',()=>{
 const buf=readFileSync('docs/hospital/patient.bin')
 const [count,parts,bones,...frames]=new Uint32Array(buf.buffer,buf.byteOffset,9)
 assert.deepEqual([parts,bones,...frames],[1,52,32,20,85,85,91,67])
 const parents=new Int32Array(buf.buffer,buf.byteOffset+36,bones)
 assert.equal(parents[0],-1)
 assert(parents.every((p,j)=>j===0||p>=0&&p<j))
 const n=16*bones+frames.reduce((a,f)=>a+7*bones*f,0)
 const tracks=new Float32Array(buf.buffer,buf.byteOffset+36+bones*4,n)
 assert(tracks.every(Number.isFinite))
 const weights=36+(bones+n)*4+count*8
 for(let j=0;j<count;j++){
  const off=weights+8*j
  for(let i=0;i<4;i++)assert(buf[off+i]<bones)
  assert(Math.abs(buf[off+4]+buf[off+5]+buf[off+6]+buf[off+7]-255)<=2)
 }
 assert.equal(buf.readUInt32LE(weights+8*count+8),90000)
})
test('hospital: both Meshy impact frames coincide with one damage event per swing',()=>{
 for(let done=0;done<6;done++){
  const w={...hospital.wave('king'),done}
  hospital.swings.forEach((at,i)=>{
   const {frame,side,weight,warning}=hospital.attackPose(at,done)
   assert.equal(side,(i+done)%2)
   assert.equal(frame,side?55:32)
   assert.equal(weight,1)
   assert.equal(warning,false)
   assert(hospital.attackPose(at-.06,done).frame<frame)
   assert(hospital.attackPose(at+.06,done).frame>frame)
   assert.equal(hospital.strike(w,at-.06,at),'hurt')
   assert.equal(hospital.strike(w,at,at+.06),undefined)
  })
  assert.equal(w.life,1)
 }
})

import './tools/hero-hands.test.mjs'
import './tools/clutch-motion.test.mjs'
import './tools/yuta-hands.test.mjs'
import './tools/monk-hands.test.mjs'
import './tools/survivor-hands.test.mjs'
import './tools/oda-ascent.test.mjs'
import './tools/oda-aim.test.mjs'
import './tools/master-fall.test.mjs'
import './tools/master-idle.test.mjs'
import './tools/hospital/stair-gait.test.mjs'
import {leave,flightSeconds,stairFrame,leadTime} from './docs/hospital/path.js'
import {groupSize,formation,arrivalSeconds} from './docs/hospital/ward.js'

test('hospital: the four published repaints match the reviewed sources byte for byte',()=>{
 for(const key of ['roof','stair','lab','ink']){
  const raw=readFileSync('production/concepts/06/'+key+'.png')
  const file=readFileSync('docs/art/hospital/'+key+'.png')
  assert(file.equals(raw),key)
  assert.deepEqual([file.readUInt32BE(16),file.readUInt32BE(20)],key==='ink'?[1254,1254]:[1672,941])
 }
})
test('hero transfers weight continuously through boarding and both helicopter exits',()=>{
 for(const mode of ['board','hospital','ueno']){
  const sample=t=>mode==='board'?boardingPose(boardingBeats[1]+t,true):leave(t,true,mode==='ueno')
  let previous=sample(0)
  for(let i=1;i<=360;i++){
   const p=sample(i/120)
   const height=p.y+p.hipHeight
   assert(Math.abs(height-previous.y-previous.hipHeight)<.018,mode+' pelvis snap at '+i)
   for(const f of p.feet)assert(Number.isFinite(f.ankle+f.up+f.toe))
   previous=p
  }
  if(mode==='ueno'){
   assert.equal(sample(0).sit,1)
   assert.equal(sample(5.43).y,0)
   assert(Math.abs(sample(5.43).x+5.02)<1e-6)
  }
 }
})
test('hospital: both passengers face their direction of travel and reach each tread on exit',()=>{
 for(const hero of [true,false]){
  let prev=leave(0,hero)
  const contacts=new Set()
  for(let tick=1;tick<=495;tick++){
   const pose=leave(tick/100,hero),{x,y,z,heading,feet}=pose
   assert(x<=prev.x+1e-7 && y<=prev.y+1e-7 && y>=-1e-7)
   assert(pose.hipHeight>.31)
   const yaw=Math.PI/2+heading
   const along=(x-prev.x)*Math.sin(yaw)+(z-prev.z)*Math.cos(yaw)
   assert(along>-.00001)
   for(const [i,[edge,level]] of steps.entries()){
    if(feet.some(f=>Math.abs(x-f.ahead-edge)<.01&&Math.abs(y+f.up-level)<.01))contacts.add(i)
   }
   prev=pose
  }
  assert.equal(contacts.size,2)
  assert(Math.abs(prev.y)<1e-7)
  assert(Math.abs(prev.x-(hero?-7.14:-5.96))<1e-7)
 }
})
test('hospital: camera and partner remain a continuous pair through eight flights and seven turns',()=>{
 let last
 for(let i=0;i<8;i++){
  const start=i?0:-leadTime
  for(let n=0;n<=360;n++){
   const p=stairFrame(i,start+(flightSeconds(i)-start)*n/360)
   const {lead,camera,heading}=p
   assert(Math.abs(lead.x)<2.12&&Math.abs(lead.z)<4.24)
   const dx=lead.x-camera.x,dz=lead.z-camera.z
   const forward=-Math.sin(heading)*dx-Math.cos(heading)*dz
   assert(forward>1.49)
   assert(Math.abs(dx*Math.cos(heading)-dz*Math.sin(heading))<.6*forward)
   if(last)for(const k of ['lead','camera']){
    const a=last[k],b=p[k]
    assert(b.y<=a.y+.00001)
    assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.06)
   }
   last=p
  }
 }
 assert.equal(last.camera.y,-13.6)
})
test('hospital: exactly two groups of ten with no model or position swaps after a hit',()=>{
 const keys=hospital.route.map(a=>a.key)
 assert.equal(groupSize,10)
 assert.deepEqual(keys.slice(keys.indexOf('lab'),keys.indexOf('rise')),['lab','rush','lab'])
 assert.equal(hospital.route.find(a=>a.key==='rush').seconds,arrivalSeconds)
 assert(formation(10,0,0,0).every(e=>e.z < -10.64 && Math.abs(e.x)>1.43))
 for(let n=0;n<20;n++){
  const actors=formation(n)
  assert.equal(actors.length,10-n%10)
  assert.equal(new Set(actors.map(e=>e.slot)).size,actors.length)
  assert.equal(actors.filter(e=>e.front).length,1)
  if(actors.length===1)continue
  const survivors=formation(n,2.15,.9).slice(1),after=formation(n+1)
  for(const [j,{slot,x,z}] of survivors.entries()){
   assert.equal(after[j].slot,slot)
   assert(Math.hypot(after[j].x-x,after[j].z-z)<.00001)
  }
 }
 assert.equal(formation(20).length,0)
})
test('hospital: compact renderer has one staging buffer, UHD fallback and room for the loaded scene',async()=>{
 const {instance:{exports:r}}=await WebAssembly.instantiate(readFileSync('docs/hospital/scene.wasm'))
 assert.equal(r.memory.buffer.byteLength,192*1024*1024)
 assert(r.heap()+60*1024*1024<r.memory.buffer.byteLength)
 assert(r.frame()+4*3840*2160<=r.heap())
 assert(r.material(0)+2*4096**2<=r.heap())
 assert.equal(typeof r.draw,'function')
})

import {equipment,recovery,streetPeople} from './docs/hospital/staging.js'

test('hospital: each encounter presents one selected pair, with the phone and beam stowed',()=>{
 for(const k of ['stairs','cover','lab','rush','king']){
  for(let s=0;s<5;s++)for(const clock of [0,.01,.65,1.32,1.9,2.14]){
   const state=equipment(k,1,0,s,clock)
   assert.equal(state.phone,0)
   assert.equal(state.classic,s<3)
   assert.equal(state.learned,s>=3)
   assert.equal(state.lower,s>=3?3:clock?0:.55)
  }
 }
 assert.equal(equipment('torch',2,0,0,0).phone,1)
 assert.equal(equipment('lead',leadTime,0,0,0).phone,0)
 for(let i=0;i<8;i++){
  const idle=equipment('descend',0,i,3,0,.4)
  assert.equal(idle.phone,1)
  assert(!idle.classic&&!idle.learned)
  assert.equal(equipment('descend',flightSeconds(i),i,3,0).phone,i<6?0:1)
 }
 assert(!equipment('lab',0,0,0,0,0,true).classic)
 for(const key of ['mark','hSee','rise','collect','heal','end']){
  const pose=equipment(key,0,0,0,0)
  assert(!pose.classic&&!pose.learned&&!pose.phone)
 }
})

test('hospital: the three civilians have distinct full-body rigs and normalized skin weights',()=>{
 assert.deepEqual(streetPeople.map(p=>p.name),['commuter','student','staff'])
 assert.deepEqual(streetPeople.map(p=>p.slot),[0,1,3])
 assert(!hospitalArt.includes('evacuees'))
 for(const {name,height} of streetPeople){
  assert(hospitalArt.includes(name))
  const file=readFileSync('docs/hospital/'+name+'.bin')
  const [count,parts,n,...drivers]=new Uint32Array(file.buffer,file.byteOffset,14)
  assert.equal(parts,1)
  assert.equal(n,name==='commuter'?28:52)
  assert.equal(new Set(drivers).size,11)
  assert(drivers.every(j=>j<n))
  const parents=new Int32Array(file.buffer,file.byteOffset+56,n)
  assert(parents.every((p,j)=>j===0?p===-1:p>=0&&p<j))
  const bind=new Float32Array(file.buffer,file.byteOffset+56+n*4,n*7)
  assert(bind.every(Number.isFinite))
  const start=56+n*32
  let top=-Infinity,bottom=Infinity
  for(let i=0;i<count;i++){
   const y=file.readInt16LE(start+8*i+2)/16000
   top=Math.max(top,y);bottom=Math.min(bottom,y)
   const k=start+8*(count+i)
   for(let b=0;b<4;b++)assert(file[k+b]<n)
   assert.equal(file[k+4]+file[k+5]+file[k+6]+file[k+7],255)
  }
  assert(Math.abs(bottom)<.002&&Math.abs(top-height)<.01)
  assert.equal(file.readUInt32LE(start+16*count+8),3*(name==='staff'?38605:38636))
 }
})

test('hospital: one opaque handover per person, after the red eyes have faded',()=>{
 const switches=[]
 for(let j=0;j<streetPeople.length;j++){
  let prev=recovery(0,j)
  assert(!prev.human)
  for(let n=1;n<=620;n++){
   const pose=recovery(n/100,j)
   assert(pose.calm>=prev.calm && pose.rise>=prev.rise)
   if(pose.human!==prev.human){
    assert(pose.human&&pose.calm===1&&pose.pulse>.99)
    switches.push(n)
   }
   if(!pose.human)assert.equal(pose.rise,0)
   prev=pose
  }
  assert(prev.human && prev.rise===1)
 }
 assert.deepEqual(switches,[302,389,165])
})
