import {shrineMusic} from '../score.js?v=31'
import {film,interior} from './film.js?v=37'
import {impact} from './hands.js?v=37'
import {lines} from './lines.js?v=31'
import {tr} from './copy.js?v=32'
import {lessons} from './lesson.js?v=27'
import {languages,localize,language} from '../locale.js?v=32'
import {syncSpeech,selectMusic,unlock,audioState,levels,toggleAudio,setMix,cue,prepareSpeech,say} from '../sound.js?v=32'
import {resize,quality,setQuality,can,dims,materials} from '../engine.js?v=27'
const $=id=>document.getElementById(id)
const css=document.createElement('link')
css.rel='stylesheet';css.href='./ueno/style.css?v=37'
await new Promise((ok,no)=>{css.onload=ok;css.onerror=no;document.head.append(css)})
document.body.dataset.mode='ueno'
document.body.insertAdjacentHTML('beforeend',`
<section id="scene">
 <div id="heading"><small></small><h1></h1><button id="land" class="red"></button></div>
 <div id="subtitle" hidden role="status"><small></small><strong></strong></div>
 <button id="fast" class="link" hidden></button>
 <button id="advance" class="link" hidden></button>
 <section id="quizPanel" hidden>
  <div id="training"><b></b><span><i></i><i></i><i></i></span></div>
  <div id="instruction" role="status"></div>
  <h2 id="sentence"></h2><div id="choices"></div>
 </section>
 <div id="spellTitle" hidden></div>
 <div id="closing" hidden><small></small><h2></h2><p></p>
  <button id="hospital" class="red"></button><button id="replay" class="red"></button><button id="home"></button>
 </div>
</section>`)
$('settings').querySelector('[data-msg=photoCredits]').href='./ueno/credits.html?v=32'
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
const sequence=['title','arrive','exit','walk','uKnock','uWhich','uVoice','uMine','uScar','uFind','uGate','gate','uWord','uBind','trial','uPulse','uSound','uPalm','trial','uName','uReturn','bow','uCall','uReply','board','depart','end']
const timings={title:Infinity,arrive:7.74,exit:3.55,walk:4.71,gate:4.49,trial:Infinity,cast:2.15,bow:4.52,board:7.94,depart:7.73,end:Infinity}
let index=0,key='title',elapsed=0,clock=0,prev=0,lastDraw=0,lastRevision=-1
let round=0,questions=lessons(),wrong=new Set(),dirty=true
const question=()=>questions[round]
const paused=()=>$('languages').open||$('settings').open||document.hidden||innerWidth<innerHeight
function lineKey(){
 return key==='arrive'&&elapsed>=2.81&&elapsed<7.42?'uPilot':lines[key]?key:null
}
function display(){
 const speech=lineKey(),line=lines[speech]
 const q=question(),test=key==='trial',strong=q?.strong
 const label=tr(strong?'palm':'word')
 document.title=tr('fifth')+' ｜ '+tr('brand')
 can.setAttribute('aria-label',tr('shrine'))
 $('scene').dataset.state=key
 $('heading').hidden=key!=='title'
 $('heading').querySelector('small').textContent=tr('chapter')
 $('heading').querySelector('h1').textContent=tr('shrine')
 $('land').textContent=tr('enter')
 $('subtitle').hidden=!line
 if(line){
  $('subtitle').querySelector('small').textContent=tr(line.actor)
  $('subtitle').querySelector('strong').textContent=line.text[languages.indexOf(language)]
 }
 $('advance').hidden=!lines[key]&&!['arrive','walk','exit'].includes(key)
 $('advance').textContent=tr('next')
 $('fast').hidden=$('advance').hidden||key==='uReply'
 $('fast').textContent=tr(round===6?'board':'skip')
 $('quizPanel').hidden=!test
 $('spellTitle').hidden=key!=='cast'
 $('spellTitle').classList.toggle('green',!strong)
 $('spellTitle').textContent=label
 if(test){
  $('training').querySelector('b').textContent=label
  $('training').setAttribute('aria-label',label+' '+round%3+' / 3')
  $('training').querySelectorAll('i').forEach((o,i)=>o.classList.toggle('lit',i<round%3))
  $('quizPanel').classList.toggle('gold',strong)
  $('instruction').textContent=(wrong.size?tr('try')+'　':'')+tr(strong?'sounds':'letters')
  $('instruction').classList.toggle('wrong',!!wrong.size)
  const [before,after]=q.line.split('□'),mark=document.createElement('em')
  mark.textContent=strong?q.glyph:'□'
  $('sentence').replaceChildren(before,mark,after)
  $('choices').replaceChildren(...q.choices.map((text,j)=>{
   const b=document.createElement('button'),code=document.createElement('kbd')
   code.textContent=j+1;code.setAttribute('aria-hidden','true')
   b.append(code,text);b.disabled=wrong.has(j)
   b.setAttribute('aria-keyshortcuts',String(j+1))
   b.onclick=()=>pick(j)
   return b
  }))
 }
 $('closing').hidden=key!=='end'
 $('closing').querySelector('small').textContent=tr('finish')
 $('closing').querySelector('h2').textContent=tr('shrine')
 $('closing').querySelector('p').textContent=tr('learned')+'　'+tr('word')+'　・　'+tr('palm')
 $('hospital').textContent=['第六章・東京綜合病院','第六章・东京综合医院','第六章・東京総合病院','Chapter 6 · Tokyo General Hospital'][languages.indexOf(language)]
 $('replay').textContent=tr('replay');$('home').textContent=tr('toStart')
 $('resume').textContent=tr('resume');$('reset').textContent=tr('replay')
 $('pauseTitle').textContent=tr('fifth');$('help').textContent=tr('help')
 dirty=true
}
function enter(i,casting=false){
 index=i;key=casting?'cast':sequence[i];elapsed=0;prev=performance.now()
 wrong.clear()
 const track=shrineMusic(key)
 selectMusic(track)
 $('albumLink').hash=track||'shrine'
 say(lineKey())
 if(key==='uCall')cue('radio')
 if(key==='gate')cue('slide')
 if(key==='cast')cue(question().strong?'cloth':'seal')
 if(key==='end')cue('win')
 display()
}
function next(){
 if(key==='end')return
 if(key==='cast'){
  round++
  if(round%3!==0){enter(index);return}
  cue('gate')
 }
 enter(index+1)
}
function pick(j){
 if(paused()||key!=='trial'||j<0||j>=4||wrong.has(j))return
 const q=question()
 if(q.choices[j]!==q.answer){
  wrong.add(j);cue('tick');display()
  return
 }
 enter(index,true)
}
function start(){
 if(paused())return
 unlock();prepareSpeech(Object.keys(lines))
 round=0;questions=lessons();clock=0
 enter(1)
}
$('hospital').onclick=()=>location.assign('./?chapter=6&v=37')
$('land').onclick=$('replay').onclick=start
$('home').onclick=()=>location.assign('./?v=32')
$('advance').onclick=()=>{if(!paused()&&!$('advance').hidden)next()}
$('fast').onclick=()=>{
 if(paused()||$('fast').hidden)return
 const target=sequence.indexOf(round===6?'board':'trial',index)
 if(target>index)enter(target)
}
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
$('reset').onclick=()=>{$('settings').close();start()}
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
  if(key==='title'||key==='end')start()
  else if(!$('advance').hidden)next()
 }else if(key==='trial'){
  const j=/^(Numpad|Digit)[1-4]$/.test(e.code)?Number(e.code.slice(-1))-1:'1234zxcv'.indexOf(e.key.toLowerCase())
  if(j>=0){e.preventDefault();pick(j%4)}
 }
})
function tick(dt){
 const old=elapsed
 elapsed+=dt;clock+=dt
 const crossing=t=>old<t&&elapsed>=t
 const beat=p=>Math.floor(old/p)!==Math.floor(elapsed/p)
 if(key==='arrive'){
  if(crossing(2.81)){say('uPilot');display()}
  if(crossing(6.06))cue('thud')
  if(crossing(6.24))cue('slide')
  if(crossing(7.42))display()
 }
 if(['arrive','board','exit','depart'].includes(key)&&beat(.14))cue('rotor',key==='depart'?4+elapsed*4:4)
 if(key==='board'&&crossing(6.51))cue('slide')
 if(['walk','board','exit'].includes(key)&&beat(.472)&&(key!=='board'||elapsed<4.43))cue('step')
 if(key==='uKnock'&&crossing(lines.uKnock.duration-.43))cue('knock')
 if(key==='uWhich'&&crossing(1.46))cue('pulse')
 if(key==='uPulse'&&crossing(1.64))cue('knock')
 if(key==='cast'){
  const hit=impact(question().strong)
  if(crossing(hit-(question().strong?.24:.67)))cue('launch',question().strong?2:0)
  if(crossing(hit)){cue('thud');cue(question().strong?'hit':'chill',0)}
 }
 if(elapsed>=(timings[key]??lines[key].duration))next()
}
let frames=0,cost=0,scale=1
function frame(now){
 const pause=paused(),idle=key==='title'||key==='end'||key==='trial'
 const dt=Math.max(0,(now-prev)/1000);prev=now
 if(!pause&&!idle)tick(Math.min(dt,key==='cast'?.16:.5))
 if(!pause&&key==='trial')clock+=Math.min(.14,dt)
 audioState(pause,interior(key)?.37:0)
 const changed=lastRevision!==materials.revision
 if(dirty||changed||(!pause&&(!idle||key==='trial'&&now-lastDraw>=75))){
  if(!idle&&!pause&&dt<1&&quality==='auto'){
   cost+=dt;frames++
   if(frames>=23){
    const next=cost/frames>.046?Math.max(.61,scale-.11):cost/frames<.023?Math.min(1,scale+.056):scale
    if(next!==scale){scale=next;resize(scale)}
    frames=cost=0
   }
  }
  lastRevision=materials.revision;dirty=false;lastDraw=now
  film(key,elapsed,clock,question())
 }
 requestAnimationFrame(frame)
}
await Promise.allSettled([document.fonts.load('32px Ueno','言靈般若掌ㄅㄆㄇ')])
display()
frame(performance.now())
$('loading').hidden=true
