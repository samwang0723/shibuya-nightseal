import {chapterMusic} from './score.js?v=31'
import {Attack,spells,loadoutFor,lightning,spellName,recoil} from './combat.js?v=27'
import {platformClose,streetClose,odaMark} from './oda-portrait.js?v=40'
import {summons,duelAt,flight,cabin,closeShot,doorOpen,doorClose,stepSounds,departure,skyCut,finishAt} from './sequence.js?v=31'
import {challenge,hitHero,hitMaster,startAttack} from './duel.js?v=27'
import {arena,range} from './master.js?v=32'
import {extraction} from './rescue.js?v=32'
import {opening,entranceEnd} from './prologue.js?v=31'
import {witness} from './witness.js?v=32'
import {encounter,guardTime,clearTime,reachZ} from './encounter.js?v=27'
import {evacuate} from './crowd.js?v=32'
import {t,localize} from './locale.js?v=32'
import {view,cam,can,paint,present,resize,dims,accelerated,materials,quality,setQuality,clamp,PI,smooth,lerp,project,Vector3,ctx} from './engine.js?v=27'
import {doorZ,doorX,floorAt,landing,bottom,finishX,boarding,finalTime,routeStage,destination,corridorWidth} from './path.js?v=27'
import {environment} from './city.js?v=32'
import {incident,brake,halt,trip,reserve,reach,switchOn,control} from './incident.js?v=27'
import {aisle,carNumber,canOpen,moveInTrain,openNext,womanAt} from './crossing.js?v=27'
import {phone} from './phone.js?v=27'
import {hands,zombie} from './actors.js?v=27'
import {ritual,layers,flashColors} from './ritual.js?v=27'
import {syncSpeech,selectMusic,unlock,recoverAudio,toggleAudio,cue,audioState,levels,setMix,say,prepareSpeech} from './sound.js?v=32'
import {clampTotal,Run,QuestionTimer,secondsPerTry,sealSeconds,redTrial,editAnswer} from './rules.js?v=27'
const $=id=>document.getElementById(id),show=(id,b)=>$(id).hidden=!b
const buttonTemplate=$('spells').querySelector('.spell')
let slots=[],spellButtons=[]
function equip(chapter,typed=false,boss=false){
 slots=loadoutFor(chapter,typed)
 if(!slots.some(s=>s.index===spell)){shownSpell=spell=slots[0].index;transition=0}
 spellButtons=slots.map(({index,key})=>{
  const button=buttonTemplate.cloneNode(true),s=spells[index]
  const label=button.querySelector('[data-msg]')
  label.dataset.msg=spellName(index,boss)
  label.textContent=t(label.dataset.msg)
  button.dataset.i=index
  button.querySelector('kbd').textContent=key.toUpperCase()
  const icon=button.querySelector('i')
  icon.style.backgroundPosition=s.icon+' center'
  if(s.image){icon.style.backgroundImage='url('+s.image+')';icon.style.backgroundSize='cover'}
  button.onclick=()=>select(index)
  return button
 })
 $('spells').replaceChildren(...spellButtons)
 highlightSpell()
}
function highlightSpell(){
 spellButtons.forEach((o,i)=>{
  const on=slots[i].index===spell
  o.classList.toggle('on',on);o.setAttribute('aria-pressed',String(on))
 })
}

const mobs=[zombie(0),zombie(1),zombie(2)],player=cam.position,target=new Vector3()
const orient=matchMedia('(orientation:portrait)'),keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
const ui=$('settings'),total=$('total')
const languageMenu=$('languages')
let direct=new URLSearchParams(location.search).get('chapter')==='2',lookX=0,lookY=0,returnYaw=0,returnPitch=0
let passage=aisle(),touchDoor=null
let duel=false,digits='',arrival=0,trainRun=null
function duelMode(active){
 duel=active
 document.body.classList.toggle('duel',active)
 $('killText').textContent=t(active?'seals':'kills')
 $('location').textContent=t(active?'redWoman':'street')
 $('max').textContent=active?10:clampTotal(total.value)
 equip(active?2:1,active)
}
let pendingBattle=false,shownSpell=0
let chapter=0,timer,lastSecond,hitText='',trainTime=0
const from=new Vector3()
let fromYaw=0,fromPitch=0
function capture(){
 from.copy(player);fromYaw=yaw;fromPitch=pitch
}

