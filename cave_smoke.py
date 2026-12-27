"""Cross each entrance in Linux WebKit, reload below the roof and exit."""
import json
import math

from playwright.sync_api import sync_playwright


def exercise(browser, x, z, label):
    page = browser.new_page(
        viewport={"width": 640, "height": 360}, has_touch=True, is_mobile=True
    )
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(100000)
    depth = 1.1 if label == "Sea cave" else 0
    data = dict(seed=732, x=x, z=z - 0.25, yaw=math.pi, hour=11,
                pins=[], seen=[], changes={}, depth=depth)
    page.add_init_script("""
        if (location.protocol === 'http:' && !localStorage.getItem('wild.1.732')) {
          localStorage.setItem('wild.1.732', JSON.stringify(%s));
        }
    """ % json.dumps(data))
    page.goto("http://127.0.0.1:3000/?inspect")
    page.wait_for_function("window.wilderland?.frames >= 3")
    assert page.evaluate("window.wilderland.cave === null")
    assert page.evaluate("window.wilderland.depth") == depth
    page.keyboard.down("w")
    page.wait_for_function("z => window.wilderland.z > z + .52", arg=z)
    page.keyboard.up("w")
    assert page.evaluate("window.wilderland.cave") == label
    page.reload()
    page.wait_for_function("window.wilderland?.frames >= 3")
    assert page.evaluate("window.wilderland.cave") == label
    assert page.evaluate("window.wilderland.depth") == depth
    page.keyboard.down("s")
    page.wait_for_function("z => window.wilderland.z < z - .1", arg=z)
    page.keyboard.up("s")
    assert page.evaluate("window.wilderland.cave === null")
    assert page.evaluate("window.wilderland.depth") == depth
    assert not errors, errors
    print(label, "entry, reload and exit passed", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        try:
            exercise(browser, 102, -100, "Sea cave")
            exercise(browser, -98, -32, "Mountain cave")
            exercise(browser, 20, 62, "Waterfall cave")
            exercise(browser, 98, -34, "Crystal cavern")
        finally:
            browser.close()
