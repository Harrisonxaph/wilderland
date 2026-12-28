import { find } from "./combat-seed.mjs";
import { court } from "./court66.mjs";
import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { restore, give, use } from "./provisions.ts";
import { generate } from "./world.ts";
import { bend } from "./geology.ts";
import { readFileSync } from "node:fs";
const phase = process.argv[2],
  wk = !!process.env.WILDERLAND_WEBKIT;
const b = wk
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
const w = generate(732),
  cave = w.formations.nearby(80, -736, 35)[0];
try {
  for (const test of process.argv.slice(3)) {
    const [id, lighting = "day", orient = "wide"] = test.split("-"),
      portrait = orient === "tall";
    const life = restore(),
      save = {
        seed: 732,
        x: 0,
        z: 0,
        life,
        seen: [],
        pins: [],
        changes: {},
        hour: lighting === "night" ? 22 : 10,
        yaw: 0,
      };
    if (id === "cave")
      Object.assign(save, {
        x: cave.x + bend(cave, 13),
        z: cave.z - 13,
        cave: cave.id,
      });
    if (id === "arch") Object.assign(save, { x: -273, z: -289 });
    if (id === "statue") Object.assign(save, { x: -30.9, z: -42.3, yaw: 1.38 });
    if (id === "court") Object.assign(save, { x: -377.2, z: 52.8 });
    if (id === "seam") Object.assign(save, { x: -22.1, z: 8.4 });
    if (id === "kit" || id === "seam") {
      give(life, {
        sword: 1,
        splitGuard: 1,
        counterGrip: 1,
        stormEdge: 1,
        brumeOil: 1,
        buckler: 1,
      });
      for (const item of [
        "sword",
        "splitGuard",
        "counterGrip",
        "stormEdge",
        "brumeOil",
        "buckler",
      ])
        use(life, item);
    }
    if (["village", "cellar", "stairs"].includes(id)) {
      const state = court(w, -62, -60);
      assert(!state.reason);
      Object.assign(save, state, { x: -62, z: -52 });
      if (id === "cellar") Object.assign(save, { x: -59, z: -56 });
      if (id === "stairs")
        Object.assign(save, { x: -63, z: -64, yaw: Math.PI });
      if (phase.startsWith("prior")) save.life = life;
    }
    if (id === "bridge") {
      Object.assign(save, { x: 3.2, z: -27 });
      life.home = {
        serial: 1,
        pieces: [
          {
            id: 1,
            kind: "parapet",
            dir: 0,
            mat: "timber",
            x: 2,
            z: -31,
            y: 1.0476915184760356,
            drop: 1.1538939961145902,
          },
        ],
      };
    }
    if (id === "duel" || id === "pair" || id === "magic") {
      Object.assign(save, find("briar", "sword", 2.68, save.hour));
      if (phase !== "past") {
        const weapon =
          id === "duel" ? "greatblade" : id === "pair" ? "paired" : "wand";
        give(save.life, { [weapon]: 1 });
        use(save.life, weapon);
        save.life.element = "frost";
      }
    }
    if (id === "moon")
      Object.assign(save, find("ember", "spear", 3.1, save.hour, false, true));
    // fixtures
    const p = await b.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: portrait
        ? { width: 390, height: 760 }
        : { width: 800, height: 418 },
    });
    p.setDefaultTimeout(90000);
    let errors = [];
    p.on("pageerror", (e) => {
      errors.push(String(e));
      console.log(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 600));
    });
    await p.addInitScript((s) => {
      localStorage.setItem("wild.1.732", JSON.stringify(s));
    }, save);
    await p.goto(
      (process.env.WILDERLAND_URL || "http://127.0.0.1:3166/") +
        "?inspect&hour=" +
        save.hour +
        "&weather=" +
        (lighting === "storm" ? "storm" : "clear"),
    );
    await p.waitForFunction(() => window.wilderland?.frames >= 5);
    const first = await p.evaluate(() => [
      performance.now(),
      window.wilderland.frames,
    ]);
    const snap = async (name) =>
      p.screenshot({
        path: "review/depth66/" + phase + "-" + name + ".jpg",
        quality: 90,
      });
    await snap(test);
    const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
    if (id === "cave" && phase !== "before") {
      await p.tap("#roam");
      await tap("Engravings");
      const text = await p.textContent("#journey");
      for (const word of text.match(/a stalk|a crest|a burning/g) ?? [])
        await tap(
          word === "a stalk" ? "Reed" : word === "a crest" ? "Wave" : "Sun",
        );
      assert.match(await p.textContent("#journey"), /boatwright/i);
      await tap("Resume");
      await p.waitForFunction(() =>
        window.wilderland.changes.some((k) => k.startsWith("annal:")),
      );
      await snap(test + "-open");
    }
    if (id === "kit") {
      await p.keyboard.down("r");
      await p.waitForFunction(
        (f) => window.wilderland.frames >= f + 5,
        first[1],
      );
      await snap(test + "-ready");
      await p.keyboard.up("r");
    }
    if (["duel", "pair", "magic", "moon"].includes(id) && phase !== "past") {
      const expected = {
        duel: "greatblade",
        pair: "paired",
        magic: "wand",
        moon: "spear",
      }[id];
      const s = await p.evaluate(() => window.wilderland);
      assert.equal(s.life.gear.weapon, expected);
      assert(
        s.creatures.some((c) =>
          id === "moon" ? c.moon : c.species === "briar",
        ),
      );
      await p.keyboard.down("r");
      await p.waitForFunction(
        (frame) => window.wilderland.frames > frame + 5,
        s.frames,
      );
      await snap(test + "-wind");
      await p.keyboard.up("r");
      await p.waitForFunction(() => window.wilderland.life.energy < 99);
      const f = await p.evaluate(() => window.wilderland.frames);
      await p.waitForFunction(
        (frame) => window.wilderland.frames > frame + 4,
        f,
      );
      await snap(test + "-strike");
    }
    // actions
    await p.waitForFunction((f) => window.wilderland.frames >= f + 4, first[1]);
    let result = await p.evaluate(([start, frame]) => {
      let q = window.wilderland;
      return {
        x: q.x,
        z: q.z,
        frames: q.frames,
        draws: q.draws,
        triangles: q.triangles,
        detail: q.detailRange,
        ...q.memory,
        wallFPS: +(
          (1000 * (q.frames - frame)) /
          (performance.now() - start)
        ).toFixed(2),
        heap: performance.memory?.usedJSHeapSize,
      };
    }, first);
    console.log(
      phase,
      test,
      wk ? "WebKit" : "Chromium",
      JSON.stringify(result),
    );
    assert(result.draws > 0 && result.triangles > 1000);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
