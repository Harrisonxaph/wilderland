// A production animation trace via real multi-touch, then a separate maritime
// endurance fixture. No wall-FPS ranking while other browser tests are running.
import { chromium, webkit } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { summarize } from "./performance7.mjs";
import { readWorld } from "./backups.ts";
const root = "review/release/",
  origin = process.env.WILDERLAND_URL || "http://127.0.0.1:3277/";
let b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const cfg = {
    viewport: { width: 800, height: 418 },
    hasTouch: true,
    isMobile: true,
  },
  errors = [];
async function page(save) {
  const p = await b.newPage(cfg);
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(150000);
  if (save)
    await p.addInitScript((s) => {
      if (!sessionStorage.getItem("embarked")) {
        localStorage.setItem("wild.1.732", s);
        sessionStorage.setItem("embarked", "1");
      }
    }, JSON.stringify(save));
  await p.goto(origin + "?inspect&hour=10");
  await p.waitForFunction(() => window.wilderland?.frames >= 10);
  return p;
}
try {
  if (!process.env.SAIL_ONLY) {
    const p = await page(),
      cdp = await p.context().newCDPSession(p);
    const center = async (selector, id) => {
      const { x, y, width, height } = await p.locator(selector).boundingBox();
      return { x: x + width / 2, y: y + height / 2, id };
    };
    const finger = await center("#stick", 1),
      blade = await center("#strike", 2);
    const touch = (type, touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [finger, blade]);
    const walk = { ...finger, x: finger.x - 36 };
    await touch("touchMove", [walk, blade]);
    const trace = () =>
      p.evaluate(async () => {
        const data = [];
        while (data.length < 11) {
          await new Promise(requestAnimationFrame);
          const { frames, x, knee, spineYaw, cooldown, life } =
            window.wilderland;
          if (data.at(-1)?.frames !== frames)
            data.push({
              frames,
              x,
              knee,
              spineYaw,
              cooldown,
              energy: life.energy,
            });
        }
        return data;
      });
    const windup = await trace();
    // CDP touchEnd lists the contacts being lifted.
    await touch("touchEnd", [blade]);
    const strike = await trace();
    await touch("touchEnd", []);
    const motion = windup.concat(strike);
    writeFileSync(root + "motion.json", JSON.stringify(motion, null, 2) + "\n");
    assert(
      strike.some((q) => q.cooldown > 0) &&
        strike.at(-1).x < windup.at(-1).x - 0.25,
    );
    assert(
      new Set(motion.map((q) => q.knee)).size >= 10 &&
        new Set(motion.map((q) => q.spineYaw)).size >= 10,
    );
    console.log(
      "PASS movement retained through second finger attack, 22 knee and spine samples",
    );
    await p.close();
  }
  await b.close();
  b = await webkit.launch({ executablePath: webkit.executablePath() });
  const sea = await page(
    readWorld(readFileSync(root + "routes/sail.json", "utf8")),
  );
  const marks = [];
  async function leg(key, axis, target, sign) {
    await sea.keyboard.down(key);
    try {
      await sea.waitForFunction(
        ([axis, x, s]) => (window.wilderland[axis] - x) * s >= 0,
        [axis, target, sign],
      );
    } finally {
      await sea.keyboard.up(key);
    }
    const point = await sea.evaluate(() => {
      const { x, z, life, frames, sailing, memory, triangles, draws } =
        window.wilderland;
      return {
        x,
        z,
        frames,
        sailing,
        memory,
        triangles,
        draws,
        hp: life.fleet.cutter.hp,
        pet: life.stable.hound.name,
      };
    });
    assert(point.sailing && point.hp > 0);
    marks.push(point);
    console.log(
      key,
      point.frames,
      point.x.toFixed(1),
      point.z.toFixed(1),
      point.memory,
      point.hp,
    );
  }
  for (let i = 0; i < 2; i++) {
    await leg("d", "x", 568, 1);
    await leg("s", "z", 247, 1);
    await leg("a", "x", 518, -1);
    await leg("w", "z", 219, -1);
  }
  await sea.tap("#pause");
  const dl = sea.waitForEvent("download");
  await sea.tap("#report");
  const data = JSON.parse(readFileSync(await (await dl).path()));
  const summary = summarize(data.windows);
  writeFileSync(
    root + "passage.json",
    JSON.stringify({ marks, summary, ...data }, null, 2) + "\n",
  );
  const stopped = await sea.evaluate(() => window.wilderland.life.fleet.cutter);
  console.log("Stopped", stopped);
  await sea.reload();
  await sea.waitForFunction(() => window.wilderland?.frames >= 8);
  const last = await sea.evaluate(() => window.wilderland);
  console.log("Restored", last.sailing, last.life.fleet?.cutter);
  assert(
    last.sailing &&
      last.life.stable.hound.name === marks.at(-1).pet &&
      last.life.fleet.cutter.hp === stopped.hp &&
      last.life.fleet.cutter.wear === stopped.wear,
  );
  assert(Math.hypot(last.x - stopped.x, last.z - stopped.z) < 0.01);
  assert.deepEqual(errors, []);
  console.log(
    "PASS two coastal circuits, retained cutter and passenger",
    summary,
  );
} finally {
  await b.close();
}
