// Render the same procedural mix in Web Audio without timing or speakers.
import { chromium } from "playwright-core";
import { stripTypeScriptTypes } from "node:module";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const source = stripTypeScriptTypes(await readFile("ambience.ts", "utf8"));
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await b.newPage();
  const results = await page.evaluate(async (code) => {
    const mod = await import(
      URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
    );
    const samples = [];
    for (const [place, day, deep, water, river, falls, rain, thunder] of [
      ["Meadows", 1, false, 0, 0, 100],
      ["Woodland", 1, false, 0, 0, 100],
      ["Marshlands", 0, false, 0.6, 0, 100],
      ["Coastlands", 1, false, 1, 0, 100],
      ["Coastlands", 1, false, 1, 1, 3],
      ["Coastlands", 1, true, 1, 0, 100],
      ["Mountains", 1, false, 0, 0, 100],
      ["Meadows", 1, false, 0, 0, 100, 1, 1],
    ]) {
      const ctx = new OfflineAudioContext(2, 44100 * 3, 44100);
      const sound = mod.soundField(ctx);
      const mix = mod.mixFor(
        place,
        day,
        deep,
        water,
        river,
        falls,
        rain,
        thunder,
      );
      sound.update(mix, 0, false, false, false);
      const later = ctx.suspend(1.3).then(async () => {
        sound.update(mix, Math.PI, true, water > 0, place === "Mountains");
        await ctx.resume();
      });
      const result = await ctx.startRendering();
      await later;
      const ch = result.getChannelData(0),
        right = result.getChannelData(1);
      let peak = 0,
        sum = 0,
        stereo = 0;
      for (let i = 0; i < ch.length; i++) {
        peak = Math.max(peak, Math.abs(ch[i]), Math.abs(right[i]));
        sum += ch[i] * ch[i] + right[i] * right[i];
        stereo += Math.abs(right[i] - ch[i]);
      }
      samples.push({
        place,
        deep,
        river,
        peak,
        rms: Math.sqrt(sum / (2 * ch.length)),
        stereo,
      });
    }
    for (const id of mod.cues) {
      const ctx = new OfflineAudioContext(2, 44100, 44100);
      mod.soundField(ctx).cue(id);
      const data = await ctx.startRendering(),
        channel = data.getChannelData(0);
      let peak = 0,
        sum = 0;
      for (const value of channel) {
        peak = Math.max(peak, Math.abs(value));
        sum += value * value;
      }
      samples.push({
        place: id,
        peak,
        rms: Math.sqrt(sum / channel.length),
        effect: true,
      });
    }
    for (const fx of [0, 1]) {
      const ctx = new OfflineAudioContext(2, 44100, 44100);
      const field = mod.soundField(ctx);
      field.volumes(0, fx);
      const t = ctx.suspend(0.35).then(async () => {
        for (const id of ["craft", "place", "equip"]) field.cue(id);
        await ctx.resume();
      });
      const out = await ctx.startRendering();
      await t;
      const peak = out
        .getChannelData(0)
        .reduce((a, x) => Math.max(a, Math.abs(x)), 0);
      if (fx ? peak < 0.01 || peak > 0.95 : peak > 0.00001)
        throw Error("confirmation mix " + peak);
    }
    return samples;
  }, source);
  for (const sample of results) {
    assert(
      sample.rms > 0.0001 &&
        sample.peak < 0.95 &&
        (sample.effect || sample.stereo > 0),
      JSON.stringify(sample),
    );
  }
  assert.equal(new Set(results.map((s) => s.rms)).size, results.length);
  console.log("Offline Web Audio mixes", results);
} finally {
  await b.close();
}
