import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const shots = [
  ["Meadows", 0, 0, 7.05],
  ["Mountains", -104, 2, 10],
  ["Woodland", -107, 59, 15],
  ["Coastlands", 19, -4, 17],
  ["Marshlands", 4, -43, 8],
  ["Coastlands", 19, -4, 23, "Moonlight"],
];
await mkdir("review", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const results = [];
  for (const [region, x, z, hour, name = region] of shots) {
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(
      ({ x, z, hour }) =>
        localStorage.setItem(
          "wild.1.732",
          JSON.stringify({
            seed: 732,
            x,
            z,
            hour,
            yaw: 0,
            pins: [],
            seen: [],
            changes: {},
          }),
        ),
      { x, z, hour },
    );
    await page.goto("http://127.0.0.1:3000/?inspect&hour=" + hour);
    await page.waitForFunction(() => window.wilderland?.frames >= 3, null, {
      timeout: 90000,
    });
    const state = await page.evaluate(() => window.wilderland);
    assert.equal(state.region, region);
    assert.equal(state.bones, 11);
    if (name === "Moonlight") assert.equal(state.day, 0);
    if (region === "Woodland") assert(state.ferns > 0);
    if (region === "Mountains") assert(state.gravel > 0);
    if (region === "Coastlands") assert(state.visibleWater);
    assert(state.waterTriangles <= state.wetTriangles);
    assert.equal(state.waterTriangles > 0, state.visibleWater);
    if (region === "Coastlands")
      assert(state.waterTriangles < state.wetTriangles);
    if (state.visibleWater)
      assert(state.reflection.renders > 0 && state.reflection.triangles > 0);
    if (region === "Meadows") assert(state.oak > 0);
    if (region === "Marshlands") assert(state.willow > 0);
    assert(state.triangles > 20000 && state.triangles < 500000);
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
      let sum = 0,
        sq = 0;
      for (let i = 0; i < rgb.length; i += 4) {
        const l = 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2];
        sum += l;
        sq += l * l;
      }
      const avg = sum / (rgb.length / 4);
      return {
        luminance: Math.round(avg),
        contrast: Math.round(Math.sqrt(sq / (rgb.length / 4) - avg ** 2)),
      };
    }, bytes.toString("base64"));
    assert(
      stats.contrast > 8 && stats.luminance > 12 && stats.luminance < 245,
      JSON.stringify({ region, ...stats }),
    );
    assert.deepEqual(errors, []);
    results.push({
      name,
      region,
      x,
      z,
      hour,
      ...stats,
      triangles: state.triangles,
      draws: state.draws,
      waterTriangles: state.waterTriangles,
      wetTriangles: state.wetTriangles,
      reflection: state.reflection,
    });
    console.log(results.at(-1));
    await page.close();
  }
  await writeFile("review/results.json", JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
