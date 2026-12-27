// One cross-section per terrain row. t increases upstream. The bed and
// surface use the same two-metre diagonal as movement and the terrain mesh.
type Row = {
  x: number;
  z: number;
  t: number;
  dir: number;
  level: number;
  width: number;
  white: number;
  cap: number;
  lip: boolean;
};
export type Drop = { top: Row; pool: Row };
export type River = { rows: Row[]; drops: Drop[]; mouth: number; dir: number };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function smooth(v: number) {
  v = clamp(v);
  return v * v * (3 - 2 * v);
}
type Field = (x: number, z: number) => number;
export function watershed(raw: Field, hash: Field, noise: Field) {
  const cache = new Map<string, River[]>();
  function course(
    start: number,
    mouth: number,
    dir: number,
    length: number,
    delta: number,
    lift: number,
    great = false,
  ): River {
    const rows: Row[] = [],
      drops: Drop[] = [];
    const phase = hash(start, mouth) * 23;
    const first = 2 * Math.round(length * 0.15),
      second = 2 * Math.round(length * 0.315);
    for (let t = -6; t <= length + 18; t += 2) {
      const u = clamp(t / length),
        z = mouth + dir * t;
      const curve =
        Math.sin(Math.PI * u) *
        (4.7 * Math.sin(phase + t * 0.112) + 4 * (noise(t / 22, phase) - 0.5));
      const x = start + delta * u + curve;
      const fall = (s: number) => smooth((t - s) / 2);
      const level =
        lift * (0.36 * u + 0.29 * fall(first) + 0.35 * fall(second)) +
        (great ? 11 * fall(second) : 0);
      const width =
        3.1 +
        1.6 * noise(z / 13, phase) +
        1.4 * (1 - u) +
        1.65 * smooth((u - 0.85) / 0.15) +
        (great
          ? 7.8 * Math.exp(-(((t - second + 6) / 8.7) ** 2)) +
            2.45 * Math.exp(-(((t - second - 3) / 6.7) ** 2))
          : 0);
      const white = Math.max(
        ...[first, second].map(
          (s) => smooth((t - s + 8) / 7) * smooth((s + 4 - t) / 2),
        ),
      );
      const row = {
        x,
        z,
        t,
        dir,
        level,
        width,
        white,
        cap: Math.max(0, t - length),
        lip: t === first + 2 || t === second + 2,
      };
      if (row.lip) drops.push({ top: row, pool: rows[rows.length - 1] });
      rows.push(row);
    }
    return { rows, drops, mouth, dir };
  }
  const size = 320;
  // The home basin stays resident. Its two landmarks have fixed identities
  // even when a long trip evicts every entry of the surrounding cache.
  const home = [
    course(8, -26, -1, 86, -46, 17 + hash(-31, 44) * 3),
    course(30, 12, 1, 80, -14, 20 + hash(12, 82) * 4, true),
  ];
  function basin(i: number, j: number) {
    if (!i && !j) return home;
    const key = i + "," + j;
    const old = cache.get(key);
    if (old) return old;
    const rivers: River[] = [];
    // Look for a naturally submerged outlet and a raised spring in this
    // basin. A margin leaves the original terrain untouched along its edges.
    for (let k = 0; k < 8; k++) {
      const x = i * size + 2 * Math.floor(hash(i * 17 + k, j) * 94 - 47);
      const z = j * size + 2 * Math.floor(hash(i, j * 31 + k) * 54 - 27);
      if (raw(x, z) > -1) continue;
      const dir = hash(i + 37, j - k) > 0.5 ? 1 : -1,
        length = 64 + 2 * Math.floor(13 * hash(j, i + k));
      const delta = 24 * (hash(i - 9, j + k) - 0.5);
      const lift = raw(x + delta, z + length * dir);
      if (lift < 10 || raw(x + delta * 0.5, z + dir * length * 0.5) < 3)
        continue;
      rivers.push(course(x, z, dir, length, delta, Math.min(28, lift - 0.7)));
      break;
    }
    if (cache.size >= 36) cache.delete(cache.keys().next().value!);
    cache.set(key, rivers);
    return rivers;
  }
  const cell = (x: number) => Math.floor(x / size + 0.5);
  let lastX = Infinity,
    lastZ = Infinity,
    local: River[] = [];
  function section(x: number, z: number) {
    const i = cell(x),
      j = cell(z);
    if (i !== lastX || j !== lastZ) {
      lastX = i;
      lastZ = j;
      local = basin(i, j);
    }
    for (const river of local) {
      const row =
        river.rows[Math.round(((z - river.mouth) * river.dir) / 2) + 3];
      if (row && Math.abs(x - row.x) < row.width + 12) return row;
    }
  }
  function edge(row: Row, x: number) {
    return Math.hypot(x - row.x, row.cap) - row.width;
  }
  function height(x: number, z: number) {
    const base = raw(x, z),
      row = section(x, z);
    if (!row) return base;
    const d = edge(row, x);
    if (d >= 11) return base;
    const side = smooth((d + 1.75) / 3.35);
    const gravel = noise(x * 0.45, z * 0.45);
    const bed =
      row.level -
      0.76 +
      0.24 * gravel +
      side * (1.24 + 0.84 * gravel) +
      Math.max(0, d) * 0.11;
    const weight = smooth((row.t + 6) / 6) * (1 - smooth((d - 3) / 8));
    return base + (bed - base) * weight;
  }
  function level(x: number, z: number) {
    const row = section(x, z);
    return row ? row.level * (1 - smooth((edge(row, x) - 1) / 2)) : 0;
  }
  function nearby(x: number, z: number, radius: number) {
    const out: River[] = [];
    for (let i = cell(x - radius); i <= cell(x + radius); i++)
      for (let j = cell(z - radius); j <= cell(z + radius); j++)
        out.push(...basin(i, j));
    return out;
  }
  return { height, section, level, nearby, greatFalls: home[1].drops[1] };
}
