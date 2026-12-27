import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { generate, regen } from "./world.ts";
import { build, cost } from "./settlement.ts";
import { restore, give, use } from "./provisions.ts";
const browser =
  process.env.WILDERLAND_WEBKIT === "1"
    ? await webkit.launch({
        headless: true,
        executablePath: webkit.executablePath(),
      })
    : await chromium.launch({
        executablePath: process.env.CHROME || "/usr/bin/chromium",
        args: ["--enable-unsafe-swiftshader"],
      });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 932, height: 480 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  console.log("Browser", browser.version());
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const world = generate(732);
  const setup = () => {
    const layout = [
      ["tower", -4, -6],
      ["gate", 0, -6],
      ["palisade", 2, -6],
      ["palisade", -2, -6],
      ["beacon", -2, -4],
      ["bivvy", 4, -5],
      ["dummy", 2, -3],
    ];
    const cache = new Map(),
      reasons = {};
    let best;
    for (let i = 0; i < 2400; i++) {
      const x = Math.round(Math.sin(i * 2.4) * Math.sqrt(i) * 3),
        z = Math.round(Math.cos(i * 2.4) * Math.sqrt(i) * 3),
        y = world.floorAt(x, z);
      if (
        y < world.surfaceAt(x, z) + 0.45 ||
        world.zone(x, z, y) === "Mountains" ||
        world.floorAt(x, z + 3) > y + 0.7
      )
        continue;
      const nodes = [];
      for (let a = Math.floor((x - 8) / 48); a <= Math.floor((x + 8) / 48); a++)
        for (
          let b = Math.floor((z - 10) / 48);
          b <= Math.floor((z + 4) / 48);
          b++
        ) {
          const key = a + "," + b;
          if (!cache.has(key)) cache.set(key, world.populate(a, b));
          nodes.push(...cache.get(key));
        }
      if (nodes.some((n) => n.tree && Math.hypot(n.x - x, n.z - z) < 1.2))
        continue;
      const life = restore();
      const cleared = Object.fromEntries(
        nodes
          .filter((n) => Math.abs(x - n.x) < 7 && z - n.z < 9 && n.z - z < 4)
          .map((n) => [
            n.id,
            Date.now() + 1000 * regen[n.tree ? "tree" : "mineral"],
          ]),
      );
      for (const [k, a, b] of layout) {
        give(life, cost(k, "timber"));
        for (const [dx, dz] of [
          [0, 0],
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
          [0, -2],
          [0, 2],
        ]) {
          const result = build(
            life,
            world,
            cleared,
            nodes,
            { x, y, z },
            { x: x + a + dx, z: z + b + dz },
            k,
            "timber",
            k === "tower" ? 2 : 0,
          );
          if (!result.reason) break;
          reasons[result.reason] = (reasons[result.reason] || 0) + 1;
        }
      }
      if (life.home && (!best || life.home.serial > best.life.home.serial))
        best = { life, x, z, cleared };
      if (best?.life.home.serial === 7) return best;
    }
    console.log("Camp search", reasons, best?.life.home.serial);
    if (best?.life.home.serial >= 4) return best;
    throw Error("No camp found");
  };
  const { life, x, z, cleared } = setup();
  console.log(
    "Camp at",
    x,
    z,
    life.home.pieces.map((q) => q.kind),
  );
  give(life, { helm: 1, greaves: 1, furCape: 1, fiber: 6, log: 4, coat: 1 });
  for (const id of ["helm", "greaves", "furCape", "coat"]) use(life, id);
  give(life, { sword: 1, buckler: 1, wand: 1, bow: 1, arrow: 24, tonic: 2 });
  await page.addInitScript(
    ({ life, x, z, cleared }) => {
      if (!localStorage.getItem("wild.1.732"))
        localStorage.setItem(
          "wild.1.732",
          JSON.stringify({
            seed: 732,
            x,
            z,
            yaw: 0,
            hour: 10,
            seen: [],
            pins: [],
            changes: cleared,
            life,
          }),
        );
    },
    { life, x, z, cleared },
  );
  await page.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&weather=clear&hour=10",
  );
  await page.waitForFunction(() => window.wilderland?.frames >= 3);
  const snap = async (name) => {
    let bytes = await page.screenshot({
      type: "jpeg",
      quality: 90,
      path: "review/" + name + ".jpg",
    });
    assert(bytes.length > 20000);
  };
  await snap("Camp");
  await page.tap("#focus");
  await page.tap("#pace");
  await page.tap("#quick");
  await snap("Wheel");
  await page.tap("#field");
  await page.tap('[data-field="read"]');
  await snap("Field");
  await page.tap("#tune");
  await page.fill('[data-name="1"]', "Fell path");
  await page.tap('[data-store="1"]');
  assert.equal(await page.inputValue('[data-name="1"]'), "Fell path");
  await page.tap('[data-set="left"]');
  await page.tap('[data-store="0"]');
  await page.tap("#tune");
  await page.tap('[data-pick="3"]');
  await page.waitForFunction(() => wilderland.life.gear.weapon === "wand");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [812, 375],
    [667, 375],
    [1024, 768],
    [768, 1024],
    [932, 480],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [left, large] of [
      [true, false],
      [true, true],
      [false, true],
      [false, false],
    ]) {
      await page.evaluate(
        ({ left, large }) => {
          document.body.classList.toggle("ctl-left", left);
          document.body.classList.toggle("ctl-large", large);
          document.body.classList.toggle("ctl-raised", large);
        },
        { left, large },
      );
      const buttons = await page.evaluate(() =>
        [
          "quick",
          "guard",
          "evade",
          "jump",
          "strike",
          "focus",
          "pace",
          "stick",
        ].map((id) => [
          id,
          document.getElementById(id).getBoundingClientRect().toJSON(),
        ]),
      );
      for (const [i, a] of buttons)
        for (const [j, b] of buttons)
          if (i !== j) {
            assert(
              a.width >= 44 &&
                a.height >= 44 &&
                a.x >= 0 &&
                a.right <= width &&
                a.bottom <= height,
              [width, height, left, large, i, a.width, a.height].join(" "),
            );
            assert(
              a.right <= b.x ||
                b.right <= a.x ||
                a.bottom <= b.y ||
                b.bottom <= a.y,
              [
                width,
                height,
                left,
                large,
                i,
                "overlaps",
                j,
                JSON.stringify(a),
                JSON.stringify(b),
              ].join(" "),
            );
          }
    }
  }
  console.log("PASS 5.5 28 touch layouts, both hands, landscape and portrait");
  await page.evaluate(() => document.body.classList.add("ctl-left"));
  await page.tap("#quick");
  await page.tap("#field");
  await page.tap('[data-element="nature"]');
  await snap("Forge");
  await page.tap("#tune");
  await page.fill('[data-name="1"]', "Fell path");
  await page.tap('[data-store="1"]');
  assert.equal(await page.inputValue('[data-name="1"]'), "Fell path");
  await page.tap('[data-set="left"]');
  await page.tap("#dismiss");
  await page.tap("#bag");
  await page.tap(".departure summary");
  assert.match(await page.locator(".departure").first().innerText(), /Restock/);
  await snap("Departure");
  await page.tap("#tabs button:nth-child(2)");
  await page.selectOption("#discipline", "All");
  assert.equal(await page.locator("[data-make]").count(), 28);
  assert((await page.locator(".entry").count()) >= 86);
  await page.tap('[data-option="equip"]');
  await page.selectOption("#discipline", "Patterns");
  await page.fill("#kitFind", "snare");
  await snap("Codex");
  const make = page.locator('[data-make="0"]');
  assert(await make.isVisible());
  await make.tap();
  assert.match(await page.locator("#kitNote").innerText(), /Loop snare/);
  await page.tap('[data-pattern="snare"]');
  await page.tap('[data-star="snare"]');
  await page.tap('[data-option="starred"]');
  assert.equal(await page.locator("[data-make]").count(), 1);
  await page.tap("#shut");
  await page.tap("#project");
  assert.match(
    await page.locator('[data-pattern="snare"]').innerText(),
    /Unpin/,
  );
  await page.tap("#shut");
  console.log("PASS departure summary, saved pattern and pinned shortcut");
  assert.deepEqual(errors, []);
  console.log("PASS 5.1 touch, equipment wheel and left-hand geometry");
  console.log(
    "PASS 5.5 production camp, element attunement, filtering and making a snare",
  );
} finally {
  await browser.close();
}
