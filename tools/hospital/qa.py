import os,base64,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
D=Path(os.environ.get('D','proof')).resolve();D.mkdir(exist_ok=True);os.chdir('docs')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def handle(self):
  try:super().handle()
  except (BrokenPipeError,ConnectionResetError):pass
with ThreadingHTTPServer(('127.0.0.1',0),H) as serv,sync_playwright() as pw:
 threading.Thread(target=serv.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':844,'height':390},has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1')
 errors=[]
 loaded=set()
 p.on('response',lambda r:loaded.add(r.url.split('/')[-1]) if '/art/hospital/' in r.url and r.ok else None)
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.on('console',lambda m:print(m.type,m.text[:220]) if m.type in ('warning','error') else None)
 p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)

 patch='''window.probe={
  tick,enter,time:()=>elapsed,step(){tick(.01);tick(act().seconds+.2)},
  run(){frame(prev)},
  status(){return [key,round?.done,round?.assists,spell,round?.life,language]},
  draw(k){film(key,elapsed,clock,act().i,casting?{...casting,clock:k}:{spell,sinceEntry,done:round?.done||0})},
  pickRight(){let q=puzzle(round,spell);$('answers').children[q.choices.indexOf(q.answer)].click()}
 }'''
 # Inspect actual scene nodes after drawing, without shipping test hooks.
 def inspect_module(path,probe):
  p.route('**/'+path+'?*',lambda r:r.fulfill(body=Path(path).read_text()+'\n'+probe,content_type='application/javascript'))
 inspect_module('actors.js','window.classicPair=()=>view.visible?rigs.filter(r=>r.root.visible).length:0')
 inspect_module('ueno/hands.js','window.newPair=()=>view.visible?[word,palm].map(pair=>pair.root.visible?pair.hands.length:0):[0,0]')
 inspect_module('phone.js','window.torchUp=()=>view.visible&&pivot.visible')
 inspect_module('crowd.js','window.people=()=>crowd.children.map(o=>o.visible)')
 inspect_module('hospital/film.js','window.sick=()=>throng.slice(0,4).map(e=>e.p.visible&&e.draws.every(({o})=>!(o.flags&8)&&o.opacity===1))')
 def pair(spell):
  visible=p.evaluate('[classicPair(),...newPair(),torchUp()]')
  assert visible==[2 if spell<3 else 0,2 if spell==3 else 0,2 if spell==4 else 0,False],visible
 p.route('**/hospital/app.js*',lambda r:r.fulfill(body=Path('hospital/app.js').read_text().replace('requestAnimationFrame(frame)','void 0')+'\n'+patch,content_type='application/javascript'))
 p.goto('http://127.0.0.1:'+str(serv.server_port)+'/?chapter=6&v=37',wait_until='domcontentloaded',timeout=180000)
 p.wait_for_function('!!window.probe',timeout=140000)
 def snap(k):
  p.evaluate("Promise.all(document.getAnimations().filter(a=>a.effect.target.id==='quiz').map(a=>a.finished))")
  p.screenshot(path=str(D/('QA-'+k+'.jpg')),quality=95)
 assert loaded=={k+'.png?v=36' for k in ('ink','roof','stair','lab')},loaded
 snap('start')
 p.locator('#land').click()
 p.locator('#hud .language').click()
 lang=os.getenv('LANGUAGE','ja')
 p.locator('[data-lang='+lang+']').click()
 print('after language',p.evaluate('probe.status()'))
 p.locator('#pause').click()
 p.locator('#resume').click()
 plays=0
 seen=set()
 for i in range(113):
  k,n,assists,spell,hp,lang=p.evaluate('probe.status()')
  print(k,n,assists,spell,hp,lang)
  if k in ('stairs','lab','king'):
   assert p.is_visible('#quiz') and p.is_visible('#spells') and p.is_visible('#crest')
   assert p.locator('#spells .disc').count()==5
   if k=='stairs' and n==0:
    p.keyboard.press('Digit5')
    assert p.evaluate('probe.status()[3]')==4
    p.evaluate('probe.run()');pair(4);snap('zhuyin')
    for s in (1,2,3):
     p.keyboard.press('Digit'+str(s+1))
     p.evaluate('probe.run()');pair(s)
   if k=='lab' and n==0:
    assert assists==0
    p.evaluate('()=>{for(let j=0;j<4;j++)probe.tick(10.1)}')
    assert p.is_visible('#replay')
    p.locator('#replay').click()
    assert p.evaluate('probe.status()[4]')==4
   if k=='king' and n==0:
    p.evaluate('probe.tick(6.5);probe.run()');snap('windup')
    assert p.is_visible('#danger')
    p.evaluate('probe.tick(.55);probe.run()');snap('contact')
    assert p.evaluate('probe.status()[4]')==3
    p.evaluate('probe.tick(.06)')
    assert p.evaluate('probe.status()[4]')==3
    p.evaluate('probe.tick(6.90);probe.run()');snap('slam')
    assert p.evaluate('probe.status()[4]')==2
    p.evaluate('probe.tick(6.02);probe.run()');snap('timeout')
    assert p.evaluate('probe.status()[4]')==1
    p.evaluate('probe.tick(.08)')
    assert p.evaluate('probe.status()[4]')==1
    p.locator('#spells button').first.click()
    assert p.evaluate('probe.status()[3]')==3
   if k!='king':p.locator('#spells button').nth(n%5).click()
   if k=='lab' and n==10:
    p.evaluate('probe.draw(0)');snap('second')
   if k not in seen or (k=='king' and n==1):
    p.evaluate('probe.draw(0)');pair(p.evaluate('probe.status()[3]'));snap(k+str(n))
   p.evaluate('probe.pickRight()')
   assert p.is_visible('#spells') and not p.is_visible('#quiz')
   plays+=1
   if k not in seen or k=='king' and n==1:
    p.evaluate('probe.draw(1.38)');snap(k+str(n)+'-cast')
   p.evaluate('probe.tick(2.21)')
  elif k in ('lead','descend'):
   assert p.is_visible('#stick') and p.is_visible('#spells')
   p.evaluate('probe.tick(5)')
   assert p.evaluate('probe.time()')==0
   if k=='lead':
    p.evaluate('probe.run()');snap('ready')
    assert p.evaluate('torchUp()&&!classicPair()&&!newPair().some(Boolean)')
    box=p.locator('#stick').bounding_box()
    x=box['x']+box['width']/2;y=box['y']+box['height']/2
    touch=p.context.new_cdp_session(p)
    def drag(kind,points):
     touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    drag('touchStart',[dict(x=x,y=y)])
    drag('touchMove',[dict(x=x,y=y-29)])
    p.evaluate('probe.tick(.15)')
    drag('touchEnd',[])
    t=p.evaluate('probe.time()')
    assert t>0
    p.evaluate('probe.tick(2)')
    assert p.evaluate('probe.time()')==t
    p.keyboard.down('w');p.locator('#pause').click()
    p.locator('#resume').click();p.evaluate('probe.tick(2)')
    assert p.evaluate('probe.time()')==t
    p.keyboard.up('w')
   if k=='descend' and n==1:
    p.evaluate('probe.run()')
    assert p.evaluate('torchUp()&&!classicPair()&&!newPair().some(Boolean)')
   p.keyboard.down('ArrowUp')
   if k=='descend' and n==1:
    p.evaluate('probe.tick(2.31);probe.run()');snap('turn')
   p.evaluate('probe.step()')
   p.keyboard.up('ArrowUp')
  elif k=='rush':
   assert n==10 and p.is_visible('#spells') and not p.is_visible('#quiz')
   p.evaluate('probe.tick(2.8);probe.run()');pair(spell);snap('incoming')
   p.evaluate('probe.step()')
  elif k=='end':
   p.evaluate('probe.run()');snap(k)
   break
  else:
   if k in ('hDown','torch','cover'):assert p.is_visible('#spells')
   if k=='hKnock':assert assists==3 and n==7
   if k in ('hCall','mark','exit','mist','hDown'):
    p.evaluate('probe.tick(1.45);probe.run()');snap(k)
   if k=='cover' and n==1:
    p.evaluate('probe.run()');pair(spell)
   if k=='heal':
    for t in [0,1.5,2.6,3.18,4.25,5.6]:
     p.evaluate('t=>{probe.tick(t-probe.time());probe.run()}',t)
     people,sick=p.evaluate('[people(),sick()]')
     assert len(people)==len(sick)==4 and all(a!=b for a,b in zip(people,sick)),(t,people,sick)
     if t==3.18:snap('restore')
   if k=='hRain':p.evaluate('probe.run()');snap(k)
   p.evaluate('probe.step()')
  seen.add(k)
 assert k=='end' and plays==30
 assert not errors,errors
 print('All 30 encounters passed')
 p.close();b.close();serv.shutdown()
