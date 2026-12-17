"""Check the full chapter in a local Chromium with landscape touch input.
Only this harness can step the story clock and read correct choices.
Run from game/ with CHROME pointing at Chromium. Pass an output directory.
"""
import sys,os,threading,functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'docs'
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/?chapter=5&v=43'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)')
    page.add_init_script("localStorage.setItem('nightfall-1',JSON.stringify({music:.31,effects:.57,total:28}))")
    issues=[]
    music=[]
    page.on("request",lambda r:issues.append(r.url) if "/ueno/ink.js" in r.url else None)
    page.on('request',lambda r:music.append(r.url.split('/')[-1].split('.')[0]) if '/music/' in r.url and '.mp3' in r.url else None)
    page.on('console',lambda m:print(m.type,m.text[:160]) if m.type in ('warning','error') else None)
    page.on('pageerror',lambda e:(print(e.stack),issues.append(str(e))))
    page.on('response',lambda r:issues.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    def local(route):
        code=(root/'ueno/app.js').read_text().replace(' requestAnimationFrame(frame)','')
        route.fulfill(body=code+"""
window.probe=()=>[key,round,question()?.choices.indexOf(question()?.answer),paused(),materials.loaded,materials.total]
window.advanceBy=(dt,render=true)=>{
  if(!paused()&&key!=='trial')tick(dt)
  if(render)film(key,elapsed,clock,question())
  return probe()
}
""",content_type='application/javascript')
    page.route('**/ueno/app.js*',local)
    def hands(route):
        code=(root/'ueno/hands.js').read_text().replace('else shockwave(t,wave)','else {window.waveFrame=wave;shockwave(t,wave)}')
        route.fulfill(body=code+"""
window.standby=()=>!view.visible?-1:[word,palm].findIndex(pair=>pair.root.visible&&pair.hands.length===2)
window.goldenPalms=()=>apparition.visible?apparition.children.map(o=>view.visible&&o.visible&&o.count>0&&o.opacity>0):[]
""",content_type='application/javascript')
    page.route('**/ueno/hands.js*',hands)
    page.goto(url,wait_until='domcontentloaded',timeout=180000)
    page.wait_for_function('!!window.probe',timeout=90000)
    assert page.evaluate("async()=> (await import('./engine.js?v=33')).accelerated()")
    def snap(name):
        print(name,page.evaluate('probe()'),flush=True)
        page.screenshot(path=out/(name+'.png'))
    def step(t,render=True):
        return page.evaluate('args=>advanceBy(...args)',[t,render])
    def tap(selector):
        page.locator(selector).tap()
    assert page.locator('#music').input_value()=='31'
    assert page.locator('#effects').input_value()=='57'
    snap('title')
    tap('#land')
    step(3.58);snap('approach')
    step(4.28)
    for t in [5.5,5]:
        step(t,False)
    step(3.44);snap('listen')
    tap('#pause')
    state=step(3,False)
    assert state[3] and state[0]=='uKnock'
    assert page.locator('#albumLink').get_attribute('href').endswith('#shrine')
    page.locator('#music').evaluate("el=>{el.value='42';el.dispatchEvent(new Event('input'))}")
    assert page.evaluate("JSON.parse(localStorage['nightfall-1']).music===.42 && JSON.parse(localStorage['nightfall-1']).total===28")
    tap('#resume')
    tap('.tools .language')
    tap('[data-lang=ja]')
    step(3)
    assert page.evaluate('probe()[0]')=='uWhich'
    assert page.locator('#subtitle small').inner_text()=='主人公'
    snap('hero')
    for i in range(7):
        print(step(10,False)[0],end=' ')
    step(3);snap('word')
    step(8,False);step(9,False)
    for i in range(6):
        state=step(0)
        assert state[0]=='trial' and state[1]==i,state
        assert page.evaluate('standby()')==i//3
        assert page.evaluate('goldenPalms()')==[]
        answer=state[2]
        if i in [0,3]:
            snap('question'+str(i))
            tap('#choices button:nth-child('+str((answer+1)%4+1)+')')
            assert page.locator('#choices :disabled').count()==1
            assert page.evaluate('probe()[1]')==i
            step(0)
            assert page.evaluate('standby()')==i//3
        if i in [1,4]:
            tap('.tools .language')
            tap('[data-lang='+('en' if i==1 else 'zh-Hant')+']')
            snap('question'+str(i))
        if i%2:page.keyboard.press('Numpad'+str(1+answer))
        else:tap('#choices button:nth-child('+str(answer+1)+')')
        assert page.evaluate('probe()[0]')=='cast'
        # Sample the actual lesson cast before, at and after contact, then
        # check the apparition clears while the hands are still recovering.
        previous=0
        for t in (.57,.685,.79,1.16):
            step(t-previous)
            previous=t
            visible=page.evaluate('goldenPalms()')
            assert visible==([True] if i>=3 and t<1.13 else []),(i,t,visible)
            if i==3 and t==.685:snap('cast3')
        if i==0:
            step(1.32-previous)
            hit=page.evaluate('waveFrame')
            assert hit['age']==0 and hit['flight']==1
            step(.18);snap('cast0')
            assert page.evaluate('waveFrame.radius')>hit['radius']
            assert page.evaluate('goldenPalms()')==[]
        state=step(2,False)
        if i==2:
            assert state[0]=='uPulse'
            for j in range(3):step(10,False)
    assert state[0]=='uName'
    for expected in ('uReturn','bow','uCall','uReply'):
        tap('#advance')
        assert page.evaluate('probe()[0]')==expected
    tap('#fast')
    assert page.evaluate('probe()[0]')=='board'
    step(3.45);snap('boarding')
    step(5,False);step(2);snap('fly')
    assert step(8)[0]=='end'
    snap('end')
    assert music==['shrine','practice','shrine'],music
    tap('#replay')
    tap('#fast')
    assert page.evaluate('probe().slice(0,2)')==['trial',0]
    assert page.is_hidden('#fast') and page.is_hidden('#advance')
    page.wait_for_function('probe()[4]===probe()[5]',timeout=60000)
    print('All checks finished',page.evaluate('probe()'),issues)
    assert not issues
    browser.close()
server.shutdown()
