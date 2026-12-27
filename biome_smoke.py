"""Travel through all five regions in one fresh default world in Linux WebKit."""
from playwright.sync_api import sync_playwright


def exercise(browser):
    page = browser.new_page(viewport={"width": 640, "height": 360}, has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(240000)
    page.goto("http://127.0.0.1:3000/?inspect&weather=clear&hour=11")
    page.wait_for_function("window.wilderland?.frames >= 3")
    seen = set()

    def check(region):
        state = page.evaluate("window.wilderland")
        print(state["region"], round(state["x"], 2), round(state["z"], 2), flush=True)
        assert state["region"] == region and state["seed"] == 732 and not state["cave"]
        seen.add(region)

    check("Meadows")
    for key, region, condition in [
        ("w", "Coastlands", "s.z < -16"),
        ("w", "Marshlands", "s.z < -29"),
        ("a", "Woodland", "s.x < -20"),
        ("a", "Mountains", "s.x < -58"),
    ]:
        page.keyboard.down(key)
        try:
            page.wait_for_function("()=>{const s=window.wilderland;return " + condition + "}")
        finally:
            page.keyboard.up(key)
        check(region)
    assert len(seen) == 5 and not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        try:
            exercise(browser)
        finally:
            browser.close()
