// Exercise the same stick, atlas and persistence used on a phone. Runs only
// in a fresh browser context with a prior-format save outside the gateway.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.addInitScript(() => {
    if (!localStorage.getItem("wild.1.732"))
      localStorage.setItem(
        "wild.1.732",
        JSON.stringify({
          seed: 732,
          x: -186,
          z: 49.9,
          hour: 10,
          seen: [],
          pins: [{ name: "Camp", x: 0, z: 0 }],
          changes: {},
          yaw: 0,
        }),
      );
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints = []) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  async function move(dir, until) {
    const stick = await page.locator("#stick").boundingBox();
    await touch("touchStart", [
      {
        x: stick.x + stick.width / 2,
        y: stick.y + stick.height / 2 + dir * 37,
        id: 1,
      },
    ]);
    await page.waitForFunction(until);
    await touch("touchEnd");
  }
  await page.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&hour=10&weather=clear",
  );
  await page.waitForFunction(() => window.wilderland?.frames >= 4);
  await move(-1, () => window.wilderland?.room === "nave");
  await page.waitForFunction(() => window.wilderland.notes.includes("depths"));
  const before = await page.evaluate(() => window.wilderland);
  assert(
    before.vault === "-2,0" &&
      !before.swimming &&
      before.creatures.some((c) => c.keeper) &&
      before.draws <= 30 &&
      before.triangles < 72000,
  );
  await page.tap("#atlas");
  await page.tap("#notes");
  await page.tap('[data-entry="depths"]');
  assert.equal(await page.textContent("#noteTitle"), "Below the threshold");
  await page.tap("#recall");
  await page.tap("#closeMap");
  await page.reload();
  await page.waitForFunction(() => window.wilderland?.frames >= 4);
  const restored = await page.evaluate(() => window.wilderland);
  assert.equal(restored.room, "nave");
  assert(Math.abs(restored.z - before.z) < 1);
  const save = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("wild.1.732")),
  );
  assert.equal(save.pins[0].name, "Camp");
  assert.equal(save.notes.find((n) => n.id === "depths").z, 50);
  assert.equal(save.z, 49.65);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    (f) => window.wilderland.frames > f + 3,
    restored.frames,
  );
  await move(1, () => !window.wilderland.vault);
  await page.waitForFunction(() => window.wilderland.draws > 15);
  assert.deepEqual(errors, []);
  console.log(
    "Portrait touch entry, journal, landing coordinates, resume, rotation and touch exit passed",
    restored.draws,
    restored.triangles,
  );
} finally {
  await browser.close();
}
