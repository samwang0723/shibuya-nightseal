"""Check album playback, mobile layout, and the decoded loops in Chromium. Pass an output directory."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading,functools,sys
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        # SimpleHTTPRequestHandler lacks byte ranges. Chromium's media seek
        # requires the same 206 response served by Pages.
        path=Path(self.translate_path(self.path))
        part=self.headers.get('Range','')
        if not(part.startswith('bytes=') and path.suffix=='.mp3' and path.is_file()):
            return super().do_GET()
        data=path.read_bytes()
        a,b=part[6:].split('-')
        start,end=int(a),min(int(b) if b else len(data)-1,len(data)-1)
        self.send_response(206)
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-Type','audio/mpeg')
        self.send_header('Content-Range',f'bytes {start}-{end}/{len(data)}')
        self.send_header('Content-Length',str(end-start+1))
        self.end_headers()
        try:self.wfile.write(data[start:end+1])
        except (ConnectionResetError,BrokenPipeError):pass
docs=Path(__file__).resolve().parents[1]/'docs'
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(docs))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--autoplay-policy=no-user-gesture-required'])
    base='http://127.0.0.1:'+str(server.server_port)
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(base+'/music/?v=31')
    page.wait_for_selector('.row')
    assert page.locator('.row').count()==12
    for w,h in [(390,844),(844,390),(1280,880)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate('document.fonts.ready')
        page.wait_for_function('document.querySelector("#art").naturalWidth>0')
        page.screenshot(path=out/f'player-{w}.jpg')
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        page.locator('#toggle').tap()
        page.wait_for_function('!document.querySelector("audio").paused && document.querySelector("audio").currentTime>.15')
        page.locator('#toggle').tap()
        assert page.evaluate('document.querySelector("audio").paused')
        page.locator('#next').tap()
        page.wait_for_function('document.querySelector("audio").currentTime>.15')
        page.locator('#toggle').tap()
    page.locator('.row').nth(10).click()
    page.wait_for_function("location.hash==='#shrine' && document.querySelector('audio').currentTime>.1")
    page.locator('#repeat').click()
    assert page.evaluate("document.querySelector('audio').loop")
    page.locator('#seek').evaluate("e=>{e.value=550;e.dispatchEvent(new Event('input'))}")
    page.wait_for_function("document.querySelector('audio').currentTime>32")
    page.locator('#repeat').click()
    page.evaluate("const a=document.querySelector('audio');a.currentTime=a.duration-.15")
    page.wait_for_function("location.hash==='#practice' && document.querySelector('audio').currentTime>.1")
    page.locator('#toggle').click()
    print('Player controls and layouts OK',flush=True)
    page.evaluate("""async()=>{
      const {createScore,album,loopSeconds}=await import('../score.js?v=31')
      const ctx=new AudioContext()
      await ctx.resume()
      const bus=ctx.createGain()
      bus.gain.value=.04
      bus.connect(ctx.destination)
      const make=ctx.createBufferSource.bind(ctx)
      let src
      ctx.createBufferSource=()=>src=make()
      const score=createScore(ctx,bus)
      window.testTrack=async (id)=>{
        src=null
        await score.select(id)
        if(!src || !src.loop || src.buffer.numberOfChannels!==2)throw Error(id+' not decoded')
        const rate=src.buffer.sampleRate
        const a=src.buffer.getChannelData(0)
        const lo=Math.round(rate*src.loopStart),hi=Math.round(rate*src.loopEnd)
        if(Math.abs(hi-lo-rate*loopSeconds(id))>1||hi>=a.length)throw Error('bounds')
        let peak=0,sum=0,bad=0
        for(let k=lo;k<hi;k++){
          peak=Math.max(peak,Math.abs(a[k]))
          sum+=a[k]*a[k]
        }
        // The beginning and the guard after the end must be the same passage.
        for(let k=0;k<rate*.09;k++)bad+=(a[lo+k]-a[hi+k])**2
        const rms=Math.sqrt(sum/(hi-lo)),delta=Math.sqrt(bad/(rate*.09))
        if(!(peak<.99&&rms>.025&&rms<.25&&delta<.04))throw Error(id+' '+[peak,rms,delta])
        return [rate,peak,rms,delta].map(n=>+n.toFixed(4))
      }
      window.cleanup=()=>{score.select(null);return ctx.close()}
      window.ids=Object.keys(album)
    }""")
    for name in page.evaluate('ids'):
        print(name,page.evaluate('id=>testTrack(id)',name),flush=True)
    page.evaluate('cleanup()')
    assert not errors,errors
    browser.close()
    server.shutdown()
