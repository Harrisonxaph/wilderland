import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { generate } from "./world.ts";
import { guardianOf, wanderer } from "./keepers.ts";
import { absolute, threshold, layout } from "./depth.ts";
import { give, restore, use } from "./provisions.ts";

const w = generate(732),
  sites = w.ruins.nearby(0, 0, 1200);
const isWebkit = process.env.WILDERLAND_WEBKIT;
const browser = isWebkit
  ? await webkit.launch({
      headless: true,
      executablePath: webkit.executablePath(),
    })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
try {
  for (const id of process.argv.slice(2).length
    ? process.argv.slice(2)
    : isWebkit
      ? ["kiln", "coffer"]
      : ["hart", "kiln", "veil", "coffer", "wing", "reef"]) {
    const page = await browser.newPage({
      viewport: { width: 932, height: 480 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(String(e));
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(0, 200));
      }
    });
    page.setDefaultTimeout(65000);
    const life = restore();
    give(life, { sword: 1, mail: 1 });
    use(life, "sword");
    use(life, "mail");
    const save = { seed: 732, seen: [], changes: {}, pins: [], life, hour: 10 };
    if (id === "wing" || id === "reef") {
      const all = [];
      for (let i = -7; i <= 7; i++)
        for (let j = -7; j <= 7; j++) {
          const c = wanderer(w, i, j);
          if (c?.keeper === id) all.push(c);
        }
      const home = all[Number(process.env.SAMPLE || 0)];
      Object.assign(save, { x: home.x + 0.95, z: home.z + 5.5, yaw: 0.22 });
    } else {
      const site = sites.find(
        (s) => guardianOf(s) === (id === "coffer" ? "hart" : id),
      );
      const chest = id === "coffer",
        hand = layout(site).hand;
      Object.assign(save, absolute(site, 0, threshold + 0.65), {
        vault: {
          id: site.id,
          u: chest ? 26 * hand - 0.93 : -0.82,
          v: chest ? -6.36 : -30,
        },
        yaw: (site.turn * Math.PI) / 2 + (chest ? -0.03 : -0.005),
      });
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
      page.waitForFunction(() => window.wilderland?.frames >= 5);
    await ready();
    async function report() {
      const q = await page.evaluate(() => window.wilderland);
      console.log(
        id,
        q.vault,
        q.local,
        q.creatures.map((c) => [c.keeper || c.species, c.angry, c.windup]),
        q.draws,
        q.triangles,
        q.notes,
      );
      return q;
    }
    const before = await report();
    if (before.vault) {
      assert(before.draws <= 30);
      assert(before.triangles < 72000);
    }
    if (!isWebkit && id === "coffer")
      await page.screenshot({ path: "review/depth-coffer.jpg", quality: 92 });
    if (id === "coffer") {
      assert.match(await page.textContent("#interact"), /Open hidden coffer/);
      await page.tap("#interact");
      await page.waitForFunction(() =>
        window.wilderland.notes.includes("echo-coffer"),
      );
      await page.reload();
      await ready();
      const after = await report();
      assert(!after.finds.some((f) => f.kind === "coffer"));
      assert.equal(after.life.bag.sunFlax, 3);
      await page.tap("#atlas");
      await page.tap("#notes");
      await page.tap('[data-entry="echo-coffer"]');
      assert.equal(await page.textContent("#noteTitle"), "The tide chest");
      if (!isWebkit)
        await page.screenshot({ path: "review/tide-journal.jpg", quality: 92 });
      await page.tap("#recall");
      await page.tap("#closeMap");
      await page.tap("#bag");
      await page.tap("#tabs button:nth-child(2)");
      await page.selectOption("#discipline", "All");
      assert(await page.isVisible('[data-id="relic-0"]'));
      assert(await page.isDisabled('[data-id="relic-0"]'));
      console.log("PASS recovered designs, journal and coffer reload");
    } else {
      assert(before.creatures.some((c) => c.keeper === id));
      await page.tap("#strike");
      await page.waitForFunction(
        () =>
          window.wilderland.cooldown > 0 || window.wilderland.life.energy < 100,
      );
      await page.waitForFunction(() =>
        window.wilderland.creatures.some((c) => c.keeper && c.windup > 0),
      );
      const warning = await report();
      assert(warning.notes.includes("echo-" + id));
      assert(
        warning.vault
          ? warning.draws <= 30 && warning.triangles < 72000
          : warning.draws < 120 && warning.triangles < 280000,
      );
      if (!isWebkit)
        await page.screenshot({
          path: "review/tell-" + id + ".jpg",
          quality: 90,
        });
    }
    if (process.env.SAMPLE_FRAMES) {
      const workload = await page.evaluate(async () => {
        const state = window.wilderland,
          start = performance.now(),
          first = state.frames;
        let draws = 0,
          triangles = 0;
        while (state.frames - first < 24) {
          await new Promise(requestAnimationFrame);
          draws = Math.max(draws, state.draws);
          triangles = Math.max(triangles, state.triangles);
        }
        return {
          fps: (
            ((state.frames - first) * 1000) /
            (performance.now() - start)
          ).toFixed(2),
          draws,
          triangles,
        };
      });
      console.log("24-frame headless sample", id, workload);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
