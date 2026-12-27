// Independent context only. No user world, save or account is touched.
import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
const wk = process.env.WILDERLAND_WEBKIT === "1";
const browser = wk
  ? await webkit.launch({
      headless: true,
      executablePath: webkit.executablePath(),
    })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
try {
  const page = await browser.newPage({
    viewport: { width: 932, height: 480 },
    hasTouch: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const url =
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
    "?inspect&seed=732";
  await page.addInitScript(() => {
    if (localStorage.getItem("test.seeding")) return;
    localStorage.setItem("test.seeding", "done");
    localStorage.setItem("wild.1.732", "{damaged");
    localStorage.setItem(
      "wild.1.732.prior",
      JSON.stringify({
        seed: 732,
        x: 0,
        z: 0,
        yaw: 0,
        hour: 9,
        seen: ["-99,4"],
        pins: [{ x: 1, z: 0, name: "Flood mark" }],
        changes: {},
      }),
    );
  });
  await page.goto(url);
  await page.waitForSelector("#original");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  assert.equal(
    await page.evaluate(() => localStorage.getItem("wild.1.732")),
    "{damaged",
  );
  await page.tap("#rolling");
  assert.match(await page.innerText("#restoreInfo"), /1 waypoint/);
  await Promise.all([page.waitForEvent("load"), page.tap("#restoreWorld")]);
  await page.waitForFunction(() => window.wilderland?.frames >= 4);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("wild.restore.previous")),
    "{damaged",
  );
  await page.tap("#pause");
  await page.tap("#manage");
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open("wilderland-survey", 1);
        req.onsuccess = () => {
          const db = req.result;
          const read = db
            .transaction("worlds")
            .objectStore("worlds")
            .get("world:732");
          read.onsuccess = () => {
            db.close();
            resolve(!!read.result?.ids.length);
          };
        };
      }),
  );
  await page.tap("#archive");
  await page.waitForSelector("#restoreInfo");
  assert.match(await page.innerText("#restoreInfo"), /1 waypoint/);
  await page.tap("#abortRestore");
  await page.tap("#leaveFiles");
  console.log(
    "PASS rolling recovery, invalid source preserved, secondary checkpoint",
  );
  await page.tap("#handling summary");
  await page.tap("#contrast");
  await page.tap("#slowReel");
  await page.fill("#worldVolume", "30");
  await page.fill("#cueVolume", "80");
  await page.tap("#arrangePad");
  const hit = page.locator('[data-for="strike"]');
  const b = await hit.boundingBox();
  assert(b && b.width >= 44);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(440, 205, { steps: 3 });
  await page.mouse.up();
  await page.tap("#padSave");
  await page.tap("#resume");
  const at = async () => page.locator("#strike").boundingBox();
  const moved = await at();
  assert(Math.abs(moved.x + moved.width / 2 - 440) < 2);
  await page.reload();
  await page.waitForFunction(() => window.wilderland?.frames >= 3);
  assert.equal((await at()).x, moved.x);
  assert(await page.isChecked("#slowReel"));
  assert.equal(await page.inputValue("#worldVolume"), "30");
  assert.equal(await page.inputValue("#cueVolume"), "80");
  await page.setViewportSize({ width: 932, height: 449 });
  await page.waitForFunction(
    () => document.querySelector("#strike").style.translate !== "",
  );
  const compact = await at();
  assert(Math.abs(compact.x + compact.width / 2 - 440) < 2);
  assert(Math.abs(compact.y + compact.height / 2 - (205 * 449) / 480) < 2);
  assert(
    await page.evaluate(() => document.body.classList.contains("highContrast")),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(
    () =>
      document.querySelector("#strike").getBoundingClientRect().right <= 390,
  );
  await page.setViewportSize({ width: 932, height: 480 });
  await page.waitForFunction(
    () => document.querySelector("#strike").style.translate !== "",
  );
  await page.tap("#pause");
  await page.tap("#handling summary");
  await page.tap("#arrangePad");
  await page.tap("#padReset");
  await page.tap("#padSave");
  await page.tap("#resume");
  assert(Math.abs((await at()).x - b.x) < 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS controls move, persist, rotate and reset",
    browser.version(),
  );
} finally {
  await browser.close();
}
