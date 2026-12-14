"""Verify the actual rendered fonts on cold chapter entry in landscape Chromium."""
import os,threading,functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
docs=Path(__file__).resolve().parents[1]/'docs'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(docs))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for lang in ['zh-Hant','ja','en','zh-Hans']:
        for chapter in range(1,6):
            page=browser.new_page(viewport=dict(width=844,height=390),is_mobile=True)
            page.add_init_script(f"localStorage.setItem('nightseal-language','{lang}')")
            held=[]
            page.route('**/fonts/Iansui.woff2*',lambda route:held.append(route))
            page.route('**/game.js*',lambda r:r.fulfill(body='',content_type='application/javascript'))
            page.route('**/ueno/app.js*',lambda r:r.fulfill(body='',content_type='application/javascript'))
            page.goto(f'http://127.0.0.1:{server.server_port}/?chapter={chapter}',wait_until='commit')
            page.wait_for_selector('#loadProgress')
            assert not page.locator('#loading div').is_visible()
            while not held:page.wait_for_timeout(20)
            held[0].continue_()
            page.wait_for_selector('#loading div')
            session=page.context.new_cdp_session(page)
            session.send('DOM.enable')
            session.send('CSS.enable')
            root=session.send('DOM.getDocument')['root']['nodeId']
            names=set()
            for selector in ['div','span']+(['p'] if chapter==1 else []):
                node=session.send('DOM.querySelector',dict(nodeId=root,selector='#loading '+selector))
                fonts=session.send('CSS.getPlatformFontsForNode',node)['fonts']
                assert fonts and all(f['isCustomFont'] for f in fonts),fonts
                names.update(f['familyName'] for f in fonts)
            print(lang,chapter,names,flush=True)
            if lang!='zh-Hans':assert names=={'Iansui'}
            page.close()
    browser.close()
    server.shutdown()
