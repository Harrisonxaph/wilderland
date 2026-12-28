import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const passages = [
  // Region, viewpoint, hour, frame name, yaw, dive depth, saved passage, upward drag.
  ["Mountains", 98, -20, 11, "CrystalCavern", Math.PI, 0, 1, 273],
  ["Woodland", 20, 70, 11, "BehindSunbow", 0, 0, 3],
  ["Coastlands", 102, -89, 11, "SeaCave", Math.PI, 0, 2, 273],
  ["Coastlands", 102, -83, 11, "SeaDive", 0, 1.45, 2],
  ["Mountains", -98, -40, 11, "MountainMouth", Math.PI, 0, null, 273],
  ["Mountains", -98, -24, 11, "MountainCave", Math.PI, 0, 0, 273],
  ["Coastlands", 102, -112, 11, "SeaMouth", Math.PI, 0, null, 273],
  ["Coastlands", -110, 91, 11, "SeaArch", 0, 0, null, 252],
];
const environments = [
  // The final field pins a weather state only for isolated inspection pages.
  ["Mountains", 74, 91, 11, "Geyser", -0.34, 0, null, 243, "geyser"],
  ["Mountains", 122, 36, 11, "Sinkhole", Math.PI, 0, null, 466, "clear"],
  ["Mountains", -10, 136, 12, "Ravine", 0.75, 0, null, 401, "clear"],
  ["Coastlands", -84, 110, 11, "RockPools", 0, 0, null, null, "clear"],
  ["Coastlands", 19, -4, 12, "Lightning", 0, 0, null, 220, "storm"],
  ["Mountains", -104, 2, 23, "Aurora", 0, 0, null, 212, "aurora"],
  ["Meadows", 0, 0, 7, "MorningFog", 0, 0, null, null, "fog"],
  ["Coastlands", 19, -4, 11, "Rain", 0, 0, null, 258, "rain"],
  ["Coastlands", -110, 74, 11, "Gulls", Math.PI, 0, null, 258, "clear"],
];
const traces = [
  ["Woodland", -33.872, -43.255, 12, "Keeper", 1.476],
  ["Mountains", 88.31, 49.941, 14, "Hart", -0.634],
  ["Woodland", -53.036, 45.417, 15, "OldSteps", 0.334],
  ["Woodland", -53.578, 123.172, 10, "GrindingStone", -1.725, 0, null, 362],
  ["Coastlands", 58.71, -77.483, 10, "HighWater", 3.065],
  ["Mountains", 106.146, 111.224, 14, "DryChannel", 0.425, 0, null, 346],
];
const drowned = [
  ["Coastlands", -109.285, -91.051, 11, "DrownedGate", 0.14355, 8.15],
  ["Coastlands", -104.08, 130.513, 12, "FloodCourt", 0.169, 2.95],
];
const diversity = [
  ["Meadows", -10.9, 8.52, 10, "Bramble", -1.84, 0, null, 374],
  ["Woodland", -26.39, 36.64, 14, "Caps", 0.98, 0, null, 388],
  ["Mountains", -13.21, 56.84, 14, "Alpine", -1.88, 0, null, 392],
  ["Marshlands", 12.36, -49.37, 14, "Sedge", -2.87, 0, null, 382],
  ["Coastlands", 30.92, -39.17, 10, "Dune", 0.64, 0, null, 390],
];
const expected = {
  Bramble: { bramble: "Blackberry", poppy: "Field poppy" },
  Caps: { bolete: "Copper cap", bilberry: "Bilberry" },
  Alpine: { amethyst: "Amethyst", saxifrage: "Golden saxifrage" },
  Sedge: { iris: "Water iris", cotton: "Cotton sedge" },
  Dune: { shell: "Scallop shell", holly: "Sea holly" },
};
const focused = process.argv.includes("--passages")
  ? passages
  : process.argv.includes("--diversity")
    ? diversity
    : process.argv.includes("--drowned")
      ? drowned
      : process.argv.includes("--traces")
        ? traces
        : null;
