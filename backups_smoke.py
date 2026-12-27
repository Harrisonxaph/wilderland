"""Exercise the actual download, preview, rejection and recovery UI in Linux WebKit."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright


def exercise(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            has_touch=True, is_mobile=True, accept_downloads=True)
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto("http://127.0.0.1:3000/?inspect&hour=9")

    def open_files():
        page.wait_for_function('window.wilderland?.frames >= 3')
        page.tap('#pause')
        page.tap('#manage')
        page.wait_for_selector('#backups[open]')

    def upload(contents):
        with page.expect_file_chooser() as picker:
            page.tap('#importWorld')
        picker.value.set_files({"name": "world.json", "mimeType": "application/json",
                                "buffer": json.dumps(contents).encode()})

    def saved(seed=732):
        return page.evaluate("k=>JSON.parse(localStorage.getItem('wild.1.'+k))", seed)

    def commit():
        with page.expect_navigation():
            page.tap('#restoreWorld')
        page.wait_for_function('window.wilderland?.frames >= 3')

    open_files()
    with page.expect_download() as download:
        page.tap("#exportWorld")
    original = json.loads(Path(download.value.path()).read_text())
    assert original["world"] == saved()
    upload({"format": "another-game", "version": 1})
    page.wait_for_selector("#fileStatus:not(:empty)")
    assert saved() == original["world"] and not page.is_visible("#restorePrompt")
    fixture = json.loads(json.dumps(original))
    fixture["world"]["life"]["bag"]["log"] = 17
    fixture["world"]["pins"] = [{"name": "Home", "x": 1, "z": 2}]
    upload(fixture)
    page.wait_for_selector('#restorePrompt')
    page.screenshot(path='review/WorldSaves.jpg', quality=93)
    page.tap("#abortRestore")
    assert saved() == original["world"]
    upload(fixture)
    commit()
    assert page.evaluate('wilderland.life.bag.log') == 17
    assert saved()["pins"][0]["name"] == "Home"
    open_files()
    page.tap('#previous')
    commit()
    assert not page.evaluate('wilderland.life.bag.log')
    assert not saved()['pins']
    page.set_viewport_size(dict(width=667, height=320))
    open_files()
    other = fixture["world"]
    other["seed"] = -221
    upload(other)
    page.wait_for_selector('#restorePrompt')
    assert page.inner_text('#restoreWorld') == 'Import and load'
    commit()
    assert page.evaluate("wilderland.seed") == -221
    assert saved(-221)["life"]["bag"]["log"] == 17 and not saved()["pins"]
    assert not errors, errors
    print("WebKit exported, rejected invalid data, cancelled, replaced, recovered and imported another seed")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        try:
            exercise(browser)
        finally:
            browser.close()
