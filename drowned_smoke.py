"""Cross a submerged gateway, reload inside and swim back to the surface."""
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
            seed:732,x:-109.285,z:-91.051,yaw:.143546818,depth:8.15,hour:11,
            seen:[],pins:[],changes:{}
          }));
        }
    """)
    page.goto("http://127.0.0.1:3000/?inspect&weather=clear&hour=11")

    def snapshot():
        page.wait_for_function("window.wilderland?.frames >= 3")
        state = page.evaluate("window.wilderland")
        assert state["traces"] == ["gate", "crown"] and state["submerged"]
        # The crown is in render range, but the diver has only visited the gate.
        assert "gate" in state["notes"] and "crown" not in state["notes"]
        assert state["bedAtEye"] < state["cameraY"] < 0
        assert abs(state["depth"] - 8.15) < .02
        return state

    def swim(key, condition):
        page.keyboard.down(key)
        try:
            page.wait_for_function("window.wilderland." + condition)
        finally:
            page.keyboard.up(key)

    start = snapshot()
    swim("w", "z < -95.86")
    mid = snapshot()
    page.reload()
    restored = snapshot()
    assert abs(mid["z"] - restored["z"]) < .35
    swim("w", "z < -98.6")
    end = snapshot()
    assert abs(end["x"] + 110.4) < .25
    swim("e", "depth === 0")
    final = page.evaluate("window.wilderland")
    assert final["swimming"] and not final["submerged"] and not final["traces"]
    assert not errors, errors
    print("WebKit passage, reload and ascent passed",
          [round(s["z"], 3) for s in (start, mid, restored, end)])
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        try:
            exercise(browser)
        finally:
            browser.close()
