"""WebKit touch test using a provisioned copy of the pre-Phase 4 settlement."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

url = os.getenv("WILDERLAND_URL", "http://127.0.0.1:3000/")
saved = json.loads(subprocess.check_output(["node", "settlement-scene.mjs"]))
saved.update(x=-17, z=16.8)
life = saved["life"]
life["bag"].update(ingot=3, copper=6, tin=3, hide=2, oakHeart=3, spruce=2,
                   pitch=2, willow=3, iris=1, crystal=2, morel=2, shell=1,
                   poppy=3, steelpick=1, frostleaf=2)
life["wear"] = dict(steelpick=32)
recipes = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e",
     'import {recipes} from "./provisions.ts";console.log(JSON.stringify(recipes))']))
keys = {r["out"]: str(i) for i, r in enumerate(recipes)}
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("""if(location.protocol.startsWith("http")&&!localStorage.getItem('wild.1.732'))
        localStorage.setItem('wild.1.732',JSON.stringify(%s))""" % json.dumps(saved))
    page.goto(url + "?inspect&weather=clear&hour=9")

    def ready():
        page.wait_for_function("window.wilderland?.frames>=4")

    def state():
        return page.evaluate('JSON.parse(localStorage.getItem("wild.1.732")).life')

    def tab(name):
        page.locator("#tabs").get_by_text(name, exact=True).tap()

    def discipline(name):
        page.select_option("#discipline", label=name)

    def button(key):
        return page.locator('#kitBody [data-id="' + key + '"]')

    def tap(key):
        assert button(key).is_enabled(), (key, page.inner_text("#kitBody"))
        button(key).tap()

    def make(key):
        tap(keys[key])

    def shot(name):
        page.screenshot(path="review/" + name + ".jpg", quality=94)
        assert not errors, errors
        print(name, flush=True)

    ready()
    page.tap("#bag")
    tab("Craft")
    discipline("Smithing")
    shot("ForgeRepair")
    tap("repair-steelpick")
    assert not state().get("wear")
    make("charcoal")
    make("copperBar")
    make("copperBar")
    make("bronze")
    assert button(keys["carbonSteel"]).is_disabled()
    discipline("Fieldcraft")
    for item in ["jig", "bellows", "coilKit"]:
        make(item)
    tab("Inventory")
    for item in ["jig", "bellows", "coilKit"]:
        tap(item)
    assert sum(q.get("fitted", False) for q in state()["home"]["pieces"]) == 3
    tab("Craft")
    discipline("Smithing")
    make("carbonSteel")
    discipline("Fletching")
    make("arrow")
    make("recurve")
    make("bodkin")
    shot("Bowyer")
    discipline("Fishing")
    make("bait")
    discipline("Alchemy")
    make("focus")
    make("ward")
    discipline("Cooking")
    make("tea")
    tab("Inventory")
    for item in ["bait", "bodkin", "ward", "tea", "focus"]:
        tap(item)
    active = state()
    assert active["baited"] and active["ammo"] == "bodkin"
    assert set(active["effects"]) == {"resistance", "warmth", "focus"}
    page.select_option("#category", label="Gear")
    shot("Outfitting")
    page.tap("#shut")
    page.set_viewport_size(dict(width=932, height=480))
    page.reload()
    ready()
    assert page.evaluate('wilderland.life.home.pieces.filter(q=>q.fitted).length') == 3
    assert page.evaluate('wilderland.life.effects.focus>270')
    shot("Workshop")
    page.tap("#strike")
    page.wait_for_function("wilderland.life.bag.bodkin===15")
    assert page.evaluate("wilderland.life.bag.arrow===8")
    print("Station fittings, smithing, repair, cooking, alchemy, loadout and shot passed", flush=True)
    assert not errors, errors
    browser.close()
