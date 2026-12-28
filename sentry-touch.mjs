// Start in the woodland on the actual seed 732. Only provide a position.
// No injected creature, inventory, combat status, clock or input shortcut.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { creature } from "./encounters.ts";
import { mkdir } from "node:fs/promises";
const guard = creature(generate(732), 19, 3);
assert(guard.elite);
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 932, height: 480 },
    hasTouch: true,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.addInitScript(
    (data) => {
      if (!localStorage.getItem("wild.1.732"))
        localStorage.setItem("wild.1.732", JSON.stringify(data));
    },
    {
      seed: 732,
      x: guard.x - 0.92,
      z: guard.z - 6,
      yaw: Math.PI,
      hour: 11,
      pins: [],
      seen: [],
      changes: {},
    },
  );
  await page.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&hour=11&weather=clear",
  );
  await page.waitForFunction(() => window.wilderland?.frames >= 3);
  const read = () =>
    page.evaluate(() => {
      const s = window.wilderland,
        c = s.creatures.find((c) => c.elite);
      return {
        x: s.x,
        z: s.z,
        hp: s.life.hp,
        stance: s.stance,
        cache: s.caches[0],
        guard: c && [c.id, c.x, c.z, c.hp, c.angry],
        alert: s.danger,
        label: document.querySelector("#interact").textContent,
      };
    });
  const start = await read();
  console.log("Start", start);
  assert.equal(start.guard[0], guard.id);
  assert.equal(start.cache.x, guard.x);
  await page.tap("#pace");
  await page.tap("#pace");
  await page.waitForFunction(() => window.wilderland.stance === 2);
  console.log("Sneaking", await read());
  const stick = await page.locator("#stick").boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, dy) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        dy === null
          ? []
          : [
              {
                x: stick.x + stick.width / 2,
                y: stick.y + stick.height / 2 + dy,
                id: 1,
              },
            ],
    });
  await touch("touchStart", -37);
  try {
    await page.waitForFunction((z) => window.wilderland.z >= z, guard.z - 1.68);
  } finally {
    await touch("touchEnd", null);
    console.log("Stopped", await read());
  }
  await page.waitForFunction(
    () =>
      document
        .querySelector("#interact")
        .textContent.includes("Open supply pack"),
    null,
    { timeout: 15000 },
  );
  await mkdir("review", { recursive: true });
  await page.screenshot({ path: "review/Sentry.jpg", quality: 92 });
  const at = await read();
  console.log("At pack", at);
  assert.equal(at.guard[4], false);
  assert.equal(at.guard[3], guard.hp);
  // Search requires 0.75 s of simulation. Shared software renderers may take
  // more than 12 wall seconds for those frames. Keep a gameplay-frame bound.
  const frame = await page.evaluate(() => window.wilderland.frames);
  await page.tap("#interact");
  const cooldown = "pack:" + guard.id;
  await page.waitForFunction(
    ([key, start]) =>
      window.wilderland.changes.includes(key) ||
      window.wilderland.frames - start > 120,
    [cooldown, frame],
  );
  assert(
    await page.evaluate(
      (key) => window.wilderland.changes.includes(key),
      cooldown,
    ),
    "Supply pack still sealed after 120 frames",
  );
  await page.screenshot({ path: "review/Unseen.jpg", quality: 92 });
  const result = await page.evaluate(() => ({
    message: document.querySelector("#feedback").textContent,
    life: window.wilderland.life,
  }));
  assert.match(result.message, /Unseen/);
  assert.equal(result.life.hp, 100);
  assert.equal(result.life.bag.bandage, 2);
  assert.equal(result.life.bag.arrow, 6);
  await page.reload();
  await page.waitForFunction(() => window.wilderland?.frames >= 3);
  assert(
    await page.evaluate(
      (key) =>
        window.wilderland.changes.includes(key) &&
        window.wilderland.life.bag.bandage === 2,
      cooldown,
    ),
  );
  assert(!(await read()).cache);
  assert.deepEqual(errors, []);
  console.log(
    "PASS seeded touch approach, unwounded guard, reward and cooldown on reload",
    result.message,
  );
} finally {
  await browser.close();
}
