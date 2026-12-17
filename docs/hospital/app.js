import {cabinSteps} from '../sequence.js?v=31'
import {hospitalMusic} from '../score.js?v=33'
import {film} from './film.js?v=37'
import {lines} from './lines.js?v=33'
import {tr} from './copy.js?v=36'
import {route,zone,wave,targetCount,isBattle,needs,valid,puzzle,confirm,attackPose,strike,swings} from './chapter.js?v=36'
import {groupSize} from './ward.js?v=36'
import {stepSeconds,settleStep} from './path.js?v=36'
import {spells as classic} from '../combat.js?v=27'
import {impact} from '../ueno/hands.js?v=37'
import {t,languages,localize,language} from '../locale.js?v=32'
import {syncSpeech,selectMusic,unlock,audioState,levels,toggleAudio,setMix,cue,prepareSpeech,say} from '../sound.js?v=32'
import {art,resize,quality,setQuality,can,dims,materials} from '../engine.js?v=33'
// Meshes and fallback mips are resident. Release the decoded source images.
for(const key of Object.keys(art)){art[key].close?.();delete art[key]}
const $=id=>document.getElementById(id)
const css=document.createElement('link')
css.rel='stylesheet';css.href='./hospital/style.css?v=52'
await new Promise((ok,no)=>{css.onload=ok;css.onerror=no;document.head.append(css)})
document.body.dataset.mode='ueno'
document.body.insertAdjacentHTML('beforeend',`
<section id="scene">
 <div id="heading"><small></small><h1></h1><button id="land" class="red"></button></div>
 <div id="subtitle" hidden role="status"><small></small><strong></strong></div>
 <div id="danger" hidden role="status"></div>
 <div id="walkHint" hidden></div>
 <div id="closing" hidden><small></small><h2></h2>
  <button id="replay" class="red"></button><button id="home"></button>
 </div>
</section>`)
$('settings').querySelector('[data-msg=photoCredits]').href='./hospital/credits.html?v=51'
$('reset').hidden=false
$('quality').value=quality
const soundIcon=()=>$('soundpath').setAttribute('d',levels.mute?'M16 9L22 15M22 9L16 15':'M15 8q4 4 0 8m3-11q7 7 0 14')
function saveMix(){
 try{
  const prefs=JSON.parse(localStorage.getItem('nightfall-1'))||{}
  localStorage.setItem('nightfall-1',JSON.stringify({...prefs,...levels}))
 }catch{}
 soundIcon()
}
try{
 const saved=JSON.parse(localStorage.getItem('nightfall-1'))
 for(const k of ['music','effects'])if(Number.isFinite(saved?.[k]))levels[k]=Math.min(1,Math.max(0,saved[k]))
 levels.mute=!!saved?.mute
}catch{}
soundIcon()
$('music').value=100*levels.music
$('effects').value=100*levels.effects
const spells=[...classic.map(s=>s.label),'word','diamond']
const name=n=>tr(spells[n])
let index=0,key='title',elapsed=0,clock=0,prev=0,lastRevision=-1,dirty=true
let recovering=false,enemyAdvance=0,sinceEntry=0
let round,spell=0,casting=null,miss='',hurt=0,lost=false
const paused=()=>$('languages').open||$('settings').open||document.hidden||innerWidth<innerHeight
const limit=()=>key==='king'?20:10
const act=()=>route[index]
// Silent close-ups (the mark and the injection) belong to the conversation.
const flights=[['ring','approach'],['board','lift']].map(pair=>pair.map(k=>route.findIndex(shot=>shot.key===k)))
const skipTarget=()=>flights.find(([start,end])=>index>=start&&index<end)?.[1]
const progress=()=>key==='king'?elapsed/limit():enemyAdvance
const trial=()=>isBattle(key)&&!casting&&!lost
const speaker=actor=>actor==='station'||actor==='runner'?zone(key)==='dawn'?'civilian':'caller':actor
const wrong=new Set()
const walking=()=>key==='descend'||key==='lead'
const inStairs=()=>zone(key)==='stair'
const armed=()=>!lost&&(inStairs()||isBattle(key)||key==='rush')
// Reuse the original HUD, template, spell atlas and multiple choice controls.
const template=$('spells').firstElementChild
const slots=spells.map((_,i)=>{
 const b=template.cloneNode(true),icon=b.querySelector('i')
 b.dataset.i=i
 delete b.querySelector('span').dataset.msg
 b.querySelector('kbd').textContent=i+1
 b.setAttribute('aria-keyshortcuts',String(i+1))
 if(i<classic.length)icon.style.backgroundPosition=classic[i].icon+' center'
 b.onclick=()=>chooseSpell(i)
 return b
})
$('spells').replaceChildren(...slots)
for(let i=0;i<8;i++)for(let k=0;k<3;k++){
 const rect=(x,w)=>'<rect transform="rotate('+i*45+')" x="'+x+'" y="'+(-40+k*3.7)+'" width="'+w+'" height="2.2"/>'
 $('trigrams').innerHTML+=i&(1<<k)?rect(-8,7)+rect(1,7):rect(-8,16)
}
function chooseSpell(i){
 if(!armed()||casting||paused())return
 if(!valid(round,i)){cue('cut');miss='resistant'}
 else{spell=i;miss='';cue('tap')}
 display()
}
function combatHud(){
 const active=armed()
 document.body.dataset.mode=active?'hospital':'ueno'
 document.body.classList.toggle('onStairs',active&&inStairs())
 document.body.classList.toggle('engaged',key==='stairs'||key==='cover')
 $('quiz').hidden=!trial()
 $('castName').hidden=!casting||spell>=3
 $('walkHint').hidden=!walking()||lost
 if(!active)return
 $('walkHint').textContent=tr('walk')
 $('hp').textContent=round.life*25
 $('bar').style.width=round.life*25+'%'
 $('kills').textContent=round.done
 $('max').textContent=targetCount[round.key]
 $('location').textContent=tr(round.key)
 $('castName').textContent=name(spell)
 slots.forEach((btn,j)=>{
  btn.classList.toggle('on',spell===j)
  btn.setAttribute('aria-pressed',spell===j)
  btn.classList.toggle('sealed',!valid(round,j))
  btn.querySelector('span').textContent=name(j)
 })
 if(!trial())return
 const q=puzzle(round,spell)
 $('quiz').classList.toggle('lesson',spell>=3)
 $('quiz').classList.toggle('soundTest',spell===4)
 $('qnum').textContent=spell>=3?tr(spell===4?'sounds':'letters'):t('question',{i:round.done+1,n:targetCount[key]})
 $('feedback').textContent=miss==='resistant'?tr(miss)+name(needs(round)):miss?tr(miss):''
 const [a,b]=q.line.split('□')
 if(b===undefined)$('problem').textContent=q.line
 else{
  const em=document.createElement('em')
  em.textContent=spell===4?q.glyph:'□'
  $('problem').replaceChildren(a,em,b)
 }
 $('answers').replaceChildren(...q.choices.map((v,j)=>{
  const btn=document.createElement('button')
  btn.textContent=v
  btn.disabled=wrong.has(spell+'-'+j)
  btn.classList.toggle('miss',btn.disabled)
  btn.setAttribute('aria-keyshortcuts','ZXCV'[j]+' Numpad'+(j+1))
  btn.onclick=()=>pick(j)
  return btn
 }))
 timer()
}
function timer(){
 $('danger').hidden=key!=='king'||!attackPose(elapsed,round.done).warning
 $('danger').textContent=tr('interrupt')
 const part=Math.max(0,1-elapsed/limit()),seconds=Math.ceil(limit()-elapsed)
 $('timebar').firstElementChild.style.transform='scaleX('+part+')'
 $('quiz').classList.toggle('urgent',seconds<=3)
 $('seconds').textContent=t('seconds',{s:Math.max(0,seconds)})
}
function display(){
 document.title=tr('chapter')+'・'+tr('hospital')+' ｜ '+tr('brand')
 can.setAttribute('aria-label',tr('hospital'))
 const line=lines[key]
 $('scene').dataset.state=casting?'cast':key
 $('heading').hidden=key!=='title'
 $('heading').querySelector('small').textContent=tr('chapter')
 $('heading').querySelector('h1').textContent=tr('hospital')
 $('land').textContent=tr('enter')
 $('subtitle').hidden=!line
 if(line){
  $('subtitle').querySelector('small').textContent=tr(speaker(line.actor))
  $('subtitle').querySelector('strong').textContent=line.text[languages.indexOf(language)]
 }
 $('fast').hidden=skipTarget()==null
 $('advance').hidden=!line&&$('fast').hidden&&!['approach','landing','exit','lift','mist'].includes(key)
 $('danger').hidden=true
 combatHud()
 $('closing').hidden=key!=='end'&&!lost
 $('closing').querySelector('small').textContent=tr(lost?key:'finish')
 $('closing').querySelector('h2').textContent=tr(lost?'fail':'peace')
 $('replay').textContent=tr(lost?'tryAgain':'replay');$('home').textContent=tr('toStart')
 $('resume').textContent=tr('resume');$('reset').textContent=tr('replay')
 $('pauseTitle').textContent=tr('hospital');$('help').textContent=tr('help')
 dirty=true
}
function enter(n){
 index=n;key=act().key;recovering=false;sinceEntry=elapsed=hurt=enemyAdvance=0;prev=performance.now()
 miss='';wrong.clear();casting=null;lost=false
 if(key==='hDown'||(key==='stairs'&&!act().i&&(!round||!round.life))){round=wave('stairs');spell=0}
 if(key==='lab'&&!act().i||key==='king')round=wave(key)
 if(key==='king')spell=needs(round)
 stepAhead=0
 if(!walking())gait=0
 if(!inStairs())release()
 const track=hospitalMusic(key==='rush'?'lab':key)
 selectMusic(track);$('albumLink').hash=track||'reprieve'
 say(lines[key]?key:null)
 const fx={ring:'radio',mark:'pulse',hKnock:'knock',rise:'groan',rush:'groan',hSee:'groan',fall:'thud',end:'win',hClear:'chill',mist:'chill'}
 if(fx[key])cue(fx[key])
 display()
}
function next(){
 if(index+1<route.length)enter(index+1)
}
function pick(j){
 if(paused()||!trial()||j<0||j>3||wrong.has(spell+'-'+j))return
 answer(j)
}
function answer(j){
 const q=puzzle(round,spell),done=round.done,state=confirm(round,spell,q.choices[j])
 if(state==='lost'||state==='hurt'){
  hurt=1;lost=state==='lost';miss=j<0?'timeout':'missed'
  if(j>=0)wrong.add(spell+'-'+j)
  if(j<0)elapsed=0
  cue(lost?'bite':'hurt')
  if(lost)selectMusic(null)
 }else if(state==='next'||state==='win'){
  casting={done,spell,recovering,clock:.001,progress:progress(),last:state==='win'}
  cue(spell===4?'cloth':'seal',spell<3?spell:0)
 }else return
 display()
}
function start(){
 if(paused())return
 unlock();prepareSpeech(Object.keys(lines));clock=0;spell=0
 if(lost)enter(route.findIndex(a=>a.key===key))
 else enter(1)
}
$('land').onclick=$('replay').onclick=start
$('home').onclick=()=>location.assign('./?v=52')
$('advance').onclick=()=>{if(!paused()&&!$('advance').hidden)next()}
$('fast').onclick=()=>{
 const target=skipTarget()
 if(!paused()&&target!=null)enter(target)
}
const interior=k=>['lab','stair'].includes(zone(k))
function pauseChange(){
 release()
 prev=performance.now()
 audioState(paused(),interior(key)?.37:0)
 dirty=true
}
function showDialog(id){$(id).showModal();pauseChange()}
$('pause').onclick=()=>{
 $('resolution').textContent=can.width+' × '+can.height
 showDialog('settings')
}
$('resume').onclick=()=>$('settings').close()
$('reset').onclick=()=>{$('settings').close();lost=false;start()}
$('quality').onchange=e=>{
 setQuality(e.target.value);dirty=true
 $('resolution').textContent=dims.w+' × '+dims.h
}
for(const name of ['music','effects'])$(name).oninput=e=>{unlock();levels[name]=e.target.value/100;levels.mute=false;setMix();saveMix()}
$('audio').onclick=()=>{
 toggleAudio();saveMix()
}
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else{
   const el=document.documentElement
   await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
  }
 }catch{}
}
for(const id of ['settings','languages'])$(id).onclose=pauseChange
for(const b of document.querySelectorAll('.language'))b.onclick=()=>showDialog('languages')
for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>{localize(b.dataset.lang);syncSpeech();display();$('languages').close()}
$('closeLang').onclick=()=>$('languages').close()
addEventListener('resize',()=>{resize();pauseChange()})
document.addEventListener('visibilitychange',pauseChange)
const keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
let pointer=null,axis=0,gait=0,stepAhead=0
function release(){
 keys.clear();pointer=null;axis=0
 knob.style.transform=''
}
function updatePad(e){
 const box=stick.getBoundingClientRect(),r=box.height*.32
 const up=Math.max(-1,Math.min(1,(box.top+box.height/2-e.clientY)/r))
 axis=up>.14?up:0
 knob.style.transform='translateY('+(-up*r)+'px)'
}
stick.onpointerdown=e=>{
 if(paused()||!inStairs()||pointer!==null)return
 pointer=e.pointerId;stick.setPointerCapture(pointer);updatePad(e)
}
stick.onpointermove=e=>{if(e.pointerId===pointer)updatePad(e)}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e.pointerId===pointer){pointer=null;axis=0;knob.style.transform=''}
}
function pace(){
 const forward=keys.has('w')||keys.has('arrowup')
 return Math.max(forward?(keys.has('shift')?1.34:1):0,axis*1.22)
}
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
addEventListener('blur',release)
addEventListener('keydown',e=>{
 if(paused()||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(inStairs()&&['w','arrowup','shift'].includes(k)){
  keys.add(k);e.preventDefault();return
 }
 if(e.key==='Escape'){$('pause').click();return}
 if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter'){
  if(document.activeElement?.matches('button:focus-visible'))return
  e.preventDefault()
  if(key==='title'||key==='end'||lost)start()
  else if(!$('advance').hidden)next()
 }else if(armed()&&/^Digit[1-5]$/.test(e.code)){
  e.preventDefault();chooseSpell(Number(e.code.slice(-1))-1)
 }else if(trial()){
  const j=/^Numpad[1-4]$/.test(e.code)?Number(e.code.slice(-1))-1:'zxcv'.indexOf(k)
  if(j>=0){e.preventDefault();pick(j)}
 }
})
function tick(dt){
 clock+=dt;sinceEntry+=dt
 hurt=Math.max(0,hurt-dt*1.54)
 if(casting){
  const hit=spell<3?1.31:impact(spell===4)
  const old=casting.clock,t=casting.clock+=dt
  if(old<hit-.37&&t>=hit-.37)cue('launch',spell<3?spell:spell===3?0:2)
  if(old<hit&&t>=hit){cue('thud');cue(spell===3?'chill':'hit',spell<3?spell:2)}
  if(t>=2.15){
   if(casting.last||key==='stairs'||key==='lab'&&round.done===groupSize)next()
   else {
    casting=null;recovering=false;elapsed=enemyAdvance=0;miss='';wrong.clear()
    if(key==='king')spell=needs(round)
    display()
   }
  }
  return
 }
 const old=elapsed
 if(walking()){
  const speed=pace()
  stepAhead=settleStep(elapsed,stepAhead,dt,speed)
  gait+=(Math.min(1,speed*2)-gait)*Math.min(1,dt*11)
  $('walkHint').hidden=speed>0
  if(!speed)return
  elapsed+=dt*speed
 }else elapsed+=dt
 const crossing=t=>old<t&&elapsed>=t
 const beat=p=>Math.floor(old/p)!==Math.floor(elapsed/p)
 if(trial()){
  enemyAdvance=Math.min(1,enemyAdvance+dt/limit())
  timer()
  if(key==='king'){
   if(elapsed>=.71)recovering=false
   if(swings.some(t=>crossing(t-1.8)))cue('groan')
   if(swings.some(t=>crossing(t-.37)))cue('attack')
   const contact=strike(round,old,elapsed)
   if(contact){
    lost=contact==='lost';hurt=1;miss='struck'
    if(elapsed>=limit()){elapsed=0;recovering=true}
    cue(lost?'bite':'hurt')
    if(lost)selectMusic(null)
    display()
   }
  }else if(elapsed>=limit())answer(-1)
  else if(beat(1)&&limit()-elapsed<=3)cue('tick')
  return
 }
 if((zone(key)==='roof'||key==='mist')&&beat(.156))cue('rotor',key==='mist'?12:6)
 if((walking()&&beat(stepSeconds))||(['sprint','return','collect'].includes(key)&&beat(.38))||
    cabinSteps(key,old,elapsed))cue('step')
 if(key==='mark'&&crossing(1.72))cue('cloth')
 if(key==='torch'&&crossing(1.6))cue('torch')
 if(key==='landing'&&crossing(4.76))cue('thud')
 if(key==='cover'&&crossing(.84))cue('hit',1)
 if(key==='cover'&&crossing(1.22))cue('thud')
 if((key==='breach'&&crossing(.48))||(key==='sprint'&&crossing(3.67))||(key==='board'&&crossing(6.51)))cue('slide')
 if(key==='collect'&&crossing(4.03))cue('gate')
 if(key==='cure'&&crossing(1.6))cue('chill')
 if(elapsed>=act().seconds){
  if(key==='cover')confirm(round,null,null,true)
  next()
 }
}
let frames=0,cost=0,scale=1
function frame(now){
 const idle=key==='title'||key==='end'||lost,pause=paused()
 const dt=Math.max(0,(now-prev)/1000);prev=now
 if(!pause&&!idle)tick(Math.min(dt,casting ? .17 : .5))
 audioState(pause,interior(key)?.37:0)
 if(dirty||lastRevision!==materials.revision||!pause&&!idle){
  if(!idle&&!pause&&dt<1&&quality==='auto'){
   cost+=dt;frames++
   if(frames>=23){
    const next=cost/frames>.046?Math.max(.61,scale-.11):cost/frames<.023?Math.min(1,scale+.056):scale
    if(next!==scale){scale=next;resize(scale)}
    frames=cost=0
   }
  }
  dirty=false;lastRevision=materials.revision
  film(key,elapsed,clock,act().i,casting||{recovering,gait,stepAhead,spell,sinceEntry,lost,done:isBattle(key)?round.done:0,hurt,progress:isBattle(key)?progress():0})
 }
 requestAnimationFrame(frame)
}
await Promise.allSettled([document.fonts.load('32px Hospital','東京綜合病院言靈金剛掌ㄅㄆㄇ')])
display();frame(performance.now())
$('loading').hidden=true
