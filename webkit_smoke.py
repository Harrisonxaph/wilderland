"""Optional Cloud regression using Playwright's Linux WebKit and WebGL 2."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright


def exercise(browser):
    page = browser.new_page(
        viewport={"width": 844, "height": 390},
        device_scale_factor=1, has_touch=True, is_mobile=True
    )
    page.set_default_timeout(90000)
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""
        if (location.protocol === 'http:' && !localStorage.getItem('wild.1.732')) {
          localStorage.setItem('wild.1.732', JSON.stringify({
            seed:732,x:21,z:-11,yaw:0,hour:11,seen:[],pins:[],changes:{}
          }));
        }
    """)
    page.goto("http://127.0.0.1:3000/?inspect")
    page.wait_for_function("window.wilderland?.frames >= 3")
    assert page.evaluate("!!document.querySelector('canvas:not(#chart)').getContext('webgl2')")

    def capture(name, settle=True):
        # A CSS viewport resize may precede the next GL draw. Sample after
        # the canvas and the game camera have had time to catch up.
        if settle:
            current = page.evaluate("window.wilderland.frames")
            page.wait_for_function("f => window.wilderland.frames >= f + 4", arg=current)
        image = page.screenshot(quality=92, type="jpeg")
        state = page.evaluate("window.wilderland")
        assert state["packedRipples"] and state["swimming"]
        # Check the middle of the scene, away from the touch HUD. WebGL can
        # report successful draw calls even if the compositor lost the frame.
        contrast = page.evaluate("""async data => {
          const image = new Image();
          image.src = 'data:image/jpeg;base64,' + data;
          await image.decode();
          const c = document.createElement('canvas').getContext('2d');
          c.drawImage(image, 0, 0, 300, 150);
          const pixels = c.getImageData(52, 39, 196, 72).data;
          let sum=0, square=0;
          for(let i=0; i<pixels.length; i+=4){
            const value=(pixels[i]+2*pixels[i+1]+pixels[i+2])/4;
            sum+=value;
            square+=value*value;
          }
          return Math.sqrt(square/(196*72)-(sum/(196*72))**2);
        }""", base64.b64encode(image).decode())
        print(name, state["depth"], state["frames"], "contrast", contrast, flush=True)
        assert contrast > 7, "Empty scene after " + name
        if settle:
            Path("review", name + ".jpg").write_bytes(image)
        return state

    assert capture("WebKitSwim")["visibleWater"]
    page.keyboard.down("w")
    page.wait_for_function("window.wilderland.z < -12")
    page.keyboard.up("w")
    page.tap("#dive")
    page.wait_for_function("window.wilderland.submerged")
    for i in range(7):
        w, h = (390, 844) if i % 2 == 0 else (844, 390)
        page.set_viewport_size({"width": w, "height": h})
        capture("Rotation" + str(i + 1), settle=False)
    page.wait_for_function("innerWidth < innerHeight && window.wilderland.depth > 0.65")
    dive = capture("WebKitDive")
    assert dive["audio"] == "running"
    assert dive["bedAtEye"] < dive["cameraY"] < 0
    assert not dive["visibleWater"] and not dive["terrestrial"]
    page.tap("#rise")
    page.wait_for_function("window.wilderland.depth===0 && window.wilderland.visibleWater")
    assert capture("WebKitRise")["reflection"]["renders"] > 0
    page.wait_for_function("!document.getElementById('report').disabled")
    page.tap("#pause")
    assert page.is_visible("#stats") and page.text_content("#latest") != "—"
    for width, height in ((390,844), (667,320)):
        page.set_viewport_size({"width":width,"height":height})
        assert page.locator("#pauseMenu").evaluate("d=>d.scrollHeight<=d.clientHeight+1")
    assert page.is_checked("#sound")
    page.tap("#sound")
    assert not page.is_checked("#sound")
    page.tap("#showFps")
    assert page.is_checked("#showFps")
    page.tap("#resume")
    assert page.is_visible("#liveFps")
    assert " FPS" in page.text_content("#liveFps")
    print("WebKit portrait and landscape performance menu and live FPS passed")
    assert not errors, errors
    print("WebKit swim, dive, resize and rise passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        print("WebKit", browser.version, flush=True)
        try:
            exercise(browser)
        finally:
            browser.close()