let state='ready',run,spell=0,elapsed=0,age=0,clock=0,enemy=null,yaw=0,pitch=-.086
let bob=0,step=0,damage=0,moving=false,auto=false,paused=false,transition=0
let heardLast=false
let hover=null,drag=null,pad=null,moveX=0,moveY=0,open=0,prevStage=-1,renderNeeded=true
const sin=Math.sin,cos=Math.cos,atan=Math.atan2,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function save(){
 try{localStorage.setItem('nightfall-1',JSON.stringify({total:clampTotal(total.value),...levels}))}catch{}
}
try{
 const v=JSON.parse(localStorage.getItem('nightfall-1'));if(v){total.value=clampTotal(v.total)
 for(let k of ['effects','music'])if(typeof v[k]==='number'){levels[k]=clamp(v[k]);$(k).value=levels[k]*100}
 levels.mute=!!v.mute}
}catch{}
for(let i=0;i<8;i++)for(let k=0;k<3;k++){
 let y=-40+k*3.7,rect=(x,w)=>'<rect transform="rotate('+i*45+')" x="'+x+'" y="'+y+'" width="'+w+'" height="2.2"/>'
 $('trigrams').innerHTML+=i&(1<<k)?rect(-8,7)+rect(1,7):rect(-8,16)
}
let captionKey='',captionLeft=0
function caption(key='',seconds=0,clip=null){
 captionKey=key;captionLeft=seconds
 $('speech').textContent=key?t(key):'';show('speech',!!key)
 say(clip)
}
function stateTo(s){
 const music=chapterMusic(s,route,duel)
 selectMusic(music)
 if(music)$('albumLink').hash=music
 else if(['ready','carReady','meet'].includes(s))$('albumLink').hash=route?(route.fourth?'tower':'avenue'):s==='carReady'?'blackout':'shibuya'
 state=document.body.dataset.mode=s;age=0;hover=touchDoor=null
 document.body.classList.remove('walking')
 show('slideDoor',false);show('carIndex',false)
 show('leaveTrain',s==='blackout');show('enterTrain',s==='carReady')
 show('fast',s==='evac');show('advance',s==='evac')
 $('world').setAttribute('aria-label',t(duel||s==='carReady'||s==='blackout'?'blackout':'world'))
 show('story',s==='story');show('brief',s==='ready');show('quiz',s==='quiz');show('route',s==='escape')
 show('result',s==='win'||s==='lost');show('castName',s==='cast'||s==='strike')
 release();renderNeeded=true
}
function refreshCount(){
 const n=clampTotal(total.value);$('unit').textContent=t(n===1?'single':'unit');$('max').textContent=route?.wave?route.wave.enemies.length:duel?10:n;$('less').disabled=n<=1;$('more').disabled=n>=81
}
function counter(v){total.value=clampTotal(v);refreshCount();save()}
function update(){
 if(route?.master){
  const hp=route.master.hp
  $('masterBar').firstElementChild.style.width=hp+'%'
  $('masterBar').lastElementChild.textContent=hp+' / 100'
 }
 $('hp').textContent=run.hp;$('bar').style.width=run.hp+'%';$('kills').textContent=route?.wave?totalDown(route.wave):run.done
}
function reset(){
 if(route){show('masterBar',false);document.body.classList.remove('horde','master');extraction(null);show('chapterFour',false);leaveAvenue();route=null;frames=cost=0;resize();show('goOut',false);show('toUeno',false);history.replaceState(null,'',location.pathname+'?v=27')}
 duelMode(false);trainRun=null;caption()
 cue('railsOff')
 if(direct){direct=false;history.replaceState(null,'',location.pathname+'?v=27')}
 heardLast=false;pendingBattle=false;shownSpell=spell;materials.area(0);auto=false;enemy=null;hitText='';damage=clock=transition=open=trainTime=0;prevStage=-1
 yaw=0;pitch=-.086;player.set(0,1.55,0);step=bob=0
 run=new Run(total.value);update();refreshCount();stateTo('ready')
 $('location').textContent=t('street')
 mobs.forEach(({p},i)=>{
  p.visible=true;p.position.set([-.14,-1.95,1.7][i],0,[-4.35,-7.4,-6.89][i]);p.rotation.y=0
 })
}
function start(){
 if(state!=='ready'||paused||orient.matches)return
 unlock();counter(total.value);run=new Run(total.value);stateTo('story');cue('begin')
 prepareSpeech(['bell','run','shop','master','close','last','strange','ghost']);materials.prefetch();update();turnPage(-1)
}
function turnPage(n){
 if(state!=='story'||pendingBattle||paused||orient.matches||languageMenu.open)return
 if(n>=3){
  say(null)
  if(!materials.blocking)battle()
  else{pendingBattle=true;$('story').classList.add('waiting')}
  return
 }
 chapter=n;age=0;say(['bell','run','shop','master'][n+1])
 mobs.forEach(({p},i)=>p.visible=n===2&&i<run.problems.length)
 storyText()
 if(n===0){materials.afterPrologue();cue('trail')}
 if(n===1){cue('radio')}
 if(n===2){cue('seal',spells[spell].audio)}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('story').querySelector('.caption').animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:390,easing:'ease-out'})
 }
}
function storyText(){
 $('chapter').textContent=t('scene'+chapter)
 $('narrative').textContent=t('story'+chapter)
 $('next').textContent=t(chapter===2?'fight':'next')
 ;[...$('beats').children].forEach((o,i)=>o.classList.toggle('on',i===chapter+1))
}
function battle(){
 say(null);materials.fight()
 pendingBattle=false;shownSpell=spell
 $('story').classList.remove('waiting')
 player.set(0,1.55,0);yaw=0;pitch=-.086;transition=0
 stateTo('hunt');cue('groan')

 mobs.forEach(({p},i)=>p.visible=i<run.problems.length);update()
}
$('story').onclick=e=>turnPage(e.target.closest('#skip')?3:chapter+1)
function refreshText(){
 if(state==='blackout'&&age>=control)trainInfo()
 if(captionKey)$('speech').textContent=t(captionKey)
 refreshCount()
 if(state==='blackout'||state==='carReady')$('world').setAttribute('aria-label',t('blackout'))
 if(duel)duelMode(true)
 else $('location').textContent=t(state==='win'?'aboard':'street')
 if(route)streetText()
 if(state==='story')storyText()
 if(state==='quiz'){
   questionText()
   updateTime(true);$('feedback').textContent=hitText?t(hitText):''
 }
 if(state==='strike')$('castName').textContent=t(route?.master?.attack??hitText)
 if(state==='cast')$('castName').textContent=t(spellName(spell,!!route?.master,route?.master?.automatic))
 if(state==='escape'){prevStage=-1;routeInfo()}
 if(state==='win'||state==='lost')resultText(state==='win')
 renderNeeded=true
}
function hideLanguages(){
 languageMenu.close();release();last=performance.now()
 audioState(orient.matches,clamp((player.x-4)/6))
}
for(let b of document.querySelectorAll('.language'))b.onclick=()=>{
 release();audioState(true,0);languageMenu.showModal()
}
for(let b of document.querySelectorAll('[data-lang]'))b.onclick=()=>{
 localize(b.dataset.lang);syncSpeech();refreshText();hideLanguages()
}
$('closeLang').onclick=hideLanguages
languageMenu.oncancel=e=>{e.preventDefault();hideLanguages()}
languageMenu.onclick=e=>{if(e.target===languageMenu){
 const r=languageMenu.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hideLanguages()
}}
function soundIcon(){
 $('soundpath').setAttribute('d',levels.mute?'M16 9l6 6m-6 0 6-6':'M15 8q4 4 0 8m3-11q7 7 0 14')
}
soundIcon()
$('audio').onclick=()=>{toggleAudio();soundIcon();save()}
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)show('full',false)
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){await (document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  const doc=document.documentElement;await (doc.requestFullscreen||doc.webkitRequestFullscreen).call(doc)
  await screen.orientation?.lock?.('landscape')
 }catch{}
}
for(let k of ['music','effects'])$(k).oninput=()=>{
 unlock();levels[k]=Number($(k).value)/100;levels.mute=false;soundIcon();setMix();save()
}
function displaySize(){
 $('quality').value=quality
 $('resolution').textContent=dims.w+' × '+dims.h
}
$('quality').onchange=()=>{
 setQuality($('quality').value);displaySize()
 renderNeeded=true;frames=cost=0
}
function pause(){
 if(paused||orient.matches)return
 displaySize();paused=true;release();audioState(true,clamp((player.x-4)/6))
 $('pauseTitle').textContent=t(state==='ready'?'setup':'paused')
 $('resume').textContent=t(state==='ready'?'back':'resume')
 show('reset',state!=='ready');ui.showModal()
}
function resume(){
 paused=false;ui.close();unlock();release();last=performance.now();renderNeeded=true
 audioState(false,clamp((player.x-4)/6))
}
$('pause').onclick=()=>{unlock();pause()}
ui.oncancel=e=>{e.preventDefault();resume()}
$('resume').onclick=resume
$('reset').onclick=()=>{resume();reset()}
$('less').onclick=()=>{counter(+total.value-1);cue('tap')}
$('more').onclick=()=>{counter(+total.value+1);cue('tap')}
total.onfocus=()=>total.select();total.onchange=()=>counter(total.value);total.oninput=refreshCount
$('start').onclick=start;$('again').onclick=()=>{if(route?.master)beginMaster();else if(route?.wave)beginWave();else if(duel&&state==='lost')retryDoor();else reset()}
function select(n){
 if(!['ready','hunt','attack','quiz'].includes(state)||paused)return
 unlock();if(n!==spell){transition=.48;cue('tap')}
 spell=n;if(route?.master&&state==='quiz')questionText();highlightSpell()
 renderNeeded=true
}

