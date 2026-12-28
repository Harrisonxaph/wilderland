import type { Formation } from "./geology.ts";
import type { World, Zone } from "./world.ts";

export function mixFor(
  region: Zone,
  day: number,
  deep: boolean,
  nearWater: number,
  river: number,
  falls: number,
  rain = 0,
  thunder = 0,
) {
  const woods = region === "Woodland",
    marsh = region === "Marshlands",
    coast = region === "Coastlands";
  const surface = deep ? 0 : 1;
  return {
    rain: surface * rain * 0.2,
    thunder: surface * thunder * 0.58,
    wind: deep
      ? 0.09
      : (region === "Mountains"
          ? 0.36
          : woods
            ? 0.115
            : marsh
              ? 0.135
              : coast
                ? 0.21
                : 0.17) +
        rain * 0.048,
    leaves: surface * (woods ? 0.088 : marsh ? 0.035 : 0.017),
    surf: surface * nearWater * (coast ? 0.28 : 0.12) * (1 - river),
    brook: surface * river * 0.106,
    cascade: surface * Math.max(0, 1 - falls / 42) ** 2 * 0.37,
    deep: deep ? 0.36 : 0,
    birds:
      surface *
      day *
      (1 - rain) *
      (woods
        ? 1
        : marsh
          ? 0.53
          : coast
            ? 0.23
            : region === "Meadows"
              ? 0.74
              : 0),
    insects:
      surface * (1 - day) * (marsh ? 1 : region === "Mountains" ? 0 : 0.51),
  };
}

