import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { restore, give } from "./provisions.ts";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 932, height: 480 },
    hasTouch: true,
  });
  page.setDefaultTimeout(40000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const life = restore();
  life.home = {
    serial: 6,
    pieces: [
      ["tower", -4, -6],
      ["gate", 0, -6],
      ["palisade", 2, -6],
      ["beacon", -2, -6],
      ["bivvy", 4, -5],
      ["dummy", -2, -3],
    ].map(([kind, x, z], i) => ({
      kind,
      x,
      y: 1,
      z,
      mat: "timber",
      dir: 2,
      id: i + 1,
    })),
  };
  give(life, { sword: 1, buckler: 1, wand: 1, bow: 1, arrow: 24, tonic: 2 });
  await page.addInitScript((life) => {
    if (!localStorage.getItem("wild.1.732"))
      localStorage.setItem(
        "wild.1.732",
        JSON.stringify({
          seed: 732,
          x: 0,
          z: 0,
          yaw: 0,
          hour: 10,
          seen: [],
          pins: [],
          changes: {},
          life,
        }),
      );
  }, life);
  await page.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&weather=clear&hour=10",
  );
  await page.waitForFunction(() => window.wilderland?.frames >= 3);
  const snap = async (name) => {
    let bytes = await page.screenshot({
      type: "jpeg",
      quality: 90,
      path: "review/" + name + ".jpg",
    });
    assert(bytes.length > 20000);
  };
  await snap("Camp");
  await page.tap("#focus");
  await page.tap("#pace");
  await page.tap("#quick");
  await snap("Wheel");
  await page.tap("#field");
  await page.tap('[data-field="read"]');
  await snap("Field");
  await page.tap("#tune");
  await page.tap('[data-set="left"]');
  await page.tap('[data-store="0"]');
  await page.tap("#tune");
  await page.tap('[data-pick="3"]');
  await page.waitForFunction(() => wilderland.life.gear.weapon === "wand");
  for (const [width, height] of [
    [390, 844],
    [932, 480],
  ]) {
    await page.setViewportSize({ width, height });
    const buttons = await page.evaluate(() =>
      [
        "quick",
        "guard",
        "evade",
        "jump",
        "strike",
        "focus",
        "pace",
        "stick",
      ].map((id) => [
        id,
        document.getElementById(id).getBoundingClientRect().toJSON(),
      ]),
    );
    for (const [i, a] of buttons)
      for (const [j, b] of buttons)
        if (i !== j) {
          assert(
            a.width >= 44 && a.x >= 0 && a.right <= width && a.bottom <= height,
            i,
          );
          assert(
            a.right <= b.x ||
              b.right <= a.x ||
              a.bottom <= b.y ||
              b.bottom <= a.y,
            i + " overlaps " + j,
          );
        }
  }
  await page.tap("#quick");
  await page.tap("#field");
  await page.tap('[data-element="nature"]');
  await snap("Forge");
  await page.tap("#tune");
  await page.tap('[data-set="left"]');
  await page.tap("#dismiss");
  assert.deepEqual(errors, []);
  console.log("PASS 5.1 touch, equipment wheel and left-hand geometry");
} finally {
  await browser.close();
}
