"""Render ordinary saves and walk across a vault boundary in Linux WebKit."""
import json
import math
import sys
from playwright.sync_api import sync_playwright

# Seed 732. Local u/v are relative to the district on land and its door inside.
views = [
    ("Hearthfield", "village", -186, 54, 0, .45, 11, 10),
    ("RootHalls", "depths", -186, 54, 0, -.62, -10.6, 10),
    ("SunChamber", "depths", -186, 54, 0, .65, -31.4, 10),
    ("TideLedger", "hidden", -186, 54, 0, -26, -6.5, 10),
    ("Cairnwatch", "fort", 186, -286, -1, .53, 11.4, 13),
    ("Meridian", "meridian", 132, 200, 1, .32, 11, 17.5),
    ("Yewfold", "village", -190, -68, -2, .54, 10.7, 11),
    ("SaltWard", "fort", 206, 220, 1, .47, 11.2, 9.5),
    ("ReedCourt", "village", -404, -50, -1, .6, 11, 12),
    ("WatchRoad", "fort", 186, -286, -1, 5, 15.8, 12),
    ("Walk", "village", -186, 54, 0, 0, -4.18, 12),
]


def inspect(page):
    return page.evaluate("""() => {
      const {x,z,vault,notes,local,room,swimming,triangles,draws,frames}=window.wilderland;
      return {x,z,vault,notes,local,room,swimming,triangles,draws,frames}
    }""")


with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    errors = []
    for name, kind, x, z, turn, u, v, hour in views:
        if len(sys.argv)>1 and name not in sys.argv: continue
        page = browser.new_page(viewport={"width":960, "height":540}, is_mobile=True, has_touch=True)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        yaw = turn*math.pi/2
        a, b = round(math.cos(yaw)), round(math.sin(yaw))
        inside = kind in ("depths", "hidden")
        i, j = (0, -4.35) if inside else (u, v)
        data = dict(seed=732,x=x+i*a+j*b,z=z-i*b+j*a,yaw=yaw,hour=hour,pins=[],seen=[],changes={})
        if name == "WatchRoad":
            data["yaw"] += .32
        if inside:
            data["vault"] = dict(id=f"{x//160},{z//160}",u=u,v=v)
        page.add_init_script("""
          if(location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
            localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(data))
        page.goto(f"http://127.0.0.1:3000/?inspect&weather=clear&hour={hour}")
        page.wait_for_function("window.wilderland?.frames >= 4")
        state = inspect(page)
        print(name,state,errors,flush=True)
        assert not errors and not state["swimming"]
        if name == "WatchRoad":
            assert kind not in state["notes"]
            page.mouse.move(710, 300)
            page.mouse.down()
            page.mouse.move(710, 205)
            page.mouse.up()
            page.wait_for_function("window.wilderland.pitch < -.25")
        else:
            assert kind in state["notes"]
        if name != "Walk":
            page.screenshot(path=f"review/{name}.jpg", quality=94)
        else:
            page.keyboard.down("w")
            page.wait_for_function("window.wilderland.room === 'nave'")
            page.keyboard.up("w")
            state = inspect(page)
            assert state["vault"] == "-2,0"
            page.reload()
            page.wait_for_function("window.wilderland?.frames >= 4")
            resumed = inspect(page)
            assert resumed["room"] == "nave" and abs(resumed["z"]-state["z"]) < 1
            page.keyboard.down("s")
            page.wait_for_function("!window.wilderland.vault")
            page.keyboard.up("s")
            assert "depths" in inspect(page)["notes"]
            print("walk, reload and return passed",inspect(page),flush=True)
        page.close()
    browser.close()
    assert not errors, errors