function questionText(){
 if(route?.master){
  $('qnum').textContent=t('warning',{a:t(route.master.next),n:spells[spell].damage})
  return
 }
 $('qnum').textContent=route?.wave?t('waveScore',{h:route.wave.hero,o:route.wave.oda}):t('question',{i:run.done+1,n:run.problems.length})
}
function updateTime(force=false){
 const n=Math.ceil(timer.remaining)
 if(force||lastSecond!==n){
  $('seconds').textContent=t('seconds',{s:n})
  $('quiz').classList.toggle('urgent',n<=3)
  if(!force&&n<=3&&n>0)cue('tick')
  lastSecond=n
 }
 $('timebar').firstElementChild.style.transform='scaleX('+(timer.remaining/timer.duration)+')'
}
function receiveHit(reason){
 const w=route?.wave
 if(w){
  w.attacker=w.enemies.filter(e=>!e.by).sort((a,b)=>a.depth-b.depth)[0]
  w.hitAt=w.time
 }
 hitText=reason;update();damage=0
 capture()
 stateTo(run.hp?'strike':'bite')
 $('castName').textContent=t(reason)
 cue('attack')
}
function ask(retry=false){
 stateTo('quiz')
 if(!retry)hitText=''
 timer=new QuestionTimer(route?.master?6:duel?sealSeconds:secondsPerTry)
 updateTime(true)
 let q=run.active
 questionText()
 $('problem').textContent=q.a+' × '+q.b+' = ?'
 $('feedback').textContent=hitText?t(hitText):'';$('answers').replaceChildren()
 $('numpad').hidden=!duel
 if(duel){digits='';showDigits();return}
 for(let v of q.choices){
  const b=document.createElement('button');b.textContent=v
  if(q.wrong.has(v)){b.disabled=true;b.className='miss'}
  b.onclick=()=>{
    if(state!=='quiz'||paused||orient.matches||damage>.25||q!==run.active)return
    submitAnswer(v)
  }
  $('answers').append(b)
 }
}
function submitAnswer(v){
 unlock()
 if(route?.master&&v!==run.active.product){
  if(!run.active.choices.includes(v)||run.active.wrong.has(v))return
  run.active.wrong.add(v);run.errors++;masterAttack('wrong');return
 }
 const good=run.submit(v)
 if(good===undefined)return
 if(!good){receiveHit('wrong');return}
 update()
 if(route?.wave){
  const e=reserveTarget(route.wave),origin=avenuePoint(route.s)
  target.set(origin.x+e.depth,0,origin.z+e.side)
 }else if(route?.master){beginCast();return}
 else if(duel)target.set(boarding(finalTime).x+.1,.097+floorAt(player.x),doorZ-womanAt+reachZ)
 else{
  if(run.unlocked)materials.clear()
  target.copy(enemy.p.position)
 }
 beginCast()
}
function showDigits(){
 const q=run.active
 $('problem').textContent=q.a+' × '+q.b+' = '
 const answer=document.createElement('output')
 answer.textContent=digits||'?'
 $('problem').append(answer)
 $('confirmNumber').disabled=!digits
}
function inputDigit(key){
 if(!duel||state!=='quiz'||paused||orient.matches||languageMenu.open||document.hidden)return
 if(key==='enter'){if(digits)submitAnswer(Number(digits));return}
 const next=editAnswer(digits,key)
 if(next!==digits){digits=next;showDigits();cue('tap')}
}
$('numpad').onclick=e=>{
 const key=e.target.closest('button')?.dataset.key
 if(key)inputDigit(key)
}
// The same carriage stays at the final boarding transform. The station
// gives way to a scrolling bore. A direct link waits for an audio gesture.
function trainInfo(){
 const num=t('car',{n:carNumber(passage.s)})
 if($('carIndex').textContent!==num)$('carIndex').textContent=num
 show('carIndex',true)
 const open=canOpen(passage)
 if($('slideDoor').hidden===open)show('slideDoor',open)
}
function slide(){
 if(state!=='blackout'||age<control||paused||orient.matches||languageMenu.open||!openNext(passage))return
 cue('slide');if(!passage.voices)caption();trainInfo()
}
$('slideDoor').onclick=slide
function enterTrain(){
 passage=aisle()

 trainTime=finalTime;open=2
 const {x}=boarding(trainTime)
 player.set(x,1.642+floorAt(x),doorZ-.42)
 yaw=-.039;pitch=-.088;bob=0
 materials.area(x,true)
 mobs.forEach(({p})=>p.visible=false)
}
function boardDirect(){
 enterTrain();stateTo('carReady')
}
function beginRide(){
 if(!['win','carReady'].includes(state)||paused||orient.matches)return
 unlock();prepareSpeech(['stop','light','son','reply','protect','sister','brother','me','departed','knuckles','arrive','rescue','rest','check']);caption()
 if(!duel)trainRun=run
 else {duelMode(false);run=trainRun;update()}
 clock=damage=transition=0;shownSpell=spell
 returnYaw=yaw;returnPitch=pitch;lookX=lookY=0
 enterTrain();materials.onTrain();stateTo('blackout');last=performance.now()
}
$('teaser').onclick=$('enterTrain').onclick=beginRide
$('leaveTrain').onclick=()=>{
 if(state!=='blackout'||paused)return
 caption();cue('railsOff')
 if(direct){lookX=lookY=0;boardDirect();return}
 enterTrain();yaw=returnYaw;pitch=returnPitch;stateTo('win');resultText(true)
}
const family=[
 [0,3.38,'motherCall','son'],[3.41,2.22,'sisterWarn','protect'],
 [5.68,1.34,'sonReply','reply'],[7.1,1.74,'bigSis','sister']
]
const epilogue=[
 [.18,3.44,'saveHim','brother'],[3.79,3.62,'myFault','me'],
 [7.56,3.86,'threeYears','departed'],[11.61,4.12,'tapTwice','knuckles'],
 [15.99,1.18,'knock',null],[17.36,2.94,'nextStation','arrive'],
 [21.36,4.71,'saveBoth','rescue'],[27,4.03,'sitHere','rest'],
 [32.65,3.16,'yourTurn','check'],[36.04,2.6,'stillAlive',null]
]
function rideEvents(dt){
 if(materials.blocking){
  age=0
  if(captionKey!=='prepare')caption('prepare',Infinity)
  return
 }
 if(captionKey==='prepare')caption()
 const at=t=>age>=t&&age-dt<t
 if(at(.01))cue('rails')
 if(at(brake))cue('brake')
 if(at(3.57))caption('stopping',trip-3.57,'stop')
 if(at(halt)){cue('railsOff');cue('halt')}
 if(at(trip)){caption();cue('cut')}
 if(at(reserve))cue('relay')
 if(at(7.92)){cue('knock');caption('knock',.83)}
 if(at(reach))cue('cloth')
 if(at(switchOn))cue('torch')
 if(at(10.98))caption('ahead',2.02,'light')
 if(at(13.26)&&passage.s<1.8)caption('sweep',3.56)
 const before=incident(age-dt).distance,distance=incident(age).distance
 if(Math.floor(distance/7.8)>Math.floor(before/7.8))cue('track')
 if(age>=control){
  if(at(control))document.body.classList.add('walking')
  lookX+=(+keys.has('arrowleft')-keys.has('arrowright'))*dt*1.7
  const fx=+keys.has('d')-keys.has('a')+moveX
  const fy=+(keys.has('w')||keys.has('arrowup'))-+(keys.has('s')||keys.has('arrowdown'))-moveY
  const turn=passage.turn,prior=passage.s
  if(moveInTrain(passage,dt,fx,fy,lookX,keys.has('shift')))cue('carStep')
  if(prior<2&&passage.s>=2&&captionKey==='sweep')caption()
  // Once on the bridge, let the family conversation finish even if
  // the player stops or opens the next door during the last line.
  if(!passage.voices&&prior<6.4&&passage.s>=6.4)passage.voices=age
  if(passage.voices){
   const v=age-passage.voices
   for(const [start,seconds,key,clip] of family)if(v>=start&&v-dt<start)caption(key,seconds,clip)
  }
  if(!turn&&passage.turn){
   arrival=age-elapsed
   caption();duelMode(true);run=redTrial();update()
   hitText='';clock=damage=transition=0;shownSpell=spell
   lookX=angleDiff(0,lookX)
   stateTo('ambush');cue('cloth');cue('chill')
   return
  }
  trainInfo()
 }
}
function retryDoor(){
 // Return to the first-car door with the previous chapter's settings intact.
 caption();duelMode(false);run=trainRun;update()
 clock=damage=transition=lookX=lookY=0;shownSpell=spell
 passage=aisle();passage.s=18.95;passage.opened=1;passage.progress[0]=1
 stateTo('blackout');age=17
 document.body.classList.add('walking');trainInfo();cue('torch')
}
function duelEvents(dt){
 const at=t=>age>=t&&age-dt<t
 if(state==='ambush'){
  if(at(.85))cue('knock')
  if(at(1.66))cue('rush')
  if(at(2.05))cue('pulse')
  if(at(3.94))cue('cloth')
  if(at(4.06)||at(4.48))cue('carStep')
  if(at(4.65))cue('seal',spells[spell].audio)
  if(age>=guardTime)ask()
 }else if(state==='relief'){
  for(const [start,seconds,key,clip] of epilogue)if(at(start))caption(key,seconds,clip)
  if(at(2.36))cue('relay')
  if(at(3.62)){cue('depart');cue('rails')}
  if(at(15.99))cue('knock')
  if(at(18.52))cue('brake')
  if(at(21.12))cue('railsOff')
  if(at(21.31))cue('slide')
  if(at(21.43)||at(21.98)||at(22.53)||at(23.08))cue('carStep')
  if(at(26.81)||at(31.18))cue('cloth')
  if(age>=clearTime){caption();cue('railsOff');finish(true)}
 }
}
function finish(win){
 stateTo(win?'win':'lost');auto=false
 resultText(win)
 if(win){$('location').textContent=t(duel?'stationArrival':'aboard');cue('win')}
}
$('speech').onclick=()=>{if(state==='echo'&&!paused&&!orient.matches){caption();finish(true)}}
function resultText(win){
 show('teaser',!route?.wave&&!route?.master)
 show('third',duel&&win)
 $('teaser').textContent=t(duel?'repeatTrain':'preview')
 $('again').textContent=t(route?.wave||route?.master?'retryFight':duel?(win?'toStart':'retryFight'):'again')
 $('endPlace').textContent=t(route?.master?'master':route?.fourth?'fourth':route?.wave?'hordeName':duel?(win?'stationArrival':'redWoman'):win?'aboard':'street')
 $('outcome').textContent=t(win?(duel?'sealed':'win'):'lost')
 $('report').textContent=route?.wave?t('waveScore',{h:route.wave.hero,o:route.wave.oda}):t('report',{d:run.done,n:run.problems.length,e:run.errors,a:run.timeouts})
}
function nextMob(){
 clock=0;enemy.p.visible=false
 const remaining=run.problems.length-run.done
 if(run.unlocked){
  stateTo('escape');cue('door');caption('breath',2.65,'close');enemy=null;routeInfo();return
 }
 if(remaining>=mobs.length){
  const pos=enemy.p.position,side=Math.random()>.5?-1:1
  pos.set(clamp(player.x+side*(1.64+Math.random()*1.2),-3.48,3.48),0,player.z+(player.z<-15?1:-1)*(6.8+Math.random()*3.4))
  enemy.p.visible=true
 }
 enemy=null;stateTo('hunt');cue('groan',run.done%3)
}
function angleDiff(a,b){return atan(sin(b-a),cos(b-a))}
function focus(x,z,p,dt,speed=7){
 const goal=atan(player.x-x,player.z-z),f=1-Math.exp(-speed*dt)
 yaw+=angleDiff(yaw,goal)*f;pitch=lerp(pitch,p,f)
}
function stage(){return routeStage(player.x)}
function routeInfo(){
 const s=stage()
 if(prevStage!==s){
  $('objective').textContent=t(['enter','aisle','down','follow','arrive'][s])
  $('location').textContent=[t('street'),t('shop'),t('subway'),t('arcade'),t('platform')][s]
  prevStage=s
 }
 $('guide').textContent=t(auto?'stop':'guide')
}
function waypoint(){return destination(player.x,player.z)}
$('guide').onclick=()=>{auto=!auto;if(route)streetText();else routeInfo();cue('tap')}
function move(dt){
 const oldx=player.x,oldz=player.z
 let fx=(keys.has('d')?1:0)-(keys.has('a')?1:0)+moveX
 let fy=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-moveY
 const turn=+keys.has('arrowleft')-keys.has('arrowright')
 const forced=state==='escape'&&age<1.12&&!drag
 if((fx||fy||turn||drag)&&auto){auto=false;routeInfo()}
 yaw+=turn*dt*2.4
 if((auto||forced)&&!turn){
   const dest=waypoint(),depth=player.x-doorX
   const p=-.08-.39*smooth((depth-landing+1.6)/2)*(1-smooth((depth-bottom+1.15)/1.8))
   focus(dest.x,dest.z,p,dt,auto?6:4)
   if(auto){
    const error=angleDiff(yaw,atan(player.x-dest.x,player.z-dest.z))
    fy=clamp(1-Math.abs(error)*1.08)
   }
 }
 const sprint=!auto&&keys.has('shift')
 const speed=(sprint?4.48:state==='escape'?(auto&&player.x>4?2.61:3.12):2.18)*dt/Math.max(1,Math.hypot(fx,fy))
 let x=player.x+(fx*cos(yaw)-fy*sin(yaw))*speed,z=player.z-(fy*cos(yaw)+fx*sin(yaw))*speed
 const available=run.unlocked&&open>.92
 if(oldx<=3.72){
  z=clamp(z,-21,13);x=clamp(x,-3.72,available&&Math.abs(z-doorZ)<.92?4.99:3.72)
 }else if(x>3.72)z=clamp(z,doorZ-corridorWidth(x),doorZ+corridorWidth(x))
 if(state==='hunt')for(const {p} of mobs)if(p.visible&&Math.hypot(x-p.position.x,z-p.position.z)<1.95){x=oldx;z=oldz}
 player.set(x,1.55+floorAt(x),z)
 const l=Math.hypot(x-oldx,z-oldz)
 moving=l>.001
 if(moving){
  let a=Math.floor(step/PI);step+=l*(sprint?2.59:3.3);if(Math.floor(step/PI)!==a)cue('step')
 }
 bob=lerp(bob,moving?sin(step):0,clamp(dt*10))
 if(state==='escape'){
  if(!heardLast&&stage()===3){heardLast=true;caption('departed',4.5,'last')}
  if(stage()!==prevStage){
    if(stage()>prevStage&&stage()>0)cue(['','shop','stairs','station','gate'][stage()])
    routeInfo()
  }
  if(x>=finishX){auto=false;capture();stateTo('boarding');cue('trainOpen')}
 }
}
function chase(dt){
 let min=Infinity,nearest
 for(const m of mobs){
   let p=m.p;if(!p.visible)continue
   const r=p.position,l=dist(player,r)
   if(l>2.36){
    const speed=dt*(m.type===1?1.03:.87)
    r.x+=speed*(player.x-r.x)/l;r.z+=speed*(player.z-r.z)/l
    for(const {p:q} of mobs){
     if(q===p||!q.visible)continue
     const d=dist(r,q.position);if(d<1.11&&d>.001){
      r.x+=dt*(r.x-q.position.x)/d*(1.11-d)
      r.z+=dt*(r.z-q.position.z)/d*(1.11-d)
     }
    }
   }
   if(l<min){min=l;nearest=m}
 }
 if(min<=2.42&&age>.74||age>7.5){
  enemy=nearest
  if(min>2.42){const p=enemy.p.position;p.lerp(player,1-2.42/min);p.y=0}
  stateTo('attack');cue('attack')
 }
}
function boardTrain(dt){
 trainTime=age
 const {walk,look,x,lift,glance}=boarding(age),straight=smooth(age/.88)
 const stride=walk*19.83
 const pace=sin(stride)*sin(walk*PI)
 player.x=lerp(from.x,x,straight)
 player.z=doorZ+(from.z-doorZ)*(1-straight)-look*.42+pace*.023
 yaw=fromYaw+angleDiff(fromYaw,-PI/2)*straight+look*(PI/2-.039)+glance*1.27
 pitch=lerp(fromPitch,-.045,straight)-.235*sin(walk*PI)+.023*pace-.043*look
 player.y=1.55+floorAt(x)+.092*lift+.043*Math.abs(pace)+.071*sin(lift*PI)
 bob=pace
 if(Math.floor(stride/PI)>Math.floor(boarding(age-dt).walk*19.83/PI))cue('step')
 if(age>=5.04&&age-dt<5.04){cue('trainClose');caption('strange',4.15,'strange')}
 if(age>=8.11&&age-dt<8.11)cue('depart')
 if(age>=finalTime){
  stateTo('echo');caption('knock',.84);cue('knock')
 }
}
import {onAvenue,leaveAvenue} from './keyaki.js?v=32'
import {newWave,advanceWave,reserveTarget,resolveSeal,totalDown,waveSize} from './wave.js?v=27'
import {heading,bendEnd,barricade,escapeEnd,roppongiEnd,avenuePoint,advanceGuide,leadStart,checkpoint,flightClock as gaitClock,stage as signAt,shots,release as recovery,walk as strideAlong,elevation,top} from './avenue-path.js?v=31'
let route=null
function streetText(){
 const start=state==='meet',end=state==='avenueEnd'
 show('route',state==='avenue')
 show('goOut',start||end);show('toUeno',end)
 $('goOut').textContent=t(end?'toStart':route.fourth?'fourth':'third')
 $('location').textContent=t(route.master&&route.escape==null?'master':route.fourth?'fourth':route.wave?'hordeName':signAt(route.s))
 document.body.classList.toggle('horde',!!(route.wave||route.master))
 document.body.classList.toggle('master',!!route.master)
 show('masterBar',!!route.master&&route.escape==null&&state!=='lost')
 show('chapterFour',state==='crossfade')
 $('world').setAttribute('aria-label',t(route.fourth?'fourth':'third'))
 $('objective').textContent=t(route.fourth?'reachCrossing':route.cleared?'clearedRoad':route.safe?(route.s>=bendEnd?'roadMid':'turnRight'):route.s>=top?'followOda':'takeA2')
 $('guide').textContent=t(auto?'stop':'guide')
}
function toStreet(ready=false,fourth=false){
 if(!ready){unlock();cue('railsOff')}
 duelMode(false);caption()
 lookX=lookY=damage=clock=bob=yaw=0;pitch=-.148;auto=false
 route={extended:true,s:0,x:0,guide:leadStart,distance:0,pace:0,fight:-1,safe:false,age:0}
 frames=cost=raiseAfter=0
 if(fourth){
  Object.assign(route,{fourth:true,safe:true,cleared:true,s:escapeEnd,guide:escapeEnd+leadStart})
  yaw=-PI/2;pitch=.151
 }else materials.avenue()
 prepareSpeech(['follow','hide','breather','surrounded','overrun','keepup'])
 stateTo(ready?'meet':'avenue');streetText()
 if(!ready&&!fourth)caption('entrust',4.55,'follow')
 last=performance.now()
}
$('third').onclick=()=>toStreet()
$('toUeno').onclick=()=>location.assign('?chapter=5&v=52')
$('goOut').onclick=()=>{if(state==='avenueEnd')reset();else toStreet(false,route?.fourth)}
function beginWave(){
 const p=route
 equip(p.fourth?4:3)
 if(p.fourth)prepareSpeech([...summons,...flight].map(row=>row[1]))
 p.wave=p.fourth?newWave(10,5):newWave();p.x=0;p.pace=0;p.s=p.fourth?roppongiEnd:barricade
 p.guide=p.s+2.3
 run=new Run(p.wave.enemies.length);auto=false;clock=transition=damage=0;shownSpell=spell
 caption();stateTo('rush');streetText();refreshCount();update();cue('groan')
}
const attack=new Attack(cue,index=>{
 if(route?.wave){resolveSeal(route.wave);update()}
 if(route?.master){
  const b=route.master
  hitMaster(b,index);update()
  if(!b.hp){b.fall=0;cue('chill')}
 }
})
function beginCast(automatic=false){
 const b=route?.master
 if(b){
  b.automatic=automatic
  if(automatic){b.saved=spell;spell=lightning}
  target.set(arena.x+range,0,arena.z)
 }
 shownSpell=spell;transition=0
 stateTo('cast')
 $('castName').textContent=t(spellName(spell,!!b,automatic))
 attack.start(spell)
 clock=attack.clock
}
function castStep(){
 const done=attack.advance(age)
 clock=attack.clock
 if(!done)return
 const b=route?.master,w=route?.wave
 if(b){
  if(b.automatic){shownSpell=spell=b.saved;b.automatic=false}
  else b.streak++
  if(!b.hp){stateTo('fallen');caption('masterFall',3.37);cue('win')}
  else if(b.streak>=2)masterAttack('')
  else ask()
 }else if(w){
  if(totalDown(w)<w.enemies.length){ask();return}
  if(route.fourth){beginMaster();return}
  route.cleared=true;route.wave=null;lookY=0
  yaw=-PI/2;stateTo('avenue');streetText();cue('win')
 }else if(!duel)nextMob()
 else if(run.unlocked){stateTo('relief');materials.arrive();cue('door')}
 else ask()
}
function dialogue(track,t,dt){
 for(const [at,key,hold] of track){
  if(t>=at&&t-dt<at){
   caption(key,hold,key)
   if(key==='borrowed')cue('chill')
  }
 }
}
const [lastCall,,lastHold]=flight.at(-1)
function finishFlight(){
 route.escape=finishAt;route.lift=1
 stateTo('avenueEnd');caption('crossingEnd',999);streetText()
}
function advanceFlight(skip){
 if(state!=='evac'||paused||orient.matches||languageMenu.open||document.hidden)return
 if($('fast').hidden){
  if(!skip)finishFlight()
  return
 }
 const next=!skip&&flight.find(([at])=>at>age)
 // Seek the shot directly. Stepping across the interval would replay every
 // footfall, door and voice cue at once. The final call overlaps takeoff.
 age=next?next[0]:Math.max(age,departure)
 route.escape=age;route.lift=smooth((age-departure)/3.65)
 if(next)caption(next[1],next[2],next[1])
 else{caption();show('fast',false)}
}
$('fast').onclick=()=>advanceFlight(true)
$('advance').onclick=()=>advanceFlight(false)
function beginMaster(){
 equip(4,false,true)
 route.wave=null;route.master=challenge();route.guide=roppongiEnd+2.34
 auto=false;yaw=-PI/2;pitch=-.09
 clock=transition=damage=0;run=new Run(10)
 stateTo('summon');streetText();update()
 cue('chill');dialogue(summons,0,1)
}
function masterAttack(reason){
 const b=route.master
 startAttack(b);hitText=reason;stateTo('strike')
 $('castName').textContent=t(b.attack);cue(b.attack==='illusion'?'chill':'attack')
}
function masterTick(dt,realDt){
 const b=route.master
 if(state==='lost'||state==='avenueEnd')return
 b.time+=dt
 if(state==='summon'||state==='cast'||state==='strike'||state==='quiz'){
  const tilt=state==='quiz'||state==='summon'&&age>3.1?-.205:-.09
  pitch+=(tilt-pitch)*Math.min(1,dt*9)
 }
 if(b.fall!=null)b.fall+=dt
 if(state==='summon'){
  dialogue(summons,age,dt)
  if(age>=duelAt){caption();pitch=-.205;ask()}
 }else if(state==='quiz'){
  if(timer.advance(realDt)){run.timeouts++;masterAttack('timeout')}
  else updateTime()
 }else if(state==='strike'){
  if(!b.impact&&age>=1.01){
   b.impact=true;damage=1;cue('hurt')
   b.reply=hitHero(b,run);update()
  }
  if(age>=1.76){
   if(!run.hp){finish(false);streetText()}
   else if(b.reply)beginCast(true)
   else ask(true)
  }
 }else if(state==='fallen'){
  pitch=-.09-.19*smooth(age/1.8)
  if(age>=3.65){stateTo('evac');route.escape=route.lift=0;streetText();dialogue(flight,0,1)}
 }else if(state==='evac'){
  route.escape=age;route.lift=smooth((age-departure)/3.65);route.guideTime+=dt
  for(const start of [doorOpen,doorClose])if(age>=start&&age-dt<start)cue('slide')
  for(const at of stepSounds)if(age>=at&&age-dt<at)cue('step')
  if(age-dt<=0||Math.floor(age*7)!==Math.floor((age-dt)*7))cue('rotor',age)
  dialogue(flight,age,dt)
  for(const at of [closeShot,doorClose+.5,cabin+.21,cabin+3.65,cabin+6.26])if(age>=at&&age-dt<at)cue('pant',at<cabin+.8?1:.54)
  if(age>=cabin+10.59&&age-dt<cabin+10.59)cue('radio')
  if(age>=lastCall+lastHold&&!$('fast').hidden)show('fast',false)
  if(age>=finishAt)finishFlight()
 }
}
function waveTick(dt,realDt){
 if(state==='lost')return
 const w=route.wave
 if(advanceWave(w,dt)){
  cue('cover');update()
  if(state==='quiz')questionText()
 }
 const aim=state==='cast'?atan(player.x-target.x,player.z-target.z):-PI/2
 yaw+=atan(sin(aim-yaw),cos(aim-yaw))*Math.min(1,dt*6)
 pitch+=((state==='quiz'?-.185:-.086)-pitch)*Math.min(1,dt*7)
 if(state==='rush'&&age>=1.8)ask()
 else advanceQuestion(dt,realDt)
}
function avenueTick(dt,realDt){
 const p=route
 p.age+=dt
 audioState(false,p.escape!=null?smooth((p.escape-doorClose-.23)/.8):1-smooth((p.s-20.5)/4.45))
 if(p.wave){waveTick(dt,realDt);return}
 if(p.master){masterTick(dt,realDt);return}
 if(state==='crossfade'){
  if(age>=.9&&!p.fourth){
   p.fourth=true;p.s=escapeEnd;p.guide=p.s+3.08;p.x=0;p.pace=0
   yaw=-PI/2;pitch=.151;lookY=0;streetText()
  }
  if(age>=3.35){stateTo('avenue');streetText()}
  return
 }
 if(state==='avenue'){
  advanceGuide(p,dt)
  const turn=+keys.has('arrowleft')-keys.has('arrowright')
  let dy=+(keys.has('w')||keys.has('arrowup'))-+(keys.has('s')||keys.has('arrowdown'))-moveY
  let dx=+keys.has('d')-keys.has('a')+moveX
  const wasAuto=auto
  if(auto&&(drag||turn||dx||dy))auto=false
  yaw+=turn*dt*1.95
  const slope=(elevation(p.s+3.4)-elevation(p.s))/3.4
  if(!drag&&(!lookY||auto))pitch+=((p.fourth?.151-.065*smooth((p.s-escapeEnd)/9):-.149+slope*.857+.14*smooth((p.s-22)/2.7))-pitch)*Math.min(1,dt*6.8)
  if(auto){
   // On leaving A2, glance across the crossing, then toward the storefronts.
   const glance=heading(p.s)+.71*smooth((p.s-23)/4)*(1-smooth((p.s-27)/4))-.27*smooth((p.s-37)/4)*(1-smooth((p.s-42)/4))
   yaw-=atan(sin(yaw-glance),cos(yaw-glance))*Math.min(1,dt*6)
   const relative=yaw-heading(p.s)
   dy=cos(relative)+p.x*sin(relative);dx=sin(relative)-p.x*cos(relative)
  }
  // A full push on the mobile stick has the same effect as Shift.
  const sprint=auto||keys.has('shift')||Math.hypot(moveX,moveY)>.78
  const old=p.distance,s=p.s,encounter=strideAlong(p,dy,dx,yaw-heading(s),dt,sprint)
  if(!auto)yaw+=heading(p.s)-heading(s)
  p.pace=lerp(p.pace,clamp((p.distance-old)/Math.max(.00001,dt*3.1)),Math.min(1,dt*10))
  if(Math.floor(gaitClock(s))!==Math.floor(gaitClock(p.s)))cue('step')
  if(p.s>=14.51&&s<14.51)cue('gate')
  if(encounter&&p.guide>=checkpoint){
   p.fight=0;stateTo('cover');caption('standBack',3.24,'hide');cue('groan')
  }else if(p.s>=barricade&&!p.cleared&&p.guide>=barricade+2.3){
   beginWave()
  }else if(p.s>=escapeEnd&&p.cleared&&!p.fourth){
   stateTo('crossfade');caption()
  }else if(p.fourth&&p.s>=roppongiEnd){
   beginWave()
  }
  if(state!=='avenue'||wasAuto!==auto||(s>=bendEnd)!==(p.s>=bendEnd)||signAt(s)!==signAt(p.s))streetText()
 }else if(state==='cover'){
  const t=p.fight+=dt
  const at=q=>t>=q&&t-dt<q
  for(const q of shots)if(at(q))cue('cover')
  if(at(5.64))cue('thud')
  if(at(6.4))caption('breather',3.16,'breather')
  if(at(9.86))caption('surrounded',4.33,'surrounded')
  if(at(14.38))caption('overrun',4.52,'overrun')
  if(at(19.45))caption('carryOn',2.62,'keepup')
  const collapse=smooth((t-4)/2.35),returning=smooth((t-recovery+2.92)/2.67)
  yaw+=atan(sin(.387-.15*collapse+.06*returning-yaw),cos(.387-.15*collapse+.06*returning-yaw))*Math.min(1,dt*5.35)
  pitch+=(-.15-.122*collapse+.114*returning-pitch)*Math.min(1,dt*5.6)
  p.x=lerp(p.x,0,Math.min(1,dt*4.36))
  if(t>=recovery){
   materials.road();p.safe=true;p.guide=checkpoint+.43;p.fight=-1;p.pace=0;lookY=0
   stateTo('avenue');streetText()
  }
 }
}
function castView(bob,lower){
 hands(elapsed,spells[shownSpell].gesture,clock,bob,lower,damage,sin(transition/.48*PI)**2)
 return ritual(clock,spells[spell].effect,target)
}
function avenueDraw(){
 const p=route,walking=p.fight<0?p.pace:0
 const beat=PI*gaitClock(p.s)
 const bump=.026*walking*Math.sin(beat*2)
 const point=avenuePoint(p.s,p.x)
 player.set(point.x,1.565+elevation(p.s)+bump,point.z)
 if(state==='summon'){
  const push=(start,end)=>smooth((age-start)/1.18)*(1-smooth((age-end)/1.02))
  const close=.81*push(3.12,7.53)+.91*push(10.97,16.02)+push(19.55,28.39)+push(32.06,duelAt-1.35)
  const dist=range-close*(3.46+.167*smooth((age-4.43)/10.15))
  const offset=close*(.16-.25*smooth((age-3.4)/7))
  player.set(arena.x+range-dist,1.56+.076*close,arena.z+offset)
  yaw=Math.atan2(-dist,offset);pitch=-.09+.084*close
 }
 if(p.escape!=null)[yaw,pitch]=extraction(p.escape,player)
 const act=onAvenue(p,elapsed,mobs,yaw,state,age,clock)
 const shake=damage*.034+recoil(clock,spell)
 // Frame the tower right of centre, returning to the play axis by the fight.
 const frameLeft=(p.fourth&&!p.wave&&!p.master) ? .151*(1-smooth((p.s-escapeEnd)/12)):0
 cam.rotation.set(pitch+.012*act.kick+shake*sin(elapsed*53),yaw+frameLeft+shake*sin(elapsed*41),.009*walking*sin(beat),'YXZ')
 view.visible=!!(p.wave||p.master)&&!['summon','fallen','evac','avenueEnd','lost'].includes(state)
 if(view.visible)phone(null)
 const flash=view.visible?castView(0,state==='quiz'?.55:state==='bite'?2.8*smooth(age/.35):0):ritual(0,spells[spell].effect,target)
 const lens=dims.f
 if(!p.fourth&&streetClose(p.fight)){
  // Drop to the seated actor's eye level during his account of the attack.
  const push=smooth((p.fight-9.86)/8.6)
  player.set(.32,.088,1.14-.067*push).add(odaMark())
  cam.rotation.set(-.073,.302,0,'YXZ')
  dims.f=1.76*dims.h
 }
 if(p.escape>=cabin&&p.escape<departure)dims.f*=1.64
 paint(elapsed,flash||act.flash*.082,flash?flashColors[spells[spell].effect]:[255,188,104],damage,p.s<top-.12||p.escape>=skyCut,false,null,true)
 dims.f=lens
 layers(elapsed,clock,spells[spell].effect,p.s>top+.08,target,!(p.escape>=closeShot&&p.escape<departure||p.escape>=skyCut))
 if(state==='crossfade'){
  ctx.save();ctx.globalAlpha=Math.min(smooth(age/.83),smooth((3.35-age)/.89))
  ctx.fillStyle='#04060a';ctx.fillRect(0,0,can.width,can.height);ctx.restore()
 }
 present()
}
function advanceQuestion(dt,realDt){
 if(state==='quiz'&&age>0){
   const expired=timer.advance(realDt)
   updateTime()
   if(expired){run.timeout();receiveHit('timeout')}
 }
 if(state==='strike'){
  if(age>=.36&&age-dt<.36){damage=1;cue('hurt')}
  if(age>=1.14)ask(true)
 }
 if(state==='bite'){
  if(age>=.82&&age-dt<.82){cue('bite');damage=1}
  if(age>=2.18)finish(false)
 }
}
function advance(dt,realDt){
 transition=Math.max(0,transition-dt)
 damage=Math.max(0,damage-dt*1.59)
 if(transition<=.24)shownSpell=spell
 elapsed+=dt;age+=dt;
 if(captionKey&&(captionLeft-=dt)<=0)caption()
 if(route){avenueTick(dt,realDt);if(state==='cast')castStep();return}
 if(state==='echo'){
  if(age>=.98&&age-dt<.98)caption('seven',4.95,'ghost')
  if(age>=6.42){caption();finish(true)}
 }
 if(state==='story'){
  if(chapter===-1&&!pendingBattle){
   if(age<3.86&&Math.floor(age*1.86)>Math.floor((age-dt)*1.86))cue('step')
   if(age>=entranceEnd)turnPage(0)
  }
  show('warming',materials.blocking)
  if(materials.blocking)$('artCount').textContent=Math.round(100*materials.loaded/materials.total)+'%'
  if(!materials.blocking&&pendingBattle)battle()
 }
 if(state==='boarding')boardTrain(dt)
 if(state==='blackout')rideEvents(dt)
 if(duel)duelEvents(dt)
 advanceQuestion(dt,realDt)
 if(state==='hunt'||state==='escape')move(dt)
 if(state==='hunt')chase(dt)
 if(!duel&&(state==='attack'||state==='quiz')){
  const r=enemy.p.position
  if(state==='quiz'){yaw=atan(player.x-r.x,player.z-r.z);pitch=-.088}else focus(r.x,r.z,-.088,dt,10)
  if(state==='attack'&&age>=.62)ask()
 }
 if(state==='cast')castStep()
 if(state==='escape'){open+=dt*1.25;materials.area(player.x,true)}
 audioState(false,clamp((player.x-4)/6))
}
function draw(){
 if(route){avenueDraw();return}
 const s=state,go=s==='hunt'||s==='escape',idle=s==='ready',cast=s==='cast',wait=s==='quiz'
 const shake=damage*.034+recoil(clock,spell)
 if(s==='story'){
  const progress=smooth(age/5)
  if(chapter===0){player.set(-.75+progress*.63,1.55,1.4-progress*1.31);yaw=.05-progress*.104;pitch=-.109+progress*.031}
  if(chapter===1){player.set(.35+progress*.74,1.55,-4.75-progress*.62);yaw=atan(player.x-5.33,player.z-doorZ);pitch=.11-progress*.09}
  if(chapter===2){player.set(.1-progress*.1,1.55,.71-progress*.71);yaw=-.045+progress*.045;pitch=-.12+progress*.034}
 }
 const shot=opening(s==='story'&&chapter===-1,age,player)
 if(shot)[yaw,pitch]=shot
 if(idle)yaw=0
 const stable=idle||s==='story'&&!shot&&age>=5||wait||s==='hunt'&&!moving&&!drag||cast
 const tap=go?Math.abs(bob):0
 const pose=duel?encounter(s,age,elapsed,clock,run.done,passage):null
 const ride=pose?incident(arrival+elapsed):s==='blackout'||s==='carReady'?incident(s==='carReady'?0:age):null
 if(ride){
  const x=boarding(finalTime).x,stride=passage.bob
  const approach=smooth((passage.s-womanAt+6.92)/5.13)
  ride.aisle=passage
  ride.stride=stride
  ride.aimX+=stride*.009
  ride.aimY+=Math.abs(stride)*.011
  player.set(x+.1+passage.x+ride.x,1.642+floorAt(x)+ride.y+.025*Math.abs(stride),doorZ-passage.s+ride.z)
  yaw=ride.yaw+lookX;pitch=clamp(ride.pitch+lookY-.198*approach*Math.max(0,cos(yaw)),-1.25,1.02)
  if(pose){
   const f=pose.focus
   player.set(x+.1+pose.x,1.642+floorAt(x)+pose.y,doorZ-pose.s)
   yaw=lerp(yaw,pose.yaw,f)
   pitch=lerp(pitch,pose.pitch,f)
   ride.roll=pose.roll;ride.raise=1-pose.stow;ride.beam=pose.beam
   ride.speed=pose.speed;ride.distance=pose.track
   ride.platform=pose.platform;ride.remaining=pose.remaining;ride.open=pose.open
   ride.seated=pose.seated;ride.exit=pose.exit
   ride.swing-=.13*smooth((pose.exit-16.76)/1.25)*(1-smooth((pose.exit-20.67)/1.02))
   ride.travelLight=pose.speed*(.5+.5*cos(pose.track*.7854))**4
   ride.light=pose.lit;ride.red=pose.red
   ride.aimY+=.017*f+.075*pose.walk-.112*pose.fall
   if(s==='quiz'){
    const urgency=smooth((5-timer.remaining)/5)
    ride.red+=urgency*.18*(1+sin(elapsed*8))
    pose.eyes+=urgency*.36
   }
   ride.stride*=1-f
  }
  ride.lateral=player.x-x-.1
  ride.depth=doorZ-player.z
 }
 if(!shot&&!ride&&s!=='bite'&&s!=='boarding'&&s!=='echo'&&s!=='win')player.y=1.55+floorAt(player.x)+(stable?0:.009*sin(elapsed*1.9))+tap*.048
 if(s==='bite')player.copy(from)
 cam.rotation.set(pitch+shake*sin(elapsed*53),yaw+shake*sin(elapsed*41),ride?ride.roll:-.009*bob*(go?1:0)+damage*.044,'YXZ')
 for(const m of mobs){
  if(!m.p.visible)continue
  const r=m.p.position
  m.p.rotation.y=atan(player.x-r.x,player.z-r.z)
  let attack=m===enemy?(s==='attack'?smooth(age/.61):s==='strike'||s==='bite'?1:wait?.75+.072*sin(elapsed*3):cast?.9-clamp(clock*.72):0):0
  m.pose(elapsed,idle?.19:go?.92:.094,attack,m===enemy&&cast?clamp((clock-1.32)/.82):0,
    m===enemy&&s==='strike'?age:0,m===enemy&&s==='bite'?age:0,(run.errors+run.timeouts)%2)
 }
 const exterior=player.x<6.3||player.x<doorX+landing+1&&sin(yaw)>-.83
 if(s==='bite'&&!duel){
  const approach=smooth(age/.79),snap=smooth((age-.73)/.22)
  const mouth=enemy.mouth(),distance=.35-.195*snap
  const eye=mouth.clone().add(new Vector3(sin(yaw)*distance,.043-.089*snap,cos(yaw)*distance))
  player.lerp(eye,approach)
  cam.rotation.set(lerp(pitch,-.043,approach)+.096*snap,yaw,-.153*approach+.098*snap,'YXZ')
 }
 evacuate(age,s==='story'&&chapter===0)
 environment(elapsed,open,player.x,exterior,trainTime,ride)
 witness(ride,pose,pose?.actorTime??elapsed)
 phone(ride)
 const flash=castView(go||s==='boarding'?bob:0,(pose?pose.lift+(wait?.48:0):ride?3.12:s==='bite'?2.8*smooth(age/.35):s==='boarding'?.42+2.43*smooth((age-3.69)/1.55):s==='story'?(chapter===2?.97*(1-smooth(age/1.15)):2.8):s==='echo'||s==='win'||s==='lost'?3.12:s==='escape'?.42:wait?.55:0))
 const lens=dims.f
 if(platformClose(pose?.exit)){
  cam.rotation.x=.002
  dims.f=1.54*dims.h
 }
 paint(elapsed,flash,flashColors[spells[spell].effect],damage,!exterior,stable&&!shake,ride)
 dims.f=lens
 layers(elapsed,clock,spells[spell].effect,player.x<5.32,target)
 if(s==='escape'){
  let d=player.x<4.5?{x:5.31,z:doorZ}:waypoint(),{x,y,k}=project(d.x,1.27+floorAt(d.x)+.08*sin(elapsed*3),d.z)
  if(k>0&&k<dims.h*1.7&&Math.abs(x-dims.w/2)<dims.w*.48){
    ctx.save();ctx.translate(x,y);ctx.scale(dims.h/800,dims.h/800);ctx.rotate(PI*.25)
    ctx.strokeStyle='#d5fff0';ctx.lineWidth=2.5;ctx.shadowBlur=13;ctx.shadowColor='#27ffa9';ctx.strokeRect(-11,-11,22,22);ctx.fillStyle='#75ffb3';ctx.fillRect(-5,-5,10,10);ctx.restore()
  }
 }
 if(ride&&s==='blackout'&&age<.45){
  ctx.fillStyle='rgba(0,0,0,'+(1-smooth(age/.45))+')';ctx.fillRect(0,0,dims.w,dims.h)
 }
 if(pose?.fade){
  ctx.fillStyle='rgba(0,0,0,'+pose.fade+')';ctx.fillRect(0,0,dims.w,dims.h)
 }
 if(s==='echo'){ctx.fillStyle='rgba(0,0,0,'+smooth(age/.94)+')';ctx.fillRect(0,0,dims.w,dims.h)}
 if(s==='bite'){
  ctx.fillStyle='rgba(0,0,0,'+smooth((age-.87)/.94)+')'
  ctx.fillRect(0,0,dims.w,dims.h)
 }
 present()
}
function release(){
 hover=touchDoor=pad=drag=null;moveX=moveY=0;keys.clear();knob.style.transform=''
}
function resizeScene(){
 if(orient.matches){release();audioState(true,0);if(ui.open)ui.close();return}
 if(paused&&!ui.open)ui.showModal()
 if(!paused&&!languageMenu.open){recoverAudio();audioState(false,clamp((player.x-4)/6))}
 resize();displaySize();renderNeeded=true;last=performance.now()
}
window.addEventListener('resize',resizeScene)
orient.addEventListener('change',resizeScene)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();audioState(true,0);if(!languageMenu.open&&['summon','fallen','evac','avenue','cover','ambush','relief','blackout','story','hunt','quiz','cast','attack','escape','boarding','echo','bite','strike'].includes(state))pause()}
 else if(!paused&&!orient.matches&&!languageMenu.open)audioState(false,clamp((player.x-4)/6))
 last=performance.now()
})
document.addEventListener('keydown',e=>{
 if(e.target===total){if(e.key==='Enter'){e.preventDefault();total.blur();start()}return}
 if(orient.matches||paused||languageMenu.open||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.key.toLowerCase()
 if(k==='escape'||k==='p'){pause();return}
 if(state==='evac'&&(k==='enter'||k===' ')&&!e.target.matches('button:focus-visible')){
  e.preventDefault();if(!e.repeat)advanceFlight(false);return
 }
 const slot=slots.find(s=>s.key===k)
 if(duel&&state==='quiz'){
  if(/^Numpad[0-9]$/.test(e.code))k=e.code.slice(-1)
  if(e.code==='NumpadEnter')k='enter'
  if(/^[0-9]$/.test(k)||['enter','backspace','delete'].includes(k)){
   e.preventDefault();if(!e.repeat)inputDigit(k);return
  }
  if(slot){e.preventDefault();select(slot.index);return}
  return
 }
 if(k==='e'&&(state==='escape'||state==='avenue'||state==='meet')){
  e.preventDefault()
  if(e.repeat)return
  if(state==='meet')toStreet(false,route?.fourth)
  if(!auto)keys.clear()
  $('guide').click()
  return
 }
 if(k==='shift'){keys.add(k);return}
 if(state==='blackout'&&['e','enter',' '].includes(k)&&canOpen(passage)){
  e.preventDefault();if(!e.repeat)slide();return
 }
 if((state==='meet'||state==='avenueEnd')&&(k==='enter'||k===' ')){e.preventDefault();if(!e.repeat)$(state==='avenueEnd'&&e.target!==$('goOut')?'toUeno':'goOut').click();return}
 if(state==='carReady'&&(k==='enter'||k===' ')){e.preventDefault();beginRide();return}
 if(state==='echo'&&(k==='enter'||k===' ')){e.preventDefault();caption();finish(true);return}
 if(state==='story'){
  if(!e.repeat&&(k==='enter'||k===' ')&&e.target.tagName!=='BUTTON'){e.preventDefault();turnPage(chapter+1)}
  return
 }
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  e.preventDefault();if(state==='ready'){start();return}if(!e.repeat||!auto)keys.add(k)
 }
 if(!duel&&slot)select(slot.index)
 if(state==='quiz'&&'zxcv'.includes(k)&&!e.repeat)$('answers').children['zxcv'.indexOf(k)]?.click()
 if((k==='enter'||k===' ')&&state==='ready'&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',release)
// Mouse motion is relative to the last sample on the playfield. Never
// incorporate the cursor's journey through the UI or an earlier scene.
function freeLook(){
 return !paused&&!document.hidden&&!languageMenu.open&&!orient.matches&&
  (['hunt','escape','avenue'].includes(state)||state==='blackout'&&age>=control)
}
can.onpointerenter=e=>{if(e.pointerType==='mouse'&&freeLook())hover=e}
can.onpointerleave=()=>{hover=null}
can.onpointerdown=e=>{
 if(!freeLook()||drag)return
 if(state==='blackout'&&canOpen(passage)&&Math.abs(e.clientX-innerWidth*.5)<innerHeight*.39&&Math.abs(e.clientY-innerHeight*.5)<innerHeight*.4&&cos(yaw)>.78)touchDoor=e
 if(e.pointerType==='mouse'){hover=e;return}
 drag=e;can.setPointerCapture(e.pointerId)
}
can.onpointermove=e=>{
 const mouse=e.pointerType==='mouse'
 if(!freeLook()){hover=null;return}
 if(drag?drag.pointerId!==e.pointerId:!mouse)return
 const last=mouse?hover:drag
 if(mouse)hover=e
 else drag=e
 const dx=last?e.clientX-last.clientX:e.movementX,dy=last?e.clientY-last.clientY:e.movementY
 if(!last||!dx&&!dy)return
 if(state==='blackout'){
  if(touchDoor&&Math.hypot(e.clientX-touchDoor.clientX,e.clientY-touchDoor.clientY)>9)touchDoor=null
  lookX-=dx*2.85/innerWidth
  lookY=clamp(lookY-dy*1.91/innerHeight,-.94,.83)
  return
 }
 // Ignore incidental hover during automatic walking to avoid fighting
 // the guided camera. Dragging or directional keys still cancel guidance.
 if(auto&&mouse)return
 if(route&&dy)lookY=1
 yaw-=dx*2.6/innerWidth
 pitch=clamp(pitch-dy*1.64/innerHeight,-.92,.92)
}
can.onpointerup=e=>{
 if(touchDoor?.pointerId===e.pointerId&&freeLook())slide()
 touchDoor=null
}
can.onpointercancel=()=>{hover=touchDoor=null}
can.onlostpointercapture=()=>{touchDoor=null;drag=null}
function setPad(e){
 const r=stick.getBoundingClientRect()
 moveX=(e.clientX-r.left-r.width/2)/(r.width*.34);moveY=(e.clientY-r.top-r.height/2)/(r.height*.34)
 const k=Math.max(1,Math.hypot(moveX,moveY));moveX/=k;moveY/=k
 knob.style.transform='translate('+moveX*65+'%,'+moveY*65+'%)'
}
stick.onpointerdown=e=>{pad=e.pointerId;stick.setPointerCapture(pad);setPad(e)}
stick.onpointermove=e=>{if(e.pointerId===pad)setPad(e)}
stick.onlostpointercapture=()=>{pad=null;moveX=moveY=0;knob.style.transform=''}
let last=performance.now(),cost=0,frames=0,raiseAfter=0
// A transient draw error must not cancel the next animation frame while
// Web Audio continues. Bound retries and offer a route-local restart.
const loading=$('loading')
let failures=0
function frame(now){
 try{
  tick(now)
  failures=0
 }catch(error){
  console.error('Frame interrupted',state,route?.s,error)
  renderNeeded=true
  if(++failures>=3){
   audioState(true,0)
   const retry=loading.querySelector('#retry')
   for(const child of loading.children)child.hidden=child!==retry
   retry.onclick=()=>{
    const url=new URL(location.href)
    if(route)url.searchParams.set('chapter',route.fourth?'4':'3')
    else if(duel)url.searchParams.set('chapter','2')
    location.replace(url.href)
   }
   document.body.append(loading)
   return
  }
 }
 requestAnimationFrame(frame)
}
function tick(now){
 const realDt=Math.max(0,(now-last)/1000),dt=Math.min(realDt,.115);last=now
 if(!orient.matches&&!document.hidden&&!languageMenu.open&&(!paused||renderNeeded)){
  if(!paused)advance(dt,realDt)
  const before=performance.now()
  if(!['win','lost'].includes(state)||renderNeeded||damage>0){draw();renderNeeded=false}
  const ms=performance.now()-before
  if((ms>1||route)&&quality==='auto'&&!paused){
   // Include GPU back-pressure in automatic mode. A single shader
   // compile or returning from the background must not force a resize.
   const travel=!!route||state==='escape'||state==='boarding'
   cost+=route?Math.min(72,Math.max(ms,realDt*1000)):ms;frames++
   if(frames>=(travel?12:24)&&!['win','lost'].includes(state)){
     const limit=route?27:state==='ready'?66:40,avg=cost/frames
     const min=accelerated()?(route?.62:travel?.72:.84):(travel?.4:.72)
     if(avg>limit+7&&dims.scale>min){
      resize(Math.max(min,dims.scale*Math.sqrt(limit/avg)))
      raiseAfter=now+1800
     }else if(dims.scale<.99&&!drag&&(route?avg<19&&ms<13&&now>raiseAfter:avg<limit*.48&&!travel&&!moving)){
      resize(Math.min(1,dims.scale*1.13))
      raiseAfter=now+700
     }
     frames=cost=0
   }
  }
 }
}
if(direct){run=new Run(total.value);boardDirect()}else reset()
const shortcut=new URLSearchParams(location.search).get('chapter')
if(shortcut==='3'||shortcut==='4')toStreet(true,shortcut==='4')
resizeScene()
if(!orient.matches)draw()
$('loading').remove();last=performance.now();requestAnimationFrame(frame)
