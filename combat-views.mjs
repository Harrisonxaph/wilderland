// Render normal, seeded residents from reproducible review saves.
// No enemy or control state is injected into the running game.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
import { find } from "./combat-seed.mjs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [name, id, weapon, d, hour, elite] of [
    ["Briar", "briar", "spear", 3.12, 9, false],
    ["Dawn", "fen", "wand", 4.42, 16, false],
    ["Gilded", "reef", "waraxe", 2.34, 14, true],
    ["Cairn", "cairn", "bow", 3.22, 10, false],
  ]) {
    const state = find(id, weapon, d, hour, elite);
    const page = await browser.newPage({
      viewport: { width: 932, height: 480 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    page.setDefaultTimeout(45000);
    await page.addInitScript(
      (state) => localStorage.setItem("wild.1.732", JSON.stringify(state)),
      state,
    );
    await page.goto(
      (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
        "?inspect&weather=clear&hour=" +
        hour,
    );
    await page.waitForFunction(() => window.wilderland?.frames >= 3);
    const inspect = () =>
      page.evaluate(() => {
        const s = window.wilderland;
        return {
          hp: s.life.hp,
          energy: s.life.energy,
          weapon: s.life.gear.weapon,
          guard: s.guard,
          roll: s.roll,
          shots: s.shots,
          frames: s.frames,
          triangles: s.triangles,
          draws: s.draws,
          seen: s.creatures.map((c) => [c.species, c.elite, c.windup]),
        };
      });
    const initial = await inspect();
    console.log(name, state.x, state.z, JSON.stringify(initial));
    assert.deepEqual(errors, []);
    assert.equal(initial.weapon, weapon);
    assert(
      initial.seen.some(([kind, variant]) => kind === id && variant === elite),
    );
    const cdp = await page.context().newCDPSession(page);
    const press = async (selector) => {
      const b = await page.locator(selector).boundingBox();
      assert(b && b.width >= 44 && b.height >= 44);
      const hit = await page.evaluate(
        ({ x, y, width, height }) =>
          document
            .elementFromPoint(x + width / 2, y + height / 2)
            ?.closest("button")?.id,
        b,
      );
      assert.equal(
        "#" + hit,
        selector,
        "Input covered · " + selector + " by " + hit,
      );
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
    };
    const release = () =>
      cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    if (name === "Briar") {
      await press("#guard");
      console.log("Guard pressed", JSON.stringify(await inspect()));
      await page.waitForFunction(() => wilderland.guard);
    }
    if (name === "Dawn") {
      await press("#strike");
      await release();
      await page.waitForFunction(() => wilderland.life.energy < 95);
    }
    const bytes = await page.screenshot({ type: "jpeg", quality: 91 });
    assert(bytes.length > 20000);
    writeFileSync("review/" + name + ".jpg", bytes);
    if (name === "Briar") {
      await release();
      await page.waitForFunction(() => !wilderland.guard);
      await press("#evade");
      await page.waitForFunction(() => wilderland.roll > 0);
      await release();
    }
    if (name === "Gilded") {
      await press("#strike");
      await release();
      await page.waitForFunction(() => wilderland.life.energy < 90);
      await page.setViewportSize({ width: 390, height: 844 });
      const buttons = await page.evaluate(() =>
        ["guard", "evade", "jump", "strike"].map((id) =>
          document.getElementById(id).getBoundingClientRect().toJSON(),
        ),
      );
      for (const b of buttons) {
        assert(b.x >= 0 && b.right <= 390 && b.y >= 0 && b.bottom <= 844);
        for (const a of buttons)
          if (a !== b)
            assert(
              a.right <= b.x ||
                a.x >= b.right ||
                a.bottom <= b.y ||
                a.y >= b.bottom,
            );
      }
    }
    assert.deepEqual(errors, []);
    console.log("Touch check", name, JSON.stringify(await inspect()));
    await page.close();
  }
} finally {
  await browser.close();
}
