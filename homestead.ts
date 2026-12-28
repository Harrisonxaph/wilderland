import type { Item, Stacks, Survival, Position } from "./provisions.ts";
import type { Piece } from "./settlement.ts";
export const furnishings = {
  kiln: "Potter’s kiln",
  smoker: "Smokehouse",
  drying: "Drying rack",
  grinder: "Grindstone",
  brewer: "Brewing table",
  mill: "Sawmill",
  compost: "Compost bin",
  orchard: "Fruit tree",
  hive: "Beehive",
  channel: "Irrigation channel",
  glass: "Greenhouse",
  border: "Flower border",
  well: "Stone well",
  trough: "Water trough",
  rug: "Woven rug",
  hearth: "Stone fireplace",
  table: "Dining table",
  seat: "Bench seat",
  lamp: "Oil lamp",
  vase: "Painted urn",
  board: "Noticeboard",
  sign: "Way sign",
  rack: "Equipment rack",
  display: "Discovery shelf",
  cupboard: "Food cupboard",
  barrel: "Storage barrel",
  jar: "Stone larder",
  path: "Paved path",
  bridge: "Footbridge",
  dock: "Fishing dock",
  trap: "Fish trap",
  palisade: "Pointed palisade",
  gate: "Banded gate",
  tower: "Lookout tower",
  platform: "Archery stand",
  spikes: "Stake line",
  tripwire: "Snare wire",
  trench: "Defensive ditch",
  berm: "Earth bank",
  bell: "Warning bell",
  beacon: "Fire post",
  dummy: "Sparring figure",
  stand: "Armour stand",
  ammoBox: "Arrow chest",
  cabinet: "Apothecary cabinet",
  aid: "Healing table",
  repairBench: "Mender’s bench",
  chart: "Cartographer’s desk",
  trophy: "Trophy mount",
  pen: "Grazing pen",
  bivvy: "Trail shelter",
};
export type Fixture = keyof typeof furnishings;
export const fixtureCost: Record<Fixture, Stacks> = {
  palisade: { log: 5, fiber: 1 },
  gate: { log: 4, ingot: 1 },
  tower: { log: 8, cord: 2 },
  platform: { log: 3, cord: 1 },
  spikes: { log: 2, flint: 1 },
  tripwire: { fiber: 3, flint: 1 },
  trench: { stone: 2, log: 1 },
  berm: { stone: 3, clay: 2 },
  bell: { bronze: 1, log: 2 },
  beacon: { log: 1, pitch: 1 },
  dummy: { log: 2, hide: 1, fiber: 3 },
  stand: { log: 2, hide: 1 },
  ammoBox: { log: 2, cord: 1 },
  cabinet: { log: 3, pottery: 1 },
  aid: { log: 2, fiber: 2 },
  repairBench: { log: 2, stone: 2 },
  chart: { log: 3, fiber: 1 },
  trophy: { log: 2, bone: 1 },
  pen: { log: 4, cord: 1 },
  bivvy: { log: 2, hide: 1, cord: 1 },
  kiln: { stone: 5, clay: 2 },
  smoker: { log: 4, stone: 2 },
  drying: { willow: 1, cord: 1 },
  grinder: { stone: 3, ingot: 1 },
  brewer: { log: 2, copperBar: 1 },
  mill: { oakHeart: 2, carbonSteel: 1 },
  compost: { log: 2 },
  orchard: { apple: 1, log: 1 },
  hive: { log: 2, leaf: 1 },
  channel: { stone: 2 },
  glass: { quartz: 2, log: 3 },
  border: { leaf: 1, fiber: 1 },
  well: { stone: 4, log: 2 },
  trough: { log: 2 },
  rug: { fiber: 3 },
  hearth: { stone: 4, log: 2 },
  table: { log: 2 },
  seat: { log: 1 },
  lamp: { oil: 1, copperBar: 1 },
  vase: { pottery: 1 },
  board: { log: 2 },
  sign: { log: 1 },
  rack: { log: 2, stone: 1 },
  display: { oakHeart: 1, quartz: 1 },
  cupboard: { log: 3 },
  barrel: { log: 2, cord: 1 },
  jar: { stonebox: 1 },
  path: { stone: 1 },
  bridge: { oakHeart: 1, log: 2 },
  dock: { log: 3 },
  trap: { willow: 1, cord: 1, flint: 1 },
};
export const fixture = (k: string): k is Fixture =>
  Object.hasOwn(furnishings, k);
