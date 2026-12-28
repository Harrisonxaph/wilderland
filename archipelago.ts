type Field = (x: number, z: number) => number;
export type Isle = {
  x: number;
  z: number;
  id: string;
  kind: "wreck" | "temple" | "grotto";
  name: string;
  hand: number;
};
export function archipelago(
  hash: Field,
  seaBed: Field,
  level: Field,
  excluded: (x: number, z: number) => boolean,
) {
  const cache = new Map<number, Isle | null>(),
    span = 112;
  function cell(i: number, j: number) {
    const key = i * 1048576 + j;
    if (cache.has(key)) return cache.get(key);
    let found: Isle | null = null;
    for (let k = 0; k < 5; k++) {
      const x = i * span + 26 + 2 * Math.floor(hash(i * 31 + k, j - 217) * 30),
        z = j * span + 26 + 2 * Math.floor(hash(i + 13, j * 43 + k) * 30);
      if (
        x * x + z * z < 220 ** 2 ||
        seaBed(x, z) > -3.7 ||
        level(x, z) ||
        excluded(x, z)
      )
        continue;
      let clear = true;
      for (let a = -20; a <= 20 && clear; a += 4)
        for (let b = -20; b <= 20; b += 4) {
          if (
            a * a + b * b <= 400 &&
            (seaBed(x + a, z + b) > -1.45 || level(x + a, z + b))
          ) {
            clear = false;
            break;
          }
        }
      if (!clear) continue;
      const n = Math.floor(hash(i + 70, j + 33) * 3);
      found = {
        x,
        z,
        id: i + "," + j,
        kind: (["wreck", "temple", "grotto"] as const)[n],
        name: ["Broken Keel", "Saltwatch", "Lantern Cave"][n],
        hand: hash(i, j) < 0.5 ? -1 : 1,
      };
      break;
    }
    if (cache.size >= 144) cache.delete(cache.keys().next().value!);
    cache.set(key, found);
    return found;
  }
  function nearby(x: number, z: number, r: number) {
    const list: Isle[] = [];
    for (
      let i = Math.floor((x - r) / span);
      i <= Math.floor((x + r) / span);
      i++
    )
      for (
        let j = Math.floor((z - r) / span);
        j <= Math.floor((z + r) / span);
        j++
      ) {
        const s = cell(i, j);
        if (s && Math.hypot(x - s.x, z - s.z) < r) list.push(s);
      }
    return list;
  }
  function sculpt(x: number, z: number, y: number) {
    if (y > -0.9) return y;
    const s = cell(Math.floor(x / span), Math.floor(z / span));
    if (!s) return y;
    const a = (x - s.x) * s.hand,
      b = z - s.z;
    if (Math.abs(a) > 18 || Math.abs(b) > 18) return y;
    const r =
      Math.hypot(a, b * 0.94) +
      0.75 * Math.sin(b * 0.55) +
      0.6 * Math.sin(a * 0.5);
    if (r > 17) return y;
    const cove = 4.3 - Math.hypot(a - 2, b - 10);
    return Math.max(
      y,
      Math.min(
        (14 - r) * 0.54,
        1.38 +
          0.42 * Math.sin(a * 0.4) +
          0.35 * Math.cos(b * 0.5) +
          Math.max(0, -b - 4) * 0.27,
        -cove * 0.65,
      ),
    );
  }
  function blocked(x: number, z: number, pad = 0) {
    const s = cell(Math.floor(x / span), Math.floor(z / span));
    if (!s) return false;
    const a = Math.abs(x - s.x),
      b = z - s.z;
    if (s.kind === "grotto")
      return a > 1.36 - pad && a < 4.62 + pad && Math.abs(b) < 5.8 + pad;
    if (s.kind === "temple")
      return (
        Math.abs(a - 3) < 0.66 + pad &&
        Math.abs(b - 4 * Math.round(b / 4)) < 0.7 + pad &&
        Math.abs(b) < 5 + pad
      );
    return false;
  }
  function reserved(x: number, z: number) {
    const s = cell(Math.floor(x / span), Math.floor(z / span));
    return (
      !!s &&
      (Math.hypot(s.x - x, s.z - z) < 6.4 ||
        (s.kind === "wreck" &&
          Math.abs(x - s.x) < 4.4 &&
          Math.abs(z - s.z - 9) < 2.5))
    );
  }
  return { cell, nearby, sculpt, blocked, reserved };
}
