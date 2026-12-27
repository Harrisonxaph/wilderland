"""Validate a mature garden, chest contents, a real file transfer and bed revival."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.getenv("WILDERLAND_URL","http://127.0.0.1:3000/")
saved=json.loads(subprocess.check_output(["node","settlement-scene.mjs"]))
saved.update(x=-21,z=22,yaw=0)
saved["pins"]=[dict(name="Ford",x=12,z=-15)]
home=saved["life"]["home"]
next(q for q in home["pieces"] if q["kind"]=="chest")["store"]=dict(berry=8)
bed=next(q for q in home["pieces"] if q["id"]==home["spawn"])
with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
    page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,accept_downloads=True)
    page.set_default_timeout(120000)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script("""if(location.protocol.startsWith('http')&&!localStorage.getItem('wild.1.732'))
        localStorage.setItem('wild.1.732',JSON.stringify(%s))"""%json.dumps(saved))
    page.goto(url+"?inspect&hour=9&weather=storm")
    def ready():
        page.wait_for_function("window.wilderland?.frames>=4")
    def save():
        return page.evaluate('JSON.parse(localStorage.getItem("wild.1.732"))')
    def files():
        page.tap("#pause")
        page.tap("#manage")
    def restore(contents):
        with page.expect_file_chooser() as picker:
            page.tap("#importWorld")
        picker.value.set_files({"name":"world.json","mimeType":"application/json","buffer":json.dumps(contents).encode()})
        page.wait_for_selector("#restorePrompt")
        with page.expect_navigation():
            page.tap("#restoreWorld")
    ready()
    assert "Harvest" in page.inner_text("#interact")
    page.tap("#interact")
    page.tap('[data-crop="berry"]')
    assert save()["life"]["bag"]["berry"]==saved["life"]["bag"]["berry"]+4
    page.tap('[data-crop="leaf"]')
    page.screenshot(path="review/Planting.jpg",quality=95)
    page.tap("#houseExit")
    files()
    with page.expect_download() as download:
        page.tap("#exportWorld")
    current=json.loads(Path(download.value.path()).read_text())
    assert current["world"]==save()
    print("Harvest, replant and export passed",len(home["pieces"]),flush=True)
    fallen=json.loads(json.dumps(current))
    fallen["world"]["life"]["hp"]=0
    restore(fallen)
    page.wait_for_selector("#fallen[open]")
    assert "bed" in page.inner_text("#return")
    with page.expect_navigation():
        page.tap("#return")
    ready()
    state=page.evaluate("[wilderland.x,wilderland.z,wilderland.life.hp,wilderland.sheltered,wilderland.drops]")
    print("Bed and storm shelter",state,flush=True)
    assert state[0:2]==[bed["x"],bed["z"]] and state[2]>=85 and state[3] and state[4]==0
    files()
    restore(current)
    ready()
    assert save()["life"]["home"]==current["world"]["life"]["home"]
    assert save()["pins"]==saved["pins"]
    assert not errors,errors
    print("Restored downloaded world, chest, bed, garden and waypoint",flush=True)
    browser.close()