export const stores = (k: string) =>
  [
    "ammoBox",
    "cabinet",
    "trophy",
    "chest",
    "display",
    "cupboard",
    "barrel",
    "jar",
  ].includes(k);
export const crossing = (k: string) => k === "dock" || k === "bridge";
export const walkable = (k: string) =>
  crossing(k) ||
  [
    "berm",
    "trench",
    "tripwire",
    "bivvy",
    "platform",
    "tower",
    "path",
    "rug",
    "border",
    "channel",
    "seat",
    "glass",
    "trap",
  ].includes(k);
export const farming = (k: string) => ["glass", "plot"].includes(k);
export const passive = (k: string) => ["orchard", "hive", "trap"].includes(k);
export const lessons: Partial<Record<Fixture, string>> = {
  palisade: "Blocks passage and shots.",
  gate: "Open to pass through.",
  tower: "Climb the rear steps to shoot over a fence.",
  platform: "Raised firing position.",
  spikes:
    "Stagger approaching threats. Each creature recovers before it can be caught again.",
  tripwire: "Holds pursuers briefly.",
  trench: "Loose soil slows charging creatures.",
  berm: "Raised earth slows enemies. Stand on it for height.",
  bell: "Sounds when an enemy approaches.",
  beacon: "Keeps hunters away from its light.",
  dummy: "Practice your timing with a training target.",
  stand: "Display a copy of your worn coat.",
  ammoBox: "Stow ammunition or fletch arrows.",
  cabinet: "Store brews and mill soothing herbs.",
  aid: "Make bandages and trail remedies.",
  repairBench: "Use one stone to restore a worn metal item.",
  chart: "Survey your local settlement and field signs.",
  trophy: "Store hunting finds to display an antler crown.",
  pen: "Lure a nearby grazing animal with apples or berries. Feed it to collect fibre.",
  bivvy: "Safe from cold and rain under cover. Rest for the journey.",
  well: "A full bucket keeps nearby crops watered.",
  trough: "Water for livestock and neighbouring beds.",
  channel: "Water runs to beds and orchards within 5 m.",
  border: "Flowers draw bees. Nearby hives make extra honey.",
  board: "Leave a message for your next expedition.",
  sign: "Name a route or landmark.",
  rack: "Lay out your tools for quick changes.",
  display:
    "Display six finds, including votives, tide dials and living cinders. Crafting leaves them here.",
  bridge: "Piles hold this span above the water.",
  dock: "Fish from the outer edge facing deep water.",
  lamp: "A steady glow after dark.",
  rug: "Soft wool adds comfort to your home.",
  table: "Adds comfort when resting nearby.",
  seat: "A quiet place to rest.",
  hearth: "Keeps the house warm and cooks meals.",
  vase: "Painted stoneware adds comfort near a bed.",
  grinder: "Hone one worn metal piece using one stone.",
};
export type Process = { need: Stacks; out: Stacks; name: string };
export const processes: Partial<Record<Fixture, Process[]>> = {
  aid: [
    { need: { leaf: 1, fiber: 1 }, out: { bandage: 2 }, name: "Wrap bandages" },
    { need: { honey: 1, leaf: 1 }, out: { tonic: 1 }, name: "Make poultice" },
  ],
  ammoBox: [
    { need: { log: 1, flint: 1 }, out: { arrow: 10 }, name: "Cut a sheaf" },
  ],
  cabinet: [
    {
      need: { iris: 1, honey: 1 },
      out: { antidote: 2 },
      name: "Press antidote",
    },
  ],
  kiln: [
    { name: "Fire stoneware", need: { clay: 2 }, out: { pottery: 4 } },
    { name: "Char timber", need: { log: 2 }, out: { charcoal: 7 } },
  ],
  smoker: [
    {
      name: "Smoke the catch",
      need: { fish: 1, kindling: 1 },
      out: { ration: 1 },
    },
    { name: "Cure game", need: { meat: 1, brine: 1 }, out: { roast: 2 } },
  ],
  drying: [
    { name: "Dry provisions", need: { fish: 1, leaf: 1 }, out: { ration: 1 } },
    { name: "Cure barkcloth", need: { fiber: 3, pitch: 1 }, out: { hide: 2 } },
    { name: "Dry planting stock", need: { leaf: 2 }, out: { fiber: 4 } },
  ],
  brewer: [
    {
      name: "Press fragrant oil",
      need: { fishOil: 1, leaf: 1 },
      out: { oil: 4 },
    },
    { name: "Steep a pot", need: { honey: 1, leaf: 1 }, out: { infusion: 3 } },
  ],
  mill: [
    { name: "Saw straight planks", need: { spruce: 1 }, out: { log: 4 } },
    { name: "Saw hardwood", need: { oakHeart: 1 }, out: { log: 5 } },
  ],
  compost: [
    {
      name: "Turn compost",
      need: { leaf: 1, berry: 1 },
      out: { fertiliser: 3 },
    },
  ],
};
export function processStock(l: Survival, step: Process) {
  for (const [key, n] of Object.entries(step.need))
    if ((l.bag[key as Item] ?? 0) < n) return false;
  for (const [key, n] of Object.entries(step.out))
    if (!Number.isSafeInteger((l.bag[key as Item] ?? 0) + n)) return false;
  for (const [key, n] of Object.entries(step.need)) {
    const k = key as Item;
    l.bag[k]! -= n;
    if (!l.bag[k]) delete l.bag[k];
  }
  for (const [key, n] of Object.entries(step.out)) {
    const k = key as Item;
    l.bag[k] = (l.bag[k] ?? 0) + n;
  }
  return true;
}
export function neighbours(list: Piece[], p: Position, range = 5) {
  return list.filter(
    (r) => Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) <= range,
  );
}
export const watered = (list: Piece[], p: Position) =>
  neighbours(list, p).some((q) =>
    ["channel", "trough", "well"].includes(q.kind),
  );
