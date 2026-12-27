"""Use touch controls with a provisioned, pre-settlement save on seed 732."""
import json
import os
from playwright.sync_api import sync_playwright

url = os.getenv("WILDERLAND_URL", "http://127.0.0.1:3000/")
saved = dict(seed=732,x=0,z=0,yaw=0,hour=9,seen=[],changes={},
             pins=[dict(x=9,z=-2,name="Ford")],
             life=dict(bag=dict(knife=1,axe=1,pick=1,log=120,stone=90,fiber=55,
                                berry=8,leaf=6,quartz=8,bread=1),
                       gear=dict(weapon="knife",axe="axe",pick="pick"),
                       hp=100,food=88,energy=100,chill=0,stations={},harvests=0))
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    failures=[]
    page=browser.new_page(viewport={"width":932,"height":480},is_mobile=True,has_touch=True)
    page.on("pageerror",lambda e: (failures.append(str(e)),print(e,flush=True)))
    page.on("console",lambda m: (failures.append(m.text),print(m.text,flush=True)) if m.type=="error" else None)
    page.set_default_timeout(90000)
    page.add_init_script("""
       if(location.protocol.startsWith('http') && !localStorage.getItem('wild.1.732'))
         localStorage.setItem('wild.1.732',JSON.stringify(%s))
    """%json.dumps(saved))
    def shot(name):
        page.wait_for_timeout(650)
        page.screenshot(path="review/"+name+".jpg",quality=94)
        print(name,page.evaluate("[wilderland.draws,wilderland.triangles]"),flush=True)
    def frames():
        page.wait_for_function('window.wilderland?.frames>=4')
    def data():
        return page.evaluate('JSON.parse(localStorage.getItem("wild.1.732"))')
    page.goto(url+"?inspect&hour=9&weather=clear")
    frames()
    page.tap("#bag")
    page.tap("#openBuild")
    def add(part,turns=0):
        page.select_option("#piece",part)
        for _ in range(turns):
            page.tap("#rotatePiece")
        print(part,page.inner_text("#advice"),flush=True)
        assert page.is_enabled("#buildNow")
        page.tap("#buildNow")
    page.wait_for_function("Number(document.querySelector('#builder').dataset.frame)>=3")
    page.wait_for_timeout(2400)
    shot("Planning")
    add("foundation")
    add("floor")
    add("door")
    page.tap("#material")
    add("window",1)
    add("wall",1)
    add("window",1)
    page.tap("#material")
    add("roof",1)
    add("stairs")
    def aim(part,x,y):
        page.select_option("#piece",part)
        page.touchscreen.tap(x,y)
        print(part,page.evaluate("[builder.dataset.x,builder.dataset.z]"),page.inner_text("#advice"),flush=True)
        assert page.is_enabled("#buildNow")
        page.tap("#buildNow")
    aim("bed",444,168)
    aim("chest",486,160)
    aim("bench",415,260)
    aim("plot",515,266)
    aim("bench",560,248)
    page.tap("#buildExit")
    def action(label):
        for _ in range(10):
            if label in page.inner_text("#interact"):
                page.tap("#interact")
                return
            page.tap("#cycle")
            page.wait_for_timeout(1000)
        raise AssertionError((label,page.inner_text("#interact")))

    page.wait_for_function('wilderland.fixtures.includes("door")')
    shot("FirstHall")
    action("Plant crop")
    page.tap('[data-crop="berry"]')
    page.tap("#houseExit")
    action("Open door")
    page.wait_for_function('wilderland.life.home.pieces.some(q=>q.open)')
    page.keyboard.down("w")
    page.wait_for_function("wilderland.z < -3.1")
    page.keyboard.up("w")
    action("Close door")
    page.wait_for_function("wilderland.sheltered")
    action("Choose bed")
    page.tap("#sleepHere")
    page.tap("#houseExit")
    action("Open chest")
    page.tap('[data-item="stone"]:not([data-all])')
    page.tap('[data-mode="out"]')
    shot("Chest")
    page.tap("#houseExit")
    assert len(data()["life"]["home"]["pieces"])==13
    shot("Shelter")
    page.reload()
    frames()
    assert page.evaluate("wilderland.sheltered")
    assert data()["pins"][0]["name"]=="Ford"
    h=data()["life"]["home"]
    assert h["spawn"]==9 and h["pieces"][9]["store"]==dict(stone=1)
    assert h["pieces"][11]["crop"]=="berry"
    assert not failures,failures
    browser.close()
    print("Touch construction, entry, shelter and reload passed")
