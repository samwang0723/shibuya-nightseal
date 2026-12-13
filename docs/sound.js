// Realtime score, environment and cue synthesis. All sounds are created locally.
let ac,mix,bgm,sfx,wind,rumble,noise,beat=0,next=0,paused=false,inside=0
export const levels={music:.54,effects:.72,mute:false}
export function setMix(){
 if(!ac)return
 const t=ac.currentTime
 mix.gain.setTargetAtTime(levels.mute?0:paused?.2:.83,t,.055)
 bgm.gain.setTargetAtTime(levels.music,t,.05)
 sfx.gain.setTargetAtTime(levels.effects,t,.05)
 wind.gain.setTargetAtTime(.155*(1-inside)+.01,t,.4)
 rumble.gain.setTargetAtTime(.21+inside*.24,t,.5)
}
function gain(to,val=1){const g=ac.createGain();g.gain.value=val;g.connect(to);return g}
function source(to,hz,q=.53,loop=false){
 const a=ac.createBufferSource();a.buffer=noise;a.loop=loop
 const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=q
 a.connect(f);f.connect(to);return [a,f]
}
export function unlock(){
 if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
 if(!(window.AudioContext||window.webkitAudioContext))return
 ac=new (window.AudioContext||window.webkitAudioContext)()
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=5;comp.connect(ac.destination)
 mix=gain(comp);bgm=gain(mix);sfx=gain(mix)
 noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 wind=gain(sfx,0);rumble=gain(sfx,0)
 source(wind,2450,.41,true)[0].start();source(rumble,89,1.3,true)[0].start()
 setMix()
 next=ac.currentTime+.12;setInterval(score,140);score()
 ac.resume().catch(()=>{})
}
function env(to,t,v,d,a=.006){
 const g=gain(to,0);g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(v,t+a)
 g.gain.exponentialRampToValueAtTime(.00001,t+d);return g
}
function tone(hz,v,d,delay=0,wave='sine',end=hz,a=.006,to=sfx){
 const t=ac.currentTime+delay,g=env(to,t,v,d,a),o=ac.createOscillator()
 o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d*.85)
 o.connect(g);o.start(t);o.stop(t+d+.04)
}
function hiss(hz,end,v,d,delay=0,q=.65,a=.012){
 const t=ac.currentTime+delay,[n,f]=source(env(sfx,t,v,d,a),hz,q)
 f.frequency.exponentialRampToValueAtTime(end,t+d);n.start(t,Math.random());n.stop(t+d+.01)
}
function chime(f,d=0,k=1){
 tone(f,.18*k,1.65,d);tone(f*2.007,.087*k,1,d);tone(f*3.02,.044*k,.73,d+.01);tone(f*1.01,.052*k,1.32,d+.15)
}
function score(){
 if(!ac||ac.state!=='running'||paused)return
 if(next<ac.currentTime)next=ac.currentTime+.05
 while(next<ac.currentTime+.32){
   const d=next-ac.currentTime,root=(inside>.72?[65.41,87.31,98,73.42]:[55,51.91,43.65,41.2])[Math.floor(beat/8)%4]
   if(beat%8===0){
    for(let i of [1,1.006,1.5,2,3.009,4.001]){
     tone(root*i,.128/Math.sqrt(i),8.7,d,i===2?'triangle':'sine',root*i*.993,1.41,bgm)
    }
   }
   const m=[4,0,0,6,5.993,0,0,0,0,0,8,0,9,0,8,0,4,0,0,0,0,6,0,0,0,0,4.5,0,5.34,0,0,0][beat%32]
   if(m)for(let j of [1,2.003,3.021]){
     const f=root*m*j;tone(f,.091/(j*j*.73),4.5/j,d,'sine',f*.998,.013,bgm)
     tone(f,.036/(j*j),3.4/j,d+.35,'sine',f,.02,bgm)
   }
   if(!inside&&beat%4===2)tone(92,.08,.65,d,'sine',34,.02,bgm)
   beat++;next+=.635
 }
}
export function audioState(pause,x){
 if(paused!==pause||Math.abs(x-inside)>.04){paused=pause;inside=x;setMix()}
}
export function cue(name,n=0){
 if(!ac)return
 switch(name){
 case 'tap':tone(612,.09,.16);hiss(3100,1200,.09,.1);break
 case 'step':hiss(210,88,.31,.26);hiss(2700,580,.17*(1-inside)+.02,.32,.028);tone(133,.063,.2,0,'sine',49);break
 case 'begin':chime(330);chime(493.88,.15);break
 case 'groan':
  for(let i=0;i<4;i++)tone(83+i*5+12*n,.042,1.64,i*.07,'triangle',43+i*3,.36)
  hiss(360,126,.48,1.27,0,3,.24);hiss(660,253,.25,1.7,.2,4,.34);break
 case 'attack':hiss(428,84,.74,.85,.03,1,.091);tone(142,.22,.6,.03,'triangle',42,.08);hiss(2900,400,.16,.43);break
 case 'hurt':tone(157,.33,.76,0,'triangle',39);tone(104,.29,.5,.12,'triangle',42);hiss(1770,180,.43,.48);break
 case 'seal':
  hiss(730,4000,.33,.32);hiss(2410,230,.34,.34,.23);chime([523,659,392][n],.33)
  tone(119,.23,.78,.12,'sine',418,.44);chime(784,.54,.67);break
 case 'launch':
  if(!n){hiss(4200,315,.63,.5);for(let j=0;j<4;j++)hiss(2000,710,.25,.18,.075*j)}
  if(n===1){hiss(5800,120,.8,.32);hiss(4400,360,.5,.22,.14);tone(140,.36,.86,.12,'sawtooth',29)}
  if(n===2){hiss(310,1100,.7,1.22,0,.74,.16);hiss(1800,68,.35,1.14);tone(95,.29,.74,0,'sine',37)}
  break
 case 'hit':
  tone(136,.52,.9,0,'sine',29);hiss(620,49,.96,1.19)
  if(n===0){chime(880,.12);chime(1320,.21,.48)}
  if(n===1)for(let i=0;i<5;i++)hiss(133,36,.8,1.89,.095*i)
  if(n===2)for(let i=0;i<24;i++)hiss(2000+1000*Math.random(),435,.24,.16,.037*i)
  break
 case 'door':chime(660);chime(523,.41);hiss(1500,412,.25,1.38,.33,1.75,.34);break
 case 'win':[261,329,392,523,659,784].forEach((f,i)=>chime(f,i*.25,.95));break
 }
}
