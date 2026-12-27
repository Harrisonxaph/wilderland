// Render normal, seeded residents from reproducible review saves.
// No enemy or control state is injected into the running game.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
import { pocket } from "./calendar.ts";
import { generate } from "./world.ts";
import { restore, give, use } from "./provisions.ts";
import { creature } from "./encounters.ts";
import { obstacles } from "./obstacles.ts";

const w = generate(732);
function find(id, weapon, d, hour, elite = false) {
  const life = restore();
  give(life, { [weapon]: 1, buckler: 1, scale: 1, arrow: 20 });
  for (const gear of [weapon, "scale", "buckler"]) assert(use(life, gear));
  const geo = obstacles(w, life, {});
  for (let r = 2; r < 56; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const c = creature(w, i, j);
        if (!c || c.species !== id || c.elite !== elite) continue;
        const site = pocket(w, Math.floor(c.x / 32), Math.floor(c.z / 32));
        if (site && Math.hypot(site.x - c.x, site.z - c.z) < 12) continue;
        const nodes = [];
        for (
          let a = Math.floor((c.x - 12) / 48);
          a <= Math.floor((c.x + 12) / 48);
          a++
        )
          for (
            let b = Math.floor((c.z - 12) / 48);
            b <= Math.floor((c.z + 12) / 48);
            b++
          )
            nodes.push(...w.populate(a, b));
        geo.index(nodes);
        if (
          geo.blocked(c.x, c.y, c.z, true) ||
          nodes.some((n) => Math.hypot(n.x - c.x, n.z - c.z) < 2.3)
        )
          continue;
        for (let k = 0; k < 16; k++) {
          const heading = (k * Math.PI) / 8,
            yaw = heading - (weapon === "waraxe" ? 0.78 : 0.57);
          const x = c.x + Math.sin(heading) * d,
            z = c.z + Math.cos(heading) * d,
            y = w.floorAt(x, z);
          if (
            Math.abs(y - c.y) > 0.48 ||
            w.surfaceAt(x, z) > y - 0.3 ||
            geo.obscured({ x, y, z }, c)
          )
            continue;
          if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.3)) continue;
          let clear = true;
          for (let h = 0; h < 7; h += 0.4) {
            const u = x + Math.sin(yaw) * h,
              v = z + Math.cos(yaw) * h;
            if (
              w.floorAt(u, v) > y + 0.66 ||
              w.history.clear(u, v) ||
              w.land.clear(u, v) ||
              w.formations.clear(u, v) ||
              nodes.some(
                (n) => Math.hypot(n.x - u, n.z - v) < (n.tree ? 3.4 : 1.75),
              )
            ) {
              clear = false;
              break;
            }
          }
          if (clear)
            return {
              x,
              z,
              life,
              seed: 732,
              dayIndex: 1,
              pins: [],
              seen: [],
              hour,
              yaw,
              changes: {},
            };
        }
      }
  throw Error("No viewpoint for " + id);
}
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
