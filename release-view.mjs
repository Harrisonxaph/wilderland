// Baseline JSON is deliberately reused, including the pre-release inventory.
import { webkit, chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { generate } from "./world.ts";
import { court } from "./court66.mjs";
import { find } from "./combat-seed.mjs";
import { give, restore, use } from "./provisions.ts";
import { guardianOf } from "./keepers.ts";
import { wingOf } from "./wings.ts";
import { absolute, threshold } from "./depth.ts";
import { friends } from "./companions.ts";
const dir = "review/release/",
  tag = process.argv[2] || "trial",
  fixtures = dir + "saves.json";
function generateCases() {
  const w = generate(732),
    out = {};
  function add(id, x, z, yaw = 0, hour = 10, weather = "clear", extra = {}) {
    const save = {
      seed: 732,
      life: restore(),
      x,
      z,
      yaw,
      hour,
      pins: [],
      seen: [],
      changes: {},
      ...extra,
    };
    out[id] = { weather, save };
    return save;
  }
  add("meadow", -8, 6, -0.57, 9);
  add("forest", -26.39, 36.64, 0.98, 14);
  add("marsh", 12.36, -49.37, -2.87, 14);
  add("coast", 30.92, -39.17, 0.64);
  add("snow", 122, 36, Math.PI, 11, "rain", { dayIndex: 13 });
  add("falls", 20, 41, 3.08, 11);
  add("rain", 19, -4, 0, 12, "storm");
  add("dive", 21, -23, 0, 11, "clear", { depth: 2.38 });
  add("cave", 98, -20, Math.PI, 11, "clear", { cave: "0,0/1" });
  const village = court(w, -62, -60);
  assert(!village.reason);
  add("village", -62, -52, 0, 10, "clear", village);
  add("night", -62, -52, 0, 22, "rain", village);
  add("stairs", -63, -64, Math.PI, 10, "clear", village);
  const s = add("sail", 518, 269);
  give(s.life, { meat: 1, cutter: 1 });
  const a = friends(w, s.life, s, () => false);
  a.tick(0.12, 0, false, false, [], () => {});
  a.feed("hound");
  s.z = 212;
  use(s.life, "cutter");
  const combat = add(
    "duel",
    0,
    0,
    0,
    10,
    "clear",
    find("briar", "sword", 2.68, 10),
  );
  give(combat.life, { greatblade: 1, stormEdge: 1 });
  use(combat.life, "greatblade");
  use(combat.life, "stormEdge");
  for (const wing of [true, false]) {
    const site = w.ruins
      .nearby(0, 0, 1200)
      .find((s) =>
        wing ? wingOf(s).emblem === "root" : guardianOf(s) === "kiln",
      );
    const { x, z } = absolute(site, 0, threshold + 0.65);
    add(wing ? "wing" : "boss", x, z, (site.turn * Math.PI) / 2, 10, "clear", {
      vault: { id: site.id, u: wing ? 0 : -0.82, v: wing ? -8.4 : -30, wing },
    });
  }
  writeFileSync(fixtures, JSON.stringify(out) + "\n");
}
if (tag === "fixtures") {
  generateCases();
  process.exit(0);
}
const cases = JSON.parse(readFileSync(fixtures)),
  wk = !process.env.RELEASE_CHROME;
const b = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
const wanted = process.argv.slice(3),
  results = [];
try {
  for (const id of wanted.length ? wanted : Object.keys(cases)) {
    const { save, weather } = cases[id];
    const page = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport:
        id === "night" || id === "coast"
          ? { width: 390, height: 780 }
          : { width: 800, height: 418 },
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text().slice(0, 140));
    });
    await page.addInitScript(
      (s) => localStorage.setItem("wild.1.732", JSON.stringify(s)),
      save,
    );
    await page.goto(
      (process.env.WILDERLAND_URL || "http://127.0.0.1:3277/") +
        "?inspect&hour=" +
        save.hour +
        "&weather=" +
        weather,
    );
    await page.waitForFunction(() => window.wilderland?.frames >= 1);
    const boot = await page.evaluate(() => Math.round(performance.now()));
    const snap = (suffix = "") =>
      page.screenshot({
        path: dir + tag + "-" + id + suffix + ".jpg",
        quality: 92,
      });
    await page.waitForFunction(() => window.wilderland.frames >= 8);
    if (id === "duel") await page.keyboard.down("r");
    if (id === "sail") await page.keyboard.down("w");
    await snap();
    if (id === "duel") {
      await page.keyboard.up("r");
      await page.waitForFunction(() => window.wilderland.life.energy < 99);
    }
    await page.waitForFunction(() => window.wilderland.frames >= 20);
    const data = await page.evaluate(
      async (n) => {
        const q = () => window.wilderland;
        let last = performance.now(),
          f = q().frames;
        const dt = [],
          draws = [],
          tris = [],
          detail = new Set(),
          ratios = new Set(),
          geo = [],
          x = q().x,
          z = q().z;
        while (dt.length < n) {
          await new Promise((r) => requestAnimationFrame(r));
          const s = q();
          if (s.frames === f) continue;
          f = s.frames;
          const now = performance.now();
          dt.push(now - last);
          last = now;
          draws.push(s.draws);
          tris.push(s.triangles);
          geo.push(s.memory?.geometries ?? 0);
          detail.add(s.detailRange);
          ratios.add(s.pixelRatio);
        }
        const sum = (a) => a.reduce((s, t) => s + t, 0),
          fps = (a) => +((1000 * a.length) / sum(a)).toFixed(2);
        const bounds = (a) => [
          Math.min(...a),
          Math.round(sum(a) / a.length),
          Math.max(...a),
        ];
        const end = q();
        return {
          region: end.region,
          n,
          fps: fps(dt),
          first: fps(dt.slice(0, n / 2)),
          last: fps(dt.slice(n / 2)),
          p95: Math.round(
            [...dt].sort((a, b) => a - b)[Math.ceil(0.95 * n) - 1],
          ),
          over50: dt.filter((t) => t > 50).length,
          draws: bounds(draws),
          triangles: bounds(tris),
          geometry: bounds(geo),
          textures: end.memory?.textures,
          heap: performance.memory?.usedJSHeapSize,
          detail: [...detail],
          ratio: [...ratios],
          moved: +Math.hypot(x - end.x, z - end.z).toFixed(2),
          sailing: end.sailing,
          depth: end.depth,
          vault: end.vault,
          contacts: end.creatures?.length,
          stage: end.costs,
        };
      },
      Number(process.env.RELEASE_FRAMES || 24),
    );
    if (id === "sail") {
      await page.keyboard.up("w");
      assert(data.sailing && data.moved > 1);
    }
    if (id === "wing" || id === "boss") assert(data.vault);
    if (id === "dive") assert(data.depth > 1);
    if (["duel", "sail", "village", "forest", "boss"].includes(id))
      await snap("-late");
    assert.deepEqual(errors, []);
    const row = { id, engine: wk ? "WebKit" : "Chromium", boot, ...data };
    console.log(id, boot, data.fps, data.p95, data.triangles, data.region);
    results.push(row);
    writeFileSync(dir + tag + ".json", JSON.stringify(results, null, 2) + "\n");
    await page.close();
  }
} finally {
  await b.close();
}
