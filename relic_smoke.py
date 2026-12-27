"""Look for the unmarked devotional sites from old saves. Linux WebKit."""
import json
from playwright.sync_api import sync_playwright

views = [
    ("Wayside", "shrine", 35.212, -134.036, .5515, 10),
    ("Vespers", "bell", 50.581, 88.035, 1.2112, 10),
    ("Font", "font", 24.060, -97.518, 2.2738, 10),
]


def inspect(page, kind):
    page.wait_for_function("window.wilderland?.frames >= 4")
    state = page.evaluate("""() => {
        const {region, traces, swimming, cave, triangles, draws} = window.wilderland
        return {region, traces, swimming, cave, triangles, draws}
    }""")
    print(kind, state, flush=True)
    assert kind in state["traces"] and not state["swimming"] and not state["cave"]


with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    errors = []
    for name, kind, x, z, yaw, hour in views:
        page = browser.new_page(viewport={"width":960, "height":540}, is_mobile=True, has_touch=True)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        data = dict(seed=732, x=x, z=z, yaw=yaw, hour=hour, pins=[], seen=[], changes={})
        page.add_init_script("""
          if(location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
            localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(data))
        page.goto(f"http://127.0.0.1:3000/?inspect&weather=clear&hour={hour}")
        inspect(page, kind)
        if kind == "font":
            page.mouse.move(700,300)
            page.mouse.down()
            page.mouse.move(700,356)
            page.mouse.up()
            page.wait_for_function("window.wilderland.pitch > .32")
            page.wait_for_function("f=>window.wilderland.frames>f+1", arg=page.evaluate("window.wilderland.frames"))
        page.screenshot(path=f"review/{name}.jpg", quality=94)
        page.close()
    browser.close()
    assert not errors, errors
