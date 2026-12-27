"""Touch controls in WebKit. Start with a provisioned workshop, then visit a high river."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

url = os.getenv("WILDERLAND_URL", "http://127.0.0.1:3000/")
saved = json.loads(subprocess.check_output(["node", "settlement-scene.mjs"]))
saved.update(x=-17, z=16.8)
saved["life"]["bag"].update(copper=2, spruce=1, pitch=1, fish=1, bait=1)
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    errors = []

    def visit(width, height, weather="clear"):
        page = browser.new_page(viewport={"width": width, "height": height},
                                is_mobile=True, has_touch=True)
        page.set_default_timeout(100000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.add_init_script("""if(location.protocol.startsWith("http")&&!localStorage.getItem('wild.1.732'))
            localStorage.setItem('wild.1.732',JSON.stringify(%s))""" % json.dumps(saved))
        page.goto(url + "?inspect&weather=" + weather + "&hour=9")
        page.wait_for_function("window.wilderland?.frames>=4")
        return page

    def snapshot(name):
        page.screenshot(path="review/"+name+".jpg",quality=94)
        assert not errors, errors
        print(name, flush=True)

    def state():
        return page.evaluate('JSON.parse(localStorage.getItem("wild.1.732"))')

    def tab(name):
        page.locator("#tabs").get_by_text(name,exact=True).tap()
        assert page.eval_on_selector("#kitBody","e=>e.scrollWidth<=e.clientWidth+1")

    page = visit(390,844)
    assert page.evaluate('wilderland.risk==="Pollen" && !wilderland.exposure'), page.inner_text("#climate")
    page.tap("#bag")
    for item in ["copperBar","fireBow","fishOil","incense"]:
        tab("Guide")
        if item=="copperBar":
            assert "Honey downs" in page.inner_text(".habitat")
            assert "Weather never costs health" in page.inner_text(".habitat")
            snapshot("FieldGuide")
        page.tap(f'[data-recipe="{item}"]')
        page.tap(".wanted button")
        assert state()["life"]["bag"][item] > 0
    page.select_option("#discipline",label="Fletching")
    page.locator(".entry").filter(has_text="Fly rod").locator("button").tap()
    tab("Inventory")
    page.tap('[data-id="incense"]')
    page.tap('[data-id="bait"]')
    page.select_option("#fly",value="eel")
    assert state()["life"]["effects"]["incense"]==240
    assert state()["life"]["fly"]=="eel"
    page.tap("#shut")
    page.reload()
    page.wait_for_function("window.wilderland?.frames>=4")
    assert page.evaluate('wilderland.risk==="Pollen" && !wilderland.exposure && wilderland.life.effects.incense>220')
    page.tap("#bag")
    page.select_option("#category",label="Gear")
    assert page.input_value("#fly")=="eel"
    snapshot("FlySelection")
    saved=state()
    saved.update(x=-31,z=-97,yaw=3.14159265)
    page.close()
    page=visit(932,480)
    for i in range(12):
        if "Reed eel" in page.inner_text("#interact"):
            break
        page.tap("#cycle")
        page.wait_for_timeout(800)
    assert "Reed eel" in page.inner_text("#interact")
    page.tap("#interact")
    page.wait_for_function("wilderland.job !== undefined")
    page.wait_for_function("f=>wilderland.frames>=f+4",arg=page.evaluate("wilderland.frames"))
    snapshot("HighlandFly")
    page.wait_for_function('document.querySelector("#interact").classList.contains("bite")')
    page.tap("#interact")
    page.wait_for_function("wilderland.life.bag.eel===1")
    assert state()["life"]["bag"]["bait"]==1
    assert not errors, errors
    print("Habitat, recipe links, fire bow, incense, persistence and targeted mountain catch passed",flush=True)
    page.close()
    # Load a hurt, well-fed traveller at the cold limit without any equipment buffs.
    saved["life"].pop("effects",None)
    saved["life"].update(hp=60,food=90,chill=100)
    page=visit(932,480,"storm")
    page.wait_for_function("wilderland.frames>=12")
    assert page.evaluate('wilderland.weather.rain>.7 && wilderland.life.chill===100 && wilderland.life.hp>60')
    print("Storm, 100% cold and passive healing", page.evaluate("wilderland.life.hp"), flush=True)
    snapshot("StormHealth")
    browser.close()
