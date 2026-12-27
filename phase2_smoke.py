"""Linux WebKit + touch. Carry a legacy save between known seed 732 sites."""
import json
from playwright.sync_api import sync_playwright


def exercise(browser):
    errors = []
    saved = dict(seed=732, hour=9, seen=["450,450"], changes={},
                 pins=[dict(x=9, z=-2, name="Ford")])
    page = None

    def visit(x, z, yaw=0):
        nonlocal page
        if page:
            page.close()
        saved.update(x=x, z=z, yaw=yaw)
        page = browser.new_page(viewport={"width":932, "height":430},
                                has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.set_default_timeout(90000)
        page.add_init_script("""
          if(location.protocol==='http:' && !localStorage.getItem('wild.1.732'))
            localStorage.setItem('wild.1.732', JSON.stringify(%s))
        """ % json.dumps(saved))
        page.goto('http://127.0.0.1:3000/?inspect&weather=clear&hour=9')
        page.wait_for_function('window.wilderland?.frames>=1 && (wilderland.frames>=4 || wilderland.life.hp===0)')
        print(x, z, page.evaluate('wilderland.targets'), flush=True)

    def settle():
        page.wait_for_function('f => wilderland.frames >= f+4',
                               arg=page.evaluate('wilderland.frames'))

    def shot(name):
        page.screenshot(path='review/'+name+'.jpg', quality=94)
        print(name, page.evaluate('[wilderland.draws,wilderland.triangles]'), flush=True)

    def read():
        saved.update(page.evaluate('JSON.parse(localStorage.getItem("wild.1.732"))'))
        assert saved['pins'][0]['name'] == "Ford" and "450,450" in saved["seen"]
        assert not errors, errors
        return saved['life']

    def perform(label, item, name=None):
        for i in range(10):
            if label in page.inner_text('#interact'):
                break
            assert page.is_visible('#cycle'), page.inner_text("#interact")
            page.tap('#cycle')
            settle()
        assert label in page.inner_text("#interact")
        page.tap('#interact')
        if name:
            page.wait_for_function('wilderland.job !== undefined')
            settle()
            shot(name)
        if item == 'fish':
            page.wait_for_function('document.querySelector("#interact").classList.contains("bite")')
            page.tap('#interact')
        page.wait_for_function('k => wilderland.life.bag[k] > 0', arg=item)
        assert read()['bag'][item] > 0

    def tab(t):
        page.get_by_text(t, exact=True).first.tap()

    def action(key):
        button = page.locator('#kitBody button[data-id="'+str(key)+'"]')
        assert button.is_enabled(), page.inner_text("#kitBody")
        button.tap()
        if key in ['fire','bench','forge','still']:
            page.wait_for_selector('#confirmSite')
            if key=='fire' and 'bench' not in saved['life']['stations']:
                page.tap('#nextSite')
                page.tap('#prevSite')
                page.tap('#cancelSite')
                assert read()['bag']['fire']==1 and 'fire' not in saved['life']['stations']
                button.tap()
            if key=='forge':
                page.evaluate("""async () => {
                  for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r))
                }""")
                shot("Placement")
            page.tap('#confirmSite')

    visit(0, 0)
    perform("Gather", "leaf")
    visit(8, 20.6)
    perform("Chop", "log", "Harvest")
    visit(-6.6, -0.8)
    perform("Mine", "quartz")
    visit(15, -5.7)
    perform("Cast", "fish", "Fishing")
    assert set(['0,0:31', '-1,-1:98']) <= saved['changes'].keys()
    visit(0, 0)
    page.tap('#bag')
    tab('Craft')
    action(0)
    tab('Inventory')
    action('fire')
    tab('Craft')
    page.select_option('#discipline', label='Cooking')
    action(6)
    life = read()
    assert life['bag']['grilled'] == 1 and 'fish' not in life['bag']
    assert life['bag']['log'] == 2 and 'fire' in life['stations']
    page.tap('#shut')
    page.reload()
    page.wait_for_function('window.wilderland?.frames>=4')
    assert page.evaluate('wilderland.life.stations.fire') == life['stations']['fire']
    page.tap('#bag')
    action("grilled")
    assert 'grilled' not in read()['bag']
    action('pack-fire')
    assert 'fire' in read()['bag'] and not read()['stations']
    print("Legacy save, four harvests, placement, cooking, reload and packing passed", flush=True)

    # Additional materials let the same save exercise the rest of the camp in one location.
    saved['life']['bag'].update(log=30, stone=20, fiber=20, iron=6, leaf=5, berry=1)
    visit(0, 0, -0.46)
    page.tap('#bag')
    page.select_option("#category",label="Stations")
    assert not page.locator('#kitBody [data-id="bread"]').count()
    action('fire')
    tab('Craft')
    action(1)
    tab('Inventory')
    action("bench")
    tab('Craft')
    action(2)
    action(3)
    tab("Inventory")
    action("forge")
    action("still")
    tab("Craft")
    page.set_viewport_size(dict(width=390, height=844))
    page.select_option('#discipline', label='Smithing')
    action(14)
    action(14)
    shot("Smithing")
    action(15)
    assert read()['gear']['weapon'] == 'sword'
    page.select_option('#discipline', label='Alchemy')
    action(19)
    assert read()['bag']['tonic'] == 1
    page.select_option('#discipline', label='Fletching')
    action(10)
    action(12)
    tab('Inventory')
    shot("Satchel")
    action("knife")
    action("bow")
    assert read()['gear']['weapon'] == 'bow'
    page.tap('#shut')
    settle()
    shot("Trail")
    page.set_viewport_size(dict(width=932, height=430))
    settle()
    shot("Fireside")
    page.tap("#strike")
    page.wait_for_function('wilderland.life.bag.arrow===7')
    page.wait_for_function('wilderland.shots===0')
    print("All stations, crafts, equipment, arrow flight passed", flush=True)

    saved["life"]["gear"]["weapon"] = "sword"
    saved["life"]["gear"]["coat"] = "mail"
    saved["life"]["bag"]["mail"] = 1
    visit(39.14, -10.37, 1.21)
    page.wait_for_function('wilderland.creatures.some(c=>c.windup>0)')
    shot("Wolf")
    page.wait_for_function("wilderland.life.hp<99")
    page.tap('#strike')
    page.wait_for_function("wilderland.creatures.some(c=>c.hp===19)")
    page.wait_for_function('h => wilderland.hour > h+0.045', arg=page.evaluate('wilderland.hour'))
    page.tap('#strike')
    page.wait_for_function('wilderland.life.bag.hide>0')
    assert read()['bag']['meat'] >= 1 and 'game:1,-1' in saved['changes']
    saved["life"]["hp"] = 0
    visit(39.14, -10.37, 1.21)
    page.wait_for_selector('#fallen[open]')
    print("Recovering",flush=True)
    with page.expect_navigation():
        page.tap('#return')
    page.wait_for_function('window.wilderland?.frames>=3 && wilderland.x===0')
    assert read()['hp'] > 0 and saved['life']['bag']['hide'] >= 1
    page.close()
    assert not errors, errors
    print("Wolf windup, bite, sword, loot and rescue passed", flush=True)


with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
    try:
        exercise(browser)
    finally:
        browser.close()