// Original non-musical environmental effects. A short noise buffer feeds
// independent, slowly modulated filters rather than streamed recordings.
export const cues = [
  "craft",
  "place",
  "equip",
  "chop",
  "mine",
  "cast",
  "nibble",
  "reel",
  "twin",
  "cleave",
  "swipe",
  "hit",
  "bow",
  "bite",
  "thud",
  "pluck",
  "snarl",
  "bellow",
  "hiss",
  "rattle",
  "parry",
  "bell",
  "reedCall",
  "flurry",
  "arc",
] as const;
export type Cue = (typeof cues)[number];
export function soundField(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 21348;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  const master = ctx.createGain(),
    low = ctx.createBiquadFilter();
  master.gain.value = 0.62;
  low.type = "lowpass";
  low.frequency.value = 14000;
  const environment = ctx.createGain(),
    actions = ctx.createGain();
  environment.connect(low);
  actions.connect(low);
  low.connect(master);
  master.connect(ctx.destination);
  function layer(
    freq: number,
    q: number,
    period: number,
    swing: number,
    pan: number,
  ) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = 0.83 + 0.24 * rand();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = 0;
    const wave = ctx.createOscillator(),
      amp = ctx.createGain();
    wave.frequency.value = 1 / period;
    amp.gain.value = swing;
    wave.connect(amp);
    amp.connect(filter.frequency);
    wave.start();
    const spatial = ctx.createStereoPanner();
    spatial.pan.value = pan;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(spatial);
    spatial.connect(environment);
    source.start(0, rand() * 4);
    return gain.gain;
  }
  const channels = {
    rain: layer(4350, 0.74, 2.7, 790, 0.07),
    thunder: layer(99, 0.68, 1.31, 38, -0.16),
    wind: layer(310, 0.67, 11.3, 124, -0.18),
    leaves: layer(3080, 1.3, 5.13, 1480, 0.43),
    surf: layer(760, 0.68, 3.8, 540, 0.12),
    brook: layer(1650, 1.44, 0.42, 490, -0.28),
    cascade: layer(955, 0.47, 1.92, 178, 0.04),
    deep: layer(128, 0.53, 5, 45, 0.03),
  };
  function pulse(
    at: number,
    hz: number,
    end: number,
    volume: number,
    duration: number,
    pan: number,
    output: AudioNode = environment,
  ) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      spatial = ctx.createStereoPanner();
    tone.frequency.setValueAtTime(hz, at);
    tone.frequency.exponentialRampToValueAtTime(end, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.013);
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    spatial.pan.value = pan;
    tone.connect(gain);
    gain.connect(spatial);
    spatial.connect(output);
    tone.start(at);
    tone.stop(at + duration + 0.01);
  }
  function step(wet: boolean, stone: boolean, at: number, pan = 0) {
    const burst = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    burst.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(
      (wet ? 2700 : stone ? 1080 : 690) * (0.75 + 0.5 * rand()),
      at,
    );
    filter.frequency.exponentialRampToValueAtTime(121, at + 0.175);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(wet ? 0.22 : 0.18, at + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + (wet ? 0.33 : 0.19));
    burst.connect(filter);
    filter.connect(gain);
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    gain.connect(side);
    side.connect(environment);
    burst.start(at, rand() * 3, 0.37);
    if (wet) pulse(at + 0.036, 270 + rand() * 200, 820, 0.014, 0.078, 0.13);
  }
  // Short, non-musical transients share the procedural noise buffer,
  // listener filter and mute controls with footsteps and weather.
  let duck = 0,
    drip = 0,
    canopy = 0;
  function cue(id: Cue, pan = 0) {
    const signal = (
      at: number,
      hz: number,
      end: number,
      volume: number,
      duration: number,
      offset: number,
    ) =>
      pulse(
        at,
        hz,
        end,
        volume,
        duration,
        Math.min(1, Math.max(-1, pan + offset)),
        actions,
      );
    const t = ctx.currentTime,
      vary = 0.96 + rand() * 0.08;
    function noise(hz: number, duration: number, level: number, delay = 0) {
      const at = t + delay,
        source = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        amp = ctx.createGain();
      source.buffer = buffer;
      bp.type = "bandpass";
      bp.frequency.value = hz * vary;
      bp.Q.value = 0.85;
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(level, at + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      source.connect(bp);
      bp.connect(amp);
      if (pan) {
        const spatial = ctx.createStereoPanner();
        spatial.pan.value = Math.max(-1, Math.min(1, pan));
        amp.connect(spatial);
        spatial.connect(actions);
      } else amp.connect(actions);
      source.start(at, rand() * 3, duration + 0.01);
    }
    if (
      ["snarl", "bellow", "hiss", "rattle", "bite", "parry", "bell"].includes(
        id,
      )
    )
      duck = t + 1.2;
    switch (id) {
      case "craft":
        noise(730, 0.12, 0.36);
        noise(1810, 0.1, 0.22, 0.109);
        signal(t + 0.107, 1140 * vary, 860, 0.08, 0.17, 0.1);
        break;
      case "equip":
        noise(1240, 0.15, 0.19);
        noise(4100, 0.048, 0.15, 0.057);
        signal(t + 0.061, 1940 * vary, 1780, 0.042, 0.095, -0.13);
        break;
      case "place":
        noise(420, 0.21, 0.37);
        signal(t, 171 * vary, 54, 0.14, 0.21, -0.09);
        noise(1040, 0.14, 0.19, 0.057);
        break;
      case "chop":
        noise(1100, 0.14, 0.56);
        signal(t, 226 * vary, 89, 0.25, 0.19, 0.15);
        noise(3600, 0.11, 0.21, 0.03);
        break;
      case "mine":
        noise(2900, 0.12, 0.43);
        signal(t, 2034 * vary, 1850, 0.12, 0.36, 0.19);
        signal(t, 3411 * vary, 3259, 0.041, 0.19, -0.2);
        break;
      case "cast":
        noise(2500, 0.27, 0.15);
        step(true, false, t + 0.19);
        break;
      case "nibble":
        signal(t, 390, 1160, 0.11, 0.13, 0.06);
        step(true, false, t + 0.065);
        break;
      case "reel":
        for (let i = 0; i < 5; i++)
          noise(4100 - i * 300, 0.036, 0.24, 0.046 * i);
        step(true, false, t + 0.21);
        break;
      case "snarl":
        noise(515, 0.37, 0.56);
        signal(t, 160 * vary, 67, 0.21, 0.16, 0.11);
        signal(t + 0.14, 126, 56, 0.19, 0.09, -0.16);
        break;
      case "bellow":
        signal(t, 88 * vary, 184, 0.34, 0.25, -0.12);
        signal(t + 0.23, 174, 61, 0.48, 0.13, 0.16);
        noise(431, 0.58, 0.34);
        break;
      case "rattle":
        for (let i = 0; i < 5; i++)
          noise(1050 + i * 290, 0.089, 0.26, i * 0.085);
        break;
      case "hiss":
        noise(4460, 0.47, 0.42);
        noise(1570, 0.29, 0.27, 0.18);
        break;
      case "bell":
        signal(t, 891, 882, 0.52, 0.18, 0);
        signal(t, 2047, 2012, 0.34, 0.09, 0);
        noise(1910, 0.06, 0.14);
        break;
      case "reedCall":
        signal(t, 923, 1480, 0.23, 0.125, 0.21);
        signal(t + 0.21, 1460, 780, 0.24, 0.1, -0.12);
        noise(1420, 0.12, 0.11);
        break;
      case "flurry":
        for (let i = 0; i < 4; i++)
          noise(504 + i * 117, 0.091, 0.16, i * 0.074);
        signal(t + 0.037, 2440, 3220, 0.11, 0.074, 0.4);
        break;
      case "parry":
        signal(t, 1630 * vary, 1310, 0.24, 0.28, 0.12);
        noise(2710, 0.113, 0.42);
        break;
      case "arc":
        signal(t, 376, 1440, 0.17, 0.14, -0.09);
        noise(2890, 0.245, 0.32);
        signal(t + 0.15, 910, 182, 0.34, 0.096, 0.09);
        break;
      case "twin":
        noise(2810, 0.084, 0.21);
        noise(1830, 0.086, 0.19, 0.074);
        break;
      case "cleave":
        noise(390, 0.29, 0.44);
        signal(t, 107 * vary, 39, 0.21, 0.19, 0);
        noise(1340, 0.13, 0.2, 0.08);
        break;
      case "swipe":
        noise(860, 0.225, 0.32);
        noise(2060, 0.15, 0.12, 0.04);
        break;
      case "bow":
        signal(t, 420 * vary, 92, 0.14, 0.18, 0.16);
        noise(2100, 0.18, 0.21);
        break;
      case "hit":
        noise(1060, 0.17, 0.46);
        signal(t, 159 * vary, 51, 0.23, 0.19, 0);
        break;
      case "bite":
        noise(490, 0.26, 0.7);
        noise(1950, 0.08, 0.28, 0.05);
        signal(t, 90, 48, 0.24, 0.2, -0.18);
        break;
      case "thud":
        noise(380, 0.24, 0.36);
        signal(t, 147, 84, 0.13, 0.15, -0.15);
        break;
      case "pluck":
        noise(3400, 0.14, 0.14);
        noise(2300, 0.19, 0.15, 0.03);
        break;
    }
  }
  let indoor = false,
    next = 0,
    call = 1,
    foot = -1,
    hullAt = 0,
    cutoff = 0;
  const levels = new Map<AudioParam, number>();
  function update(
    mix: ReturnType<typeof mixFor>,
    stride: number,
    moving: boolean,
    wet: boolean,
    stone: boolean,
    cavern = false,
    roof = false,
    geared = false,
    combat = false,
    sail = 0,
  ) {
    indoor = cavern;
    const now = ctx.currentTime;
    const phase = Math.floor(stride / Math.PI);
    if (phase !== foot && moving && foot >= 0) {
      step(wet, stone, now, phase % 2 ? 0.095 : -0.095);
      if (geared && phase % 3 === 0)
        pulse(now + 0.058, 1570, 994, 0.013, 0.091, 0.19);
      if (roof) pulse(now + 0.052, 229, 132, 0.032, 0.09, -0.12);
      if (indoor) pulse(now + 0.11, 191, 91, 0.024, 0.31, -0.27);
    }
    foot = phase;
    if (now < next) return;
    next = now + 0.16;
    if (sail > 0 && !mix.deep) {
      mix = {
        ...mix,
        wind: mix.wind + 0.093 * sail,
        surf: mix.surf + 0.116 * sail,
      };
      if (now > hullAt) {
        hullAt = now + (0.76 + rand() * 0.99) / (1 + sail);
        const side = rand() - 0.5;
        pulse(now, 152 + rand() * 48, 72, 0.044 * sail, 0.22, side);
        pulse(now + 0.071, 327, 184, 0.013 * sail, 0.11, -side);
      }
    }
    if (mix.rain > 0.035) canopy = now + 12;
    if (!mix.deep && !indoor && now < canopy && now > drip) {
      drip = now + (roof ? 0.34 : 1.25) + rand() * 0.57;
      pulse(
        now,
        roof ? 470 : 1210,
        roof ? 198 : 720,
        roof ? 0.032 : 0.013,
        0.054,
        rand() * 1.8 - 0.9,
      );
    }
    for (const name of Object.keys(channels) as (keyof typeof channels)[]) {
      const gain = channels[name];
      const target =
        mix[name] * (now < duck ? 0.45 : combat ? 0.74 : 1) * (roof ? 0.51 : 1);
      if (levels.get(gain) === target) continue;
      levels.set(gain, target);
      gain.setTargetAtTime(
        target,
        now,
        mix.deep ? 0.16 : name === "wind" || name === "leaves" ? 0.87 : 0.42,
      );
    }
    const filter = mix.deep ? 360 : roof ? 5900 : 13500;
    if (cutoff !== filter)
      low.frequency.setTargetAtTime((cutoff = filter), now, 0.095);
    if (now < call) return;
    const pan = rand() * 1.7 - 0.85;
    if (indoor && !mix.deep) {
      pulse(now, 740, 1310, 0.026, 0.057, pan);
      pulse(now + 0.14, 650, 886, 0.011, 0.17, -pan);
      call = now + 0.65 + rand() * 2.2;
    } else if (mix.deep || mix.brook > 0.015) {
      const f = 240 + rand() * 470;
      pulse(now, f, f * 1.56, 0.014, 0.088, pan);
      call = now + 0.21 + rand() * 0.69;
    } else if (mix.insects > 0.15) {
      for (let i = 0; i < 5; i++)
        pulse(now + 0.074 * i, 3760, 3930, 0.009 * mix.insects, 0.061, pan);
      call = now + 0.7 + rand() * 1.34;
    } else {
      const f = 1410 + rand() * 1260;
      if (mix.birds > 0.05)
        for (let i = 0; i < 3; i++)
          pulse(
            now + 0.142 * i,
            f * (0.89 + 0.31 * rand()),
            f * (1.55 - 0.61 * rand()),
            0.035 * mix.birds,
            0.185,
            pan,
          );
      call = now + 2.8 + rand() * 5.4;
    }
  }
  return {
    update,
    master,
    cue,
    volumes(world: number, fx: number) {
      environment.gain.setTargetAtTime(world, ctx.currentTime, 0.025);
      actions.gain.setTargetAtTime(fx, ctx.currentTime, 0.025);
    },
  };
}

