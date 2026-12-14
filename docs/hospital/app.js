import {hospitalMusic} from '../score.js?v=33'
import {film} from './film.js?v=35'
import {lines} from './lines.js?v=33'
import {tr} from './copy.js?v=33'
import {route,zone,wave,targetCount,isBattle,needs,valid,puzzle,confirm,attackPose,strike,swings} from './chapter.js?v=35'
import {impact} from '../ueno/hands.js?v=27'
import {languages,localize,language} from '../locale.js?v=32'
import {syncSpeech,selectMusic,unlock,audioState,levels,toggleAudio,setMix,cue,prepareSpeech,say} from '../sound.js?v=32'
import {resize,quality,setQuality,can,dims,materials} from '../engine.js?v=33'
const $=id=>document.getElementById(id)
const css=document.createElement('link')
css.rel='stylesheet';css.href='./hospital/style.css?v=35'
await new Promise((ok,no)=>{css.onload=ok;css.onerror=no;document.head.append(css)})
document.body.dataset.mode='ueno'
document.body.insertAdjacentHTML('beforeend',`
<section id="scene">
 <div id="heading"><small></small><h1></h1><button id="land" class="red"></button></div>
 <div id="subtitle" hidden role="status"><small></small><strong></strong></div>
 <button id="advance" class="link" hidden></button>
 <section id="quizPanel" hidden>
  <div id="training"><b></b><span><i></i><i></i><i></i><i></i></span><strong id="remain"></strong></div>
  <div id="sand"></div><div id="arts"></div>
  <div id="instruction" role="status"></div>
  <h2 id="sentence"></h2><div id="choices"></div>
 </section>
 <div id="danger" hidden role="status"></div>
 <div id="spellTitle" hidden></div>
 <div id="closing" hidden><small></small><h2></h2>
  <button id="replay" class="red"></button><button id="home"></button>
 </div>
</section>`)
$('settings').querySelector('[data-msg=photoCredits]').href='./hospital/credits.html?v=35'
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
const spells=['spell0','spell1','spell2','word','diamond']
const name=n=>tr(spells[n])
let index=0,key='title',elapsed=0,clock=0,prev=0,lastRevision=-1,dirty=true
let recovering=false
let round,spell=0,casting=null,miss='',hurt=0,lost=false
const paused=()=>$('languages').open||$('settings').open||document.hidden||innerWidth<innerHeight
const limit=()=>key==='king'?20:10
const act=()=>route[index]
const trial=()=>isBattle(key)&&!casting&&!lost
const speaker=actor=>actor==='station'||actor==='runner'?zone(key)==='dawn'?'civilian':'caller':actor
const wrong=new Set()
function showQuestion(){
 const q=puzzle(round,spell)
 $('quizPanel').classList.toggle('gold',spell===4)
 $('training').querySelector('b').textContent=tr(key)+'　'+round.done+' / '+targetCount[key]
 $('training').querySelectorAll('i').forEach((mark,j)=>mark.classList.toggle('lit',j<round.life))
 $('instruction').classList.toggle('wrong',!!miss)
 const prompt=tr(spell===4?'sounds':spell===3?'letters':'multiply')
 $('instruction').textContent=miss==='resistant'?tr(miss)+name(needs(round)):(miss?tr(miss)+'　':'')+prompt
 const [a,b]=q.line.split('□')
 if(b===undefined)$('sentence').textContent=q.line
 else {
  const em=document.createElement('em')
  em.textContent=spell===4?q.glyph:'□'
  $('sentence').replaceChildren(a,em,b)
 }
 $('arts').replaceChildren(...spells.map((_,i)=>{
  const btn=document.createElement('button')
  btn.textContent=name(i);btn.setAttribute('aria-pressed',i===spell)
  btn.classList.toggle('sealed',!valid(round,i))
  btn.onclick=()=>{
   if(paused()||!trial())return
   if(!valid(round,i)){cue('cut');miss='resistant'}
   else{spell=i;miss='';cue('tap')}
   display()
  }
  return btn
 }))
 $('choices').replaceChildren(...q.choices.map((v,j)=>{
  const btn=document.createElement('button'),hint=document.createElement('kbd')
  hint.textContent=j+1;hint.setAttribute('aria-hidden','true')
  btn.append(hint,v);btn.disabled=wrong.has(spell+'-'+j)
  btn.setAttribute('aria-keyshortcuts',String(j+1))
  btn.onclick=()=>pick(j)
  return btn
 }))
 timer()
}
function timer(){
 $('danger').hidden=key!=='king'||!attackPose(elapsed,round.done).warning
 $('danger').textContent=tr('interrupt')
 const part=Math.max(0,1-elapsed/limit())
 $('sand').style.transform='scaleX('+part+')'
 $('sand').classList.toggle('low',part<.3)
 $('remain').textContent=Math.ceil(limit()*part)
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
 $('advance').hidden=!line
 $('advance').textContent=tr('next')
 $('danger').hidden=true
 $('quizPanel').hidden=!trial()
 if(trial())showQuestion()
 $('spellTitle').hidden=!casting
 if(casting){
  $('spellTitle').classList.toggle('green',spell===3)
  $('spellTitle').textContent=name(spell)
 }
 $('closing').hidden=key!=='end'&&!lost
 $('closing').querySelector('small').textContent=tr(lost?key:'finish')
 $('closing').querySelector('h2').textContent=tr(lost?'fail':'peace')
 $('replay').textContent=tr(lost?'tryAgain':'replay');$('home').textContent=tr('toStart')
 $('resume').textContent=tr('resume');$('reset').textContent=tr('replay')
 $('pauseTitle').textContent=tr('hospital');$('help').textContent=tr('help')
 dirty=true
}
function enter(n){
 index=n;key=act().key;recovering=false;elapsed=hurt=0;prev=performance.now()
 miss='';wrong.clear();casting=null;lost=false
 if((key==='stairs'&&act().i===0)||key==='lab'||key==='king')round=wave(key)
 if(isBattle(key))spell=key==='king'?needs(round):key==='stairs'&&!act().i?0:spell
 const track=hospitalMusic(key)
 selectMusic(track);$('albumLink').hash=track||'reprieve'
 say(lines[key]?key:null)
 const fx={ring:'radio',mark:'pulse',hKnock:'knock',rise:'groan',hSee:'groan',fall:'thud',end:'win',hClear:'chill',mist:'chill'}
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
  casting={done,spell,recovering,clock:.001,glyph:q.glyph,progress:elapsed/limit(),last:state==='win'}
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
$('home').onclick=()=>location.assign('./?v=33')
$('advance').onclick=()=>{if(!paused()&&lines[key])next()}
const interior=k=>['lab','stair'].includes(zone(k))
function pauseChange(){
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
addEventListener('keydown',e=>{
 if(paused()||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='Escape'){$('pause').click();return}
 if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter'){
  if(document.activeElement?.matches('button:focus-visible'))return
  e.preventDefault()
  if(key==='title'||key==='end'||lost)start()
  else if(!$('advance').hidden)next()
 }else if(trial()){
  const j=/^(Numpad|Digit)[1-4]$/.test(e.code)?Number(e.code.slice(-1))-1:'1234zxcv'.indexOf(e.key.toLowerCase())
  if(j>=0){e.preventDefault();pick(j%4)}
 }
})
function tick(dt){
 clock+=dt
 hurt=Math.max(0,hurt-dt*1.54)
 if(casting){
  const hit=spell<3?1.31:impact(spell===4)
  const old=casting.clock,t=casting.clock+=dt
  if(old<hit-.37&&t>=hit-.37)cue('launch',spell<3?spell:spell===3?0:2)
  if(old<hit&&t>=hit){cue('thud');cue(spell===3?'chill':'hit',spell<3?spell:2)}
  if(t>=2.15){
   if(casting.last||key==='stairs')next()
   else {
    casting=null;recovering=false;elapsed=0;miss='';wrong.clear()
    if(key==='king')spell=needs(round)
    display()
   }
  }
  return
 }
 const old=elapsed
 elapsed+=dt
 const crossing=t=>old<t&&elapsed>=t
 const beat=p=>Math.floor(old/p)!==Math.floor(elapsed/p)
 if(trial()){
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
 if(['sprint','return','board','exit','descend','collect'].includes(key)&&beat(key==='descend'?.234:.32))cue('step')
 if(key==='mark'&&crossing(1.72))cue('cloth')
 if(key==='torch'&&crossing(1.6))cue('torch')
 if(key==='landing'&&crossing(4.76))cue('thud')
 if(key==='cover'&&crossing(.84))cue('hit',1)
 if(key==='cover'&&crossing(1.22))cue('thud')
 if((key==='breach'&&crossing(.48))||(key==='sprint'&&crossing(3.67))||(key==='board'&&crossing(6.72)))cue('slide')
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
  film(key,elapsed,clock,act().i,casting||{recovering,done:isBattle(key)?round.done:0,hurt,progress:isBattle(key)?elapsed/limit():0})
 }
 requestAnimationFrame(frame)
}
await Promise.allSettled([document.fonts.load('32px Hospital','東京綜合病院言靈金剛掌ㄅㄆㄇ')])
display();frame(performance.now())
$('loading').hidden=true