const shots = focused
  ? focused
  : [
      ["Meadows", -8, 6, 9, "Buttercups", -0.57],
      ["Meadows", -8, 6, 9, "Compact", -0.57],
      ["Meadows", 20, 41, 11, "Sunbow", 3.08],
      ["Woodland", -75, 70, 18.3, "Glimmerwood", -0.13],
      ...traces,
      ["Coastlands", 35.212, -134.036, 10, "Wayside", 0.5515],
      ["Mountains", 50.581, 88.035, 10, "Vespers", 1.2112],
      ["Woodland", 24.06, -97.518, 10, "Font", 2.2738, 0, null, 356],
      ...drowned,
      ...diversity,
      ...environments,
      ...passages,
      ["Marshlands", -4, -44, 11, "NorthFalls", 0.58],
      ["Coastlands", 26, 28, 10, "SouthFalls", Math.PI],
      ["Coastlands", 19, -4, 15, "RiverMouth"],
      ["Coastlands", 21, -23, 10, "SurfaceLight", 0, 1.76],
      ["Coastlands", 21, -11, 11, "Swim"],
      ["Coastlands", 21, -23, 10, "Underwater", 0, 2.38],
      ["Meadows", 0, 0, 11, "Traveller", Math.PI],
      ["Meadows", 0, 0, 7.05],
      ["Mountains", -104, 2, 10],
      ["Coastlands", 19, -4, 17, "LakeTurn"],
      ["Woodland", -107, 59, 15],
      ["Coastlands", 19, -4, 17],
      ["Marshlands", 4, -43, 8],
      ["Coastlands", 19, -4, 23, "Moonlight"],
      ["Meadows", 0, 0, 11, "Stride"],
      ["Mountains", -61, 3, 10, "Edelweiss"],
      ["Meadows", -5.89, 19.67, 15, "Boughs"],
      ["Meadows", -5.89, 19.67, 15, "Turned", -0.82],
    ];
await mkdir("review", { recursive: true });
const browser = process.env.WILDERLAND_WEBKIT
  ? await webkit.launch({ executablePath: webkit.executablePath() })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--enable-unsafe-swiftshader"],
    });
