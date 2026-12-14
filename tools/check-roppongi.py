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
      step(n) { for(let i=0;i<n;i++)advance(.05,.05); draw();return state },
      until(next) {
        for(let i=0;i<900&&state!==next;i++)advance(.05,.05)
        if(state!==next)throw Error(state+' did not reach '+next)
      },
      answer(){submitAnswer(run.active.product)},
      get ready(){return materials.ready},
      get info(){return [state,run.hp,route?.master?.hp,accelerated()]},
      get dry(){return route?.master==null&&state==='quiz'}
    }
    """
    page.route("**/game.js*", lambda r: r.fulfill(body=init+tail+hooks, content_type="text/javascript"))
    page.goto(url+"?chapter=4")
    page.wait_for_function("!!window.qa")
    ev = page.evaluate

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
    last = 0
    for tick in [59,87,94,104,118,124,135,146,162,184,197,211,248,312,376,450,512,622]:
        ev(f"qa.step({tick-last})")
        snap(f"flight-{tick:03d}")
        last=tick
    assert ev("qa.info[0]") == "avenueEnd"
    click(page.locator("#goOut"))
    assert ev("qa.info[0]") == "ready"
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
