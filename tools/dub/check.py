"""Verify all subtitle choices and shared Mandarin playback in real Web Audio."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
docs=here.parents[1]/'docs'
takes={row.split()[0]:float(row.split()[2]) for row in (here/'takes.txt').read_text().splitlines() if row and not row.startswith('#')}
for row in (docs.parent/'production/06/lines.txt').read_text().splitlines():
    key,actor,cut,*_=row.split('|')
    takes[key]=float(cut)
assert len(takes)==84
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(docs))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    base='http://127.0.0.1:'+str(server.server_port)
    for requested in ('ja','en','other'):
        p.goto(base+'/ueno/credits.html?v=51&lang='+requested+'#voices')
        p.wait_for_function("document.querySelectorAll('div.samples[id] audio').length===84")
        assert p.locator('#voiceLanguage').input_value()==(requested if requested!='other' else 'zh-Hant')
        assert p.evaluate("localStorage.getItem('nightseal-language')===null")
    p.wait_for_function("document.querySelectorAll('#tower audio').length===9")
    for section in ('shibuya','train','street','tower','cabin','gate','hospital'):
        p.locator('#voiceScene').select_option(section)
        assert p.evaluate("id=>document.activeElement.nextElementSibling.id===id",section)
    assert p.evaluate("performance.getEntriesByType('resource').every(e=>!e.name.includes('.mp3'))")
    for lang in ['ja','en','zh-Hans','zh-Hant']:
        p.locator('#voiceLanguage').select_option(lang)
        track='zh-Hans' if lang=='zh-Hant' else lang
        folder='' if track=='ja' else track+'/'
        version='50' if track=='zh-Hans' else '51'
        clips=p.locator('div.samples[id] audio').evaluate_all('els=>els.map(el=>el.src)')
        assert len(clips)==len(takes)
        assert sorted(clips)==sorted(base+'/voice/'+folder+k+'.mp3?v='+version for k in takes)
        assert p.locator('div.samples[id] span:empty').count()==0
        if lang=='zh-Hans':
            p.evaluate("""async ()=>{
              window.sample=document.querySelector('#hospital audio')
              window.caption=document.querySelector('#hospital span').textContent
              await sample.play()
            }""")
        if lang=='zh-Hant':
            assert p.evaluate("""sample===document.querySelector('#hospital audio')&&!sample.paused&&
             caption!==document.querySelector('#hospital span').textContent""")
    assert p.evaluate("localStorage.getItem('nightseal-language')===null")
    p.evaluate("localStorage.setItem('nightseal-language','zh-Hant')")
    p.route('**/boot.js*',lambda r:r.fulfill(body='',content_type='text/javascript'))
    p.route('**/sound.js*',lambda r:r.fulfill(body=(docs/'sound.js').read_text()+"""
