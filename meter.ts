// Peaks per active two-second window. Render measures CPU submission,
// not GPU completion. Never stall the renderer for synchronous readback.
const peaks = {
  streamMs: 0,
  saveMs: 0,
  renderMs: 0,
  entitiesMs: 0,
  mirrorMs: 0,
  cpuMs: 0,
};
const counts = { geometries: 0, textures: 0, draws: 0, triangles: 0 };
export function recordScene(info: {
  memory: { geometries: number; textures: number };
  render: { calls: number; triangles: number };
}) {
  counts.geometries = Math.max(counts.geometries, info.memory.geometries);
  counts.textures = Math.max(counts.textures, info.memory.textures);
  counts.draws = Math.max(counts.draws, info.render.calls);
  counts.triangles = Math.max(counts.triangles, info.render.triangles);
}
export const costs = () => ({ ...peaks });
export function measureCost(key: keyof typeof peaks, start: number) {
  peaks[key] = Math.max(
    peaks[key],
    Math.round(100 * (performance.now() - start)) / 100,
  );
}
type Sample = {
  activity: string;
  orientation: string;
  seconds: number;
  frames: number;
  fps: number;
  p95ms: number;
  biome: string;
  ratio: number;
  detailRange: number;
};

// Keep the same two-second windows used for adaptive detail. The HUD uses
// all active frames. Only the most recent 900 windows are kept for export.
export function frameMeter() {
  const windows: Sample[] = [];
  const timings: number[] = [];
  const activities = new Map<string, number>();
  let total = 0,
    measured = 0,
    frames = 0,
    worst = Infinity,
    dropped = 0;
  function record(
    dt: number,
    biome: string,
    ratio: number,
    detailRange: number,
    activity = "Travel",
    orientation = "unknown",
  ) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    activities.set(activity, (activities.get(activity) ?? 0) + dt);
    timings.push(dt * 1000);
    total += dt;
    if (total < 2) return;
    timings.sort((a, b) => a - b);
    const count = timings.length;
    const dominant = [...activities].sort((a, b) => b[1] - a[1])[0][0];
    activities.clear();
    const sample = {
      ...peaks,
      ...counts,
      over50ms: timings.filter((ms) => ms > 50).length,
      over100ms: timings.filter((ms) => ms > 100).length,
      activity: dominant,
      orientation,
      seconds: total,
      frames: count,
      fps: count / total,
      p95ms: timings[Math.ceil(count * 0.95) - 1],
      biome,
      ratio,
      detailRange,
    };
    peaks.streamMs =
      peaks.renderMs =
      peaks.saveMs =
      peaks.entitiesMs =
      peaks.mirrorMs =
      peaks.cpuMs =
        0;
    counts.geometries = counts.textures = counts.draws = counts.triangles = 0;
    measured += total;
    frames += count;
    worst = Math.min(worst, sample.fps);
    if (windows.length === 900) {
      windows.shift();
      dropped++;
    }
    windows.push(sample);
    timings.length = 0;
    total = 0;
    return {
      p95ms: sample.p95ms,
      fps: sample.fps,
      average: frames / measured,
      worst,
      measured,
    };
  }
  return {
    record,
    windows,
    get omitted() {
      return dropped;
    },
  };
}

export function performancePanel() {
  const meter = frameMeter();
  const toggle = document.querySelector<HTMLInputElement>("#showFps")!;
  const hud = document.getElementById("liveFps")!;
  const download = document.querySelector<HTMLButtonElement>("#report")!;
  const setting = "wild.showFps";
  try {
    toggle.checked = localStorage.getItem(setting) === "1";
  } catch {}
  hud.hidden = !toggle.checked;
  toggle.onchange = () => {
    hud.hidden = !toggle.checked;
    try {
      localStorage.setItem(setting, toggle.checked ? "1" : "0");
    } catch {}
  };
  download.onclick = () => {
    const link = document.createElement("a");
    link.download = "wilderland-performance.json";
    link.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              browser: navigator.userAgent,
              screen: [screen.width, screen.height],
              devicePixelRatio,
              omittedWindows: meter.omitted,
              windows: meter.windows,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  const format = (fps: number) => (fps < 1 ? "<1" : fps.toFixed(1));
  return (
    dt: number,
    region: string,
    scale: number,
    detail: number,
    activity: string,
  ) => {
    const data = meter.record(
      dt,
      region,
      scale,
      detail,
      activity,
      innerWidth < innerHeight ? "portrait" : "landscape",
    );
    if (!data) return;
    const { fps, average, worst, measured } = data;
    document.getElementById("frameBudget")!.textContent =
      "30 FPS target · 33.3 ms per frame";
    document.getElementById("latest")!.textContent = format(fps);
    document.getElementById("mean")!.textContent = format(average);
    document.getElementById("lowest")!.textContent = format(worst);
    document.getElementById("duration")!.textContent =
      Math.floor(measured / 60) + "m " + Math.floor(measured % 60) + "s played";
    hud.textContent = format(fps) + " FPS";
    document
      .getElementById("frameTitle")!
      .querySelector("strong")!.textContent =
      "FPS · P95 " + Math.round(data.p95ms) + " ms";
    download.disabled = false;
    return data;
  };
}

// Reduce load on a slow window. Require four consecutive smooth windows
// before restoring a single step so the game won't oscillate at 30 Hz.
export function governor() {
  let headroom = 0;
  return function adapt(
    fps: number,
    p95ms: number,
    detail: number,
    ratio: number,
    limit: number,
  ) {
    const cap = Math.min(limit, 1.5);
    ratio = Math.min(ratio, cap);
    const heavy = fps < 29.5 || p95ms > 55;
    headroom = !heavy && fps > 46 && p95ms < 29 ? headroom + 1 : 0;
    if (heavy) {
      detail = Math.max(24, detail - 7);
      ratio = Math.max(Math.min(0.7, cap), ratio - (fps < 23 ? 0.15 : 0.1));
    } else if (headroom >= 4) {
      headroom = 0;
      if (detail < 38) detail = Math.min(38, detail + 7);
      else ratio = Math.min(cap, ratio + 0.1);
    }
    return { detail, ratio };
  };
}
