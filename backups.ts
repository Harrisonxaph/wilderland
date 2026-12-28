import { unpack, survey } from "./survey.ts";
import { validStable } from "./companions.ts";
import { validFleet } from "./marine.ts";
import { capacity, validPlans } from "./provisions.ts";
import { validTrades } from "./equipment.ts";
import { validHome } from "./settlement.ts";
import { validNotes } from "./observations.ts";
import { info, items, restore, type Item } from "./provisions.ts";
import type { Save } from "./journal.ts";

const format = "wilderland.world";
export const maxSize = 8 * 1024 * 1024;
const undoKey = "wild.restore.previous";
const plain = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const coordinate = (x: unknown) =>
  typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 10000000;
function check(condition: unknown): asserts condition {
  if (!condition) throw Error("Invalid world file. Your save is unchanged.");
}

function portable(world: Save) {
  return world.seen.length > 1024
    ? { ...world, seen: [], pages: survey(world.seen).packed() }
    : world;
}
export function exportWorld(world: Save) {
  return JSON.stringify({ format, version: 1, world: portable(world) });
}

// Validate the complete file before offering to overwrite a world. Restrict
// dictionary keys to data the game knows, including in older journal entries.
export function readWorld(source: string): Save {
  check(source.length <= maxSize);
  const input = JSON.parse(source);
  check(plain(input));
  if ("format" in input) check(input.format === format && input.version === 1);
  const s = ("format" in input ? input.world : input) as Save;
  check(
    plain(s) &&
      s.seed === (s.seed | 0) &&
      coordinate(s.x) &&
      coordinate(s.z) &&
      Number.isFinite(s.yaw) &&
      Number.isFinite(s.hour) &&
      s.hour >= 0 &&
      s.hour < 24,
  );
  check(
    s.dayIndex === undefined ||
      (Number.isSafeInteger(s.dayIndex) && s.dayIndex >= 0),
  );
  check(
    s.depth === undefined ||
      (Number.isFinite(s.depth) && s.depth >= 0 && s.depth <= 1000),
  );
  check(
    s.cave === undefined ||
      (typeof s.cave === "string" && /^-?\d+,-?\d+\/\d+$/.test(s.cave)),
  );
  check(
    s.vault === undefined ||
      (plain(s.vault) &&
        !s.cave &&
        !s.depth &&
        typeof s.vault.id === "string" &&
        /^-?\d{1,8},-?\d{1,8}$/.test(s.vault.id) &&
        (s.vault.wing === undefined || typeof s.vault.wing === "boolean") &&
        coordinate(s.vault.u) &&
        Math.abs(s.vault.u) <= 40 &&
        coordinate(s.vault.v) &&
        s.vault.v <= 0 &&
        s.vault.v >= -40),
  );
  if (Array.isArray(s.seen) && s.seen.length > 1024) survey(s.seen);
  if ("pages" in s) {
    check(Array.isArray(s.seen) && s.seen.length === 0);
    s.seen = unpack(s.pages);
  }
  check(
    Array.isArray(s.seen) &&
      s.seen.every(
        (id) => typeof id === "string" && /^-?\d{1,8},-?\d{1,8}$/.test(id),
      ),
  );
  check(
    Array.isArray(s.pins) &&
      s.pins.every(
        (p) =>
          plain(p) &&
          coordinate(p.x) &&
          coordinate(p.z) &&
          typeof p.name === "string" &&
          p.name.length <= 100,
      ),
  );
  check(
    plain(s.changes) &&
      Object.entries(s.changes).every(
        ([k, n]) =>
          /^[\w,:/-]{1,100}$/.test(k) &&
          !(k in Object.prototype) &&
          Number.isFinite(n) &&
          n >= 0,
      ),
  );
  check(s.notes === undefined || validNotes(s.notes));
  if (s.life !== undefined) {
    const l = s.life;
    check(plain(l) && plain(l.bag) && plain(l.gear) && plain(l.stations));
    check(
      [l.hp, l.food, l.chill].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 100,
      ),
    );
    check(Number.isSafeInteger(l.harvests) && l.harvests >= 0);
    for (const [id, n] of Object.entries(l.bag)) {
      check(Object.hasOwn(items, id) && Number.isSafeInteger(n) && n > 0);
      const def = info(id as Item);
      if (def.slot || def.station) check(n === 1);
    }
    for (const [slot, id] of Object.entries(l.gear))
      check(
        typeof id === "string" &&
          Object.hasOwn(items, id) &&
          info(id).slot === slot &&
          l.bag[id] === 1,
      );
    for (const [key, p] of Object.entries(l.stations)) {
      check(
        Object.hasOwn(items, key) &&
          info(key as Item).station === key &&
          !l.bag[key as Item],
      );
      check(plain(p) && coordinate(p.x) && coordinate(p.z) && coordinate(p.y));
    }
    check(
      validTrades(l) &&
        validPlans(l) &&
        validFleet(l) &&
        validStable(l) &&
        Number.isFinite(l.energy) &&
        l.energy >= 0 &&
        l.energy <= capacity(l),
    );
    if (l.patrolRest !== undefined)
      check(
        Number.isFinite(l.patrolRest) &&
          l.patrolRest > 0 &&
          l.patrolRest <= 480,
      );
    if (l.home !== undefined) check(validHome(l.home));
    s.life = restore(l);
  }
  return {
    seed: s.seed,
    x: s.x,
    z: s.z,
    hour: s.hour,
    yaw: s.yaw,
    dayIndex: s.dayIndex,
    depth: s.depth,
    cave: s.cave,
    vault: s.vault,
    seen: s.seen,
    notes: s.notes,
    pins: s.pins,
    changes: s.changes,
    life: s.life,
  };
}

