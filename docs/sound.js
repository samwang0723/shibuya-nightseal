import {language,voiceFile,voiceTrack} from './locale.js?v=32'
import {cabin,departure,finishAt} from './sequence.js?v=31'
import {createScore} from './score.js?v=31'
let music=null,track=null
export function selectMusic(id){
 track=id
 music?.select(id)
}
function syncMusic(){
 music?.pause(paused||hidden())
}
let rolling=false
let ac,mix,bgm,sfx,wind,rumble,noise,paused=false,inside=0
export const levels={music:.54,effects:.72,mute:false}
export function setMix(){
 if(!ac)return
 syncMusic()
 const t=ac.currentTime
 mix.gain.setTargetAtTime(levels.mute?0:paused?.2:.83,t,.055)
 bgm.gain.setTargetAtTime(levels.music*(line?.source ? .38 : 1),t,.08)
 sfx.gain.setTargetAtTime(levels.effects*(line?.source ? .6 : 1),t,.05)
 wind.gain.setTargetAtTime(.155*(1-inside)+.01,t,.4)
 rumble.gain.setTargetAtTime(rolling?1.48:.21+inside*.24,t,rolling?.24:.084)
}
function gain(to,val=1){const g=ac.createGain();g.gain.value=val;g.connect(to);return g}
function source(to,hz,q=.53,loop=false){
 const a=ac.createBufferSource();a.buffer=noise;a.loop=loop
 const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=q
 a.connect(f);f.connect(to);return [a,f]
}
let scoreTimer,requested=false,lastClock=0,stillTicks=0
const hidden=()=>typeof document!=='undefined'&&document.hidden
// One shared session for score, voices and effects. Some mobile browsers
// report "running" even while the audio clock is stopped after a wake.
function running(){
 return ac?.state==='running'&&stillTicks<10
}
function resumeAudio(){
 if(ac&&ac.state!=='running'&&ac.state!=='closed')ac.resume().catch(()=>{})
}
function audioTick(){
 if(hidden()||paused||levels.mute){stillTicks=0;return}
 if(ac.currentTime!==lastClock){lastClock=ac.currentTime;stillTicks=0}
 else if(++stillTicks===10){
  // Try once per stall. Never rebuild repeatedly when autoplay is blocked.
  if(ac.state==='running'&&ac.suspend){
   const ctx=ac
   ctx.suspend().then(()=>{if(ac===ctx&&!hidden()&&!paused)resumeAudio()}).catch(()=>{})
  }else resumeAudio()
 }
}
export function unlock(){
 requested=true
 if(ac&&ac.state!=='closed'&&stillTicks<10){resumeAudio();return}
 if(ac){
  const old=ac
  clearInterval(scoreTimer);holdVoice();music?.select(null);music=null;ac=null
  if(old.state!=='closed')old.close().catch(()=>{})
 }
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 if(!(window.AudioContext||window.webkitAudioContext))return
 try{ac=new (window.AudioContext||window.webkitAudioContext)()}
 catch(error){console.warn('Audio unavailable',error);return}
 stillTicks=0;lastClock=ac.currentTime
 // Start the output while the browser still has the user's activation.
 resumeAudio()
 const prime=ac.createBufferSource()
 prime.buffer=ac.createBuffer(1,1,ac.sampleRate);prime.connect(ac.destination);prime.start()
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=5;comp.connect(ac.destination)
 mix=gain(comp);voiceBus=gain(mix,1.48);bgm=gain(mix);sfx=gain(mix)
 noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 wind=gain(sfx,0);rumble=gain(sfx,0)
 source(wind,2450,.41,true)[0].start();source(rumble,89,1.3,true)[0].start()
 music=createScore(ac,bgm)
 setMix()
 music.select(track)
 scoreTimer=setInterval(audioTick,140)
 playVoice()
}
export function recoverAudio(event){
 if(!requested||hidden()||levels.mute||running())return
 // The button itself handles recovery. Resuming here first would make its
 // click toggle a recovered context straight back to persistent mute.
 if(event?.target?.closest?.('#audio'))return
 unlock()
}
export function toggleAudio(){
 const mute=running()&&!levels.mute
 unlock()
 levels.mute=mute
 setMix()
 if(!mute)cue('tap')
}
if(typeof document!=='undefined'){
 for(const type of ['pointerdown','pointerup','touchend','keydown','click'])
  document.addEventListener(type,recoverAudio,{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{syncMusic();recoverAudio()})
 window.addEventListener('pageshow',recoverAudio)
 window.addEventListener('focus',recoverAudio)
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
export function audioState(pause,x){
 if(paused!==pause||Math.abs(x-inside)>.04){paused=pause;inside=x;if(paused)holdVoice();else playVoice();setMix()}
}
export function cue(name,n=0){
 if(!ac||ac.state==='closed')return
 switch(name){
 case 'pant':
  // An intake and a longer voiced exhalation, close to the listener.
  hiss(1190,1930,.36*n,.36,0,.89,.155)
  hiss(895,492,.59*n,.58,.264,1.52,.087)
  hiss(1622,938,.32*n,.49,.264,1.6,.088)
  tone(151,.095*n,.43,.261,'triangle',83,.084)
  break
 case 'radio':
  hiss(3100,1280,.61,.24);tone(1240,.09,.123,.034)
  hiss(2700,1750,.41,.3,1.59);break
 case 'rotor':{
  const level=(.32+.62*Math.min(1,n/2.5))*Math.max(0,Math.min(1,(finishAt-.09-n)/6))
  hiss(250,71,(n>cabin-.22&&n<departure?.084:.37)*level,.18,0,.54);tone(81,.28*level,.13,0,'sine',48)
  break
 }
 case 'cover':
  hiss(2600,220,.84,.178);hiss(1140,220,.51,.39,.052)
  tone(134,.323,.251,0,'triangle',34);hiss(1241,390,.233,.29,.17);break
 case 'thud':tone(90,.31,.396,.02,'sine',33);hiss(392,88,.22,.426);break
 case 'gate':tone(1110,.138,.13);tone(1480,.087,.125,.118);break
 case 'rails':
  rolling=true;setMix();break
 case 'railsOff':
  rolling=false;setMix();break
 case 'carStep':
  tone(108,.149,.156,.012,'sine',48);hiss(1450,190,.17,.118);hiss(650,135,.13,.21,.079);break
 case 'slide':
  tone(670,.084,.124,0,'sine',226);hiss(1940,239,.42,.15)
  hiss(323,1029,.48,.75,.123,1.76,.21);tone(123,.142,.75,.115,'triangle',59,.38)
  tone(174,.27,.3,.94,'sine',44);hiss(1900,320,.25,.169,.96);break
 case 'rush':
  hiss(1280,134,.52,.68,.05,1.7,.16);tone(132,.26,.58,.13,'triangle',29)
  for(const f of [357,375,708,1440])tone(f,.052,.94,.08,'sawtooth',.41*f,.21)
  break
 case 'pulse':
  for(const d of [0,.99]){
   tone(85,.33,.32,d,'sine',36);tone(64,.23,.21,d+.19,'sine',32)
  }
  hiss(3100,268,.136,1.76,.08,1.8,.36);break
 case 'chill':
  for(const f of [147,152,444,792,892])tone(f,.052,2.17,.52,'sine',f*1.171,.36)
  hiss(431,5200,.116,1.38,0,1.77,.89);break
 case 'track':
  for(const d of [0,.118]){tone(86,.135,.22,d,'sine',47);hiss(395,106,.29,.149,d)}break
 case 'brake':
  hiss(2300,304,.62,2.64,0,1.3,1.46)
  for(const h of [718,724,1428])tone(h,.035,2.51,.02,'sine',h*.73,1.69)
  tone(193,.12,2.47,0,'triangle',33,.86);break
 case 'halt':
  tone(115,.34,.57,0,'sine',29);hiss(232,50,.72,.68)
  hiss(1680,760,.39,1.1,.08,.77,.084);break
 case 'cut':tone(135,.29,.28,0,'triangle',36);hiss(830,200,.58,.18);break
 case 'relay':hiss(1700,440,.37,.12);tone(310,.13,.24,.048,'sine',108);break
 case 'cloth':hiss(418,1660,.24,.9,0,.77,.39);hiss(1350,552,.22,.62,.31);break
 case 'torch':hiss(2700,800,.23,.083);tone(1290,.039,.061);tone(1920,.029,.079,.047);break
 case 'knock':
  for(const d of [0,.264]){tone(226,.43,.12,d,'sine',113);hiss(830,190,.54,.082,d)}break
 case 'tap':tone(612,.09,.16);hiss(3100,1200,.09,.1);break
 case 'runner':hiss(175,83,.39*n,.26);hiss(3300,1200,.18*n,.21,.029);hiss(1000,415,.09*n,.33,.1);break
 case 'trail':
  for(let i=0;i<3;i++){
   hiss(230,89,.34,.39,.25+i*.62);hiss(2800,610,.15,.35,.29+i*.62)
  }
  break
 case 'radio':
  hiss(2700,920,.34,.47);tone(720,.11,.22,.09);tone(549,.1,.28,.26);hiss(1620,380,.13,.9,.37,2);break
 case 'step':hiss(210,88,.31,.26);hiss(2700,580,.17*(1-inside)+.02,.32,.028);tone(133,.063,.2,0,'sine',49);break
 case 'begin':chime(330);chime(493.88,.15);break
 case 'groan':
  for(let i=0;i<4;i++)tone(83+i*5+12*n,.042,1.64,i*.07,'triangle',43+i*3,.36)
  hiss(360,126,.48,1.27,0,3,.24);hiss(660,253,.25,1.7,.2,4,.34);break
 case 'attack':hiss(428,84,.74,.85,.03,1,.091);tone(142,.22,.6,.03,'triangle',42,.08);hiss(2900,400,.16,.43);break
 case 'bite':hiss(286,69,.85,.59);hiss(1546,326,.31,.35,.034);tone(132,.36,.79,0,'triangle',39);tone(67,.27,1.8,.27,'sine',28);break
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
 case 'shop':chime(622,0,.55);chime(466,.18,.56);hiss(1180,190,.13,.76);break
 case 'stairs':hiss(980,220,.21,1.9,0,.4,.3);tone(68,.18,2.4,0,'sine',44,.6);break
 case 'station':chime(392,0,.53);chime(494,.26,.49);chime(587,.55,.4);hiss(124,337,.24,3,0,2,.93);break
 case 'gate':tone(1100,.09,.18);tone(1490,.074,.16,.11);hiss(460,120,.17,.62,.12);break
 case 'tick':tone(623,.046,.109);tone(282,.039,.123);break
 case 'trainOpen':chime(587,0,.78);chime(784,.29,.84);hiss(1400,385,.48,1.35,.51,1.5,.26);tone(104,.17,1,.52,'triangle',253,.32);break
 case 'trainClose':tone(829,.114,.36);tone(660,.117,.39,.23);hiss(680,127,.43,1.25,.45,1.5,.31);hiss(231,48,.98,.48,1.53);tone(98,.31,.64,1.5,'sine',53);break
 case 'depart':hiss(68,205,.38,3.8,0,.8,1.2);tone(72,.23,2.81,0,'triangle',176,1.51);break
 case 'door':chime(660);chime(523,.41);hiss(1500,412,.25,1.38,.33,1.75,.34);break
 case 'win':[261,329,392,523,659,784].forEach((f,i)=>chime(f,i*.25,.95));break
 }
}

// One spoken line at a time. Pause keeps the playhead. A pending decode
// belongs to its line and cannot start after skip, retry or reset.
// Keep the active chapter's preload list across language changes. An old
// in-flight fetch cannot repopulate the selected language or play over it.
const voices=new Map()
let line=null,voiceBus,speechLanguage=voiceTrack(language),preload=[]
function loadVoice(key){
 if(!voices.has(key)){
  const ctx=ac
  const controller=new AbortController()
  const request=fetch(voiceFile(key,speechLanguage),{signal:controller.signal}).then(r=>{
   if(!r.ok)throw Error(key)
   return r.arrayBuffer()
  }).then(bytes=>controller.signal.aborted?null:ctx.decodeAudioData(bytes)).catch(()=>{
   if(voices.get(key)?.controller===controller)voices.delete(key)
   return null
  })
  voices.set(key,{controller,request})
 }
 return voices.get(key).request
}
export function prepareSpeech(keys){
 preload=keys
 for(const [key,entry] of voices){
  if(!keys.includes(key)&&key!==line?.key){entry.controller.abort();voices.delete(key)}
 }
 if(ac)for(const key of keys)loadVoice(key)
}
export function syncSpeech(){
 const next=voiceTrack(language)
 if(speechLanguage===next)return
 holdVoice()
 const old=line
 line=null
 speechLanguage=next
 for(const {controller} of voices.values())controller.abort()
 voices.clear()
 // Another language can be selected before the previous take finishes decoding.
 if(old)say(old.key,old.buffer?old.offset/old.buffer.duration:old.fraction)
 prepareSpeech(preload)
 setMix()
}
function holdVoice(){
 if(!line?.source)return
 const src=line.source
 line.offset+=Math.max(0,ac.currentTime-line.at)
 line.source=null;src.onended=null;src.stop()
}
function playVoice(){
 if(!line?.buffer||line.source||paused)return
 if(line.offset>=line.buffer.duration){line=null;return}
 const utterance=line,src=ac.createBufferSource()
 src.buffer=line.buffer
 // The three released tracks are loudness-matched before encoding.
 src.connect(voiceBus)
 src.onended=()=>{if(line===utterance&&line.source===src){line=null;setMix()}}
 line.at=ac.currentTime;line.source=src;src.start(line.at,line.offset)
 setMix()
}
export function say(key,fraction=0){
 if(!ac)return
 holdVoice();line=null
 if(!key){setMix();return}
 const request=line={key,fraction,offset:0,source:null}
 loadVoice(key).then(buffer=>{
  if(line!==request)return
  if(!buffer){line=null;setMix();return}
  request.buffer=buffer
  // The shot clock stays paused in the menu. Match its position in the new take.
  request.offset=fraction*buffer.duration
  playVoice()
 })
}

// Only on-camera speakers. The disembodied reply, borrowed voice,
// station announcements and incoming radio calls have no visible source.
const speakers={
 hero:['close','strange','light','knuckles','callBack','heardBell','lostMother','whoNow',
  'heroReply','uenoNow','seekAbbot','uWhich','uMine','uFind','uPulse','uName','uReply',
  'hAsk','hKnock','hSee','hKing','hGrab','hShow','hFirst'],
 master:['caller','trainMother','oldBell','masterWhisper'],
 yuta:['reply','sister'],
 satsuki:['protect','brother','me','departed'],
 oda:['rescue','rest','check','follow','hide','keepup','breather','surrounded','overrun',
  'airlift','odaAsk','odaRadio','odaWhere','odaWho','divert','uPilot','uCall',
  'hPick','hHide','hDown','hPush','hLock','hTruth','hClear','hRain'],
 abbot:['uKnock','uVoice','uScar','uGate','uWord','uBind','uSound','uPalm','uReturn'],
 student:['hHome'],commuter:['hSaved'],staff:['hTogether']
}
export const speakerFor=key=>Object.keys(speakers).find(role=>speakers[role].includes(key))
const lips={open:0,round:0}
export function speechFor(role){
 if(!line?.source||!speakers[role]?.includes(line.key)||paused||hidden()||!running())return null
 const {buffer,offset,at}=line
 const t=offset+ac.currentTime-at
 return articulation(buffer,t,lips)
}
export function articulation(buffer,t,lips={}){
 if(t<0||t>=buffer.duration)return null
 // A short symmetric window follows the voice 20 ms ahead of playback.
 // Weight voiced energy over sibilants. Estimate lip rounding from the
 // balance of lower and upper bands, independent of chapter and locale.
 const pcm=buffer.getChannelData(0),hz=buffer.sampleRate
 const mid=Math.round((t+.020)*hz),r=Math.round(.058*hz)
 const low=1-Math.exp(-2*Math.PI*740/hz),midband=1-Math.exp(-2*Math.PI*2300/hz)
 let a=0,b=0,bass=0,vowel=0
 for(let i=Math.max(0,mid-r),end=Math.min(pcm.length,mid+r);i<end;i++){
  const w=1-((i-mid)/r)**2
  a+=low*(pcm[i]-a)
  b+=midband*(pcm[i]-b)
  bass+=w*w*a*a
  vowel+=w*w*b*b
 }
 const rms=Math.sqrt(vowel/(r*16/15))
 if(rms<=.010)return null
 lips.open=Math.min(1,1.13*(1-Math.exp(-7.6*(rms-.010))))
 lips.round=Math.max(-1,Math.min(1,4.6*(bass/vowel-.687)))
 return lips
}

export const heroSpeech=()=>speechFor('hero')
export const jaw=(...keys)=>line&&keys.includes(line.key)?speechFor(speakerFor(line.key))?.open||0:0
