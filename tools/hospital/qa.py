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
 p.on('request',lambda r:errors.append(r.url) if '/ueno/ink.js' in r.url else None)
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.on('console',lambda m:print(m.type,m.text[:220]) if m.type in ('warning','error') else None)
 p.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)

 patch='''window.probe={
  jump(k){enter(route.findIndex(a=>a.key===k))},
  tick,enter,time:()=>elapsed,step(){tick(.01);tick(act().seconds+.2)},
  run(){frame(prev)},
  returnToDawn(){enter(route.findIndex(a=>a.key==='heal'));frame(prev)},
  actor(root,draws){
   function visible(node){
    for(let q=node;q;q=q.parent)if(!q.visible)return false
    return true
   }
   if(!visible(root))return 'hidden'
   return draws.length&&draws.every(({o})=>visible(o)&&!(o.flags&12)&&o.opacity===1)?'opaque':'invalid'
  },
  status(){return [key,round?.done,round?.assists,spell,round?.life,language]},
  draw(k){film(key,elapsed,clock,act().i,casting?{...casting,clock:k}:{spell,sinceEntry,done:round?.done||0})},
  castFrame(t){
   if(!casting)throw Error('Expected a cast after the correct answer')
   this.draw(t)
   return [casting.spell,goldenPalms()]
  },
  pickRight(){let q=puzzle(round,spell);$('answers').children[q.choices.indexOf(q.answer)].click()}
 }'''
 # Inspect actual scene nodes after drawing, without shipping test hooks.
 def inspect_module(path,probe):
  p.route('**/'+path+'?*',lambda r:r.fulfill(body=Path(path).read_text()+'\n'+probe,content_type='application/javascript'))
 inspect_module('actors.js','window.classicPair=()=>view.visible?rigs.filter(r=>r.root.visible).length:0')
 inspect_module('ueno/hands.js','''
 window.newPair=()=>view.visible?[word,palm].map(pair=>pair.root.visible?pair.hands.length:0):[0,0]
 window.goldenPalms=()=>apparition.visible?apparition.children.map(o=>view.visible&&o.visible&&o.count>0&&o.opacity>0):[]
 ''')
 inspect_module('phone.js','window.torchUp=()=>view.visible&&pivot.visible')
 inspect_module('hospital/survivors.js','window.civilians=()=>people.map(e=>probe.actor(e.root,e.draws))')
 inspect_module('hospital/film.js','window.sick=()=>throng.map(e=>probe.actor(e.p,e.draws))')
 def street_cast(t):
  # Match commuter, student and staff to the actual hospital crowd slots.
  # Inspect all ten infected, including the seven slots absent from the street.
  humans,sick=p.evaluate('[civilians(),sick()]')
  expected=['hidden']*3
  infected=['hidden']*10
  if t is not None:
   for i,(slot,change) in enumerate(((0,3.02),(1,3.89),(3,1.65))):
    if t>=change:expected[i]='opaque'
    else:infected[slot]='opaque'
  assert (humans,sick)==(expected,infected),(t,humans,sick)
 def pair(spell):
  visible=p.evaluate('[classicPair(),...newPair(),torchUp()]')
  assert visible==[2 if spell<3 else 0,2 if spell==3 else 0,2 if spell==4 else 0,False],visible
  assert p.evaluate('goldenPalms()')==[]
 p.route('**/hospital/app.js*',lambda r:r.fulfill(body=Path('hospital/app.js').read_text().replace('requestAnimationFrame(frame)','void 0')+'\n'+patch,content_type='application/javascript'))
 p.goto('http://127.0.0.1:'+str(serv.server_port)+'/?chapter=6&v=46',wait_until='domcontentloaded',timeout=180000)
 p.wait_for_function('!!window.probe',timeout=140000)
 def snap(k):
  p.evaluate("Promise.all(document.getAnimations().filter(a=>a.effect.target.id==='quiz').map(a=>a.finished))")
  p.screenshot(path=str(D/('QA-'+k+'.jpg')),quality=95)
 assert p.evaluate("async()=> (await import('./engine.js?v=33')).accelerated()")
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
    # All five slots must show distinct painted frames, including the two
    # learned spells. A missing rule can silently repeat the first talisman.
    icons=p.locator('#spells .disc i').evaluate_all('''items=>items.map(icon=>{
     const style=getComputedStyle(icon)
     return [icon.hasChildNodes(),style.backgroundImage,style.backgroundPosition]
    })''')
    assert all(not children and src.startswith('url(') for children,src,_ in icons),icons
    assert len({(src,pos) for _,src,pos in icons})==5,icons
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
   if k!='king':
    # The fourth stair encounter is covered by Oda.
    p.locator('#spells button').nth(3 if k=='stairs' and n==2 else n%5).click()
   if k=='lab' and n==10:
    p.evaluate('probe.draw(0)');snap('second')
   if k not in seen or (k=='king' and n==1):
    p.evaluate('probe.draw(0)');pair(p.evaluate('probe.status()[3]'));snap(k+str(n))
   p.evaluate('probe.pickRight()')
   assert p.is_visible('#spells') and not p.is_visible('#quiz')
   if p.evaluate("probe.status()[3]")>=3:assert not p.is_visible("#castName")
   plays+=1
   # The first two boss casts are word and palm. On the stairs and in
   # the lab the fifth opponent gets the palm selected above.
   if (k=='king' and n in (0,1)) or (k!='king' and n==4):
    expected=3 if n==0 else 4
    for t in (.57,.685,.79,1.16):
     active,visible=p.evaluate('t=>probe.castFrame(t)',t)
     assert active==expected and visible==([True] if expected==4 and t<1.13 else []),(k,n,t,active,visible)
     if expected==4 and t==.685:snap(k+'-palm-impact')
   if (k=='king' and n==0) or (k=='stairs' and n==2) or (k=='lab' and n==3):
    assert p.evaluate('probe.castFrame(1.45)')==[3,[]]
    snap(k+'-shockwave')
   if k not in seen or k=='king' and n==1:
    p.evaluate('probe.draw(1.38)');snap(k+str(n)+'-cast')
   p.evaluate('probe.tick(2.21)')
  elif k in ('lead','descend'):
   assert p.is_visible('#stick') and p.is_visible('#spells')
   assert p.is_hidden('#fast') and p.is_hidden('#advance')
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
   p.evaluate('probe.run()');street_cast(6.2);snap(k)
   break
  else:
   if k in ('hDown','torch','cover'):assert p.is_visible('#spells')
   if k=='hKnock':assert assists==3 and n==7
   if k in ('hCall','mark','exit','mist','hDown'):
    p.evaluate('probe.tick(1.45);probe.run()');snap(k)
   if k=='cover' and n==1:
    p.evaluate('probe.run()');pair(spell)
   if k=='heal':
    for t in [0,1.64,1.65,1.66,3.01,3.02,3.03,3.18,3.88,3.89,3.90,5.6]:
     p.evaluate('t=>{probe.tick(t-probe.time());probe.run()}',t)
     street_cast(t)
     if t==3.18:snap('restore')
   if k in ('hHome','hSaved','hTogether'):
    p.evaluate('probe.tick(1);probe.run()');street_cast(6.2);snap(k)
   if k=='hRain':p.evaluate('probe.run()');snap(k)
   if k in ('mark','cure'):
    assert p.is_visible('#fast')
    p.locator('#advance').tap()
    assert p.evaluate('probe.status()[0]')==('hAsk' if k=='mark' else 'hClear')
   else:p.evaluate('probe.step()')
  seen.add(k)
 assert k=='end' and plays==30
 assert {'heal','hHome','hSaved','hTogether'}<=seen
 p.locator('#replay').click()
 assert p.evaluate('probe.status()[0]')=='ring'
 p.evaluate('probe.run()');street_cast(None)
 for source,target in [('ring','approach'),('hCall','approach'),('mark','approach'),
                       ('board','lift'),('hTruth','lift'),('cure','lift'),('hRain','lift')]:
  p.evaluate("key=>probe.jump(key)",source)
  p.locator('#fast').tap()
  assert p.evaluate('probe.status()[0]')==target
  assert p.is_hidden('#fast') and p.is_visible('#advance')
 p.evaluate('probe.returnToDawn()');street_cast(0)
 p.evaluate('probe.tick(5.6);probe.run()');street_cast(5.6)
 assert not errors,errors
 print('All 30 encounters passed')
 p.close();b.close();serv.shutdown()
