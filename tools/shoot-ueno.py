"""Reproduce the UHD stills from the game camera with full-resolution atlases.
Set CHROME to a Chromium executable. Pass optional shot names without 4k.jpg.
Only the local capture page has access to the stage clock.
"""
import sys,os,base64,threading,functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
docs=Path(__file__).resolve().parents[1]/'docs'
shots={
    'landing':['arrive',4.03,False],
    'depart':['depart',5.6,False],
    'abbot':['uKnock',3.74,False],
    'hero':['uWhich',1.8,False],
    'court':['uWord',2.3,False],
    'ink':['cast',1.07,False],
    'kotodama':['cast',1.46,False],
    'ready':['cast',.425,True],
    'prajna':['cast',.685,True],
    'gesture':['hands',0,False],
    'palms':['hands',0,True],
}
script="""
import {film} from './ueno/film.js?v=37'
import {gesture} from './ueno/hands.js?v=37'
import {view,city,main,cam,xy,paint,present,materials,can,accelerated,setQuality} from './engine.js?v=27'
const css=document.createElement('link')
css.href='./ueno/style.css?v=27'
css.rel='stylesheet'
await new Promise(resolve=>{css.onload=resolve;document.head.append(css)})
await document.fonts.load('bold 90px Ueno','兔')
film('title',0,0)
window.ready=()=>materials.ready&&materials.total===materials.loaded&&accelerated()
const neutral=xy(undefined,0,0,-5,20,10,0,0x484f5b,0,undefined,16)
// Only the two isolated poses have a neutral backdrop and no spell bloom.
// Sample above the cuffs, skipping the grey background and dark ink.
function checkHandLighting(){
 const w=can.width/2,h=can.height/2
 const [left,right]=[0,w].map(x=>{
  const {data}=can.getContext('2d').getImageData(x,0,w,h)
  let r=0,g=0,b=0,count=0
  for(let i=0;i<data.length;i+=4){
   if(data[i]<=105)continue
   r+=data[i];g+=data[i+1];b+=data[i+2];count++
  }
  if(count<w*h*.03)throw Error('Missing hand in neutral frame')
  return [r/count,g/count,b/count]
 })
 if(left.some((v,i)=>Math.abs(v-right[i])>12))
  throw Error('Mismatched neutral hand colours '+left+' vs '+right)
}
window.shot=(key,t,strong)=>{
 setQuality('4k')
 neutral.visible=key==='hands'
 city.visible=!neutral.visible
 if(key==='hands'){
  for(const object of main.children)object.visible=object===neutral
  cam.position.set(0,0,0);cam.rotation.set(0,0,0)
  gesture(true,strong,.32,0)
  for(const hand of view.children.find(group=>group.visible).children){
   hand.position.set(0,0,-12)
   hand.scale.setScalar(strong?6.07:7.45)
   hand.rotation.set(0,0,0)
  }
  paint(1,0,[255,255,255],0,true)
  present()
  checkHandLighting()
 }else film(key,t,10+t,{strong})
 if(can.width!==3840||can.height!==2160||!accelerated())throw Error('Missing UHD render')
 return can.toDataURL('image/jpeg',key==='hands'?.98:.96)
}
"""
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(docs)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as play:
    browser=play.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=960,height=540))
    page.on('pageerror',lambda e:print(e.stack))
    page.route('**/boot.js*',lambda r:r.fulfill(body=script,content_type='application/javascript'))
    page.goto('http://127.0.0.1:'+str(server.server_port)+'/?chapter=5&v=42')
    page.wait_for_function('window.ready?.()',timeout=120000)
    for name,params in shots.items():
        if len(sys.argv)>1 and name not in sys.argv[1:]:continue
        data=page.evaluate('args=>shot(...args)',params)
        path=docs/'ueno'/(name+'4k.jpg')
        path.write_bytes(base64.b64decode(data.split(',')[1]))
        print(path.name,path.stat().st_size,flush=True)
    browser.close()
server.shutdown()
