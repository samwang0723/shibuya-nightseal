import {cam,can,paint,resize,dims,clamp,PI,smooth,lerp,project,Vector3,ctx} from './engine.js'
import {doorZ,floorAt,environment} from './city.js'
import {hands,zombie} from './actors.js'
import {ritual,layers,flashColors} from './ritual.js'
import {unlock,cue,audioState,levels,setMix} from './sound.js'
import {clampTotal,Run} from './rules.js'
const $=id=>document.getElementById(id),show=(id,b)=>$(id).hidden=!b
const names=['鎮魂符','天雷','業火'],spellButtons=[...document.querySelectorAll('.spell')]
const mobs=[zombie(0),zombie(1),zombie(2)],player=cam.position,target=new Vector3()
const orient=matchMedia('(orientation:portrait)'),keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
const ui=$('settings'),total=$('total')
let state='ready',run,spell=0,elapsed=0,age=0,clock=0,enemy=null,yaw=0,pitch=-.086
let bob=0,step=0,damage=0,moving=false,auto=false,paused=false,transition=0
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
function stateTo(s){
 state=document.body.dataset.mode=s;age=0
 show('brief',s==='ready');show('quiz',s==='quiz');show('route',s==='escape')
 show('result',s==='win'||s==='lost');show('castName',s==='cast')
 release();renderNeeded=true
}
function refreshCount(){
 const n=clampTotal(total.value);$('max').textContent=n;$('less').disabled=n<=1;$('more').disabled=n>=81
}
function counter(v){total.value=clampTotal(v);refreshCount();save()}
function update(){
 $('hp').textContent=run.hp;$('bar').style.width=run.hp+'%';$('kills').textContent=run.done
}
function reset(){
 auto=false;enemy=null;damage=clock=transition=open=0;prevStage=-1
 yaw=0;pitch=-.086;player.set(0,1.55,0);step=bob=0
 run=new Run(total.value);update();refreshCount();stateTo('ready')
 $('location').textContent='澀谷・中心街'
 mobs.forEach(({p},i)=>{
  p.visible=true;p.position.set([-.14,-1.95,1.7][i],0,[-4.35,-7.4,-6.89][i]);p.rotation.y=0
 })
}
function start(){
 if(state!=='ready'||paused||orient.matches)return
 unlock();counter(total.value);run=new Run(total.value);stateTo('hunt');cue('begin');cue('groan')
 mobs.forEach(({p},i)=>p.visible=i<run.problems.length);update()
}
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
function pause(){
 if(paused||orient.matches)return
 paused=true;release();audioState(true,clamp((player.x-4)/6))
 $('pauseTitle').textContent=state==='ready'?'試煉設定':'暫停'
 $('resume').textContent=state==='ready'?'返回':'繼續'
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
 unlock();if(n!==spell){transition=.34;cue('tap')}
 spell=n;spellButtons.forEach((o,i)=>{o.classList.toggle('on',n===i);o.setAttribute('aria-pressed',String(i===n))})
 renderNeeded=true
}
spellButtons.forEach((o,i)=>o.onclick=()=>select(i))
function ask(){
 stateTo('quiz')
 let q=run.active
 $('qnum').textContent='第 '+(run.done+1)+' 題 ／ 共 '+run.problems.length+' 題'
 $('problem').textContent=q.a+' × '+q.b+' = ?'
 $('feedback').textContent='';$('answers').replaceChildren()
 for(let v of q.choices){
  const b=document.createElement('button');b.textContent=v
  b.onclick=()=>{
    if(state!=='quiz'||paused||orient.matches||damage>.25||q!==run.active)return
    unlock()
    const good=run.submit(v)
    if(good===undefined)return
    update()
    if(!good){
     damage=1;cue('hurt');b.disabled=true;b.className='miss'
     $('feedback').textContent=run.hp?'生命 −25　再試一次':'生命歸零'
     if(run.hp===0)finish(false)
     return
    }
    target.copy(enemy.p.position);stateTo('cast');$('castName').textContent=names[spell];clock=.001;transition=0;cue('seal',spell)
  }
  $('answers').append(b)
 }
}
function finish(win){
 stateTo(win?'win':'lost');auto=false
 $('endPlace').textContent=win?'地下鐵避難所':'澀谷・中心街'
 $('outcome').textContent=win?'安全抵達':'結界破碎'
 $('report').textContent='答對 '+run.done+' / '+run.problems.length+' 題　答錯 '+run.errors+' 次'
 if(win)cue('win')
}
function nextMob(){
 clock=0;enemy.p.visible=false
 const remaining=run.problems.length-run.done
 if(run.unlocked){
  stateTo('escape');cue('door');enemy=null;routeInfo();return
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
function stage(){return player.x>=10.45?2:player.x>=5?1:0}
function routeInfo(){
 const s=stage()
 if(prevStage!==s){
  $('objective').textContent=['結界已解開　進入綠色商店','穿過店內走道','沿樓梯下到避難所'][s]
  $('location').textContent=['澀谷・中心街','綠川商店','地下鐵入口'][s]
  prevStage=s
 }
 $('guide').textContent=auto?'停止帶路':'自動前往'
}
function waypoint(){
 if(player.x<3.8&&Math.abs(player.z-doorZ)>.45)return {x:3.45,z:doorZ}
 return {x:player.x<5.2?6.1:18.7,z:doorZ}
}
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
   const dest=waypoint(),p=player.x>9.55&&player.x<15.9?-.401:-.08
   focus(dest.x,dest.z,p,dt,auto?6:4)
   if(auto){
    const error=angleDiff(yaw,atan(player.x-dest.x,player.z-dest.z))
    fy=clamp(1-Math.abs(error)*1.08)
   }
 }
 const speed=(state==='escape'?3.12:2.18)*dt/Math.max(1,Math.hypot(fx,fy))
 let x=player.x+(fx*cos(yaw)-fy*sin(yaw))*speed,z=player.z-(fy*cos(yaw)+fx*sin(yaw))*speed
 const available=run.unlocked&&open>.92
 if(oldx<=3.72){
  z=clamp(z,-21,13);x=clamp(x,-3.72,available&&Math.abs(z-doorZ)<.92?4.99:3.72)
 }else if(x>3.72)z=clamp(z,doorZ-.88,doorZ+.88)
 if(state==='hunt')for(const {p} of mobs)if(p.visible&&Math.hypot(x-p.position.x,z-p.position.z)<1.95){x=oldx;z=oldz}
 player.set(x,1.55+floorAt(x),z)
 const l=Math.hypot(x-oldx,z-oldz)
 moving=l>.001
 if(moving){
  let a=Math.floor(step/PI);step+=l*3.3;if(Math.floor(step/PI)!==a)cue('step')
 }
 bob=lerp(bob,moving?sin(step):0,clamp(dt*10))
 if(state==='escape'){
  if(stage()!==prevStage)routeInfo()
  if(x>=17.75){yaw=-PI/2;pitch=-.03;$('location').textContent='地下鐵避難所';finish(true)}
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
function advance(dt){
 elapsed+=dt;age+=dt;transition=Math.max(0,transition-dt)
 damage=Math.max(0,damage-dt*1.59)
 if(state==='hunt'||state==='escape')move(dt)
 if(state==='hunt')chase(dt)
 if(state==='attack'||state==='quiz'){
  const r=enemy.p.position
  if(state==='quiz'){yaw=atan(player.x-r.x,player.z-r.z);pitch=-.088}else focus(r.x,r.z,-.088,dt,10)
  if(state==='attack'&&age>=.62)ask()
 }
 if(state==='cast'){
   clock=age
   if(clock>=.91&&age-dt<.91)cue('launch',spell)
   if(clock>=1.31&&age-dt<1.31)cue('hit',spell)
   if(clock>=2.36)nextMob()
 }
 if(state==='escape')open+=dt*1.25
 audioState(false,clamp((player.x-4)/6))
}
function draw(){
 const s=state,go=s==='hunt'||s==='escape',idle=s==='ready',cast=s==='cast',wait=s==='quiz'
 const shake=damage*.034+(cast&&clock>1.31?.025*clamp(1-(clock-1.31)*2.83):0)
 if(idle)yaw=0
 const stable=idle||wait||s==='hunt'&&!moving&&!drag||cast
 const tap=go?Math.abs(bob):0
 player.y=1.55+floorAt(player.x)+(stable?0:.009*sin(elapsed*1.9))+tap*.048
 cam.rotation.set(pitch+shake*sin(elapsed*53),yaw+shake*sin(elapsed*41),-.009*bob*(go?1:0)+damage*.044,'YXZ')
 for(const m of mobs){
  if(!m.p.visible)continue
  const r=m.p.position
  m.p.rotation.y=atan(player.x-r.x,player.z-r.z)
  let attack=m===enemy?(s==='attack'?smooth(age/.61):wait?.85+.072*sin(elapsed*3):cast?.9-clamp(clock*.72):0):0
  m.pose(elapsed,idle?.19:go?.92:.094,attack,m===enemy&&cast?clamp((clock-1.32)/.82):0)
 }
 environment(elapsed,open,player.x)
 hands(elapsed,spell,clock,go?bob:0,(s==='win'||s==='lost'?2.35:s==='escape'?.42:wait?.55:0)+sin(transition/.34*PI)*.49,damage)
 const flash=ritual(clock,spell,target)
 paint(elapsed,flash,flashColors[spell],damage,player.x>=6.3,stable&&!shake)
 layers(elapsed,clock,spell,player.x<5.32,target)
 if(s==='escape'){
  let d=player.x<4.5?{x:5.31,z:doorZ}:waypoint(),{x,y,k}=project(d.x,1.27+floorAt(d.x)+.08*sin(elapsed*3),d.z)
  if(k>0&&Math.abs(x-dims.w/2)<dims.w*.48){
    ctx.save();ctx.translate(x,y);ctx.scale(dims.h/800,dims.h/800);ctx.rotate(PI*.25)
    ctx.strokeStyle='#d5fff0';ctx.lineWidth=2.5;ctx.shadowBlur=13;ctx.shadowColor='#27ffa9';ctx.strokeRect(-11,-11,22,22);ctx.fillStyle='#75ffb3';ctx.fillRect(-5,-5,10,10);ctx.restore()
  }
 }
}
function release(){
 pad=drag=null;moveX=moveY=0;keys.clear();knob.style.transform=''
}
function resizeScene(){
 if(orient.matches){release();audioState(true,0);if(ui.open)ui.close();return}
 if(paused&&!ui.open)ui.showModal()
 resize();renderNeeded=true;last=performance.now()
}
window.addEventListener('resize',resizeScene)
orient.addEventListener('change',resizeScene)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();audioState(true,0);if(['hunt','quiz','cast','attack','escape'].includes(state))pause()}
 last=performance.now()
})
document.addEventListener('keydown',e=>{
 if(e.target===total){if(e.key==='Enter'){e.preventDefault();total.blur();start()}return}
 if(orient.matches||paused||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.key.toLowerCase()
 if(k==='escape'||k==='p'){pause();return}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  e.preventDefault();if(state==='ready')start();keys.add(k)
 }
 if('123'.includes(k)&&k.length===1)select(Number(k)-1)
 if(state==='quiz'&&'zxcv'.includes(k)&&!e.repeat)$('answers').children['zxcv'.indexOf(k)]?.click()
 if((k==='enter'||k===' ')&&state==='ready'&&e.target.tagName!=='BUTTON'){e.preventDefault();start()}
})
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
window.addEventListener('blur',release)
can.onpointerdown=e=>{
 if(!['hunt','escape'].includes(state)||drag)return
 drag=e;can.setPointerCapture(e.pointerId)
}
can.onpointermove=e=>{
 if(!drag||drag.pointerId!==e.pointerId)return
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
 const dt=clamp((now-last)/1000,0,.115);last=now
 if(!orient.matches&&!document.hidden&&(!paused||renderNeeded)){
  if(!paused)advance(dt)
  const before=performance.now()
  if(!['win','lost'].includes(state)||renderNeeded||damage>0){draw();renderNeeded=false}
  const ms=performance.now()-before
  if(ms>1){
   cost+=ms;frames++
   if(frames>=10){
     const limit=state==='ready'?54:36,avg=cost/frames
     if(avg>limit+7&&dims.scale>.55)resize(Math.max(.55,dims.scale*Math.sqrt(limit/avg)))
     else if(avg<limit*.53&&dims.scale<.99)resize(Math.min(1,dims.scale*1.13))
     frames=cost=0
   }
  }
 }
 requestAnimationFrame(frame)
}
reset();resizeScene()
if(!orient.matches)draw()
$('loading').remove();last=performance.now();requestAnimationFrame(frame)
