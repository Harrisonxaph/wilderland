import assert from "node:assert/strict";
import { chromium, webkit } from "playwright-core";
import { generate } from "./world.ts";
import { restore, give, use } from "./provisions.ts";
import { friends } from "./companions.ts";
const w = generate(732),
  useWK = !!process.env.WILDERLAND_WEBKIT;
const browser = useWK
  ? await webkit.launch({
      headless: true,
      executablePath: webkit.executablePath(),
    })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
const cases = process.argv.slice(2);
try {
  for (const id of cases.length
    ? cases
    : ["crossing", "cove", "hound", "saddle", "wreck"]) {
    const page = await browser.newPage({
      viewport: { width: 932, height: 480 },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(String(e));
      console.log(String(e).slice(0, 150));
    });
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    const life = restore(),
      save = {
        life,
        seed: 732,
        x: 518,
        z: 269,
        yaw: 0,
        changes: {},
        seen: [],
        pins: [],
        hour: 10,
      };
    give(life, { meat: 1, cutter: 1, stone: 4, apple: 2, log: 1 });
    if (id === "crossing" || id === "wreck") {
      const a = friends(w, life, save, () => false);
      a.tick(0.12, 0, false, false, [], () => {});
      a.feed("hound");
      assert(life.stable.hound);
      if (id === "wreck") Object.assign(save, { x: -419, z: 271, yaw: -0.17 });
      else save.z = 212;
      use(life, "cutter");
    } else if (id === "cove") {
      save.x = 518;
      save.z = 192;
      save.yaw = 0.35;
    } else if (id === "saddle") {
      const a = friends(w, life, save, () => false);
      for (let i = 0; i < 40; i++) {
        save.x = 25 * (i % 5);
        save.z = 25 * Math.floor(i / 5);
        for (let j = 0; j < 10; j++)
          a.tick(0.12, 0, false, false, [], () => {});
        const q = a.wild.find((c) => c.kind === "horse");
        if (q) {
          save.x = q.x;
          save.z = q.z;
          break;
        }
      }
    }
    await page.addInitScript((data) => {
      if (!localStorage.getItem("wild.1.732"))
        localStorage.setItem("wild.1.732", JSON.stringify(data));
    }, save);
    await page.goto(
      (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
        "?inspect&hour=10&weather=clear",
    );
    const ready = () =>
      page.waitForFunction(() => window.wilderland?.frames > 6);
    const tap = async (text) =>
      page.getByRole("button", { name: text, exact: true }).tap();
    const pic = async (suffix) => {
      if (!useWK)
        await page.screenshot({
          path: "review/living-" + suffix + ".jpg",
          quality: 93,
        });
    };
    const state = () =>
      page.evaluate(() => {
        const q = window.wilderland;
        return [
          q.x,
          q.z,
          q.sailing,
          q.draws,
          q.triangles,
          q.life.stable,
          q.life.fleet,
        ];
      });
    await ready();
    console.log(id, JSON.stringify(await state()).slice(0, 300));
    await pic(id);
    // Drive the live stick through pointer capture, without moving the avatar in script.
    async function steer(direction, limit) {
      const box = await page.locator("#stick").boundingBox();
      await page.mouse.move(
        box.x + box.width / 2,
        box.y + box.height / 2 + direction * 38,
      );
      await page.mouse.down();
      try {
        await page.waitForFunction(
          ([sign, z]) => sign * (window.wilderland.z - z) > 0,
          [direction, limit],
        );
      } finally {
        await page.mouse.up();
      }
    }
    if (id === "crossing") {
      assert((await state())[2]);
      await steer(-1, 210);
      const [x, z, aboard, , , stable] = await state();
      assert(
        aboard && Math.hypot(stable.hound.x - x, stable.hound.z - z) < 1.1,
      );
      await pic("underway");
      await page.tap("#roam");
      await tap("Anchor");
      await page.getByRole("button", { name: /Stow Stone/i }).tap();
      await tap("Resume");
      await page.reload();
      await ready();
      const s = await state();
      assert.equal(s[6].cutter.hold.stone, 1);
      assert.equal(s[6].cutter.state, "anchored");
      await page.tap("#roam");
      await tap("Disembark");
      await tap("Resume");
      await page.waitForFunction(() => !window.wilderland.sailing);
      console.log("PASS cargo, passenger, anchored reload, disembark");
    }
    if (id === "cove") {
      await page.tap("#roam");
      await tap("Salvage sea chest");
      await tap("Charts");
      await tap("Read inscription");
      await tap("Signs");
      console.log((await page.textContent("#journey")).slice(-135));
      await tap("Salvage the spars");
      await tap("Resume");
      await page.tap("#atlas");
      await page.tap("#notes");
      await page.selectOption("#noteFilter", "treasure");
      assert.match(await page.textContent("#prose"), /southern cave/);
      await pic("journal");
      await page.tap("#recall");
      await pic("map");
      await page.tap("#closeMap");
      await steer(1, 193.15);
      await page.tap("#roam");
      await tap("Charts");
      await tap("Search the sand");
      assert.match(await page.textContent("#journey"), /Unearthed/);
      await tap("Resume");
      await page.reload();
      await ready();
      await page.tap("#roam");
      await tap("Charts");
      assert.match(await page.textContent("#journey"), /Cache recovered/);
      assert.doesNotMatch(
        await page.textContent("#journey"),
        /Search the sand/,
      );
      console.log(
        "PASS journal, event, map, on-foot search and persistent claim",
      );
    }
    if (id === "hound" || id === "saddle") {
      await page.tap("#roam");
      await tap("Animals");
      console.log((await page.textContent("#journey")).slice(-160));
      await tap(id === "hound" ? "Feed Ash hound" : "Feed Dun horse");
      if (id === "hound") {
        await page.locator('[aria-label="Animal name"]').fill("Sorrel");
        await tap("Rename");
        await tap("Defend");
      } else await tap("Ride");
      await tap("Resume");
      await page.waitForFunction(() => window.wilderland.frames > 12);
      await pic(id + "-owned");
      const q = await state();
      if (id === "saddle") assert.equal(q[5].horse.order, "ride");
      else assert.equal(q[5].hound.name, "Sorrel");
      console.log("PASS", id);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