export function replaceWorld(storage: Storage, world: Save) {
  const key = "wild.1." + world.seed;
  const previous = storage.getItem(key);
  const source = JSON.stringify(portable(world));
  // A quota error here or on the atomic save write leaves the destination intact.
  if (previous === null) {
    storage.setItem(key, source);
    return;
  }
  const oldRecovery = storage.getItem(undoKey);
  storage.setItem(undoKey, previous);
  try {
    storage.setItem(key, source);
  } catch (error) {
    if (oldRecovery === null) storage.removeItem(undoKey);
    else storage.setItem(undoKey, oldRecovery);
    throw error;
  }
}

export function backupPanel(
  data: Save,
  save: () => void,
  stopSaving: () => void,
  recovery: {
    prior: string;
    read: () => Promise<string>;
    raw: () => string | null;
    paused: () => boolean;
    cells: () => string[];
  },
) {
  const get = (id: string) => document.getElementById(id)!;
  const panel = get("backups") as HTMLDialogElement;
  const file = get("readFile") as HTMLInputElement;
  const undo = get("previous");
  const prompt = get("restorePrompt");
  const commit = get("restoreWorld") as HTMLButtonElement;
  const status = get("fileStatus");
  let pending: Save | undefined,
    request = 0;
  function reset() {
    request++;
    pending = undefined;
    prompt.hidden = true;
    file.value = "";
    status.textContent = "";
  }
  get("manage").onclick = () => {
    save();
    reset();
    if (recovery.paused())
      status.textContent =
        "Saving paused. Download the original or review a checkpoint before playing.";
    get("original").hidden = !recovery.paused();
    get("seedNumber").textContent = String(data.seed);
    try {
      undo.hidden = !localStorage.getItem(undoKey);
    } catch {
      undo.hidden = true;
    }
    panel.showModal();
  };
  get("leaveFiles").onclick = () => panel.close();
  panel.onclose = reset;
  function download(source: string) {
    const a = document.createElement("a");
    a.download =
      "wilderland-" +
      data.seed +
      "-" +
      new Date().toISOString().slice(0, 10) +
      ".json";
    a.href = URL.createObjectURL(
      new Blob([source], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  get("exportWorld").onclick = () => {
    save();
    download(exportWorld({ ...data, seen: recovery.cells() }));
  };
  get("original").onclick = () => {
    const raw = recovery.raw();
    if (raw) download(raw);
  };
  get("rolling").onclick = () => {
    reset();
    try {
      offer(localStorage.getItem(recovery.prior) ?? "");
    } catch {
      failed();
    }
  };
  get("archive").onclick = async () => {
    reset();
    const ticket = request;
    try {
      const s = await recovery.read();
      if (ticket === request) offer(s);
    } catch {
      if (ticket === request)
        status.textContent = "No accessible offline checkpoint yet.";
    }
  };
  function offer(source: string) {
    const w = readWorld(source);
    const exists = localStorage.getItem("wild.1." + w.seed) !== null;
    const count = (n: number, name: string) =>
      n + " " + name + (n === 1 ? "" : "s");
    get("restoreInfo").textContent = [
      "Seed " + w.seed,
      count(w.pins.length, "waypoint"),
      count(w.seen.length, "explored cell"),
      w.life
        ? count(Object.keys(w.life.bag).length, "item type")
        : "Legacy save",
      ...(w.life?.home
        ? [count(w.life.home.pieces.length, "building piece")]
        : []),
    ].join(" · ");
    get("restoreWarning").textContent = exists
      ? "This replaces the local save for seed " +
        w.seed +
        ". Its current save will become your latest recovery copy."
      : "This opens a new local world. Your other worlds stay saved.";
    commit.textContent = exists ? "Replace and load" : "Import and load";
    pending = w;
    prompt.hidden = false;
  }
  function failed() {
    reset();
    status.textContent =
      "Could not read this world. Choose a valid Wilderland save. Nothing was imported.";
  }
  get("importWorld").onclick = () => {
    reset();
    file.click();
  };
  file.onchange = async () => {
    const f = file.files?.[0],
      ticket = ++request;
    if (!f) return;
    try {
      check(f.size <= maxSize);
      const source = await f.text();
      if (ticket === request) offer(source);
    } catch {
      if (ticket === request) failed();
    }
  };
  undo.onclick = () => {
    reset();
    try {
      offer(localStorage.getItem(undoKey) ?? "");
    } catch {
      failed();
    }
  };
  get("abortRestore").onclick = reset;
  commit.onclick = () => {
    if (!pending) return;
    try {
      replaceWorld(localStorage, pending);
    } catch {
      status.textContent =
        "Restore failed. Check free browser storage and try again. The destination save is unchanged.";
      return;
    }
    stopSaving();
    const url = new URL(location.href);
    url.searchParams.set("seed", String(pending.seed));
    location.replace(url.href);
  };
}
