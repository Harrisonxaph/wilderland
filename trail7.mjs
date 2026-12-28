// Empty browser profile. Only drive game inputs. Never write to the save or game state.
import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
const wk = !!process.env.WILDERLAND_WEBKIT;
const browser = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
const p = await browser.newPage({
  viewport: { width: 800, height: 418 },
  isMobile: true,
  hasTouch: true,
});
p.setDefaultTimeout(45000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text().slice(0, 200));
});
const state = () =>
  p.evaluate(() => {
    const q = window.wilderland;
    return {
      x: q.x,
      z: q.z,
      seed: q.seed,
      targets: q.targets,
      job: q.job,
      harvests: q.life.harvests,
      bag: q.life.bag,
      stations: q.life.stations,
      hp: q.life.hp,
      frames: q.frames,
    };
  });
const snap = (id) =>
  p.screenshot({
    path: "review/release/trail-" + (wk ? "wk" : "cr") + "-" + id + ".jpg",
    quality: 92,
  });
const ready = () => p.waitForFunction(() => window.wilderland?.frames > 6);
async function walk(to) {
  const s = await state(),
    sign = Math.sign(to - s.x);
  const box = await p.locator("#stick").boundingBox();
  await p.mouse.move(box.x + box.width / 2 + sign * 36, box.y + box.height / 2);
  await p.mouse.down();
  try {
    await p.waitForFunction(
      ([x, sign]) => (window.wilderland.x - x) * sign >= 0,
      [to, sign],
      { timeout: 90000 },
    );
  } finally {
    await p.mouse.up();
  }
  const { frames } = await state();
  await p.waitForFunction((f) => window.wilderland.frames > f + 5, frames);
}
async function harvest(label, item) {
  console.log("reach", await state());
  for (let i = 0; i < 9; i++) {
    const txt = await p.textContent("#interact span");
    if (txt.startsWith(label) && !txt.includes("Stump")) break;
    assert(await p.isVisible("#cycle"), txt);
    await p.tap("#cycle");
  }
  assert((await p.textContent("#interact span")).startsWith(label));
  await p.tap("#interact");
  await p.waitForFunction(() => !!window.wilderland.job);
  await snap(label);
  await p.waitForFunction(
    (id) => !window.wilderland.job && window.wilderland.life.bag[id] >= 2,
    item,
  );
}
try {
  await p.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&seed=-505",
  );
  await ready();
  const start = await state();
  assert.equal(start.seed, -505);
  assert.equal(start.harvests, 0);
  assert.deepEqual(start.bag, { knife: 1, axe: 1, pick: 1, rod: 1, bread: 2 });
  await walk(-4.95);
  await harvest("Chop", "log");
  await walk(-9.97);
  await harvest("Mine", "stone");
  await walk(-0.36);
  await p.tap("#bag");
  await p.tap("#tabs button:nth-child(2)");
  const fire = p
    .locator(".entry")
    .filter({ has: p.locator("strong", { hasText: "Campfire" }) })
    .first();
  await fire.locator("button").tap();
  await p.tap("#tabs button:nth-child(1)");
  await fire.locator("button").tap();
  await p.tap("#confirmSite");
  assert(
    (await state()).stations.fire ||
      (await p.textContent("#kitNote")).includes("placed"),
  );
  await p.tap("#toJourney");
  await snap("journey");
  await p.getByRole("button", { name: "Pack", exact: true }).tap();
  await p.tap("#gearLink");
  await p.tap("#dismiss");
  await p.setViewportSize({ width: 390, height: 780 });
  await p.tap("#bag");
  await p.tap("#tabs button:nth-child(2)");
  await p.selectOption("#discipline", "Smithing");
  await snap("craft");
  await p.tap("#shut");
  await p.setViewportSize({ width: 800, height: 418 });
  await p.reload();
  await ready();
  const end = await state();
  assert(
    end.stations.fire &&
      Math.hypot(end.x, end.z) < 1.4 &&
      end.harvests >= 2 &&
      end.hp > 0,
  );
  await snap("home");
  assert.deepEqual(errors, []);
  console.log(
    "PASS fresh browser harvest, mine, walk home, craft, place, menus, rotate and reload",
    end,
  );
} catch (e) {
  console.log(await state(), errors);
  await snap("issue");
  throw e;
} finally {
  await browser.close();
}
