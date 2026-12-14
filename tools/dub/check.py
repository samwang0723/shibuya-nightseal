"""Verify all four tracks in real Web Audio, including a paused language change."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, threading, json
from pathlib import Path
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
docs=here.parents[1]/'docs'
takes={row.split()[0]:float(row.split()[2]) for row in (here/'takes.txt').read_text().splitlines() if row and not row.startswith('#')}
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(docs))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    base='http://127.0.0.1:'+str(server.server_port)
    p.goto(base+'/ueno/credits.html?v=32#voices')
    for lang in ['ja','en','zh-Hans','zh-Hant']:
        p.locator('#voiceLanguage').select_option(lang)
        p.wait_for_function("document.querySelectorAll('#tower audio').length===9")
        assert p.evaluate("document.querySelector('#tower audio').src").endswith('/voice/'+('' if lang=='ja' else lang+'/')+'callBack.mp3?v=31')
        for key in ('protect','brother','me','departed'):
            clip=p.locator('#train audio[src*="/'+key+'.mp3"]')
            assert clip.get_attribute('src').endswith('/'+key+'.mp3?v='+('32' if lang=='zh-Hant' else '31'))
    p.route('**/boot.js*',lambda r:r.fulfill(body='',content_type='text/javascript'))
    p.route('**/sound.js*',lambda r:r.fulfill(body=(docs/'sound.js').read_text()+"""
export async function check(takes){
 const {localize}=await import('./locale.js?v=32')
 unlock()
 const failures=[],langs=['zh-Hant','ja','en','zh-Hans','zh-Hant']
 say('brother')
 await loadVoice('brother')
 await new Promise(r=>setTimeout(r,130))
 for(const lang of langs){
  audioState(true,0)
  const old=line.buffer
  const frac=line.offset/old.duration
  localize(lang);syncSpeech()
  await loadVoice('brother')
  if(line.source||Math.abs(line.offset/line.buffer.duration-frac)>.001)throw Error('pause '+lang)
  audioState(false,0)
  if(!line.source||lang!==speechLanguage)throw Error('resume '+lang)
  if(lang!==langs[0]&&line.buffer===old)throw Error('stale voice')
 }
 say(null)
 for(const lang of langs.slice(1)){
  localize(lang);syncSpeech()
  for(const [id,limit] of Object.entries(takes)){
   const buf=await loadVoice(id)
   if(!buf||buf.duration<.32||buf.duration>limit)failures.push([lang,id,buf?.duration,limit])
   if(!buf)continue
   const pcm=buf.getChannelData(0)
   if(!pcm.some(x=>Math.abs(x)>.07))failures.push([lang,id,'quiet'])
   say(id);await Promise.resolve()
   if(!line?.source||line.source.buffer!==buf)throw Error(id)
   if(lang==='zh-Hant'&&['protect','brother','me','departed'].includes(id)){
    // Sample the mouth driver at 30 fps through speech and the intervening breath.
    let peak=0,gap=0,quiet=0
    for(let t=0;t<buf.duration-.15;t+=1/30){
     line.at=ac.currentTime-t
     const open=jaw(id)
     peak=Math.max(peak,open)
     quiet=open<.02?quiet+1:0
     gap=Math.max(gap,quiet)
     if(jaw('reply'))throw Error('Yuta reacting to Satsuki')
    }
    if(peak<.25||(id==='brother'&&gap<6))failures.push([id,peak,gap])
   }
   say(null)
  }
 }
 await ac.close()
 return failures
}""",content_type='text/javascript'))
    p.goto(base+'/?v=32')
    result=p.evaluate("async takes=>(await import('./sound.js?v=32')).check(takes)",takes)
    print(len(takes)*4,'takes',result,errors)
    assert not result and not errors
    b.close()
    server.shutdown()
