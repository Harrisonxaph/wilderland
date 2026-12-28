import { wingOf } from "./wings.ts";
import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { generate } from "./world.ts";

import { absolute, threshold } from "./depth.ts";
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
    : ["gate", "root", "flue", "bell", "orbit"]) {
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
    if (id === "gate") {
      give(life, { sunFlax: 1 });
      give(life, { sunFlax: -1 });
    }
    const save = { seed: 732, seen: [], changes: {}, pins: [], life, hour: 10 };

    const site = sites.find(
      (s) => wingOf(s).emblem === (id === "gate" ? "hive" : id),
    );
    Object.assign(save, absolute(site, 0, threshold + 0.65), {
      vault: {
        id: site.id,
        u: 0,
        v: id === "gate" ? -4.5 : -8.4,
        wing: id !== "gate",
      },
      yaw: (site.turn * Math.PI) / 2,
    });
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

    assert.equal(before.vault, site.id);
    if (id === "gate") {
      assert.match(await page.textContent("#interact"), /Enter Amber Apiary/);
      await page.tap("#interact");
      const old = () =>
        page.waitForFunction(() =>
          document.querySelector("#interact").textContent.includes("old halls"),
        );
      await old();
      await page.reload();
      await ready();
      await old();
      await page.tap("#interact");
      await page.waitForFunction(() =>
        document
          .querySelector("#interact")
          .textContent.includes("Enter Amber Apiary"),
      );
      await page.tap("#atlas");
      await page.tap("#notes");
      await page.selectOption("#noteFilter", "ruins");
      await page.tap('[data-district="wing:' + site.id + '"]');
      assert.equal(await page.textContent("#noteTitle"), "Amber Apiary");
      assert.match(await page.textContent("#prose"), /Chapel unsolved/);
      await page.tap("#recall");
      await page.tap("#closeMap");
      await page.tap("#bag");
      await page.tap("#tabs button:nth-child(2)");
      await page.selectOption("#discipline", "All");
      await page.tap('[data-star="goldenWafer"]');
      await page.tap('[data-track="goldenWafer"]');
      await page.tap('[data-option="starred"]');
      assert(await page.isDisabled('[data-id="relic-0"]'));
      assert.equal(
        await page.getAttribute('[data-track="goldenWafer"]', "aria-pressed"),
        "true",
      );
      console.log(
        "PASS wing reload, return, district recall and pinning an exhausted design",
      );
    } else if (!isWebkit) {
      await page.screenshot({
        path: "review/wing-" + id + ".jpg",
        quality: 92,
      });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
