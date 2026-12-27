"""Look for ancient animals using ordinary saves and the default world."""
import json
import math
import sys
from playwright.sync_api import sync_playwright

# Centre and local direction of the snout, then the observer's offsets.
sites = [
    ("BranchBearer", "elderhart", -28, 46, 2.562704, 2.63, 1.88),
    ("Stonecoil", "torhorn", 20, 116, .000321, -2.34, 1.95),
    ("BrokenYoke", "longhorn", -78, -382, 1.1591, 1.87, 2.24),
    ("MireHunter", "bogfang", 12, -56, -.215593, 1.66, 1.65),
    ("Strandjaw", "strandjaw", 36, -116, 1.449016, -2.63, 1.47),
    ("DeepSpine", "abyssal", -102, -82, -2.054376, 3.4, 1.85),
]
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    failures = []
    for name, kind, x, z, angle, u, v in sites:
        if len(sys.argv) > 1 and name not in sys.argv:
            continue
        page = browser.new_page(viewport={"width":960,"height":540}, is_mobile=True,has_touch=True)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: failures.append(str(e)))
        page.on("console", lambda m: failures.append(m.text) if m.type=="error" else None)
        c,s = math.cos(angle),math.sin(angle)
        depth = 6.1 if kind == "abyssal" else 0
        offset = {"elderhart": .06, "abyssal": .42, "torhorn": -.13}
        data = dict(
            seed=732, x=x + c*u + s*v, z=z + c*v - s*u,
            yaw=angle + offset.get(kind, .28 if u > 0 else -.28),
            hour=11, pins=[], seen=[], changes={}, depth=depth,
        )
        page.add_init_script("""
        if (location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
          localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(data))
        page.goto("http://127.0.0.1:3000/?inspect&weather=clear&hour=11")
        page.wait_for_function("window.wilderland?.frames >= 4")
        state = page.evaluate("""() => {
            const {x,z,remains,notes,submerged,draws,triangles,bed}=window.wilderland;
            return {x,z,remains,notes,submerged,draws,triangles,bed}
        }""")
        print(name,state,failures,flush=True)
        assert not failures and kind in state["notes"] and kind in state["remains"]
        assert bool(depth) == state["submerged"]
        page.mouse.move(650,228)
        page.mouse.down()
        page.mouse.move(650, 310 if depth else 288)
        page.mouse.up()
        page.wait_for_function("window.wilderland.pitch > .32")
        page.screenshot(path=f"review/{name}.jpg",quality=94)
        page.tap("#atlas")
        page.tap("#notes")
        page.tap(f'[data-entry="{kind}"]')
        assert page.inner_text("#noteTitle")
        page.close()
    browser.close()
    assert not failures