export function comfort(list: Piece[], p: Position) {
  const types = new Set(neighbours(list, p, 7).map((q) => q.kind));
  return Math.min(
    9,
    [
      "floor",
      "roof",
      "bed",
      "hearth",
      "fire",
      "table",
      "seat",
      "rug",
      "lamp",
      "vase",
      "trophy",
      "chart",
      "display",
    ].filter((k) => types.has(k as Piece["kind"])).length,
  );
}
export function rest(l: Survival, score: number) {
  const s = 60 + Math.min(score, 9) * 45;
  const effects = (l.effects ??= {});
  effects.rested = Math.max(s, effects.rested ?? 0);
  l.energy = effects.hearty ? 125 : 100;
  return s;
}
export function produce(q: Piece, list: Piece[], now = Date.now()) {
  const bee = q.kind === "hive",
    fruit = q.kind === "orchard";
  const item = bee ? "honey" : fruit ? "apple" : "fish";
  const bonus = bee
    ? neighbours(list, q).some((r) => r.kind === "border")
    : fruit && watered(list, q);
  const seconds = fruit ? 240 : bee ? 180 : 120;
  return {
    item,
    quantity: (fruit ? 3 : 1) + Number(bonus),
    wait: Math.max(0, Math.ceil(seconds - (now - (q.since ?? 0)) / 1000)),
  } as const;
}
export function collect(
  l: Survival,
  q: Piece,
  list: Piece[],
  now = Date.now(),
) {
  if (!passive(q.kind) || !l.home?.pieces.includes(q)) return false;
  const { wait, item, quantity } = produce(q, list, now);
  if (
    wait ||
    !processStock(l, { name: "Gather", need: {}, out: { [item]: quantity } })
  )
    return false;
  q.since = now;
  return true;
}
