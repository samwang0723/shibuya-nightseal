"""Compare local builds under one mobile WebGL profile. No remote telemetry."""
import json, os, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

os.chdir('docs')
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass

# Diagnostics are injected only into the loopback test build.
with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
        '--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
    p=browser.new_page(viewport={'width':844,'height':390}, device_scale_factor=3, has_touch=True,
        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
    cdp=p.context.new_cdp_session(p)
    root=browser.new_browser_cdp_session()
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('console',lambda m:print(m.type,m.text[:240]) if m.type in ('error','warning') else None)
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.route('**/engine.js*',lambda r:r.fulfill(body=Path('engine.js').read_text()+'''
window.heapStats=()=>({capacity:memory.byteLength,static:api.heap(),scene:base-api.heap(),gpu:!!gpu})''',content_type='application/javascript'))
    p.route('**/hospital/film.js*',lambda r:r.fulfill(body=Path('hospital/film.js').read_text()+'''
window.mobStats=()=>[throng.length,throng.filter(e=>e.p.visible).length]''',content_type='application/javascript'))
    p.route('**/hospital/app.js*',lambda r:r.fulfill(body=Path('hospital/app.js').read_text().replace('requestAnimationFrame(frame)','void 0')+'''
window.drawSample=async ([k,n,t])=>{
 const draw=()=>film(k,t,18+t,0,{done:n,progress:.1})
 draw()
 for(let j=0;j<600&&!materials.ready;j++)await new Promise(res=>setTimeout(res,100))
 if(!materials.ready)throw Error('texture timeout')
 draw()
 return {...heapStats(),mobs:mobStats(),canvas:[can.width,can.height]}
}''',content_type='application/javascript'))
    p.goto(f'http://127.0.0.1:{server.server_port}/?chapter=6',wait_until='domcontentloaded',timeout=180000)
    p.wait_for_function('!!window.drawSample',timeout=120000)
    def sample(key,n=0,t=1):
        scene=p.evaluate('args=>drawSample(args)',[key,n,t])
        cdp.send('HeapProfiler.collectGarbage')
        usage=cdp.send('Runtime.getHeapUsage')
        rss=0
        for proc in root.send('SystemInfo.getProcessInfo')['processInfo']:
            if proc['type']=='renderer':
                path=Path('/proc',str(proc['id']),'statm')
                if path.exists():
                    rss+=int(path.read_text().split()[1])*os.sysconf('SC_PAGE_SIZE')
        mib=lambda n:round(n/1048576,2)
        report={k:mib(v) if type(v)==int else v for k,v in scene.items()}
        report.update(sceneName=key,done=n,js=mib(usage['usedSize']),external=mib(usage['backingStorageSize']),rendererRSS=mib(rss))
        if scene['mobs'][0]==10:
            if key=='lab':
                assert scene['mobs'][1]==10-n%10, report
            assert scene['static']+scene['scene']<scene['capacity']-16*1048576,report
        print(json.dumps(report),flush=True)
        assert scene['gpu'] and not errors, errors
    for key in ('title','hCall','mark','sprint','stairs','descend','lab'):
        sample(key)
    for n in (1,5,9,10,11,15,19,0,9,10,19):
        if n==10:
            sample('rush',10,2.8)
        sample('lab',n)
    for key in ('king','collect','mist','heal','end','title'):
        sample(key)
    browser.close()
    server.shutdown()
