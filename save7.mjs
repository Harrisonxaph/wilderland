import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { readWorld, exportWorld, maxSize } from "./backups.ts";
const root = "review/release/",
  scenes = JSON.parse(readFileSync(root + "saves.json"));
let total = 0;
for (const [id, { save }] of Object.entries(scenes)) {
  const imported = readWorld(JSON.stringify(save));
  const raw = exportWorld(imported);
  assert.deepEqual(JSON.parse(exportWorld(readWorld(raw))), JSON.parse(raw));
  for (const name of [
    "bag",
    "gear",
    "stations",
    "home",
    "stable",
    "fleet",
    "recovered",
    "harvests",
  ])
    assert.deepEqual(imported.life[name], save.life[name], id + "/" + name);
  for (const name of [
    "seed",
    "dayIndex",
    "x",
    "z",
    "vault",
    "changes",
    "pins",
    "seen",
    "notes",
  ])
    assert.deepEqual(imported[name], save[name], id + "/" + name);
  if (process.argv.includes("--routes")) {
    mkdirSync(root + "routes", { recursive: true });
    writeFileSync(root + "routes/" + id + ".json", raw + "\n");
  }
  total++;
}
assert.equal(total, 16);
const base = scenes.meadow.save;
for (const key of ["__proto__", "constructor", "toString"])
  assert.throws(() =>
    readWorld(exportWorld({ ...base, changes: { [key]: 1 } })),
  );
for (const corrupt of [
  "{",
  exportWorld(base).replace('"version":1', '"version":2'),
  " ".repeat(maxSize) + JSON.stringify(base),
])
  assert.throws(() => readWorld(corrupt));
console.log(
  "PASS",
  total,
  "ccfd599 save fixtures, version 1 export stability, invalid keys, oversized and incompatible files",
);
