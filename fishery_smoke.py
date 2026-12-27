"""WebKit mountain river test with a baited starter rod."""
import json
import os
from playwright.sync_api import sync_playwright

url = os.getenv("WILDERLAND_URL", "http://127.0.0.1:3000/")
saved = dict(seed=732,x=-31,z=-97,yaw=3.14159265,hour=9,seen=[],changes={},pins=[],
             life=dict(bag=dict(rod=1, bait=2), gear=dict(rod="rod"), baited=True,
                       hp=100,food=88,energy=100,chill=0,stations={},harvests=0))
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    page = browser.new_page(viewport={"width":932,"height":480},is_mobile=True,has_touch=True)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("""if(location.protocol.startsWith('http')&&!localStorage.getItem('wild.1.732'))
        localStorage.setItem('wild.1.732',JSON.stringify(%s))"""%json.dumps(saved))
    page.goto(url + "?inspect&weather=clear&hour=9")
    page.wait_for_function("window.wilderland?.frames>=4")
    print(page.evaluate("[wilderland.region,wilderland.targets]"),flush=True)
    for i in range(10):
        if "Ice char" in page.inner_text("#interact"):
            break
        page.tap("#cycle")
        page.wait_for_timeout(800)
    assert "Ice char" in page.inner_text("#interact")
    page.tap("#interact")
    page.wait_for_function("wilderland.job !== undefined")
    page.wait_for_function("f=>wilderland.frames>=f+4",arg=page.evaluate("wilderland.frames"))
    page.screenshot(path="review/IceChar.jpg",quality=95)
    page.wait_for_function('document.querySelector("#interact").classList.contains("bite")')
    page.tap("#interact")
    page.wait_for_function("wilderland.life.bag.char===2")
    assert page.evaluate("wilderland.life.bag.bait===1")
    assert not errors, errors
    print("Baited high river cast, daylight bonus, two ice char and one bait consumed")
    browser.close()
