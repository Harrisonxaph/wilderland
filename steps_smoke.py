"""Walk the default seed's worn stairs, reload on a tread and descend in WebKit."""
from playwright.sync_api import sync_playwright


def exercise(browser):
    page = browser.new_page(
        viewport={"width": 640, "height": 360}, has_touch=True, is_mobile=True
    )
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(120000)
    page.add_init_script("""
        if (location.protocol==='http:' && !localStorage.getItem('wild.1.732')) {
          localStorage.setItem('wild.1.732',JSON.stringify({
            seed:732,x:-54.72,z:45.68,yaw:.33412185,hour:15,
            seen:[],pins:[],changes:{}
          }));
        }
    """)
    page.goto("http://127.0.0.1:3000/?inspect&weather=clear&hour=15")
    page.wait_for_function("window.wilderland?.frames >= 3")

    def snapshot():
        state = page.evaluate("window.wilderland")
        assert "steps" in state["traces"]
        assert not state["swimming"] and not state["cave"]
        assert state["cameraY"] > state["bedAtEye"]
        return state

    def walk(key, test):
        page.keyboard.down(key)
        page.wait_for_function("window.wilderland.z " + test)
        page.keyboard.up(key)
        return snapshot()

    bottom = snapshot()
    mid = walk("w", "< 42.8")
    assert bottom["bed"] + .7 < mid["bed"] < 17
    page.reload()
    page.wait_for_function("window.wilderland?.frames >= 3")
    restored = snapshot()
    assert abs(restored["z"] - mid["z"]) < .35
    assert abs(restored["bed"] - mid["bed"]) < .32
    summit = walk("w", "< 38.9")
    assert summit["bed"] > bottom["bed"] + 2
    back = walk("s", "> 45.4")
    assert abs(back["bed"] - bottom["bed"]) < .25
    assert not errors, errors
    print("WebKit ascent, mid-flight reload and descent passed",
          [round(s["bed"], 3) for s in (bottom, mid, restored, summit, back)])
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        try:
            exercise(browser)
        finally:
            browser.close()
