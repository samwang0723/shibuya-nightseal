"""Run from project root. CHROME is optional. Use HD=1 for native UHD in docs/film."""
import os,base64,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
D=Path(os.environ.get('D','proof')).resolve()
if not os.getenv('HD'):D.mkdir(exist_ok=True)
os.chdir('docs');Path('film').mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def handle(self):
  try:super().handle()
  except (BrokenPipeError,ConnectionResetError):pass
with ThreadingHTTPServer(('127.0.0.1',0),H) as serv,sync_playwright() as pw:
 threading.Thread(target=serv.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':960,'height':540})
 p.on('pageerror',lambda e:print(e.stack))
 p.on('console',lambda m:print(m.type,m.text[:220]) if m.type in ('warning','error') else None)
 p.on('response',lambda r:print('HTTP',r.status,r.url) if r.status>=400 else None)
 ch=sys.argv[1];file=('ueno' if ch=='5' else 'hospital')+'/app.js'
 # Reframe the live stair pose in the review camera only.
 if ch=='6' and any(a.startswith('oda-') for a in sys.argv[2:]):
  def review(r):
   source=Path('hospital/film.js').read_text()
   camera="""if(window.reviewOda){
    const lead=stairFrame(0,0).lead
    const point=(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0),lead.angle+PI-.27).add(lead).toArray()
    if(window.reviewOda==='oda-hands')shot(...point(-.64,1.377,.547),...point(0,1.292,.46),2.05)
    else shot(...point(-.8,1.40,.83),...point(0,1.48,.30),1.35)
    view.visible=false
    for(const e of throng)e.p.visible=false
   }"""
   r.fulfill(body=source.replace('paint(time,flash+pop',camera+'\n paint(time,flash+pop'),content_type='application/javascript')
  p.route('**/hospital/film.js*',review)
 patch="""window.take=async(args)=>{
 let [scene,t,i=0]=args
 window.reviewOda=scene.startsWith('oda-')?scene:null
 if(window.reviewOda)scene='stairs'
 """+("const render=()=>film(scene,t,23+t,question());" if ch=='5' else "const render=()=>film(scene,t,24+t,i,scene==='king'?{spell:3,progress:t/20}:scene==='rush'?{spell:4}:{});")+"""
 if(location.search.includes('hd')){
 if(typeof zone==='function')materials.hospital(zone(scene))
 else render()
 if(typeof quality==='undefined'||quality!=='4k')setQuality('4k')
 for(let j=0;j<1200&&!materials.ready;j++)await new Promise(r=>setTimeout(r,100))
 render()
 if(can.width!==3840||can.height!==2160||!materials.ready)throw Error('HD '+can.width+'x'+can.height+' '+materials.ready)
 }else render()
 return can.toDataURL('image/jpeg',.945).split(',')[1]
}"""
 p.route('**/'+file+'*',lambda r:r.fulfill(body=Path(file).read_text().replace('requestAnimationFrame(frame)','void 0')+'\n'+patch,content_type='application/javascript'))
 p.goto('http://127.0.0.1:'+str(serv.server_port)+'/?chapter='+ch+'&v=40'+('&hd' if os.getenv('HD') else ''),wait_until='domcontentloaded',timeout=180000)
 p.wait_for_function('!!window.take',timeout=160000)
 for arg in sys.argv[2:]:
  name,*nums=arg.split(',')
  d=p.evaluate('x=>take(x)',[name]+list(map(float,nums)))
  path=(Path('film') if os.getenv('HD') else D)/('C'+ch+'-'+arg.replace(',','-')+'.jpg')
  path.write_bytes(base64.b64decode(d));print(path.name,flush=True)
 p.close();b.close();serv.shutdown()
