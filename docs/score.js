// These are whole musical bars. Each MP3 includes 200 ms of matching audio
// on both sides so a loop never crosses an encoder's start or end padding.
export const album={
 shibuya:[1,'雨幕中的十字路口',74,4,20],
 seals:[1,'符火',112,4,24],
 blackout:[2,'熄燈以後',82,5,16],
 crimson:[2,'紅衣',146,6,24],
 mercy:[2,'聽得到，就敲兩下',66,3,16],
 avenue:[3,'地面出口',104,4,24],
 horde:[3,'逆著人潮',132,4,32],
 tower:[4,'塔下',92,4,24],
 duel:[4,'十二年前的來電',120,4,32],
 flight:[4,'七號機',84,4,12],
 shrine:[5,'唐門夜雨',64,4,16],
 practice:[5,'掌中一字',96,3,24],
 signal:[6,'紅燈下的脈搏',80,4,16],
 onyx:[6,'黑印之王',128,4,24],
 reprieve:[6,'黎明以前',72,4,12]
}
export function loopSeconds(id){
 const [,,bpm,beats,bars]=album[id]
 return 60*beats*bars/bpm
}
export const musicURL=id=>new URL('./music/'+id+'.mp3?v=31',import.meta.url).href

// A quiz or cast belongs to its encounter. Changing question, answering and
// counterattacking all continue the existing phrase instead of restarting it.
export function chapterMusic(state,route,duel){
 switch(state){
 case 'ready':case 'carReady':case 'meet':case 'echo':case 'lost':
 case 'win':case 'fallen':case 'avenueEnd':return null
 case 'evac':return 'flight'
 case 'crossfade':return 'tower'
 case 'relief':return 'mercy'
 case 'blackout':return 'blackout'
 case 'story':case 'escape':case 'boarding':return 'shibuya'
 }
 if(route?.master)return 'duel'
 if(route?.fourth)return 'tower'
 if(route)return route.wave?'horde':'avenue'
 return duel?'crimson':'seals'
}
export function shrineMusic(scene){
 if(scene==='end'||scene==='title')return null
 return ['uWord','uBind','trial','cast','uPulse','uSound','uPalm'].includes(scene)?'practice':'shrine'
}

export function hospitalMusic(key){
 if(['title','end'].includes(key))return null
 if(['breach','hSee','hLock','lab','rise','hKing','king','fall'].includes(key))return 'onyx'
 if(['hShow','hTruth','hFirst','cure','hClear','hRain','lift','mist','heal','hHome','hSaved','hTogether'].includes(key))return 'reprieve'
 return 'signal'
}

// Keep the output on the same mobile audio session as speech. Bound the size
// of the long stereo buffers even on devices with a 96 kHz output clock.
async function decode(ctx,data){
 if(typeof OfflineAudioContext!=='undefined'){
  try{return await new OfflineAudioContext(2,1,32000).decodeAudioData(data.slice(0))}
  catch{/* Some WebKit versions only support decoding on the live context. */}
 }
 return ctx.decodeAudioData(data)
}
export function createScore(ctx,bus){
 let current=null,held=false
 function stop(track,fade){
  const voice=track?.voice
  if(!voice)return
  const t=ctx.currentTime
  track.offset=(track.offset+Math.max(0,t-voice.start))%track.period
  track.voice=null
  const g=voice.gain
  const level=g.value
  g.cancelScheduledValues(t)
  g.setValueAtTime(level,t)
  g.linearRampToValueAtTime(0,t+fade)
  voice.src.stop(t+fade+.005)
 }
 function play(track,fade){
  if(held||track!==current||track.voice||!track.buffer)return
  const start=ctx.currentTime+.012,src=ctx.createBufferSource(),g=ctx.createGain()
  src.buffer=track.buffer
  src.loop=true
  src.loopStart=track.edge
  src.loopEnd=track.edge+track.period
  src.connect(g);g.connect(bus)
  g.gain.setValueAtTime(0,start)
  g.gain.linearRampToValueAtTime(1,start+fade)
  src.start(start,track.edge+track.offset)
  track.voice={src,gain:g.gain,start}
 }
 async function load(track){
  try{
   const response=await fetch(musicURL(track.id),{signal:track.abort.signal})
   if(!response.ok)throw Error('HTTP '+response.status)
   const data=await response.arrayBuffer()
   if(current!==track)return
   const buffer=await decode(ctx,data)
   if(current!==track)return
   // Compensate for decoders that retain the MP3 priming frames.
   const extra=buffer.duration-track.period-.4
   if(Math.abs(extra)>.1)throw Error('Incomplete audio')
   track.edge=.2+(extra>.019?1105/44100:0)
   track.buffer=buffer
   play(track,.42)
  }catch(e){
   if(track!==current)return
   if(track.retries<2){
    track.timer=setTimeout(()=>load(track),1500*++track.retries)
   }else console.warn('Music unavailable',track.id,e)
  }
 }
 function select(id){
  if(current?.id===id)return
  if(current){
   current.abort.abort()
   clearTimeout(current.timer)
   stop(current,held ? .025 : id ? .82 : .52)
  }
  current=null
  if(!id)return
  current={id,period:loopSeconds(id),offset:0,abort:new AbortController(),retries:0}
  return load(current)
 }
 function pause(value){
  if(held===value)return
  held=value
  if(held)stop(current,.038)
  else if(current)play(current,.14)
 }
 return {select,pause}
}
