"""Check new discoveries and field notes with old saves. Linux WebKit."""
import json
from playwright.sync_api import sync_playwright

import sys

views = [
    ("Exodus","Mountain cave",-99.03,-13.7,3.14159,11,0,"0,0/0"),
    ("StarMap","Crystal cavern",97.38,-9.7,3.14159,11,0,"0,0/1"),
    ("Shoal","Sea cave",105.89,-81.7,3.14159,11,1.88,"0,0/2"),
    ("Floodline","Waterfall cave",22.096,70.3,3.14159,11,0,"0,0/3"),
    ("Antlers","hind",131.27,79.92,1.87,14,0,None),
    ("Sporelight","lanterns",73.989,-131.605,-.32,18.19,0,None),
    ("Moonpetal","lotus",21.741,-50.186,-.8052,18.29,0,None),
    ("Crown","crown",-112.244,-71.677,-.5801,11,3.8,None),
    ("Spiral","fossil",52.151,-107.283,2.097,9,0,None),
    ("Astronomer","orrery",135.898,-27.142,1.237,11,0,None),
]

def inspect(page, kind):
    page.wait_for_function("window.wilderland?.frames >= 4")
    state = page.evaluate("""() => {
        const {region, traces, notes, swimming, cave, triangles, draws} = window.wilderland
        return {region, traces, notes, swimming, cave, triangles, draws}
    }""")
    print(kind, state, flush=True)
    assert kind in state["notes"], state
    assert kind in state["traces"] or kind == state["cave"]


with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    errors = []
    notes = []
    for name, kind, x, z, yaw, hour, depth, cave in views:
        if len(sys.argv)>1 and name not in sys.argv: continue
        page = browser.new_page(viewport={"width":960, "height":540}, is_mobile=True, has_touch=True)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        data = dict(seed=732, x=x, z=z, yaw=yaw, depth=depth, cave=cave, hour=hour, pins=[], seen=[], changes={})
        if notes:
            data["notes"] = notes
        page.add_init_script("""
          if(location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
            localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(data))
        page.goto(f"http://127.0.0.1:3000/?inspect&weather=clear&hour={hour}")
        inspect(page, kind)
        if kind == "lotus":
            page.mouse.move(700,300)
            page.mouse.down()
            page.mouse.move(700,356)
            page.mouse.up()
            page.wait_for_function("window.wilderland.pitch > .32")
            page.wait_for_function("f=>window.wilderland.frames>f+1", arg=page.evaluate("window.wilderland.frames"))
        page.screenshot(path=f"review/{name}.jpg", quality=94)
        page.tap("#atlas")
        page.tap("#notes")
        row = page.locator(f'[data-entry="{kind}"]')
        row.tap()
        assert row.get_attribute('aria-pressed') == 'true'
        title = page.inner_text("#noteTitle")
        if kind == "orrery":
            page.screenshot(path="review/FieldNotes.jpg", quality=94)
            if page.is_visible("#noteFilter") and any(n["id"] == "Mountain cave" for n in notes):
                page.select_option("#noteFilter", "Relics")
                assert not page.locator('[data-entry="Mountain cave"]').is_visible()
                row.tap()
            page.set_viewport_size({"width":390, "height":844})
            assert page.locator("#folio").evaluate("d=>d.scrollWidth <= d.clientWidth")
            page.screenshot(path="review/PortraitNotes.jpg", quality=94)
        page.tap("#recall")
        assert page.input_value("#label") == title
        assert page.input_value("#pins") == ""
        page.tap("#closeMap")
        saved = page.evaluate("JSON.parse(localStorage.getItem('wild.1.732'))")
        assert saved["notes"][:len(notes)] == notes
        notes = saved["notes"]
        assert not saved["pins"]
        assert sum(entry["id"] == kind for entry in saved["notes"]) == 1
        if kind in ("orrery", "Sea cave"):
            page.reload()
            inspect(page, kind)
            assert page.evaluate("window.wilderland.notes").count(kind) == 1
        page.close()
    browser.close()
    assert not errors, errors
