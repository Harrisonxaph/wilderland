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
    add("wall",2)
    page.select_option("#piece","window")
    page.tap("#rotatePiece")
    page.wait_for_timeout(5000)
    shot("PlanWalls")
    frame=page.evaluate("Number(builder.dataset.frame)")
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_function("f=>Number(builder.dataset.frame)>=f+3",arg=frame)
    page.wait_for_timeout(4500)
    shot("PlanPortrait")
    page.select_option("#piece","plot")
    page.touchscreen.tap(247,450)
    assert page.evaluate("[builder.dataset.x,builder.dataset.z]")==["2","1"]
    page.tap("#buildNow")
    assert data()["life"]["home"]["pieces"][-1]["kind"]=="plot"
    page.tap("#removeMode")
    page.tap("#buildNow")
    assert len(data()["life"]["home"]["pieces"])==2
    assert not failures
    browser.close()
    print("Portrait projection, tap and salvage passed")