export function ambience(world: World) {
  const toggle = document.querySelector<HTMLInputElement>("#sound")!;
  const key = "wild.sound";
  let ctx: AudioContext | undefined,
    field: ReturnType<typeof soundField> | undefined;
  let paused = false,
    prevX = Infinity,
    prevZ = Infinity,
    water = 0,
    river = 0;
  try {
    toggle.checked = localStorage.getItem(key) !== "off";
  } catch {}
  let feedback = 0;
  function sync(gesture = false) {
    try {
      if (!toggle.checked || (paused && !feedback) || document.hidden) {
        if (ctx && ctx.state !== "closed") void ctx.suspend().catch(() => {});
        return;
      }
      if (!ctx && gesture) {
        ctx = new AudioContext();
        field = soundField(ctx);
      }
      if (field) {
        const level = (id: string) =>
          Number(document.querySelector<HTMLInputElement>(id)?.value ?? 100) /
          100;
        field.volumes(paused ? 0 : level("#worldVolume"), level("#cueVolume"));
      }
      if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
    } catch {
      toggle.checked = false;
      toggle.disabled = true;
      void ctx?.close().catch(() => {});
      ctx = undefined;
      field = undefined;
    }
  }
  toggle.onchange = () => {
    try {
      localStorage.setItem(key, toggle.checked ? "on" : "off");
    } catch {}
    sync(true);
  };
  for (const name of ["pointerdown", "touchend", "keydown", "click"])
    document.addEventListener(
      name,
      () => {
        if (!paused && (!ctx || ctx.state !== "running")) sync(true);
      },
      { passive: true, capture: true },
    );
  document.addEventListener("visibilitychange", () => sync());
  function pause(value: boolean) {
    if (paused === value) return;
    paused = value;
    sync();
  }
  function update(
    x: number,
    z: number,
    region: Zone,
    day: number,
    submerged: boolean,
    falls: number,
    stride: number,
    moving: boolean,
    wet: boolean,
    cave?: Formation,
    rain = 0,
    thunder = 0,
    roof = false,
    geared = false,
    combat = false,
    sail = 0,
  ) {
    if (!field || ctx?.state !== "running") return;
    if ((x - prevX) ** 2 + (z - prevZ) ** 2 > 1) {
      prevX = x;
      prevZ = z;
      water = river = 0;
      for (const d of [0, 4, 9, 16]) {
        for (let i = 0; i < (d ? 8 : 1); i++) {
          const u = x + d * Math.cos(i * 0.785398),
            v = z + d * Math.sin(i * 0.785398);
          const level = world.surfaceAt(u, v);
          if (world.floorAt(u, v) >= level) continue;
          water = Math.max(water, 1 - d / 21);
          if (level > 0.01) river = Math.max(river, 1 - d / 21);
        }
      }
    }
    const mix = mixFor(
      region,
      day,
      submerged,
      water,
      river,
      falls,
      cave ? 0 : rain,
      cave ? thunder * 0.23 : thunder,
    );
    if (cave) {
      mix.leaves = mix.birds = mix.insects = 0;
      mix.wind *= 0.32;
      mix.surf = cave === "Sea cave" && !submerged ? 0.11 : 0;
      mix.brook = cave === "Waterfall cave" ? 0.085 : 0;
    }
    field.update(
      mix,
      stride,
      moving,
      wet || submerged,
      !!cave || region === "Mountains",
      !!cave,
      roof,
      geared,
      combat,
      sail,
    );
  }
  function play(id: Cue, pan = 0) {
    if (!toggle.checked || document.hidden) return;
    // A short user-triggered confirmation can play with world audio muted.
    if (paused) {
      if (id !== "place" && id !== "craft" && id !== "equip") return;
      clearTimeout(feedback);
      feedback = window.setTimeout(() => {
        feedback = 0;
        if (paused) sync();
      }, 420);
      sync(true);
    }
    field?.cue(id, pan);
  }
  return { pause, update, play, state: () => ctx?.state ?? "idle" };
}
