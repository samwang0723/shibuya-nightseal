import {evacuate} from './crowd.js?v=8'
import {t,localize} from './locale.js?v=8'
import {cam,can,paint,present,resize,dims,accelerated,materials,quality,setQuality,clamp,PI,smooth,lerp,project,Vector3,ctx} from './engine.js?v=8'
import {doorZ,doorX,floorAt,landing,bottom,finishX,boarding,finalTime,routeStage,destination,corridorWidth} from './path.js?v=8'
import {environment} from './city.js?v=8'
import {incident,brake,halt,trip,reserve,reach,switchOn,control} from './incident.js?v=8'
import {phone} from './phone.js?v=8'
import {hands,zombie} from './actors.js?v=8'
import {ritual,layers,flashColors} from './ritual.js?v=8'
import {unlock,cue,audioState,levels,setMix,say,prepareSpeech} from './sound.js?v=8'
import {clampTotal,Run,QuestionTimer,secondsPerTry} from './rules.js?v=8'
const $=id=>document.getElementById(id),show=(id,b)=>$(id).hidden=!b
const spellButtons=[...document.querySelectorAll('.spell')]
const mobs=[zombie(0),zombie(1),zombie(2)],player=cam.position,target=new Vector3()
const orient=matchMedia('(orientation:portrait)'),keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
const ui=$('settings'),total=$('total')
const languageMenu=$('languages')
let direct=new URLSearchParams(location.search).get('chapter')==='2',lookX=0,lookY=0,returnYaw=0,returnPitch=0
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
let drag=null,pad=null,moveX=0,moveY=0,open=0,prevStage=-1,renderNeeded=true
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
 state=document.body.dataset.mode=s;age=0
 show('leaveTrain',s==='blackout');show('enterTrain',s==='carReady')
 $('world').setAttribute('aria-label',t(s==='carReady'||s==='blackout'?'blackout':'world'))
 show('story',s==='story');show('brief',s==='ready');show('quiz',s==='quiz');show('route',s==='escape')
 show('result',s==='win'||s==='lost');show('castName',s==='cast'||s==='strike')
 release();renderNeeded=true
}
function refreshCount(){
 const n=clampTotal(total.value);$('unit').textContent=t(n===1?'single':'unit');$('max').textContent=n;$('less').disabled=n<=1;$('more').disabled=n>=81
}
function counter(v){total.value=clampTotal(v);refreshCount();save()}
function update(){
 $('hp').textContent=run.hp;$('bar').style.width=run.hp+'%';$('kills').textContent=run.done
}
function reset(){
 caption()
 cue('railsOff')
 if(direct){direct=false;history.replaceState(null,'',location.pathname+'?v=8')}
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
  if(materials.ready)battle()
  else{pendingBattle=true;$('story').classList.add('waiting')}
  return
 }
 chapter=n;age=0;say(['bell','run','shop','master'][n+1])
 mobs.forEach(({p},i)=>p.visible=n===2&&i<run.problems.length)
 storyText()
 if(n===0){cue('trail')}
 if(n===1){cue('radio')}
 if(n===2){cue('seal',spell)}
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
 if(captionKey)$('speech').textContent=t(captionKey)
 refreshCount()
 if(state==='blackout'||state==='carReady')$('world').setAttribute('aria-label',t('blackout'))
 $('location').textContent=t(state==='win'?'aboard':'street')
 if(state==='story')storyText()
 if(state==='quiz'){
   questionText()
   updateTime(true);$('feedback').textContent=hitText?t(hitText):''
 }
 if(state==='strike')$('castName').textContent=t(hitText)
 if(state==='cast')$('castName').textContent=t('spell'+spell)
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
 localize(b.dataset.lang);refreshText();hideLanguages()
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
$('audio').onclick=()=>{unlock();levels.mute=!levels.mute;soundIcon();setMix();save();cue('tap')}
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
$('start').onclick=start;$('again').onclick=reset
function select(n){
 if(!['ready','hunt','attack','quiz'].includes(state)||paused)return
 unlock();if(n!==spell){transition=.48;cue('tap')}
 spell=n;spellButtons.forEach((o,i)=>{o.classList.toggle('on',n===i);o.setAttribute('aria-pressed',String(i===n))})
 renderNeeded=true
}
spellButtons.forEach((o,i)=>o.onclick=()=>select(i))
function questionText(){
 $('qnum').textContent=t('question',{i:run.done+1,n:run.problems.length})
}
function updateTime(force=false){
 const n=Math.ceil(timer.remaining)
 if(force||lastSecond!==n){
  $('seconds').textContent=t('seconds',{s:n})
  $('quiz').classList.toggle('urgent',n<=3)
  if(!force&&n<=3&&n>0)cue('tick')
  lastSecond=n
 }
 $('timebar').firstElementChild.style.transform='scaleX('+(timer.remaining/secondsPerTry)+')'
}
function receiveHit(reason){
 hitText=reason;update();damage=0
 capture()
 stateTo(run.hp?'strike':'bite')
 $('castName').textContent=t(reason)
 cue('attack')
}
function ask(retry=false){
 stateTo('quiz')
 if(!retry)hitText=''
 timer=new QuestionTimer()
 updateTime(true)
 let q=run.active
 questionText()
 $('problem').textContent=q.a+' × '+q.b+' = ?'
 $('feedback').textContent=hitText?t(hitText):'';$('answers').replaceChildren()
 for(let v of q.choices){
  const b=document.createElement('button');b.textContent=v
  if(q.wrong.has(v)){b.disabled=true;b.className='miss'}
  b.onclick=()=>{
    if(state!=='quiz'||paused||orient.matches||damage>.25||q!==run.active)return
    unlock()
    const good=run.submit(v)
    if(good===undefined)return
    if(!good){receiveHit('wrong');return}
    update()
    if(run.unlocked)materials.clear()
    shownSpell=spell;target.copy(enemy.p.position);stateTo('cast');$('castName').textContent=t('spell'+spell);clock=.001;transition=0;cue('seal',spell)
  }
  $('answers').append(b)
 }
}
// The same carriage stays at the final boarding transform. The station
// gives way to a scrolling bore. A direct link waits for an audio gesture.
function enterTrain(){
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
 unlock();prepareSpeech(['stop','light']);caption()
 returnYaw=yaw;returnPitch=pitch;lookX=lookY=0
 enterTrain();stateTo('blackout');last=performance.now()
}
$('teaser').onclick=$('enterTrain').onclick=beginRide
$('leaveTrain').onclick=()=>{
 if(state!=='blackout'||paused)return
 caption();cue('railsOff')
 if(direct){lookX=lookY=0;boardDirect();return}
 enterTrain();yaw=returnYaw;pitch=returnPitch;stateTo('win');resultText(true)
}
function rideEvents(dt){
 if(!materials.ready){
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
 if(at(13.26))caption('sweep',3.56)
 const before=incident(age-dt).distance,distance=incident(age).distance
 if(Math.floor(distance/7.8)>Math.floor(before/7.8))cue('track')
 if(age>=control){
  lookX=clamp(lookX+(+keys.has('arrowleft')-keys.has('arrowright'))*dt*1.7,-1.54,1.54)
  lookY=clamp(lookY+(+keys.has('arrowup')-keys.has('arrowdown'))*dt*1.32,-.94,.83)
 }
}
function finish(win){
 stateTo(win?'win':'lost');auto=false
 resultText(win)
 if(win){$('location').textContent=t('aboard');cue('win')}
}
$('speech').onclick=()=>{if(state==='echo'&&!paused&&!orient.matches){caption();finish(true)}}
function resultText(win){
 $('endPlace').textContent=win?t('aboard'):t('street')
 $('outcome').textContent=t(win?'win':'lost')
 $('report').textContent=t('report',{d:run.done,n:run.problems.length,e:run.errors,a:run.timeouts})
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
$('guide').onclick=()=>{auto=!auto;routeInfo();cue('tap')}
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
 const speed=(state==='escape'?(auto&&player.x>4?2.61:3.12):2.18)*dt/Math.max(1,Math.hypot(fx,fy))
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
  let a=Math.floor(step/PI);step+=l*3.3;if(Math.floor(step/PI)!==a)cue('step')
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
function advance(dt,realDt){
 elapsed+=dt;age+=dt;
 if(captionKey&&(captionLeft-=dt)<=0)caption()
 if(state==='echo'){
  if(age>=.98&&age-dt<.98)caption('seven',4.95,'ghost')
  if(age>=6.42){caption();finish(true)}
 }
 transition=Math.max(0,transition-dt)
 damage=Math.max(0,damage-dt*1.59)
 if(transition<=.24)shownSpell=spell
 if(state==='story'){
  show('warming',!materials.ready)
  if(!materials.ready)$('artCount').textContent=Math.round(100*materials.loaded/6)+'%'
  if(materials.ready&&pendingBattle)battle()
 }
 if(state==='boarding')boardTrain(dt)
 if(state==='blackout')rideEvents(dt)
 if(state==='quiz'){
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
 if(state==='hunt'||state==='escape')move(dt)
 if(state==='hunt')chase(dt)
 if(state==='attack'||state==='quiz'){
  const r=enemy.p.position
  if(state==='quiz'){yaw=atan(player.x-r.x,player.z-r.z);pitch=-.088}else focus(r.x,r.z,-.088,dt,10)
  if(state==='attack'&&age>=.62)ask()
 }
 if(state==='cast'){
   clock=age*.85
   if(clock>=.91&&clock-dt*.85<.91)cue('launch',spell)
   if(clock>=1.31&&clock-dt*.85<1.31)cue('hit',spell)
   if(clock>=2.36)nextMob()
 }
 if(state==='escape'){open+=dt*1.25;materials.area(player.x,true)}
 audioState(false,clamp((player.x-4)/6))
}
function draw(){
 const s=state,go=s==='hunt'||s==='escape',idle=s==='ready',cast=s==='cast',wait=s==='quiz'
 const shake=damage*.034+(cast&&clock>1.31?.013*clamp(1-(clock-1.31)*2.83):0)
 if(s==='story'){
  const progress=smooth(age/5)
  if(chapter===-1){player.set(0,1.55,1.4);yaw=.05;pitch=-.109}
  if(chapter===0){player.set(-.75+progress*.63,1.55,1.4-progress*1.31);yaw=.05-progress*.104;pitch=-.109+progress*.031}
  if(chapter===1){player.set(.35+progress*.74,1.55,-4.75-progress*.62);yaw=atan(player.x-5.33,player.z-doorZ);pitch=.11-progress*.09}
  if(chapter===2){player.set(.1-progress*.1,1.55,.71-progress*.71);yaw=-.045+progress*.045;pitch=-.12+progress*.034}
 }
 if(idle)yaw=0
 const stable=idle||s==='story'&&age>=5||wait||s==='hunt'&&!moving&&!drag||cast
 const tap=go?Math.abs(bob):0
 const ride=s==='blackout'||s==='carReady'?incident(s==='carReady'?0:age):null
 if(ride){
  const x=boarding(finalTime).x
  player.set(x+ride.x,1.642+floorAt(x)+ride.y,doorZ-.42+ride.z)
  yaw=ride.yaw+lookX;pitch=ride.pitch+lookY
 }
 if(!ride&&s!=='bite'&&s!=='boarding'&&s!=='echo'&&s!=='win')player.y=1.55+floorAt(player.x)+(stable?0:.009*sin(elapsed*1.9))+tap*.048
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
 if(s==='bite'){
  const approach=smooth(age/.79),snap=smooth((age-.73)/.22)
  const mouth=enemy.mouth(),distance=.35-.195*snap
  const eye=mouth.clone().add(new Vector3(sin(yaw)*distance,.043-.089*snap,cos(yaw)*distance))
  player.lerp(eye,approach)
  cam.rotation.set(lerp(pitch,-.043,approach)+.096*snap,yaw,-.153*approach+.098*snap,'YXZ')
 }
 evacuate(age,s==='story'&&chapter===0)
 environment(elapsed,open,player.x,exterior,trainTime,ride)
 phone(ride)
 hands(elapsed,shownSpell,clock,go||s==='boarding'?bob:0,(ride?3.12:s==='bite'?2.8*smooth(age/.35):s==='boarding'?.42+2.43*smooth((age-3.69)/1.55):s==='story'?(chapter===2?.97*(1-smooth(age/1.15)):2.8):s==='echo'||s==='win'||s==='lost'?3.12:s==='escape'?.42:wait?.55:0),damage,sin(transition/.48*PI)**2)
 const flash=ritual(clock,spell,target)
 paint(elapsed,flash,flashColors[spell],damage,!exterior,stable&&!shake,ride)
 layers(elapsed,clock,spell,player.x<5.32,target)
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
 if(s==='echo'){ctx.fillStyle='rgba(0,0,0,'+smooth(age/.94)+')';ctx.fillRect(0,0,dims.w,dims.h)}
 if(s==='bite'){
  ctx.fillStyle='rgba(0,0,0,'+smooth((age-.87)/.94)+')'
  ctx.fillRect(0,0,dims.w,dims.h)
 }
 present()
}
function release(){
 pad=drag=null;moveX=moveY=0;keys.clear();knob.style.transform=''
}
function resizeScene(){
 if(orient.matches){release();audioState(true,0);if(ui.open)ui.close();return}
 if(paused&&!ui.open)ui.showModal()
 resize();displaySize();renderNeeded=true;last=performance.now()
}
window.addEventListener('resize',resizeScene)
orient.addEventListener('change',resizeScene)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();audioState(true,0);if(!languageMenu.open&&['blackout','story','hunt','quiz','cast','attack','escape','boarding','echo','bite','strike'].includes(state))pause()}
 last=performance.now()
})
document.addEventListener('keydown',e=>{
 if(e.target===total){if(e.key==='Enter'){e.preventDefault();total.blur();start()}return}
 if(orient.matches||paused||languageMenu.open||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.key.toLowerCase()
 if(k==='escape'||k==='p'){pause();return}
 if(state==='carReady'&&(k==='enter'||k===' ')){e.preventDefault();beginRide();return}
 if(state==='echo'&&(k==='enter'||k===' ')){e.preventDefault();caption();finish(true);return}
 if(state==='story'){
  if(!e.repeat&&(k==='enter'||k===' ')&&e.target.tagName!=='BUTTON'){e.preventDefault();turnPage(chapter+1)}
  return
 }
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  e.preventDefault();if(state==='ready'){start();return}keys.add(k)
 }
 if('123'.includes(k)&&k.length===1)select(Number(k)-1)
 if(state==='quiz'&&'zxcv'.includes(k)&&!e.repeat)$('answers').children['zxcv'.indexOf(k)]?.click()
 if((k==='enter'||k===' ')&&state==='ready'&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',release)
can.onpointerdown=e=>{
 if(!['hunt','escape'].includes(state)&&!(state==='blackout'&&age>=control)||drag||paused)return
 drag=e;can.setPointerCapture(e.pointerId)
}
can.onpointermove=e=>{
 if(!drag||drag.pointerId!==e.pointerId)return
 if(state==='blackout'){
  lookX=clamp(lookX-(e.clientX-drag.clientX)*2.85/innerWidth,-1.54,1.54)
  lookY=clamp(lookY-(e.clientY-drag.clientY)*1.91/innerHeight,-.94,.83);drag=e
  return
 }
 yaw-=(e.clientX-drag.clientX)*2.6/innerWidth
 pitch=clamp(pitch-(e.clientY-drag.clientY)*1.64/innerHeight,-.92,.92);drag=e
}
can.onlostpointercapture=()=>drag=null
function setPad(e){
 const r=stick.getBoundingClientRect()
 moveX=(e.clientX-r.left-r.width/2)/(r.width*.34);moveY=(e.clientY-r.top-r.height/2)/(r.height*.34)
 const k=Math.max(1,Math.hypot(moveX,moveY));moveX/=k;moveY/=k
 knob.style.transform='translate('+moveX*65+'%,'+moveY*65+'%)'
}
stick.onpointerdown=e=>{pad=e.pointerId;stick.setPointerCapture(pad);setPad(e)}
stick.onpointermove=e=>{if(e.pointerId===pad)setPad(e)}
stick.onlostpointercapture=()=>{pad=null;moveX=moveY=0;knob.style.transform=''}
let last=performance.now(),cost=0,frames=0
function frame(now){
 const realDt=Math.max(0,(now-last)/1000),dt=Math.min(realDt,.115);last=now
 if(!orient.matches&&!document.hidden&&!languageMenu.open&&(!paused||renderNeeded)){
  if(!paused)advance(dt,realDt)
  const before=performance.now()
  if(!['win','lost'].includes(state)||renderNeeded||damage>0){draw();renderNeeded=false}
  const ms=performance.now()-before
  if(ms>1&&quality==='auto'&&!paused){
   cost+=ms;frames++
   if(frames>=(state==='escape'||state==='boarding'?12:24)&&!['win','lost'].includes(state)){
     const travel=state==='escape'||state==='boarding'
     const limit=state==='ready'?66:40,avg=cost/frames
     const min=accelerated()?(travel?.72:.84):(travel?.4:.72)
     if(avg>limit+7&&dims.scale>min)resize(Math.max(min,dims.scale*Math.sqrt(limit/avg)))
     else if(avg<limit*.48&&dims.scale<.99&&!travel&&!moving&&!drag)resize(Math.min(1,dims.scale*1.13))
     frames=cost=0
   }
  }
 }
 requestAnimationFrame(frame)
}
if(direct){run=new Run(total.value);boardDirect()}else reset()
resizeScene()
if(!orient.matches)draw()
$('loading').remove();last=performance.now();requestAnimationFrame(frame)