try {
  const results = [];
  for (const [
    region,
    x,
    z,
    hour,
    name = region,
    yaw = 0,
    depth = 0,
    room,
    drag,
    weather = "clear",
  ] of shots) {
    const page = await browser.newPage({
      viewport:
        name === "Traveller"
          ? { width: 390, height: 844 }
          : { width: 960, height: 540 },
      hasTouch: true,
    });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(
      ({ x, z, hour, yaw, depth, room }) =>
        localStorage.setItem(
          "wild.1.732",
          JSON.stringify({
            seed: 732,
            x,
            z,
            hour,
            yaw,
            depth,
            cave: room == null ? undefined : "0,0/" + room,
            pins: [],
            seen: [],
            changes: {},
          }),
        ),
      { x, z, hour, yaw, depth, room },
    );
    const preset =
      name === "Buttercups" ? "full" : name === "Compact" ? "compact" : "";
    await page.goto(
      (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
        "?inspect&hour=" +
        hour +
        "&cover=" +
        preset +
        "&weather=" +
        weather,
    );
    await page.waitForFunction(() => window.wilderland?.frames >= 3, null, {
      timeout: 90000,
    });
    if (preset || name === "Sunbow" || name === "Glimmerwood") {
      await page.mouse.move(700, 300);
      await page.mouse.down();
      await page.mouse.move(
        700,
        name === "Sunbow" ? 231 : name === "Glimmerwood" ? 262 : 264,
      );
      await page.mouse.up();
      await page.waitForFunction(() => window.wilderland.pitch < -0.05);
    }
    if (drag) {
      await page.mouse.move(700, 300);
      await page.mouse.down();
      await page.mouse.move(700, drag);
      await page.mouse.up();
      await page.waitForFunction(
        (y) =>
          y > 300 ? window.wilderland.pitch > 0.3 : window.wilderland.pitch < 0,
        drag,
      );
    }
    if (name === "SurfaceLight") {
      await page.mouse.move(691, 373);
      await page.mouse.down();
      await page.mouse.move(691, 121);
      await page.mouse.up();
      await page.waitForFunction(() => window.wilderland.pitch < -0.95, null, {
        timeout: 90000,
      });
    }
    if (name === "Swim") {
      await page.keyboard.down("w");
      await page.waitForFunction(
        () => window.wilderland.z < -11.9 && window.wilderland.rings >= 2,
        null,
        { timeout: 90000 },
      );
    }
    if (name === "LakeTurn") {
      const before = await page.evaluate(
        () => window.wilderland.reflection.renders,
      );
      await page.mouse.move(750, 208);
      await page.mouse.down();
      await page.mouse.move(575, 208);
      await page.mouse.up();
      await page.waitForFunction(
        (count) => {
          const w = window.wilderland;
          return (
            w.yaw < -1 &&
            w.reflection.renders > count &&
            w.reflection.confidence === 1
          );
        },
        before,
        { timeout: 90000 },
      );
    }
    if (name === "Stride") {
      await page.keyboard.down("d");
      await page.waitForFunction(
        () => window.wilderland.x > 0.5 && window.wilderland.velocity > 2,
        null,
        { timeout: 90000 },
      );
      const poses = await page.evaluate(async () => {
        const samples = [];
        for (let i = 0; i < 5; i++) {
          await new Promise((resolve) => requestAnimationFrame(resolve));
          const { neckYaw, spineYaw, knee, velocity } = window.wilderland;
          samples.push({ neckYaw, spineYaw, knee, velocity });
        }
        return samples;
      });
      for (const field of ["neckYaw", "spineYaw", "knee"]) {
        const values = poses.map((p) => p[field]);
        assert(
          Math.max(...values) - Math.min(...values) > 0.005,
          JSON.stringify(poses),
        );
      }
    }
    const state = await page.evaluate(() => window.wilderland);
    const encounter = {
      Keeper: "statue",
      Hart: "carving",
      Wayside: "shrine",
      Vespers: "bell",
      Font: "font",
      HighWater: "gauge",
      GrindingStone: "quern",
      DryChannel: "channel",
      DrownedGate: "gate",
      FloodCourt: "court",
      Aurora: "aurora",
    }[name];
    if (encounter)
      assert(
        state.notes.includes(encounter),
        name + " missing field note for " + encounter,
      );
    if (name === "Keeper") assert.deepEqual(state.traces, ["statue"]);
    if (name === "Hart")
      assert.deepEqual(state.traces, ["carving", "bell", "hind"]);
    if (name === "Wayside")
      assert.deepEqual(state.traces, ["shrine", "font", "lanterns", "fossil"]);
    if (name === "Vespers") assert.deepEqual(state.traces, ["bell"]);
    if (name === "Font")
      assert.deepEqual(state.traces, [
        "gauge",
        "shrine",
        "font",
        "lotus",
        "fossil",
      ]);
    if (name === "OldSteps") assert.deepEqual(state.traces, ["steps"]);
    if (name === "GrindingStone") assert.deepEqual(state.traces, ["quern"]);
    if (name === "HighWater")
      assert.deepEqual(state.traces, ["gauge", "font", "lotus", "fossil"]);
    if (name === "DryChannel")
      assert.deepEqual(state.traces, ["channel", "hind"]);
    if (name === "DrownedGate")
      assert.deepEqual(state.traces, ["gate", "crown"]);
    else if (name === "FloodCourt") assert.deepEqual(state.traces, ["court"]);
    else if (state.cave || state.submerged || name === "Traveller")
      assert.deepEqual(state.traces, []);
    for (const [kind, label] of Object.entries(expected[name] ?? {})) {
      assert(state.patches[kind] > 0, name + " missing " + kind);
      assert(
        state.resources.includes(label),
        name + " missing nearby " + label,
      );
    }
    if (state.submerged || state.enclosed)
      assert(Object.values(state.patches).every((n) => !n));
    if (state.submerged || state.cave) assert.deepEqual(state.resources, []);
    const animals = state.animals;
    if (name === "Lightning")
      assert(state.weather.flash === 1 && state.drops > 0 && !animals.birds);
    if (name === "Rain")
      assert(
        state.weather.rain > 0.7 && state.drops > 0 && !state.weather.flash,
      );
    if (name === "Aurora")
      assert(state.day === 0 && state.weather.aurora === 1);
    if (name === "MorningFog")
      assert(state.weather.mist === 1 && animals.butterflies > 0);
    if (name === "Geyser") assert(state.jet === 1 && state.visibleWater);
    if (name === "Gulls") assert(animals.birds > 0);
    if (name === "Underwater") assert(animals.fish > 0 && !animals.birds);
    if (name === "Marshlands") assert(animals.dragonflies > 0);
    if (name === "RockPools" || name === "Sinkhole") assert(state.visibleWater);
    if (state.cave) assert(Object.values(animals).every((n) => n === 0));
    if (preset) {
      assert.equal(state.coverRadius, preset === "full" ? 16 : 11);
      assert(state.blooms.Meadows > 0);
      if (preset === "compact") {
        assert.equal(state.loadedGrass, results[0].loadedGrass);
        assert(state.grass < results[0].grass);
      }
    }
    if (name === "Sunbow")
      assert(state.falls >= 2 && state.visibleWater && state.pitch < -0.2);
    if (name === "Glimmerwood")
      assert(state.glade && state.day < 0.25 && state.visibleWater);
    if (name.endsWith("Falls")) {
      assert(state.fallsDistance < 10 && state.falls >= 2 && state.surface > 1);
      assert(state.visibleWater && state.rings > 0 && !state.swimming);
      assert(state.bed < state.surface && state.bankRocks > 0);
    }
    if (name === "RiverMouth") assert(state.logs > 0 && state.bankRocks > 0);
    if (name === "Edelweiss") assert(state.blooms.Mountains > 0);
    assert(state.shadeVersion > 0);
    assert(state.outerSubmitted < state.outerLoaded);
    assert.equal(state.region, region);
    assert.equal(state.bones, 13);
    assert.equal(state.packedGround, true);
    assert.equal(state.packedRipples, true);
    assert(state.seabedVisible <= state.seabedLoaded);
    assert.equal(state.terrestrial, !state.submerged && !state.enclosed);
    if (room != null) {
      assert.equal(
        state.cave,
        ["Mountain cave", "Crystal cavern", "Sea cave", "Waterfall cave"][room],
      );
      assert(state.formations > 0);
      assert.equal(state.swimming, room === 2);
      if (
        name === "SeaCave" ||
        name === "CrystalCavern" ||
        name === "MountainCave"
      ) {
        assert(
          state.enclosed && !state.visibleWater && state.outerSubmitted === 0,
        );
      }
    } else assert.equal(state.cave, null);
    if (name === "Swim") {
      assert(state.swimming && !state.submerged && state.visibleWater);
      assert(state.seabedVisible > 0 && state.rings >= 2 && state.rings <= 5);
    }
    if (name === "SurfaceLight") assert(state.cameraY < -state.depth);
    if (depth) assert(!state.outerSubmitted && !state.grass);
    if (region === "Marshlands") assert(state.cattails > 0);
    if (region === "Meadows") assert(state.flowers > 0);
    assert(state.grass <= state.loadedGrass);
    if (region === "Meadows")
      assert(state.grass > 0 && state.grass < state.loadedGrass);
    if (name === "Moonlight") assert.equal(state.day, 0);
    if (!state.cave && region === "Woodland") assert(state.ferns > 0);
    if (!state.cave && region === "Mountains") assert(state.gravel > 0);
    if (depth) {
      assert(state.submerged && state.swimming && state.depth === depth);
      assert(state.cameraY < 0 && state.cameraY > state.bedAtEye);
      assert(
        !state.visibleWater &&
          state.reflection.renders === 0 &&
          (name === "SeaDive" || state.kelp > 0),
      );
      assert(await page.isVisible("#rise"));
    } else if (!state.enclosed && region === "Coastlands")
      assert(state.visibleWater);
    assert(state.waterTriangles <= state.wetTriangles);
    assert.equal(state.waterTriangles > 0, state.visibleWater);
    if (region === "Coastlands")
      assert(state.waterTriangles < state.wetTriangles);
    if (state.visibleWater)
      assert(state.reflection.renders > 0 && state.reflection.triangles > 0);
    if (region === "Meadows" && name !== "Stride") assert(state.oak > 0, name);
    if (region === "Marshlands") assert(state.willow > 0);
    if (name === "Underwater") {
      // This camera sees 46 seabed instances even when a shadow pass is
      // skipped. A single triangle count conflates shadow cadence and LOD.
      const samples = await page.evaluate(async () => {
        const frames = [];
        while (frames.length < 6) {
          await new Promise(requestAnimationFrame);
          const {
            frames: id,
            triangles,
            kelp,
            seabedVisible,
          } = window.wilderland;
          if (frames.at(-1)?.id !== id)
            frames.push({ id, triangles, kelp, seabedVisible });
        }
        return frames;
      });
      assert(
        samples.every(
          (s) =>
            s.kelp === 23 &&
            s.seabedVisible === 46 &&
            s.triangles > 19000 &&
            s.triangles < 500000,
        ),
        JSON.stringify(samples),
      );
      assert(
        samples.reduce((n, s) => n + s.triangles, 0) / samples.length > 20000,
        JSON.stringify(samples),
      );
      console.log("Dive frames", samples);
    } else
      assert(
        state.triangles >
          (name === "SurfaceLight" ? 2000 : state.cave ? 7500 : 20000) &&
          state.triangles < 500000,
        name + " " + state.triangles,
      );
    const bytes = await page.screenshot({
      path: "review/" + name + ".jpg",
      quality: 94,
      timeout: 90000,
    });
    assert(bytes.length > 20000);
    const stats = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = "data:image/jpeg;base64," + data;
      await img.decode();
      const c = document.createElement("canvas").getContext("2d");
      c.drawImage(img, 0, 0, 300, 150);
      const rgb = c.getImageData(15, 35, 270, 90).data;
      let bright = 0,
        hood = 0,
        sum = 0,
        sq = 0;
      for (let i = 0; i < rgb.length; i += 4) {
        const l = 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2];
        // Only check the centre, away from buttons and the health meter.
        // Inside a cave the red hood is shaded against the bright water.
        const x = (i / 4) % 270,
          y = Math.floor(i / (4 * 270));
        if (l > 160 && Math.abs(x - 135) < 50) bright++;
        if (
          Math.abs(x - 135) < 10 &&
          y > 26 &&
          y < 53 &&
          rgb[i] > 42 &&
          rgb[i] > 1.7 * rgb[i + 1] &&
          rgb[i] > 1.7 * rgb[i + 2]
        )
          hood++;
        sum += l;
        sq += l * l;
      }
      const avg = sum / (rgb.length / 4);
      return {
        bright,
        hood,
        luminance: Math.round(avg),
        contrast: Math.round(Math.sqrt(sq / (rgb.length / 4) - avg ** 2)),
      };
    }, bytes.toString("base64"));
    assert(
      stats.contrast > 8 && stats.luminance > 12 && stats.luminance < 245,
      JSON.stringify({ region, ...stats }),
    );
    if (name === "BehindSunbow")
      assert(
        stats.bright > 650 && stats.hood > 60,
        "Waterfall or traveller hidden " + JSON.stringify(stats),
      );
    assert.deepEqual(errors, []);
    results.push({
      name,
      region,
      x: state.x,
      z: state.z,
      hour,
      yaw: state.yaw,
      depth: state.depth,
      pitch: state.pitch,
      seabedVisible: state.seabedVisible,
      seabedLoaded: state.seabedLoaded,
      rings: state.rings,
      falls: state.falls,
      riverLevel: state.surface,
      traces: state.traces,
      patches: state.patches,
      resources: state.resources,
      weather: state.weather,
      drops: state.drops,
      jet: state.jet,
      animals,
      cave: state.cave,
      enclosed: state.enclosed,
      driftwood: state.logs,
      bankRocks: state.bankRocks,
      ...stats,
      triangles: state.triangles,
      draws: state.draws,
      grass: state.grass,
      coverRadius: state.coverRadius,
      blooms: state.blooms,
      loadedGrass: state.loadedGrass,
      outerSubmitted: state.outerSubmitted,
      outerLoaded: state.outerLoaded,
      waterTriangles: state.waterTriangles,
      wetTriangles: state.wetTriangles,
      reflection: state.reflection,
    });
    if (name === "Stride") {
      // In this north-facing run the closest oaks are to the south at
      // z=18–22. Turn after measuring the gait and original frame. A loaded
      // oak must be submitted when it comes into view, even at range 24.
      await page.keyboard.up("d");
      await page.mouse.move(205, 240);
      await page.mouse.down();
      await page.mouse.move(730, 240);
      await page.mouse.up();
      await page.waitForFunction(() => Math.cos(window.wilderland.yaw) < -0.95);
      const turned = await page.evaluate(() => window.wilderland.oak);
      assert(turned > 0, "No nearby oak after turning south");
      console.log(
        "Stride oak submissions before and after turning",
        state.oak,
        turned,
      );
    }
    console.log(results.at(-1));
    await page.close();
  }
  if (!focused)
    await writeFile("review/results.json", JSON.stringify(results, null, 2));
  for (const [file, views] of [
    ["traces", traces],
    ["drowned", drowned],
    ["diversity", diversity],
  ]) {
    if (focused && focused !== views) continue;
    await writeFile(
      "review/" + file + ".json",
      JSON.stringify(
        results.filter((v) => views.some((t) => t[4] === v.name)),
        null,
        2,
      ),
    );
  }
} finally {
  await browser.close();
}
