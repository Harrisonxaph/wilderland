type Sample = {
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
  ) {
    if (!(dt > 0 && Number.isFinite(dt))) return;
    timings.push(dt * 1000);
    total += dt;
    if (total < 2) return;
    timings.sort((a, b) => a - b);
    const count = timings.length;
    const sample = {
      seconds: total,
      frames: count,
      fps: count / total,
      p95ms: timings[Math.ceil(count * 0.95) - 1],
      biome,
      ratio,
      detailRange,
    };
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
    return { fps: sample.fps, average: frames / measured, worst, measured };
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
  return (dt: number, region: string, scale: number, detail: number) => {
    const data = meter.record(dt, region, scale, detail);
    if (!data) return;
    const { fps, average, worst, measured } = data;
    document.getElementById("latest")!.textContent = format(fps);
    document.getElementById("mean")!.textContent = format(average);
    document.getElementById("lowest")!.textContent = format(worst);
    document.getElementById("duration")!.textContent =
      Math.floor(measured / 60) + "m " + Math.floor(measured % 60) + "s played";
    hud.textContent = format(fps) + " FPS";
    download.disabled = false;
    return fps;
  };
}
