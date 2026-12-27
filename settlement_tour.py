"""Render a review settlement assembled with build() on the production terrain."""
import json
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright
base=json.loads(subprocess.check_output(["node","settlement-scene.mjs"]))
url=os.getenv("WILDERLAND_URL","http://127.0.0.1:3000/")
views=[
    ("Settlement",-17,27,0,10,0),
    ("Garden",-22,23.5,-.35,15,12),
    ("Longhouse",-9,22,.58,9,-14),
    ("Hearth",-15,21,.21,17,5),
    ("Homestead",-11,26,.42,16,5),
]
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    failures=[]
    for name,x,z,yaw,hour,drag in views:
        if len(sys.argv)>1 and name not in sys.argv:
            continue
        page=browser.new_page(viewport={"width":1024,"height":576},is_mobile=True,has_touch=True)
        page.set_default_timeout(120000)
        page.on("pageerror",lambda e: failures.append(str(e)))
        page.on("console",lambda m: failures.append(m.text) if m.type=="error" else None)
        save=dict(base,x=x,z=z,yaw=yaw,hour=hour)
        page.add_init_script("""if(location.protocol.startsWith('http')&&!localStorage.getItem('wild.1.732'))
        localStorage.setItem('wild.1.732',JSON.stringify(%s))"""%json.dumps(save))
        page.goto(url+f"?inspect&weather=clear&hour={hour}")
        page.wait_for_function("window.wilderland?.frames>=4")
        assert page.evaluate("wilderland.life.home.pieces.length")==len(base["life"]["home"]["pieces"])
        if drag:
            page.mouse.move(640,190)
            page.mouse.down()
            page.mouse.move(640,190+drag)
            page.mouse.up()
            page.wait_for_function("wilderland.pitch!=.115")
        page.wait_for_timeout(900)
        page.screenshot(path="review/"+name+".jpg",quality=95)
        print(name,page.evaluate("[wilderland.draws,wilderland.triangles,wilderland.life.home.pieces.length]"),failures,flush=True)
        assert not failures
        page.close()
    browser.close()
