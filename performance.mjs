import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export function summarize(report) {
  if (!Array.isArray(report.windows) || !report.windows.length)
    throw Error("No completed samples");
  let seconds = 0,
    frames = 0,
    slow = 0,
    worst = Infinity,
    maxP95 = 0;
  const zones = new Map();
  for (const w of report.windows) {
    if (
      ![w.seconds, w.frames, w.fps, w.p95ms, w.ratio, w.detailRange].every(
        (n) => Number.isFinite(n) && n > 0,
      ) ||
      !Number.isInteger(w.frames) ||
      Math.abs(w.frames / w.seconds - w.fps) > 0.01 ||
      typeof w.biome !== "string"
    )
      throw Error("Invalid performance sample");
    const z = zones.get(w.biome) ?? { seconds: 0, frames: 0, slowSeconds: 0 };
    seconds += w.seconds;
    frames += w.frames;
    if (w.fps < 30) {
      slow += w.seconds;
      z.slowSeconds += w.seconds;
    }
    maxP95 = Math.max(maxP95, w.p95ms);
    worst = Math.min(worst, w.fps);
    z.seconds += w.seconds;
    z.frames += w.frames;
    zones.set(w.biome, z);
  }
  return {
    seconds,
    weightedFPS: frames / seconds,
    worstWindowFPS: worst,
    secondsInWindowsBelow30: slow,
    worstWindowP95ms: maxP95,
    byBiome: Array.from(zones, ([biome, z]) => ({
      biome,
      ...z,
      fps: z.frames / z.seconds,
    })),
  };
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  for (const path of process.argv.slice(2)) {
    const data = JSON.parse(await readFile(path, "utf8"));
    console.log(
      JSON.stringify(
        {
          path,
          browser: data.browser,
          screen: data.screen,
          ...summarize(data),
        },
        null,
        2,
      ),
    );
  }
}
