import assert from "node:assert/strict";
import { generate, recover } from "./world.ts";
import { restore } from "./provisions.ts";
import {
  decipher,
  trace,
  seaMap,
  charts,
  scraps,
  fragment,
  reachable,
} from "./cartography.ts";
import { readWorld, exportWorld } from "./backups.ts";
let total = 0;
for (const seed of [732, 31, -505, 43, 8]) {
  const w = generate(seed);
  for (const s of w.islands.nearby(0, 0, 1030)) {
    const c = {},
      l = restore();
    c["salvage:" + s.id] = Number.MAX_SAFE_INTEGER;
    if (!reachable(w, s)) {
      assert(!decipher(w, s, c, "journal", s).includes("Field notes"));
      continue;
    }
    total++;
    assert(decipher(w, s, c, "journal", s).includes("Field notes"));
    const m = seaMap(w, s);
    assert(Math.abs(m.x - m.cache.x) < 56 && Math.abs(m.z - m.cache.z) < 56);
    assert.deepEqual(charts(w, c)[0].id, s.id);
    assert(!trace(w, l, m.cache, c, s).includes("Unearthed"));
    trace(w, l, m.inscription, c, s);
    assert(trace(w, l, m.cache, c, s).includes("Unearthed"));
    const backup = readWorld(
      exportWorld({
        life: l,
        seed,
        x: s.x,
        z: s.z,
        yaw: 0,
        hour: 7,
        changes: c,
        seen: [],
        pins: [],
      }),
    );
    recover(backup.changes, Date.now() + 1e10);
    assert.equal(trace(w, backup.life, m.cache, backup.changes, s), "");
    assert.deepEqual(l.bag, backup.life.bag);
  }
  const c = {},
    p = { x: 0, z: 0 };
  fragment(c, "a");
  fragment(c, "a");
  assert.equal(scraps(c).length, 1);
  assert(!decipher(w, p, c, "scraps"));
  fragment(c, "b");
  assert(decipher(w, p, c, "scraps").includes("Field notes"));
  assert(!scraps(c).length);
  assert(decipher(w, p, c, "desk").includes("Field notes"));
  assert.equal(charts(w, c).length, 2);
}
console.log(
  "PASS distinct fragments, chart squares, reachable inscriptions, caches and reimport",
  total,
);
