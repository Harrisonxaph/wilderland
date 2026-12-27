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
  const peakCPU = {};
  const zones = new Map(),
    activities = new Map(),
    orientations = new Map();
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
    for (const key of ["saveMs", "streamMs", "renderMs"]) {
      if (w[key] === undefined) continue;
      if (!Number.isFinite(w[key]) || w[key] < 0)
        throw Error("Invalid stage timing");
      peakCPU[key] = Math.max(peakCPU[key] ?? 0, w[key]);
    }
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
    for (const [list, key] of [
      [activities, w.activity ?? "unknown"],
      [orientations, w.orientation ?? "unknown"],
    ]) {
      const group = list.get(key) ?? {
        seconds: 0,
        frames: 0,
        slowSeconds: 0,
        worstP95ms: 0,
      };
      group.seconds += w.seconds;
      group.frames += w.frames;
      if (w.fps < 30) group.slowSeconds += w.seconds;
      group.worstP95ms = Math.max(group.worstP95ms, w.p95ms);
      list.set(key, group);
    }
  }
  return {
    seconds,
    peakCPU,
    weightedFPS: frames / seconds,
    worstWindowFPS: worst,
    secondsInWindowsBelow30: slow,
    worstWindowP95ms: maxP95,
    byActivity: Array.from(activities, ([activity, z]) => ({
      activity,
      ...z,
      fps: z.frames / z.seconds,
    })),
    byOrientation: Array.from(orientations, ([orientation, z]) => ({
      orientation,
      ...z,
      fps: z.frames / z.seconds,
    })),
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
