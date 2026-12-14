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
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.on('console',lambda m:print(m.type,m.text[:220]) if m.type in ('warning','error') else None)
 p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)

 patch='''window.probe={
  tick,enter,step(){tick(.01);tick(act().seconds+.2)},
  run(){frame(prev)},
  status(){return [key,round?.done,round?.assists,spell,round?.life,language]},
  draw(k){film(key,elapsed,clock,act().i,casting?{...casting,clock:k}:{done:round?.done||0})},
  pickRight(){let q=puzzle(round,spell);$('choices').children[q.choices.indexOf(q.answer)].click()}
 }'''
 p.route('**/hospital/app.js*',lambda r:r.fulfill(body=Path('hospital/app.js').read_text().replace('requestAnimationFrame(frame)','void 0')+'\n'+patch,content_type='application/javascript'))
 p.goto('http://127.0.0.1:'+str(serv.server_port)+'/?chapter=6&v=35',wait_until='domcontentloaded',timeout=180000)
 p.wait_for_function('!!window.probe',timeout=140000)
 def snap(k):
  p.screenshot(path=str(D/('QA-'+k+'.jpg')),quality=95)
 snap('start')
 p.locator('#land').click()
 p.locator('#hud .language').click()
 p.locator('[data-lang=ja]').click()
 print('after language',p.evaluate('probe.status()'))
 p.locator('#pause').click()
 p.locator('#resume').click()
 plays=0
 seen=set()
 for i in range(113):
  k,n,assists,spell,hp,lang=p.evaluate('probe.status()')
  print(k,n,assists,spell,hp,lang)
  if k in ('stairs','lab','king'):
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
    p.locator('#arts button').first.click()
    assert p.evaluate('probe.status()[3]')==3
   if k!='king':p.locator('#arts button').nth(n%5).click()
   if k not in seen or (k=='king' and n==1):
    p.evaluate('probe.draw(0)');snap(k+str(n))
   p.evaluate('probe.pickRight()')
   plays+=1
   if k not in seen or k=='king' and n==1:
    p.evaluate('probe.draw(1.38)');snap(k+str(n)+'-cast')
   p.evaluate('probe.tick(2.21)')
  elif k=='end':
   p.evaluate('probe.run()');snap(k)
   break
  else:
   if k=='hKnock':assert assists==3 and n==7
   if k=='hRain':p.evaluate('probe.run()');snap(k)
   p.evaluate('probe.step()')
  seen.add(k)
 assert k=='end' and plays==30
 assert not errors,errors
 print('All 30 encounters passed')
 p.close();b.close();serv.shutdown()
