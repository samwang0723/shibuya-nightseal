from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROME'))
 page=browser.new_page()
 page.add_script_tag(path='tools/hospital/atlas.js')
 for sub,data in zip(['chapter06','mobile',''],page.evaluate('paintWard()')):
  (Path('docs/art')/sub).mkdir(exist_ok=True)
  (Path('docs/art')/sub/'ward.webp').write_bytes(base64.b64decode(data))
 browser.close()
