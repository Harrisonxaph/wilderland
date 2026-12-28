import { chromium, webkit } from "playwright-core";
import assert from "node:assert/strict";
import { readWorld } from "./backups.ts";
const wk = !!process.env.WILDERLAND_WEBKIT,
  b = wk
    ? await webkit.launch({ executablePath: webkit.executablePath() })
    : await chromium.launch({
        executablePath: process.env.CHROME || "/usr/bin/chromium",
        args: ["--enable-unsafe-swiftshader"],
      });
try {
  const p = await b.newPage({
    viewport: { width: 800, height: 418 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(60000);
  await p.goto(
    (process.env.WILDERLAND_URL || "http://127.0.0.1:3000/") +
      "?inspect&seed=31",
  );
  const run = (f) => p.waitForFunction((f) => window.wilderland?.frames > f, f);
  await run(8);
  await p.keyboard.down("w");
  await run(17);
  const where = () =>
    p.evaluate(() => {
      const { x, z, frames } = window.wilderland;
      return { x, z, frames };
    });
  await p.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  const a = await where();
  assert(Math.abs(a.z) > 0.1);
  const s = readWorld(
    await p.evaluate(() => localStorage.getItem("wild.1.31")),
  );
  assert.equal(s.z, a.z);
  if (!wk) {
    const c = await p.context().newCDPSession(p);
    for (const state of ["frozen", "active"])
      await c.send("Page.setWebLifecycleState", { state });
  }
  await p.setViewportSize({ width: 390, height: 780 });
  await p.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await run(a.frames + 8);
  assert.equal((await where()).z, a.z);
  await p.keyboard.up("w");
  const lost = await p.evaluate(() => {
    const ext = document
      .querySelector("canvas")
      .getContext("webgl2")
      ?.getExtension("WEBGL_lose_context");
    if (!ext) return false;
    window.restoreDisplay = () => ext.restoreContext();
    ext.loseContext();
    return true;
  });
  if (lost) {
    await p.waitForSelector("#warning span");
    const d = await where();
    await p.waitForTimeout(650);
    assert.deepEqual(await where(), d);
    await p.evaluate(() => window.restoreDisplay());
    await p.waitForSelector("#warning span", { state: "detached" });
    await run(d.frames + 6);
    assert.equal((await where()).z, d.z);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    wk ? "WebKit" : "Chromium with lifecycle freeze",
    "interrupted input, checkpoint and resume, real GL extension recovery:",
    lost,
  );
} finally {
  await b.close();
}
