"""Headless WebKit touch checks on isolated, provisioned review saves."""
import os
import subprocess
import json
from playwright.sync_api import sync_playwright

url = os.getenv("WILDERLAND_URL", "http://127.0.0.1:3000/")
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    errors = []

    def start(kind, day, hour, portrait=False, **coords):
        state = json.loads(subprocess.check_output(["node", "living-scene.mjs", kind]))
        state.update(dayIndex=day, **coords)
        page = browser.new_page(viewport={"width": 390, "height": 844} if portrait else {"width": 932, "height": 480}, is_mobile=True, has_touch=True)
        page.set_default_timeout(120000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.add_init_script("if(location.protocol.startsWith('http')&&!localStorage.getItem('wild.1.732'))localStorage.setItem('wild.1.732', JSON.stringify(%s))" % json.dumps(state))
        page.goto(url + "?inspect&weather=clear&hour=" + str(hour))
        page.wait_for_function("window.wilderland?.frames>=4")
        assert not errors, errors
        return page

    def snap(name):
        page.screenshot(path="review/"+name+".jpg", quality=94)
        assert not errors, errors
        print(name, page.evaluate("[wilderland.season,wilderland.locality,wilderland.draws,wilderland.triangles]"), flush=True)

    def saved():
        return page.evaluate("JSON.parse(localStorage.getItem('wild.1.732'))")

    page = start("farm", 9, 15, True, x=-17, z=16.8)
    page.tap("#bag")
    page.locator("#tabs").get_by_text("Craft",exact=True).tap()
    page.select_option("#discipline",label="Smithing")
    page.tap('[data-option="chests"]')
    page.tap('[data-option="components"]')
    page.select_option("#quantity",value="3")
    page.tap('[data-track="bronze"]')
    page.tap('[data-star="bronze"]')
    page.tap('[data-option="starred"]')
    assert page.eval_on_selector("#kitBody","e=>e.scrollWidth<=e.clientWidth+1")
    snap("Order")
    page.locator(".entry").filter(has_text="Springy, wear-resistant").locator("button").tap()
    s=saved()["life"]
    assert s["bag"]["bronze"]==7, s
    assert s["pinned"]=="bronze" and "bronze" in s["favourites"]
    assert next(q for q in s["home"]["pieces"] if q["kind"]=="barrel")["store"]=={"copper":2}
    page.tap("#shut")
    page.reload()
    page.wait_for_function("window.wilderland?.frames>=3")
    assert page.is_visible("#project")
    page.tap("#project")
    assert page.is_visible('[data-track="bronze"]')
    page.close()
    page=start("farm",9,16)
    snap("LivingFarm")
    page.close()
    page=start("dial",5,8)
    assert page.evaluate('wilderland.locality==="dial"')
    snap("Solstice")
    page.tap("#atlas")
    page.tap("#notes")
    page.tap('[data-entry="site-dial"]')
    page.fill("#memo","Return at dawn")
    page.get_by_text("Press a clay cast",exact=True).tap()
    assert saved()["life"]["bag"]["relic"]==1
    assert any(q.get("memo")=="Return at dawn" and q.get("cast") for q in saved()["notes"])
    page.close()
    page=start("boat",13,11)
    assert page.evaluate("wilderland.sailing===true")
    snap("Passage")
    page.close()
    page=start("lavender",1,15)
    snap("Vale")
    page.close()
    assert not errors, errors
    browser.close()
