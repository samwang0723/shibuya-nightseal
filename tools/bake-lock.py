from pathlib import Path
import base64,subprocess,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({'executable_path':sys.argv[1]} if len(sys.argv)>1 else {}))
    page=browser.new_page()
    script=Path('tools/lock-screen.mjs').read_text().replace('export function','function')
    result=page.evaluate("()=>{"+script+"\nconst canvas=document.createElement('canvas');paint(canvas);return canvas.toDataURL().split(',')[1]}")
    browser.close()
target='docs/art/chapter02/lock.webp'
subprocess.run(['magick','png:-','-quality','98',target],input=base64.b64decode(result),check=True)
subprocess.run(['magick',target,'-resize','1024x','-quality','97','docs/art/lock.webp'],check=True)
