"""Reproduce the two rare finds from prior-format saves in isolated contexts."""
import json
import math
import sys
from playwright.sync_api import sync_playwright

# Seed 732. Body centre and heading, followed by player coordinates relative
# to the body, camera target along the spine and vertical drag (pixels).
crown = ("skyhorn", 1425, 6, 3.168598373744511)
tusk = ("longtusk", -2400, -2488, 3.522978049027221)
alpine = ("longtusk", -1246, 3789, 5.818098295867927)
eastern = ("skyhorn", 1503, -1271, 1.1625331997515829)
sites = [
    ("SkyCrown", crown, 20, 34, 11, -94, False),
    ("IvoryRoad", tusk, -12, 38, 15, -64, False),
    ("HighPass", alpine, 20, 34, 14, -52, False),
    ("FarCrown", eastern, -8, 48, 10, -37, False),
    ("UnderRibs", crown, 2, -10, 11, -92, True),
    ("TuskGate", tusk, -6, 26, 17, -99, True),
    ("RidgeBones", alpine, 34, -4, 0, -51, False),
]
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    failures = []
    for name, site, u, v, target, drag, near in sites:
        if len(sys.argv) > 1 and name not in sys.argv:
            continue
        kind, x, z, angle = site
        page = browser.new_page(viewport={"width": 960, "height": 540}, is_mobile=True, has_touch=True)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: failures.append(str(e)))
        page.on("console", lambda m: failures.append(m.text) if m.type == "error" else None)
        c, s = math.cos(angle), math.sin(angle)
        data = dict(seed=732, x=x + c*u + s*v, z=z + c*v - s*u,
                    yaw=angle + math.atan2(u, v-target), hour=10, pins=[], seen=[], changes={})
        page.add_init_script("""
        if (location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
          localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(data))
        page.goto("http://127.0.0.1:3000/?inspect&weather=clear&hour=10")
        page.wait_for_function("window.wilderland?.frames >= 4")
        page.mouse.move(650, 228)
        page.mouse.down()
        page.mouse.move(650, 228 + drag)
        page.mouse.up()
        page.wait_for_function("window.wilderland.pitch < .11")
        state = page.evaluate("""() => {
            const {x,z,remains,notes,submerged,draws,triangles,bed,pitch}=window.wilderland;
            return {x,z,remains,notes,submerged,draws,triangles,bed,pitch}
        }""")
        print(name, state, failures, flush=True)
        page.screenshot(path=f"review/{name}.jpg", quality=94)
        assert not failures and kind in state["remains"] and not state["submerged"]
        assert (kind in state["notes"]) == near
        if near:
            await_title = {"skyhorn": "The sky crown", "longtusk": "The ivory road"}
            page.tap("#atlas")
            page.tap("#notes")
            page.tap(f'[data-entry="{kind}"]')
            assert page.inner_text("#noteTitle") == await_title[kind]
        page.close()
    browser.close()
    assert not failures
