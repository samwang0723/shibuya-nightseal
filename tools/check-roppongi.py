"""Exercise the chapter 4 entry point through evacuation in Chromium.

python tools/check-roppongi.py /tmp/nightseal-shots [--desktop]
Requires Playwright and Chromium. CHROME can point to a local Chromium.
Only intercept requests in this local test. No debug API ships in the game.
"""
import argparse
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / "docs"

# Check the actual skinned boot and trouser vertices after the GLB's bone
# lengths, scale, ankle offset and walking blend have all been applied.
BOOT_CHECK = """
import {steps, deck, treadDepth, boardingBeats} from './sequence.js'
window.verifyBoots = () => {
  const legs=[], point=new Vector3()
  for(let i=0;i<data.count;i++)if(data.rest[4*i+1]/16000<.94)legs.push(6*i)
  // Allow for the projecting nosing, anti-slip ribs and the door sill.
  const edges=steps.map(([x])=>x-treadDepth/2-.01)
  const top=[0,steps[0][1]+.003,steps[1][1]+.003,deck+.001]
  const clearance=top.map(()=>Infinity)
  for(let frame=-126;frame<834;frame++){
    const t=boardingBeats[1]+frame/240
    boardHero(t,-8.4,.2)
    actor.updateWorldMatrix(true,false)
    for(const i of legs){
      const {x,y,z}=point.fromArray(vertices,i).applyMatrix4(actor.matrixWorld)
      const level=x>=-1.24?3:x>=edges[1]?2:x>=edges[0]?1:0
      if(!Number.isFinite(x+y+z)||y<top[level]-1e-5)
        throw Error('Boarding at '+t+'s, vertex '+i/6+' below level '+level+': '+y)
      clearance[level]=Math.min(clearance[level],y-top[level])
    }
  }
  if(clearance.some(d=>d>.01))throw Error('Missed tread: '+clearance)
  return clearance.map(d=>Math.round(d*1000))
}
"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS), **kwargs)

    def log_message(self, *args):
        pass


def check(browser, url, options):
    phone = not options.desktop
    page = browser.new_page(
        viewport=dict(width=960 if phone else 1280, height=441 if phone else 720),
        is_mobile=phone, has_touch=phone,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148" if phone else None,
    )
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if "Using standard texture" in m.text else None)
    page.add_init_script("localStorage.setItem('nightseal-language','zh-Hant')")
    src = (DOCS / "game.js").read_text()
    # Run normal startup, driving simulation updates from a high precision
    # fixed clock rather than tying these assertions to host rendering speed.
    init, marker, tail = src.rpartition("requestAnimationFrame(frame)")
    assert marker
    hooks = """
    window.qa={
      get line(){return captionKey},
      replayFlight(){stateTo('evac');route.escape=route.lift=0;streetText();dialogue(flight,0,1)},
      step(n) { for(let i=0;i<n;i++)advance(.05,.05); if(!n)draw();return state },
      until(next) {
        for(let i=0;i<900&&state!==next;i++)advance(.05,.05)
        if(state!==next)throw Error(state+' did not reach '+next)
      },
      answer(){submitAnswer(run.active.product)},
      // Sample the antenna against nearby sky on the same scanline. A
      // rectangular amber tint used to darken the blue channel by ~36/255.
      checkSky(){
        const w=can.width,h=can.height,s=1.22*Math.max(w,h*16/9)
        const k=(age-skyCut)/6.7
        const x=u=>Math.round(w/2+s*(.086-.073*k+u/4096-.5))
        const y=v=>Math.round(h/2+s*((v/2304-.5)*9/16-Math.min(.045,9/32-h/(2*s)-.001)))
        function sample(u,v,r,b,channel){
          const a=can.getContext('2d').getImageData(x(u),y(v),x(r)-x(u),y(b)-y(v)).data
          let total=0
          for(let j=channel;j<a.length;j+=4)total+=a[j]
          return Math.round(4*total/a.length)
        }
        const near=sample(2572,682,2586,703,2),far=sample(2531,682,2545,703,2)
        const red=sample(2584,904,2600,1083,0),blue=sample(2584,904,2600,1083,2)
        if(Math.abs(near-far)>14||red>249||red-blue<50)
          throw Error('Aerial tint or clipping: '+[near,far,red,blue])
        return [near,far,red,blue]
      },
      get ready(){return materials.ready},
      get info(){return [state,run.hp,route?.master?.hp,accelerated()]},
      get dry(){return route?.master==null&&state==='quiz'}
    }
    """
    page.route("**/game.js*", lambda r: r.fulfill(body=init+tail+hooks, content_type="text/javascript"))
    hero = (DOCS / "prologue.js").read_text()
    page.route("**/prologue.js*", lambda r: r.fulfill(body=hero+BOOT_CHECK, content_type="text/javascript"))
    page.goto(url+"?chapter=4")
    page.wait_for_function("!!window.qa")
    ev = page.evaluate
    # Changing the rest of the HUD must not hide or displace Settings.
    assert ev("""()=>{
      const mode=document.body.dataset.mode,gear=document.getElementById('pause')
      const states=['ready','story','bite','lost','boarding','echo','win','blackout','meet','cover',
                    'crossfade','avenue','quiz','summon','fallen','evac','avenueEnd']
      try{
        const initial=gear.getBoundingClientRect()
        return states.every(s=>{
          document.body.dataset.mode=s
          const r=gear.getBoundingClientRect()
          return r.width>0&&r.right===initial.right&&r.top===initial.top&&r.right>innerWidth*.85&&
            getComputedStyle(gear.parentElement).opacity==='1'&&
            gear.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })
      }finally{document.body.dataset.mode=mode}
    }""")

    def click(locator):
        locator.tap() if phone else locator.click()

    def snap(name):
        page.wait_for_function("qa.ready")
        ev("qa.step(0)")
        status = ev("qa.info")
        assert status[3] and not errors, (status, errors)
        page.screenshot(path=options.output / (name+".jpg"), quality=94)
        print(name, status, flush=True)

    click(page.locator("#goOut"))
    snap("entrance")
    click(page.locator("#guide"))
    ev("qa.step(34)")
    snap("approach")
    ev("qa.until('quiz');qa.step(0)")
    snap("horde")
    for i in range(10):
        if not ev("qa.dry"):
            break
        ev("qa.answer();qa.step(57)")
    assert ev("qa.info[0]") == "summon"
    ev("qa.step(103)")
    snap("summon")
    ev("qa.until('quiz')")
    for i in range(7):
        ev("qa.until('strike')")
        ev("qa.until('cast')" if i == 6 else "qa.until('quiz')")
    assert ev("qa.info[1]") == 30
    ev("qa.step(15)")
    snap("counter")
    ev("qa.until('quiz')")
    assert ev("qa.info[2]") == 70
    for spell, hp in [(0,60),(2,40),(1,10),(0,0)]:
        click(page.locator(".spell").nth(spell))
        ev("qa.answer();qa.step(57)")
        assert ev("qa.info[2]") == hp
        if hp:
            ev("qa.until('quiz')")
    ev("qa.until('evac')")
    print("Minimum boot clearance in mm, road to deck", ev("verifyBoots()"), flush=True)
    last = 0
    for tick in [59,87,94,104,118,124,135,146,162,184,197,211,248,312,376,450,512,596,676,749,836,954,1042]:
        ev(f"qa.step({tick-last})")
        snap(f"flight-{tick:03d}")
        if tick == 954:
            print("Sky B (near, far), tower R and B", ev("qa.checkSky()"), flush=True)
        last=tick
    assert ev("qa.info[0]") == "avenueEnd"
    assert page.locator("#toUeno").is_visible()
    ev("qa.replayFlight()")
    click(page.locator("#pause"))
    assert page.locator("#settings").is_visible()
    click(page.locator("#resume"))
    for key in ["odaAsk","heroReply","odaRadio","radioEcho","odaWhere","uenoNow","odaWho","seekAbbot","divert"]:
        click(page.locator("#advance"))
        assert ev("qa.line") == key
    ev("qa.step(36)")  # Last line is still playing as the helicopter lifts off.
    click(page.locator("#fast"))
    assert ev("qa.line") == "" and page.locator("#fast").is_hidden()
    click(page.locator("#advance"))
    assert ev("qa.info[0]") == "avenueEnd"
    ev("qa.replayFlight();qa.step(250)")
    click(page.locator("#fast"))
    assert ev("qa.step(5)==='evac'&&!qa.line")
    ev("qa.until('avenueEnd')")
    assert page.locator("#advance").is_hidden()
    click(page.locator("#goOut"))
    assert ev("qa.info[0]") == "ready"
    assert not page.locator("#toUeno").is_visible()
    assert not errors, errors


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--desktop",action="store_true")
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1",0),Handler) as server, sync_playwright() as play:
        Thread(target=server.serve_forever,daemon=True).start()
        chromium=play.chromium.launch(executable_path=os.getenv("CHROME"),
            args=["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--disable-dev-shm-usage"])
        try:
            check(chromium, f"http://127.0.0.1:{server.server_port}/", args)
        finally:
            chromium.close()
            server.shutdown()
