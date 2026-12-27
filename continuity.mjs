import assert from "node:assert/strict";
import { survey, unpack } from "./survey.ts";
import { journal } from "./journal.ts";
import { readWorld, exportWorld } from "./backups.ts";
import { restore } from "./provisions.ts";
const map = survey([]);
for (let x = -12500; x <= 12500; x++)
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) if (i * i + j * j <= 36) map.add(x + i, j);
const packed = map.packed();
assert.deepEqual(new Set(unpack(packed)), map.cells);
assert(
  JSON.stringify(packed).length < JSON.stringify([...map.cells]).length / 10,
);
assert([...map.visible(-136, 0, 12, 12)].length < 2000);
assert.throws(() => unpack(["0,0:x"]));
console.log(
  "100 km",
  map.cells.size,
  "cells",
  JSON.stringify(packed).length,
  "packed characters",
);
const db = new Map(),
  nodes = new Map(),
  key = "wild.1.732";
globalThis.localStorage = {
  getItem: (k) => db.get(k) ?? null,
  setItem: (k, v) => db.set(k, v),
};
globalThis.document = {
  getElementById(id) {
    if (!nodes.has(id))
      nodes.set(id, {
        click() {
          this.onclick?.();
        },
        showModal() {},
      });
    return nodes.get(id);
  },
};
const load = () => journal(new URLSearchParams());
const state = {
  seed: 732,
  x: 5,
  z: 6,
  hour: 7,
  yaw: 0,
  seen: [],
  pins: [],
  changes: {},
  life: restore(),
};
const transfer = exportWorld({ ...state, seen: [...map.cells] });
assert(transfer.length < 180000);
assert.deepEqual(new Set(readWorld(transfer).seen), map.cells);
assert.deepEqual(
  JSON.parse(exportWorld(state)).world,
  JSON.parse(JSON.stringify(state)),
);
for (const raw of [
  "{",
  JSON.stringify({ ...state, life: { ...state.life, home: { pieces: null } } }),
  JSON.stringify({ ...state, notes: [false] }),
]) {
  db.set(key, raw);
  load().save();
  assert.equal(db.get(key), raw);
}
db.set(key, JSON.stringify(state));
const log = load();
for (let i = 0; i < 120; i++) log.discover(i * 4, 0);
log.save();
assert.equal(db.get(key + ".prior"), JSON.stringify(state));
assert.deepEqual(load().seen, log.seen);
assert.equal(readWorld(db.get(key)).x, 5);
db.set(key, "newer");
log.save();
assert.equal(db.get(key), "newer");
console.log(
  "PASS 5.6 invalid saves, negative coordinates, recovery and stale tabs",
);