export async function check(takes){
 const {localize}=await import('./locale.js?v=32')
 unlock()
 const failures=[],langs=['zh-Hant','ja','en','zh-Hans','zh-Hant']
 say('brother')
 const pending=loadVoice('brother')
 localize('zh-Hans');syncSpeech()
 if(loadVoice('brother')!==pending)throw Error('script switch discarded pending decode')
 await pending
 await new Promise(r=>setTimeout(r,130))
 const source=line.source,started=line.at
 localize('zh-Hant');syncSpeech()
 if(!source||line.source!==source||line.at!==started)throw Error('script switch restarted audio')
 for(const lang of langs){
  audioState(true,0)
  const old=line.buffer
  const oldTrack=speechLanguage
  const frac=line.offset/old.duration
  localize(lang);syncSpeech()
  await loadVoice('brother')
  if(line.source||Math.abs(line.offset/line.buffer.duration-frac)>.001)throw Error('pause '+lang)
  audioState(false,0)
  if(!line.source||(lang==='zh-Hant'?'zh-Hans':lang)!==speechLanguage)throw Error('resume '+lang)
  if((oldTrack===speechLanguage)!==(line.buffer===old))throw Error('unexpected buffer change '+lang)
 }
 // Change again before the first dub has decoded. Only the last take may resume.
 audioState(true,0)
 const position=line.offset/line.buffer.duration
 if(!(position>0&&position<1))throw Error('expected a partially played cue')
 for(const lang of ['ja','en']){
  localize(lang);syncSpeech()
 }
 const english=await loadVoice('brother')
 if(line.source||line.buffer!==english||Math.abs(line.offset/english.duration-position)>.001)
  throw Error('lost position during rapid dub switch')
 audioState(false,0)
 if(line.source?.buffer!==english||speechLanguage!=='en')throw Error('wrong dub after rapid switch')
 say(null)
 for(const lang of langs.slice(1)){
  localize(lang);syncSpeech()
  for(const [id,limit] of Object.entries(takes)){
   const buf=await loadVoice(id)
   if(!buf||buf.duration<.32||buf.duration>limit)failures.push([lang,id,buf?.duration,limit])
   if(!buf)continue
   const pcm=buf.getChannelData(0)
   if(pcm.some(x=>!Number.isFinite(x)||Math.abs(x)>=1))failures.push([lang,id,'clipping'])
   if(!pcm.some(x=>Math.abs(x)>.07))failures.push([lang,id,'quiet'])
   say(id);await Promise.resolve()
   if(!line?.source||line.source.buffer!==buf)throw Error(id)
   const speaking=['heroReply','uenoNow','seekAbbot','uWhich','uMine','uFind','uPulse','uName','uReply','hAsk','hKnock','hShow','hFirst'].includes(id)
   if(speaking||['bell','radioEcho','hTruth','odaAsk','uVoice'].includes(id)){
    let peak=0,gap=0,quiet=0
    for(let t=0;t<buf.duration;t+=1/30){
     line.at=ac.currentTime-t
     const pose=heroSpeech()
     if(pose&&(!Number.isFinite(pose.open+pose.round)||Math.abs(pose.round)>1||pose.open>1))throw Error('pose '+id)
     peak=Math.max(peak,pose?.open||0)
     quiet=pose?0:quiet+1
     gap=Math.max(gap,quiet)
    }
    if(speaking?peak<.25:peak!==0)failures.push([lang,id,'jaw',peak])
    if(id==='hShow'&&gap<5)failures.push([lang,id,'missing pause',gap])
    line.at=ac.currentTime
    audioState(true,0)
    if(heroSpeech())throw Error('mouth during pause')
    audioState(false,0)
   }
   if(['protect','brother','me','departed','reply','sister','hSaved','hHome','hTogether'].includes(id)){
    // Sample the mouth driver at 30 fps through speech and the intervening breath.
    let peak=0,gap=0,quiet=0
    for(let t=0;t<buf.duration-.15;t+=1/30){
     line.at=ac.currentTime-t
     const open=jaw(id)
     peak=Math.max(peak,open)
     quiet=open<.02?quiet+1:0
     gap=Math.max(gap,quiet)
     if(jaw(id==='reply'?'protect':'reply')||heroSpeech())throw Error('other speaker reacting to '+id)
    }
    // The Japanese plea has a short breath after お願い, about 170 ms.
    // The jaw averages up to 57 ms ahead, leaving four quiet frames at 30 fps.
    const minGap=lang==='ja'?3:6
    if(peak<.25||(id==='brother'&&gap<minGap))failures.push([lang,id,peak,gap])
   }
   say(null)
   if(heroSpeech()||jaw(id))throw Error('mouth after skip '+id)
  }
 }
 await ac.close()
 return failures
}""",content_type='text/javascript'))
    p.goto(base+'/?v=51')
    result=p.evaluate("async takes=>(await import('./sound.js?v=32')).check(takes)",takes)
    print(len(takes)*4,'localized cues',result,errors)
    assert not result and not errors
    b.close()
    server.shutdown()
