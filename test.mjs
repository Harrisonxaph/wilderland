import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const origin = process.env.WILDERLAND_URL || "http://127.0.0.1:3000/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 540 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(origin + "?inspect");
  await page.waitForSelector("#time span:not(:empty)", { timeout: 60000 });
  await page.screenshot({ path: "/tmp/world.jpg" });
  const state = () => page.evaluate(() => window.wilderland);
  console.log(await state());
  assert((await state()).hour >= 7.05);
  assert.equal((await state()).audio, "idle");
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [
    { x: 98, y: 440, id: 1 },
    { x: 600, y: 200, id: 2 },
  ]);
  await touch("touchMove", [
    { x: 98, y: 390, id: 1 },
    { x: 640, y: 200, id: 2 },
  ]);
  await page.waitForFunction(
    () => window.wilderland.z < -0.15 && window.wilderland.yaw > 0.1,
    null,
    { timeout: 60000 },
  );
  await touch("touchEnd", []);
  console.log(await state());
  assert((await state()).hour >= 7.05);

  await page.waitForFunction(
    () =>
      window.wilderland.shadeVersion > 1 &&
      window.wilderland.audio === "running" &&
      !document.getElementById("report").disabled,
    null,
    { timeout: 90000 },
  );
  await page.tap("#jump");
  await page.waitForFunction(() => window.wilderland.jump > 0);
  await page.tap("#pause");
  assert(await page.isVisible("dialog[open]"));
  const frozen = await state();
  assert.equal(frozen.bones, 13);
  assert(await page.isVisible("#stats"));
  assert.notEqual(await page.textContent("#latest"), "—");
  assert(await page.isEnabled("#report"));
  assert(!(await page.isVisible("#liveFps")));
  for (const size of [
    { width: 667, height: 320 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    assert(
      await page
        .locator("#pauseMenu")
        .evaluate((d) => d.scrollHeight <= d.clientHeight + 1),
    );
  }
  assert(await page.isChecked("#sound"));
  await page.tap("#sound");
  assert(!(await page.isChecked("#sound")));
  await page.tap("#showFps");
  assert(await page.isChecked("#showFps"));
  await page.screenshot({ path: "review/Performance.jpg", quality: 94 });
  const report = page.waitForEvent("download");
  await page.getByText("Save performance report").click();
  const file = await report;
  const { readFile } = await import("node:fs/promises");
  const data = JSON.parse(await readFile(await file.path(), "utf8"));
  assert(data.windows.length > 0);
  assert(
    data.windows.every((w) =>
      [w.streamMs, w.renderMs, w.saveMs].every(
        (n) => Number.isFinite(n) && n >= 0,
      ),
    ),
  );
  assert(data.windows.some((w) => w.renderMs > 0));
  assert.match(await page.textContent("#frameBudget"), /33.3 ms/);
  assert(data.windows.every((w) => w.fps > 0 && w.p95ms > 0));
  await page.waitForTimeout(300);
  assert.deepEqual(await state(), frozen);
  await page.tap("#resume");
  assert(await page.isVisible("#liveFps"));
  assert((await page.textContent("#liveFps")).includes(" FPS"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/mobile.jpg" });
  await page.tap("#atlas");
  const journalState = await state();
  await page.tap("#notes");
  assert(await page.isVisible("#folio"));
  assert.equal(
    await page.locator("#subjects button").count(),
    journalState.notes.length,
  );
  assert.equal(await page.isVisible("#recall"), journalState.notes.length > 0);
  await page.tap("#toMap");
  assert.equal((await state()).frames, journalState.frames);
  await page.tap("#chart", { position: { x: 220, y: 170 } });
  await page.fill("#label", "Old ford");
  await page.tap("#pin");
  await page.screenshot({ path: "/tmp/atlas.jpg" });
  const record = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("wild.1.732")));
  const saved = await record();
  assert.equal(saved.pins[0].name, "Old ford");
  assert(saved.seen.length > 100);
  await page.reload();
  await page.waitForFunction(() => window.wilderland?.frames > 0);
  const restored = await state();
  assert(await page.isVisible("#liveFps"));
  assert(!(await page.isChecked("#sound")));
  assert.equal(restored.audio, "idle");
  assert.equal(saved.dayIndex, 0);
  assert.equal(restored.dayIndex, saved.dayIndex);
  assert(restored.weather.mist > 0);
  assert.equal(restored.x, saved.x);
  assert.equal(restored.z, saved.z);
  assert.equal(restored.chunks, 49);
  await page.tap("#atlas");
  assert.equal(
    await page.locator("#pins option").last().textContent(),
    "Old ford",
  );
  await page.selectOption("#pins", "0");
  await page.tap("#remove");
  assert.equal((await record()).pins.length, 0);
  await page.evaluate(() => {
    const seed = 812;
    localStorage.setItem(
      "wild.1.812",
      JSON.stringify({
        seed,
        x: 31,
        z: -14,
        yaw: 0,
        hour: 23,
        seen: [],
        pins: [],
        changes: { expired: 1, "0,0/8": Date.now() + 300000 },
      }),
    );
  });
  await page.goto(origin + "?inspect&hour=23&seed=812");
  await page.waitForFunction(() => window.wilderland?.frames > 1);
  assert.equal((await state()).day, 0);
  const night = await state();
  assert.equal(night.dayIndex, 0);
  assert(night.weather.aurora > 0);
  assert.equal(night.seed, 812);
  assert.equal(night.swimming, true);
  assert.deepEqual(night.changes, ["0,0/8"]);
  assert.equal(await page.isVisible("#jump"), false);
  await page.keyboard.down("w");
  await page.waitForFunction(() => window.wilderland.z < -14.1);
  await page.keyboard.up("w");
  assert.equal((await record()).seed, 732);
  console.log(await state());
  await page.screenshot({ path: "/tmp/night.jpg" });
  assert(await page.isVisible("#dive"));
  assert.equal((await state()).depth, 0);
  const diveButton = await page.locator("#dive").boundingBox();
  await touch("touchStart", [
    { x: diveButton.x + 30, y: diveButton.y + 30, id: 3 },
  ]);
  await page.waitForFunction(() => window.wilderland.depth > 0.91, null, {
    timeout: 90000,
  });
  await touch("touchEnd", []);
  const diver = await state();
  assert(diver.submerged && diver.cameraY < 0 && !diver.visibleWater);
  await page.keyboard.down("w");
  await page.waitForFunction((z) => window.wilderland.z < z - 0.18, diver.z, {
    timeout: 60000,
  });
  await page.keyboard.up("w");
  const underwater = await state();
  assert(underwater.submerged && underwater.depth <= -underwater.bed - 0.76);
  await page.reload();
  await page.waitForFunction(() => window.wilderland?.frames > 1, null, {
    timeout: 90000,
  });
  const restoredDive = await state();
  assert(restoredDive.submerged);
  assert(Math.abs(restoredDive.depth - underwater.depth) < 1e-6);
  assert((await page.locator("#atlas span").textContent()).includes(" m"));
  await touch("touchStart", [{ x: 232, y: 544, id: 5 }]);
  await touch("touchMove", [{ x: 232, y: 270, id: 5 }]);
  await touch("touchEnd", []);
  await page.waitForFunction(() => window.wilderland.pitch < -0.95, null, {
    timeout: 60000,
  });
  const lookingUp = await state();
  assert(lookingUp.cameraY > lookingUp.bedAtEye && lookingUp.cameraY < 0);
  assert(!lookingUp.terrestrial);
  const riseButton = await page.locator("#rise").boundingBox();
  await touch("touchStart", [
    { x: riseButton.x + 30, y: riseButton.y + 30, id: 4 },
  ]);
  await page.waitForFunction(
    () => window.wilderland.depth === 0 && window.wilderland.visibleWater,
    null,
    { timeout: 90000 },
  );
  await touch("touchEnd", []);
  const surfaced = await state();
  assert(
    surfaced.cameraY > 0 && surfaced.pitch >= -0.38 && surfaced.terrestrial,
  );
  assert(surfaced.reflection.renders > 0 && surfaced.rings > 0);
  console.log(
    "Touch dive, underwater motion, depth reload, upward drag and touch rise passed",
  );
  assert.deepEqual(errors, []);
  await page.close();

  // A failed image request should degrade terrain detail without halting play.
  const offline = await browser.newPage({
    viewport: { width: 480, height: 320 },
  });
  offline.on("pageerror", (e) => errors.push(String(e)));
  const intercepted = new Set();
  await offline.route("**/*.png", (route) => {
    const file = new URL(route.request().url()).pathname.split("/").pop();
    const name = ["ground", "ripples"].find((k) => file.startsWith(k));
    if (!name) return route.continue();
    intercepted.add(name);
    return route.abort();
  });
  await offline.emulateMedia({ reducedMotion: "reduce" });
  await offline.goto(origin + "?inspect&weather=storm&hour=12");
  await offline.waitForFunction(() => window.wilderland?.frames >= 2, null, {
    timeout: 90000,
  });
  const fallback = await offline.evaluate(() => window.wilderland);
  assert.equal(fallback.weather.flash, 0);
  assert(fallback.drops > 0);
  await offline.emulateMedia({ reducedMotion: "no-preference" });
  await offline.waitForFunction(
    () => window.wilderland.weather.flash === 1,
    null,
    { timeout: 90000 },
  );
  console.log(
    "Changing Reduce Motion suppressed lightning without stopping rain",
  );
  assert.equal(intercepted.size, 2);
  assert.equal(fallback.packedRipples, false);
  assert.equal(fallback.packedGround, false);
  assert(fallback.triangles > 20000 && fallback.grass > 0);
  assert.deepEqual(errors, []);
  console.log("Blocked ground and ripple images, fallback scene rendered");
} finally {
  await browser.close();
}
