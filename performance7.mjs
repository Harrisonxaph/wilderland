// Local analysis only. The export has percentiles per window, not raw frames.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export function summarize(windows) {
  assert(windows.length, "Record active play first");
  for (const w of windows)
    assert(
      w.seconds > 0 &&
        Number.isFinite(w.seconds) &&
        Number.isSafeInteger(w.frames) &&
        w.frames > 0 &&
        Number.isFinite(w.p95ms) &&
        w.p95ms > 0,
    );
  const sum = (ws, key) => ws.reduce((n, w) => n + w[key], 0);
  const fps = (ws) => +(sum(ws, "frames") / sum(ws, "seconds")).toFixed(2);
  const span = Math.min(30, Math.ceil(windows.length / 3));
  const p95 = windows.map((w) => w.p95ms).sort((a, b) => a - b);
  return {
    seconds: Math.round(sum(windows, "seconds")),
    fps: fps(windows),
    early: fps(windows.slice(0, span)),
    late: fps(windows.slice(-span)),
    lowSeconds: Math.round(
      sum(
        windows.filter((w) => w.frames / w.seconds < 30),
        "seconds",
      ),
    ),
    typicalP95ms: Math.round(p95[Math.floor((windows.length - 1) / 2)]),
    worstP95ms: Math.round(p95.at(-1)),
    over50ms: sum(windows, "over50ms"),
    over100ms: sum(windows, "over100ms"),
    ...Object.fromEntries(
      [
        "triangles",
        "draws",
        "geometries",
        "textures",
        "streamMs",
        "renderMs",
        "mirrorMs",
        "entitiesMs",
        "cpuMs",
        "saveMs",
      ].map((k) => [k, Math.max(...windows.map((w) => w[k]))]),
    ),
  };
}
if (import.meta.main)
  for (const file of process.argv.slice(2)) {
    const { browser, screen, devicePixelRatio, omittedWindows, windows } =
      JSON.parse(readFileSync(file));
    console.log({ file, browser, screen, devicePixelRatio, omittedWindows });
    const rows = [{ scope: "All", ...summarize(windows) }];
    for (const id of ["activity", "orientation", "biome"])
      for (const [scope, ws] of Map.groupBy(windows, (w) => w[id]))
        rows.push({ scope, ...summarize(ws) });
    console.table(rows);
  }
