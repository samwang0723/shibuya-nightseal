"""Offline fitting camera. No game entry point, input, release files or public routes."""
import base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'production/concepts/06'
DOCS = ROOT / 'docs'
OUT = Path(os.getenv('D', ART / 'study')).resolve()
OUT.mkdir(parents=True, exist_ok=True)
VIEW = """
import {film} from './hospital/film.js?v=34'
import {cam,can,main,group,paint,present,dims} from './engine.js?v=33'
import {officer} from './oda.js?v=33'
import {visitShrine} from './prologue.js?v=33'
import {heroMetres} from './sequence.js?v=31'
let partner,pose
// Keep the two scale references in this viewer only. Their rig scale is
// identical to the run across the helipad, both feet on the laboratory floor.
function fit(t){
 film('collect',1,t)
 if(!partner){partner=group(main);pose=officer(partner)}
 partner.visible=true
 visitShrine(-2.23,2.1,.6,t,false,0,heroMetres)
 pose(0,t,false,{blocking:true,x:-2.31,z:.21,yaw:1})
 cam.position.set(1.18,1.31,3.55)
 cam.rotation.set(-.107,Math.atan2(3.53,2.43),0,'YXZ')
 dims.f=dims.h*1.51
 paint(t,0,undefined,0,true);present()
 partner.visible=false
}
window.snap=([shot,t,i])=>{
 if(shot==='scale')fit(t)
 else film(shot,t,24+t,i)
 return can.toDataURL('image/jpeg',.94).split(',')[1]
}
"""
# Separate art provider, limited to this loopback camera. The public chapter
# never imports this module and never receives the concept files.
SAMPLES = """
import {material} from './maps.js?source'
async function load(key){
 const img=new Image()
 img.src='./'+key+'.png'
 await img.decode()
 return material(img,key)
}
export const ink=await load('ink'),roofArt=await load('roof')
export const stairsArt=await load('stair'),labArt=await load('lab')
export const setsReady=true
"""
class Camera(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        url = self.path.split('?')[0]
        if url == '/':
            page = (DOCS / 'index.html').read_text()
            assert 'boot.js?v=34' in page
            return self.send('text/html', page.replace('boot.js?v=34','viewer.js').encode())
        if url == '/viewer.js':
            return self.send('application/javascript', VIEW.encode())
        if self.path == '/hospital/maps.js?v=34':
            return self.send('application/javascript', SAMPLES.encode())
        if url in ('/ink.png', '/roof.png', '/stair.png', '/lab.png'):
            return self.send('image/png', (ART / url[1:]).read_bytes())
        return super().do_GET()

    def send(self, mime, data):
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass

def reel(render):
    sequence = [('mark',0,4,0),('sprint',1,4.54,0),('descend',.02,1.74,0),
                ('cover',.04,1.84,3),('breach',.18,3.57,0),('lab',0,1.38,0),
                ('collect',0,2.54,0),('cure',1.06,5.63,0)]
    fps = 18
    args = ['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe',
            '-framerate',str(fps),'-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt',
            'yuv420p','-c:v','libx264','-threads','3','-preset','fast','-crf','16',
            '-movflags','+faststart',str(OUT / 'chapter06-model-test.mp4')]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as proc:
        for shot, start, end, flight in sequence:
            print(shot, flush=True)
            for j in range(round((end-start)*fps)):
                proc.stdin.write(render(shot, start+j/fps, flight))
    if proc.returncode:
        raise RuntimeError('Model test render failed')

def run():
    handler = partial(Camera, directory=str(DOCS))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as host, sync_playwright() as pw:
        threading.Thread(target=host.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=[
            '--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader',
            '--disable-dev-shm-usage'])
        phone = os.getenv('PHONE')
        viewport = dict(width=844,height=390) if phone else dict(width=960,height=540)
        device = dict(user_agent='Mozilla/5.0 (iPhone) AppleWebKit/605.1.15',has_touch=True) if phone else {}
        page = browser.new_page(viewport=viewport, **device)
        errors = []
        page.on('pageerror',lambda e:errors.append(e.stack))
        page.on('response',lambda r:errors.append((r.status,r.url)) if r.status >= 400 else None)
        page.goto(f'http://127.0.0.1:{host.server_port}/?chapter=6',wait_until='domcontentloaded')
        page.wait_for_function('typeof window.snap==="function"',timeout=120000)
        def render(shot, t, i=0):
            result = page.evaluate('x=>snap(x)',[shot,t,i])
            assert not errors, errors
            return base64.b64decode(result)
        if '--reel' in sys.argv:
            reel(render)
        else:
            shots = sys.argv[1:] or ['mark,1.48','mark,2.46','mark,3.83','cure,2.25','cure,5.46',
                                    'sprint,2.24','stairs,1,0','breach,1.49','lab,1']
            for spec in shots:
                key, t, *rest = spec.split(',')
                data = render(key, float(t), int(rest[0]) if rest else 0)
                path = OUT / (spec.replace(',','-')+'.jpg')
                path.write_bytes(data)
                print(path.name, flush=True)
        browser.close()
        host.shutdown()

if __name__ == '__main__':
    run()
