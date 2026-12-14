"""Capture story beats from the UHD framebuffer. Optionally specify chapter numbers 2, 3 or 5."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,threading,sys,base64
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1]/'docs')
D=Path('review')
D.mkdir(exist_ok=True)
shots={'2':{3.45:'Satsuki'}, '3':{1.26:'Oda',9.1:'Rest'}, '5':{3.35:'Ueno'}}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def handle(self):
  try:super().handle()
  except (BrokenPipeError,ConnectionResetError):pass
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 for c in sys.argv[1:] or shots:
  p=b.new_page(viewport={'width':1280,'height':720})
  p.on('pageerror',lambda e:print(e.stack,flush=True))
  p.on('console',lambda m:print(m.text[:180]) if m.type in ('error','log') else None)
  file='ueno/app.js' if c=='5' else 'game.js'
  if c=='3':p.route('**/keyaki.js*',lambda r:r.fulfill(body=Path('keyaki.js').read_text().replace('performance.now()+3','performance.now()+60000'),content_type='application/javascript'))
  init={
 '5':"""film('exit',t,7.74+t,question());""",
 '3':"""if(state==='meet'){toStreet(false,false);route.s=32.75;route.guide=35.83;route.pace=0;materials.avenue(32.75);stateTo('cover')}
  route.fight=t;elapsed=30+t;yaw=.387;pitch=-.15-.122*smooth((t-4)/2.35);age=t;draw();""",
 '2':"""if(!duel){materials.onTrain();duelMode(true);run=redTrial();Object.assign(passage,{opened:2,turn:.01,x:0,s:womanAt-3.24,progress:[1,1]});arrival=20}
  stateTo(t<5?'ambush':'relief');age=t;elapsed=30+t;clock=0;if(t>=5)run.done=10;draw()"""
  }[c]
  patch="""window.probeFrame=async (t)=>{
   if(!window.prepared){window.prepared=true;setQuality('4k');"""+init+"""
    for(let i=0;!materials.ready&&i<700;i++)await new Promise(r=>setTimeout(r,100))
   }
   """+init+"""
   if(can.width!==3840||can.height!==2160||!materials.ready)throw Error('canvas or materials');return can.toDataURL('image/jpeg',.96).split(',')[1]
  }"""
  p.route('**/'+file+'*',lambda route:route.fulfill(body=Path(file).read_text().replace('requestAnimationFrame(frame)','void 0')+patch,content_type='application/javascript'))
  p.goto('http://127.0.0.1:'+str(server.server_port)+'/?chapter='+c+'&v=31',wait_until='domcontentloaded')
  p.wait_for_function('!!window.probeFrame',timeout=120000)
  for t,name in shots[c].items():
   data=p.evaluate('args=>probeFrame(args)',t)
   out=D/(name+'-4k.jpg')
   out.write_bytes(base64.b64decode(data));print(out.name,flush=True)
  p.close()
 b.close();server.shutdown()
