import { exposed, type Exposure } from "./habitats.ts";
import {
  ranged,
  ammunition,
  effects,
  grant,
  remaining,
  tickEffects,
  validTrades,
  fittings,
  fitting,
  type Ammo,
  type Effect,
  type Improved,
  type TradeState,
} from "./equipment.ts";
import { designs } from "./patterns.ts";
import { beasts, type Species } from "./bestiary.ts";
import { local, reachable, validHome, type Home } from "./settlement.ts";
import type { Zone } from "./world.ts";

import { elements, type Element } from "./outfit.ts";
export type Slot =
  | "hands"
  | "legs"
  | "neck"
  | "ring"
  | "ring2"
  | "edge"
  | "grip"
  | "guard"
  | "cloak"
  | "optic"
  | "call"
  | "blade"
  | "shield"
  | "weapon"
  | "axe"
  | "pick"
  | "coat"
  | "rod"
  | "striker"
  | "carry"
  | "feet"
  | "head"
  | "travel"
  | "vessel"
  | "cook"
  | "case"
  | "camp"
  | "hook"
  | "lens"
  | "light";
export type Station = "fire" | "bench" | "forge" | "still";
export type Position = { x: number; y: number; z: number };
type Definition = {
  name: string;
  icon: string;
  hint: string;
  slot?: Slot;
  boon?: [Effect, number];
  use?: [number, number, number];
  station?: Station;
};
function item(
  name: string,
  icon: string,
  hint: string,
  slot?: Slot,
): Definition {
  return { name, icon, hint, slot };
}
function meal(
  name: string,
  icon: string,
  food: number,
  hp: number,
  energy: number,
  boon?: [Effect, number],
): Definition {
  return {
    name,
    icon,
    boon,
    hint: [
      [food, "food"],
      [hp, "health"],
      [energy, "stamina"],
    ]
      .filter(([n]) => n)
      .map(([n, k]) => "+" + n + " " + k)
      .concat(boon ? [effects[boon[0]] + " " + boon[1] + "s"] : [])
      .join(" · "),
    use: [food, hp, energy],
  };
}
function kit(name: string, station: Station, hint: string): Definition {
  return { name, station, icon: station, hint };
}
export const items = {
  glaze: item("Sea glaze", "gem", "Kiln-fired glass for banners and lanterns"),
  cider: meal("Heather mead", "flask", 12, 0, 27, ["rested", 125]),
  confit: meal("Cellar preserves", "apple", 42, 6, 0, ["thrift", 165]),
  wax: item(
    "Beeswax",
    "honey",
    "Render honeycomb at a press · seals preserves and lamps",
  ),
  argent: item(
    "White silver",
    "stone",
    "Mine silver seams. Metal picks separate more pure flakes.",
  ),
  heartwood: item(
    "Ironbark heart",
    "log",
    "Pale bracket fungi mark this rare dense timber. A bronze axe saves a second heart.",
  ),
  moonleaf: item(
    "Moon sorrel",
    "leaf",
    "Cut pale shoots at night or in rain. Used in cold infusions.",
  ),
  glassfin: item(
    "Glassfin",
    "fish",
    "An extra catch with bait or a spinner on rainy nights or in a shoal’s favoured conditions.",
  ),
  rainsteel: item(
    "Rain steel",
    "ingot",
    "White silver fused with iron. Fitted bellows yield an extra billet.",
  ),
  counterGrip: item(
    "Ironbark haft",
    "log",
    "Melee · lighter recovery, lower impact, saves three stamina",
    "grip",
  ),
  stormEdge: item(
    "Galvanic edge",
    "gem",
    "Heavy melee carries lightning. Slower swings and three more stamina.",
    "edge",
  ),
  splitGuard: item(
    "Petal guard",
    "shield",
    "Protects against rakes and bites at the expense of sweep protection",
    "guard",
  ),
  rimeArrow: item(
    "Rime shafts",
    "arrow",
    "Slows prey for a short time · less damage and range",
  ),
  brumeOil: {
    ...meal("Chill varnish", "flask", 0, 0, 0, ["rime", 85]),
    hint: "Slows on melee contact for 85s · replaces ember oil",
  },
  glassPie: meal("Glassfin pasty", "fish", 33, 6, 10, ["endurance", 180]),
  nightTonic: meal("Reed infusion", "flask", 0, 0, 15, ["clarity", 150]),
  silverFly: item(
    "Silver shimmer",
    "coil",
    "At night, draw glassfin on any line, even a fly. Replaces the shore hook.",
    "hook",
  ),
  tideAmber: item(
    "Tide amber",
    "gem",
    "Held in rain dials · distil for night journeys",
  ),
  lampSalt: item(
    "Lamp salt",
    "stone",
    "A cave deposit · bake into trail bread",
  ),
  afterlight: meal("Afterlight cordial", "flask", 0, 3, 12, ["light", 240]),
  saltBread: meal("Lamplighter’s loaf", "bread", 25, 0, 20, ["thrift", 145]),
  tideLens: item(
    "Split sun lens",
    "gem",
    "A lens from the first surveyors · pattern for the sun banner",
  ),
  tideBell: item(
    "Silent bell",
    "coil",
    "A bell cast without a tongue · pattern for the vaulted cellar",
  ),
  tideKey: item(
    "Ivory sounding key",
    "bone",
    "A depth gauge mistaken for a key · pattern for the river parapet",
  ),
  tideCrown: item(
    "The boatwright’s circlet",
    "ring",
    "A cap of hammered copper · pattern for the watch gallery",
  ),
  sunFlax: item(
    "Sun flax",
    "leaf",
    "Hearthfield weave · field medicine and baking",
  ),
  blackYew: item("Buried yew", "log", "Yewfold wood · laminated bow grip"),
  starOre: item(
    "Star iron",
    "stone",
    "Cairnwatch ore · hammer into a quarry seal",
  ),
  mirePearl: item(
    "Fen pearl",
    "flask",
    "Reed Court shrine offering · distilled resistance",
  ),
  brineGlass: item("Brine glass", "stone", "Salt Ward lens · fishing tackle"),
  votive: item(
    "Broken votive",
    "stone",
    "Sunken shrine offering · bind at a bench",
  ),
  emberCore: item(
    "Living cinder",
    "stone",
    "Heart of a great keeper · forge or still",
  ),
  tideDial: item(
    "Dial of the ebb",
    "stone",
    "A broken tide calendar · extend trap warnings and time pulsing grates",
    "neck",
  ),
  goldenWafer: meal("Sunbread", "bowl", 48, 18, 32, ["thrift", 420]),
  hornGrip: item(
    "Yew horn grip",
    "bow",
    "Bows and thrown spears cost 3 less stamina. Quick melee hits cost 2 more.",
    "grip",
  ),
  quarrySeal: item(
    "Quarry seal",
    "stone",
    "Extra stone and logs when mining and felling. Dodge costs 3 more.",
    "neck",
  ),
  marshTonic: meal("Pearl cordial", "flask", 4, 14, 24, ["immunity", 360]),
  shoreHook: item(
    "Prism hook",
    "rod",
    "An extra fish on a favourable cast but a shorter bite window.",
    "hook",
  ),
  threadCharm: item(
    "Hearth braid",
    "leaf",
    "Extra roots and fungi. No combat bonus.",
    "neck",
  ),
  ashEdge: item(
    "Cinder edge",
    "sword",
    "25% more melee impact against keepers. Slower swings against all enemies.",
    "edge",
  ),
  dawnDraught: meal("Dawn draught", "flask", 0, 30, 40, ["guard", 300]),
  bandage: meal("Herbal bandage", "leaf", 0, 16, 0),
  resinOil: {
    ...meal("Ember oil", "flask", 0, 0, 0, ["emberOil", 60]),
    hint: "Burn on melee strikes for 60s",
  },
  biteOil: {
    ...meal("Spine oil", "flask", 0, 0, 0, ["spineOil", 60]),
    hint: "Slow with arrows for 60s",
  },
  greaves: item(
    "Bronze greaves",
    "coat",
    "Reduce bite and rake damage, heavier rolls",
    "legs",
  ),
  wraps: item("Cloth leggings", "coat", "Lightweight, easier dodging", "legs"),
  helm: item(
    "Ridge helm",
    "coat",
    "Reduce charge and sweep damage, heavier rolls",
    "head",
  ),
  gauntlet: item("Iron gloves", "coat", "Save 3 stamina per block", "hands"),
  bracer: item(
    "Hide bracers",
    "coat",
    "Bow shots cost 2 less stamina",
    "hands",
  ),
  furCape: item("Winter cape", "coat", "Warm fur and horn clasp", "cloak"),
  shellCape: item(
    "Tide cape",
    "coat",
    "Light scutes reduce spit and speed swimming",
    "cloak",
  ),
  charm: item("Tooth pendant", "coil", "Recover 5 stamina on a kill", "neck"),
  loop: item("Gale ring", "coil", "Sprint with less effort", "ring"),
  signet: item(
    "Quartz signet",
    "coil",
    "Reduce Dawn staff costs by 3",
    "ring2",
  ),
  steelBit: item(
    "Steel edge",
    "knife",
    "Melee power +14%, recovery +8%",
    "edge",
  ),
  hookBit: item(
    "Tusk hook",
    "knife",
    "Strip poise from armoured creatures",
    "edge",
  ),
  ironGuard: item("Claw guard", "knife", "Extend parry by 80 ms", "guard"),
  boneGuard: item("Bone guard", "knife", "Counter damage +20%", "guard"),
  willowGrip: item(
    "Willow grip",
    "rod",
    "Faster recovery, reduced impact",
    "grip",
  ),
  oakGrip: item(
    "Oak grip",
    "rod",
    "Stronger impact, +2 stamina per swing",
    "grip",
  ),
  snare: item(
    "Loop snare",
    "coil",
    "Briefly restrain an animal passing through",
  ),
  whistle: item("Reed call", "rod", "Bring grazing animals closer", "call"),
  skinner: item(
    "Skinning blade",
    "knife",
    "Recover extra hide and parts from carcasses",
    "blade",
  ),
  optic: item("Far glass", "rock", "Zoom to inspect the landscape", "optic"),
  mantle: item(
    "Leaf mantle",
    "coat",
    "Muffle steps and scent in cover",
    "cloak",
  ),
  bone: item("Bone", "hide", "Arrowheads and fertiliser"),
  fur: item("Fur", "hide", "Warm clothes"),
  horn: item("Horn", "hide", "Horn fittings"),
  tusk: item("Tusk", "hide", "Carving"),
  tooth: item("Tooth", "hide", "Hunting charms"),
  feather: item("Feather", "hide", "Fletching"),
  scutes: item("Scutes", "hide", "Armoured panels"),
  venom: item("Venom", "hide", "Coatings"),
  claw: item("Claw", "hide", "Weapon fittings"),
  sinew: item("Sinew", "hide", "Twist into cord"),
  clay: item(
    "River clay",
    "rock",
    "Separate damp stone and wild roots by hand",
  ),
  flint: item(
    "Flint flakes",
    "rock",
    "Split ordinary stone by hand for sparks",
  ),
  cord: item("Waxed lashings", "coil", "Twist fibres and seal with resin"),
  pottery: item(
    "Stoneware crock",
    "bowl",
    "Fire clay at camp or use a kiln for a double batch",
  ),
  hook: item(
    "Barbed hooks",
    "rod",
    "Extend the bite window by a second",
    "hook",
  ),
  pot: item(
    "Iron cooking pot",
    "bowl",
    "Double portions of stews and chowder",
    "cook",
  ),
  stonebox: item(
    "Carved stone jar",
    "rock",
    "Build into a larder or fill with preserved provisions",
  ),
  oil: item(
    "Starflower oil",
    "flask",
    "Combine resin, wild herbs and fish oil in a still",
  ),
  lantern: item(
    "Bronze expedition lantern",
    "fire",
    "Reusable · burn one starflower oil for 10 minutes",
    "light",
  ),
  whetstone: item("Whetstone", "rock", "Polished stone for pack repairs"),
  mending: item(
    "Field repair kit",
    "pick",
    "Restore a worn metal piece from Smithing, away from a forge",
  ),
  brine: item(
    "Preserving brine",
    "flask",
    "A salt and herb wash for long journeys",
  ),
  kindling: item("Split firewood", "log", "Dry fuel for smoking food"),
  torch: meal("Pine torch", "fire", 0, 0, 0, ["torchlight", 180]),
  basket: item(
    "Willow picking basket",
    "coil",
    "One extra fruit or mushroom",
    "carry",
  ),
  pack: item(
    "Spruce pack frame",
    "hide",
    "Light frame reduces hunger on the move by 20%",
    "carry",
  ),
  boots: item(
    "Fishing waders",
    "hide",
    "Sealed bronze greaves keep off spray and swimming chill",
    "feet",
  ),
  mask: item(
    "Quartz diving mask",
    "gem",
    "Clearer water, faster dives and protection from drifting fumes below ground",
    "head",
  ),
  staff: item(
    "Walking staff",
    "log",
    "Quicker travel over open ground",
    "travel",
  ),
  rope: item(
    "Climbing harness",
    "coil",
    "Quicker uphill strides and cheaper jumps",
    "travel",
  ),
  caseBag: item(
    "Waterproof satchel",
    "hide",
    "Keeps supplies dry · swim faster",
    "case",
  ),
  roll: item(
    "Traveller’s bedroll",
    "hide",
    "Rest briefly on land from Inventory",
    "camp",
  ),
  stove: item(
    "Folding stove",
    "fire",
    "Cook on land away from the hearth",
    "cook",
  ),
  cutter: item(
    "Reed-sail cutter",
    "log",
    "Raise sail for a following wind · 64 cargo",
    "vessel",
  ),
  raft: item(
    "Spruce raft",
    "log",
    "Floats on deep water · dive to dismount",
    "vessel",
  ),
  boat: item(
    "Oak fishing boat",
    "log",
    "Fast passage in deep water · dive to dismount",
    "vessel",
  ),
  lens: item(
    "Amethyst loupe",
    "gem",
    "Spot extra quartz while mining shellstone or quartz",
    "lens",
  ),
  apple: meal("Orchard apple", "berry", 16, 3, 24),
  root: meal("Golden root", "leaf", 12, 2, 12),
  honey: meal("Wildflower honey", "bowl", 16, 5, 18),
  fertiliser: item(
    "Fish fertiliser",
    "bowl",
    "Enrich living crops for a larger harvest",
  ),
  preserve: meal("Sealed trail crock", "bowl", 68, 22, 25, ["thrift", 420]),
  feast: meal("Orchard hotpot", "bowl", 62, 32, 28, ["hearty", 360]),
  pie: meal("Forager’s pie", "bread", 43, 18, 14, ["focus", 240]),
  infusion: meal("Honeyed herbal tea", "bowl", 16, 7, 28, ["endurance", 300]),
  lure: meal("Scented fish lure", "fish", 0, 0, 0, ["scent", 300]),
  relic: item(
    "Ancient cast",
    "gem",
    "A clay impression of an old carving · display on a shelf",
  ),

  flyRod: item(
    "Fly rod",
    "rod",
    "Choose a fly in Gear · one regional fish from any bank · no bait",
    "rod",
  ),
  fireBow: item(
    "Fire bow",
    "bow",
    "Reusable drill with a copper ember cup · lights trail incense",
    "striker",
  ),
  fishOil: item(
    "Fish oil",
    "bowl",
    "Rendered from river fish · incense and lamp oil",
  ),
  incense: {
    ...meal("Trail incense", "fire", 0, 0, 0, ["incense", 240]),
    hint: "Light with a fire bow · wards off local hazards and adds warmth for 4 min",
  },
  tin: item("Tin sand", "ore", "Washed from bog iron · alloy with copper"),
  copperBar: item("Copper bar", "bar", "Conductive · coils and bronze"),
  bronze: item(
    "Bronze",
    "bar",
    "Springy, wear-resistant alloy · light tools and fittings",
  ),
  carbonSteel: item(
    "Spring steel",
    "bar",
    "Iron hardened with charcoal in a bellows forge",
  ),
  oakHeart: item(
    "Oak heartwood",
    "log",
    "Tough hardwood · woodland oak and field oak",
  ),
  willow: item(
    "Willow stave",
    "log",
    "Flexible marsh wood · tackle and recurve limbs",
  ),
  pitch: item(
    "Pine resin",
    "bowl",
    "Shore pine or woodland fir · seal arrows and armour",
  ),
  spruce: item(
    "Spruce billet",
    "log",
    "Straight mountain grain · precision bow jig",
  ),
  charcoal: item(
    "Charcoal",
    "rock",
    "Carbon for steel and filtering antidotes",
  ),
  poppy: item("Field poppy", "leaf", "Sunny meadows · a warming infusion"),
  frostleaf: item(
    "Golden saxifrage",
    "leaf",
    "Mountain slopes · frost resistance",
  ),
  iris: item(
    "Water iris",
    "leaf",
    "Wet marshes · wild sap is poisonous for 40s",
  ),
  holly: item(
    "Sea holly",
    "leaf",
    "Upper shore · salt-tolerant leaves for broth and antidote",
  ),
  morel: item("Honey morel", "cap", "Moist woodland · bait and barkskin"),
  dace: item("Silver dace", "fish", "Meadow banks · best by day"),
  trout: item("Speckled trout", "fish", "Woodland pools · best in rain"),
  char: item("Ice char", "fish", "Mountain rivers · best by day"),
  eel: item("Reed eel", "fish", "Marsh banks · best at night"),
  bass: item("Tide bass", "fish", "Coastal banks · best in rain"),
  bait: item(
    "Berry bait",
    "berry",
    "Bait a rod for regional fish · one per cast",
  ),
  spinner: item(
    "Willow spinner",
    "rod",
    "Regional catch without bait · short bite window",
    "rod",
  ),
  recurve: item(
    "Willow recurve",
    "bow",
    "Fast draw · 22 damage · 8 stamina · 17 m",
    "weapon",
  ),
  shellArrow: item(
    "Shell arrows",
    "arrow",
    "Light · −3 stamina and −2 damage. Hit dungeon stone to distract one sentry.",
  ),
  bodkin: item(
    "Steel bodkins",
    "arrow",
    "Heavy · +10 damage, +3 stamina, −4 m range",
  ),
  bronzePick: item(
    "Bronze pick",
    "pick",
    "Gentle on gems and salt · low stamina · less bulk ore",
    "pick",
  ),
  bronzeAxe: item(
    "Bronze draw axe",
    "axe",
    "Extra specialty wood · 5 timber · low stamina",
    "axe",
  ),
  scale: item(
    "Bronze scale coat",
    "hide",
    "Seals out iris sap · 9 bite damage · light insulation",
    "coat",
  ),
  bellows: item(
    "Forge bellows",
    "forge",
    "Fit to a permanent forge for spring steel",
  ),
  jig: item(
    "Bowyer’s jig",
    "bench",
    "Fit to a permanent bench for recurves and bodkins",
  ),
  coilKit: item(
    "Copper condenser",
    "still",
    "Fit to a permanent still for barkskin and focus",
  ),
  bake: meal("Dace and berry bake", "bowl", 46, 15, 12, ["thrift", 240]),
  chowder: meal("Coastal chowder", "bowl", 52, 14, 18, ["warmth", 240]),
  parcel: meal("Herb-wrapped trout", "fish", 45, 22, 25, ["endurance", 210]),
  smoke: meal("Smoked char", "fish", 58, 20, 20, ["warmth", 360]),
  skewers: meal("Reed eel skewers", "fish", 48, 10, 24, ["focus", 150]),
  tea: meal("Poppy tea", "bowl", 8, 5, 14, ["warmth", 120]),
  antidote: meal("Iris antidote", "flask", 0, 15, 0, ["immunity", 300]),
  ward: meal("Frost ward", "flask", 0, 0, 10, ["resistance", 240]),
  barkskin: meal("Barkskin tincture", "flask", 0, 0, 0, ["guard", 180]),
  focus: meal("Quarry draught", "flask", 0, 0, 20, ["focus", 300]),
  log: item("Timber", "log", "Cut trees with a hatchet."),
  stone: item("Stone", "rock", "Mine any deposit."),
  quartz: item("Quartz", "gem", "Meadow deposits · alchemy"),
  copper: item(
    "Copper",
    "ore",
    "Woodland deposits · smelting, tackle and bronze repairs",
  ),
  iron: item("Iron ore", "ore", "Mountain or marsh deposits · smelting"),
  salt: item("Sea salt", "gem", "Shore deposits · cooking"),
  crystal: item("Amethyst", "gem", "Mountain outcrops · alchemy"),
  shell: item("Shell", "shell", "Low beaches · arrowheads"),
  leaf: item("Wild herbs", "leaf", "Wildflowers and irises · alchemy"),
  fiber: item("Fibre", "coil", "Cattails, sedge and woodland bark."),
  berry: meal("Berries", "berry", 14, 3, 8),
  cap: item("Copper cap", "cap", "Woodland mushrooms · cook first"),
  fish: item("River fish", "fish", "Reel in a bite from the bank."),
  meat: item("Game meat", "meat", "Hunt deer or wolves · cook first"),
  hide: item(
    "Hide",
    "hide",
    "Hunt or cure barkcloth on a drying rack · tailoring",
  ),
  ingot: item("Iron bar", "bar", "Smelt iron ore with timber."),
  arrow: item("Arrows", "arrow", "Equip a bow to use these."),
  bread: meal("Trail bread", "bread", 32, 10, 12),
  roast: meal("Roast game", "meat", 53, 22, 18),
  grilled: meal("Grilled fish", "fish", 45, 17, 28),
  stew: meal("Woodland stew", "bowl", 58, 26, 24),
  ration: meal("Salted fish", "fish", 64, 24, 32),
  tonic: meal("Healing draught", "flask", 0, 55, 0),
  cordial: meal("Sun cordial", "flask", 0, 8, 82),
  elixir: meal("Mountain elixir", "flask", 0, 80, 70),
  knife: item("Flint knife", "sword", "Quick strikes · 14 damage", "weapon"),
  spear: item(
    "Ash spear",
    "spear",
    "Thrust · 24 damage · 4.45 m · 12 stamina",
    "weapon",
  ),
  waraxe: item(
    "Bearded axe",
    "axe",
    "Heavy swing · 42 damage · 2.85 m · 21 stamina · staggers",
    "weapon",
  ),
  buckler: item(
    "Oak roundshield",
    "shield",
    "Melee guard · block for 7 stamina · tap just before impact to parry",
    "shield",
  ),
  wand: item(
    "Dawn staff",
    "gem",
    "Arc bolt · 29 damage · 18 m · 19 stamina · no arrows",
    "weapon",
  ),
  greatblade: item(
    "Tide cleaver",
    "sword",
    "Two-handed · a slow overhead strike, breaks a guard on a heavy hit. No shield.",
    "weapon",
  ),
  paired: item(
    "Reed twins",
    "knife",
    "Twin short blades · three quick cuts. Timed parries refund stamina. No shield.",
    "weapon",
  ),
  sword: item("Iron sword", "sword", "Longer reach · 33 damage", "weapon"),
  bow: item("Hunting bow", "bow", "26 damage · 12 stamina · 24 m", "weapon"),
  longbow: item(
    "Oak longbow",
    "bow",
    "Slow draw · 44 damage · 19 stamina · 28 m",
    "weapon",
  ),
  coat: item(
    "Hide mantle",
    "hide",
    "Insulates against cold · softens bites",
    "coat",
  ),
  mail: item(
    "Iron brigandine",
    "hide",
    "Halves bite damage · less warm than hide",
    "coat",
  ),
  axe: item("Flint hatchet", "axe", "Common trees · 4 timber", "axe"),
  steelaxe: item("Iron hatchet", "axe", "Faster cuts · 7 per tree", "axe"),
  pick: item(
    "Stone pick",
    "pick",
    "Soft ore and stone · upgrade for hard veins",
    "pick",
  ),
  steelpick: item("Iron pick", "pick", "Faster mining · extra ore", "pick"),
  rod: item(
    "Willow rod",
    "rod",
    "Fish from dry land · accepts berry bait",
    "rod",
  ),
  reel: item(
    "Copper reel",
    "rod",
    "Long bite window · two fish · accepts bait",
    "rod",
  ),
  fire: kit("Campfire", "fire", "Cook meals and warm up within 4 m."),
  bench: kit("Workbench", "bench", "Make bows, tackle and clothing."),
  forge: kit("Stone forge", "forge", "Smelt metals and repair worn gear."),
  still: kit("Herbal still", "still", "Brew herbs into medicine and cordials."),
} satisfies Record<string, Definition>;
export type Item = keyof typeof items;
export const info = (id: Item): Definition => items[id];
export type Stacks = Partial<Record<Item, number>>;
export type PackingList = {
  name: string;
  worn: Item[];
  supplies?: Stacks;
  ammo?: Ammo;
  element?: Element;
};
export type Survival = TradeState & {
  stable?: import("./companions.ts").Stable;
  fleet?: import("./marine.ts").Fleet;
  recovered?: Item[];
  pattern?: Item;
  catches?: {
    fish: Item;
    rod: Item;
    bait: boolean;
    night: boolean;
    rain: boolean;
    region: Zone;
  }[];
  outfits?: (PackingList | null)[];
  recent?: Item[];
  element?: Element;
  carcasses?: (Position & { until: number; species: Species; angle: number })[];
  snares?: (Position & { until: number })[];
  bedroll?: { x: number; z: number };
  bag: Stacks;
  gear: Partial<Record<Slot, Item>>;
  hp: number;
  food: number;
  energy: number;
  chill: number;
  stations: Partial<Record<Station, Position>>;
  patrolRest?: number;
  harvests: number;
  home?: Home;
};
const clamp = (n: number) => Math.max(0, Math.min(100, n));
export function validPlans(l: Survival) {
  const core = (id: Item) => recipeBook.some((r) => r.out === id);
  const pattern = (id: Item) => designs.some((r) => r.out === id);
  const ok = (id: Item) => core(id) || pattern(id);
  return (
    (l.recovered === undefined ||
      (Array.isArray(l.recovered) &&
        l.recovered.length <= relicPlans.length &&
        new Set(l.recovered).size === l.recovered.length &&
        l.recovered.every((id) => relicPlans.some((r) => r.out === id)))) &&
    (l.outfits === undefined ||
      (Array.isArray(l.outfits) &&
        l.outfits.length <= 3 &&
        l.outfits.every(
          (s) =>
            s === null ||
            (s &&
              typeof s.name === "string" &&
              s.name.length <= 22 &&
              (s.supplies === undefined ||
                (!!s.supplies &&
                  typeof s.supplies === "object" &&
                  !Array.isArray(s.supplies) &&
                  Object.entries(s.supplies as Stacks).every(
                    ([id, n]) =>
                      Object.hasOwn(items, id) &&
                      Number.isInteger(n) &&
                      n > 0 &&
                      n <= 40,
                  ))) &&
              Array.isArray(s.worn) &&
              s.worn.length <= 32 &&
              s.worn.every(
                (id: Item) =>
                  typeof id === "string" &&
                  Object.hasOwn(items, id) &&
                  !!info(id).slot,
              ) &&
              (!s.ammo || ammunition.includes(s.ammo)) &&
              (!s.element || elements.includes(s.element))),
        ))) &&
    (l.recent === undefined ||
      (Array.isArray(l.recent) &&
        l.recent.length <= 10 &&
        l.recent.every(
          (id) => typeof id === "string" && Object.hasOwn(items, id),
        ))) &&
    (l.carcasses === undefined ||
      (Array.isArray(l.carcasses) &&
        l.carcasses.length <= 12 &&
        l.carcasses.every(
          (t) =>
            t &&
            [t.x, t.y, t.z, t.angle, t.until].every(Number.isFinite) &&
            t.until > 0 &&
            t.until <= Number.MAX_SAFE_INTEGER &&
            typeof t.species === "string" &&
            Object.hasOwn(beasts, t.species),
        ))) &&
    (l.snares === undefined ||
      (Array.isArray(l.snares) &&
        l.snares.length <= 2 &&
        l.snares.every(
          (t) =>
            t &&
            [t.x, t.y, t.z, t.until].every(Number.isFinite) &&
            t.until > 0 &&
            t.until <= Number.MAX_SAFE_INTEGER,
        ))) &&
    (l.bedroll === undefined ||
      (!!l.bedroll &&
        l.bag.roll === 1 &&
        [l.bedroll.x, l.bedroll.z].every(
          (v) => Number.isFinite(v) && Math.abs(v) < 1e7,
        ))) &&
    (l.element === undefined || elements.includes(l.element)) &&
    (l.pinned === undefined || core(l.pinned)) &&
    (l.pattern === undefined || (!l.pinned && pattern(l.pattern))) &&
    (l.catches === undefined ||
      (Array.isArray(l.catches) &&
        l.catches.length <= 12 &&
        l.catches.every(
          (t) =>
            t &&
            ["dace", "trout", "char", "eel", "bass", "fish"].includes(t.fish) &&
            typeof t.rod === "string" &&
            Object.hasOwn(items, t.rod) &&
            info(t.rod).slot === "rod" &&
            [t.bait, t.night, t.rain].every((b) => typeof b === "boolean") &&
            [
              "Meadows",
              "Woodland",
              "Coastlands",
              "Mountains",
              "Marshlands",
            ].includes(t.region),
        ))) &&
    (l.favourites === undefined ||
      (Array.isArray(l.favourites) &&
        l.favourites.length <= recipeBook.length + designs.length &&
        l.favourites.every(ok) &&
        new Set(l.favourites).size === l.favourites.length))
  );
}
export const capacity = (l: Survival) => (l.effects?.hearty ? 125 : 100);
export function restore(raw?: Survival): Survival {
  const life: Survival = {
    bag: { knife: 1, axe: 1, pick: 1, rod: 1, bread: 2 },
    gear: { weapon: "knife", axe: "axe", pick: "pick", rod: "rod" },
    hp: 100,
    energy: 100,
    food: 90,
    chill: 0,
    stations: {},
    harvests: 0,
  };
  if (!raw?.bag) return life;
  if (
    raw.patrolRest &&
    Number.isFinite(raw.patrolRest) &&
    raw.patrolRest > 0 &&
    raw.patrolRest <= 480
  )
    life.patrolRest = raw.patrolRest;
  if (raw.home && validHome(raw.home)) life.home = structuredClone(raw.home);
  delete life.bag.bread; // Starter rations are granted only once.
  for (const id of Object.keys(items) as Item[]) {
    const n = raw.bag[id],
      slot = info(id).slot;
    if (n && Number.isSafeInteger(n) && n > 0) life.bag[id] = slot ? 1 : n;
    if (slot && raw.gear?.[slot] === id && life.bag[id]) life.gear[slot] = id;
    const station = info(id).station;
    if (station) {
      const p = raw.stations?.[station];
      if (p && [p.x, p.y, p.z].every(Number.isFinite)) {
        life.stations[station] = { x: p.x, y: p.y, z: p.z };
        delete life.bag[id];
      } else if (life.bag[id]) life.bag[id] = 1;
    }
  }
  if (validTrades(raw)) {
    if (validPlans(raw)) {
      if (raw.recovered) life.recovered = [...raw.recovered];
      if (raw.outfits) life.outfits = structuredClone(raw.outfits);
      if (raw.recent) life.recent = [...raw.recent];
      for (const s of life.outfits ?? [])
        if (s && !s.worn.some(ranged)) delete s.ammo;
      if (raw.carcasses)
        life.carcasses = raw.carcasses
          .filter((t) => t.until > Date.now())
          .map((t) => ({ ...t }));
      if (raw.snares) life.snares = structuredClone(raw.snares);
      if (raw.bedroll) life.bedroll = { x: raw.bedroll.x, z: raw.bedroll.z };
      if (raw.element) life.element = raw.element;
      if (raw.pattern) life.pattern = raw.pattern;
      if (raw.catches) life.catches = structuredClone(raw.catches);
      if (raw.pinned) life.pinned = raw.pinned;
      if (raw.favourites) life.favourites = [...raw.favourites];
    }
    if (raw.baited !== undefined) life.baited = raw.baited;
    if (raw.fly) life.fly = raw.fly;
    if (raw.ammo) life.ammo = raw.ammo;
    if (raw.effects) life.effects = { ...raw.effects };
    if (raw.wear) life.wear = { ...raw.wear };
  }
  for (const k of ["hp", "food", "energy", "chill"] as const)
    if (Number.isFinite(raw[k]))
      life[k] =
        k === "energy"
          ? Math.max(0, Math.min(capacity(life), raw[k]))
          : clamp(raw[k]);
  if (Number.isSafeInteger(raw.harvests) && raw.harvests >= 0)
    life.harvests = raw.harvests;
  if (raw.stable) life.stable = structuredClone(raw.stable);
  if (raw.fleet) life.fleet = structuredClone(raw.fleet);
  remember(life, life.bag);
  for (const piece of life.home?.pieces ?? [])
    if (piece.store) remember(life, piece.store);
  return life;
}
export function give(l: Survival, stacks: Stacks) {
  remember(l, stacks);
  for (const [id, n] of Object.entries(stacks) as [Item, number][]) {
    if (n > 0)
      l.recent = [id, ...(l.recent ?? []).filter((q) => q !== id)].slice(0, 10);
    const count = (l.bag[id] ?? 0) + n;
    if (count > 0) l.bag[id] = count;
    else delete l.bag[id];
  }
}
export const distance = (a: Position, b: Position) =>
  Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y);
export type Craft =
  "Fieldcraft" | "Smithing" | "Cooking" | "Alchemy" | "Fletching" | "Fishing";
export type Recipe = {
  out: Item;
  inputs: Stacks;
  craft: Craft;
  at?: Station;
  improved?: boolean;
  amount: number;
};
function make(
  craft: Craft,
  out: Item,
  inputs: Stacks,
  at?: Station,
  amount = 1,
  improved = false,
): Recipe {
  return { craft, out, inputs, at, amount, improved };
}
export const recipes: Recipe[] = [
  make("Fieldcraft", "fire", { log: 2, stone: 2 }),
  make("Fieldcraft", "bench", { log: 4, fiber: 2 }),
  make("Fieldcraft", "forge", { stone: 5, log: 3 }, "bench"),
  make("Fieldcraft", "still", { stone: 2, log: 2, quartz: 1 }, "bench"),
  make("Fieldcraft", "coat", { hide: 2, fiber: 3 }, "bench"),
  make("Fishing", "reel", { copper: 2, fiber: 2, log: 1 }, "bench"),
  make("Cooking", "grilled", { fish: 1 }, "fire"),
  make("Cooking", "roast", { meat: 1 }, "fire"),
  make("Cooking", "stew", { cap: 1, leaf: 2 }, "fire"),
  make("Cooking", "ration", { fish: 1, salt: 1 }, "fire"),
  make("Fletching", "arrow", { log: 1, stone: 1 }, undefined, 8),
  make("Fletching", "shellArrow", { log: 1, shell: 1 }, undefined, 12),
  make("Fletching", "bow", { log: 3, fiber: 3 }, "bench"),
  make(
    "Fletching",
    "longbow",
    { oakHeart: 2, fiber: 3, hide: 1, ingot: 1 },
    "bench",
  ),
  make("Smithing", "ingot", { iron: 2, log: 1 }, "forge"),
  make("Smithing", "sword", { ingot: 2, log: 1 }, "forge"),
  make("Smithing", "steelaxe", { ingot: 1, log: 2 }, "forge"),
  make("Smithing", "steelpick", { ingot: 2, log: 1 }, "forge"),
  make("Smithing", "mail", { ingot: 3, hide: 2 }, "forge"),
  make("Alchemy", "tonic", { leaf: 3, berry: 1 }, "still"),
  make("Alchemy", "cordial", { leaf: 2, quartz: 1 }, "still"),
  make("Alchemy", "elixir", { leaf: 3, crystal: 1 }, "still"),
  make("Smithing", "copperBar", { copper: 2, log: 1 }, "forge", 2),
  make("Smithing", "bronze", { copperBar: 1, tin: 1 }, "forge", 2),
  make("Smithing", "bronzePick", { bronze: 1, oakHeart: 1 }, "forge"),
  make("Smithing", "bronzeAxe", { bronze: 1, log: 2 }, "forge"),
  make("Smithing", "charcoal", { log: 2 }, "fire", 4),
  make("Smithing", "carbonSteel", { ingot: 1, charcoal: 1 }, "forge", 2, true),
  make("Smithing", "scale", { bronze: 2, hide: 1, pitch: 1 }, "forge"),
  make(
    "Fieldcraft",
    "bellows",
    { hide: 1, oakHeart: 1, copperBar: 1 },
    "bench",
  ),
  make("Fieldcraft", "jig", { spruce: 1, bronze: 1, fiber: 2 }, "bench"),
  make("Fieldcraft", "coilKit", { copperBar: 2, quartz: 1 }, "bench"),
  make("Fishing", "bait", { berry: 1, morel: 1 }, undefined, 6),
  make("Fishing", "spinner", { willow: 1, bronze: 1, shell: 1 }, "bench"),
  make(
    "Fletching",
    "recurve",
    { willow: 2, pitch: 1, carbonSteel: 1, fiber: 2 },
    "bench",
    1,
    true,
  ),
  make("Fletching", "bodkin", { carbonSteel: 1, spruce: 1 }, "bench", 16, true),
  make("Cooking", "bake", { dace: 1, berry: 1 }, "fire"),
  make("Cooking", "chowder", { bass: 1, holly: 1 }, "fire"),
  make("Cooking", "parcel", { trout: 1, leaf: 1 }, "fire"),
  make("Cooking", "smoke", { char: 1, salt: 1 }, "fire"),
  make("Cooking", "skewers", { eel: 1, cap: 1 }, "fire"),
  make("Cooking", "tea", { poppy: 1, berry: 1 }, "fire"),
  make("Alchemy", "antidote", { holly: 1, charcoal: 1 }, "still", 2),
  make("Alchemy", "ward", { frostleaf: 1, poppy: 1, quartz: 1 }, "still", 2),
  make(
    "Alchemy",
    "barkskin",
    { iris: 1, morel: 1, pitch: 1 },
    "still",
    2,
    true,
  ),
  make("Alchemy", "focus", { iris: 1, crystal: 1, berry: 1 }, "still", 2, true),
  make("Fletching", "fireBow", { copperBar: 1, log: 1, fiber: 2 }, "bench"),
  make("Fletching", "flyRod", { copperBar: 1, spruce: 1, fiber: 2 }, "bench"),
  make("Cooking", "fishOil", { fish: 1 }, "fire"),
  make("Alchemy", "incense", { fishOil: 1, leaf: 2, pitch: 1 }, "still", 3),
  make("Fieldcraft", "clay", { stone: 1, leaf: 1 }, undefined, 4),
  make("Fieldcraft", "flint", { stone: 1 }, undefined, 4),
  make("Fletching", "cord", { fiber: 2, pitch: 1 }, undefined, 6),
  make("Fieldcraft", "pottery", { clay: 2 }, "fire", 2),
  make("Smithing", "hook", { ingot: 1 }, "forge"),
  make("Smithing", "pot", { ingot: 1 }, "forge"),
  make("Fieldcraft", "stonebox", { stone: 2, flint: 1 }, "bench", 2),
  make("Alchemy", "oil", { fishOil: 1, leaf: 1, pitch: 1 }, "still", 3),
  make("Smithing", "lantern", { bronze: 1, log: 1, cord: 1, oil: 1 }, "forge"),
  make("Fieldcraft", "torch", { log: 1, pitch: 1, flint: 1 }, undefined, 3),
  make("Fletching", "basket", { willow: 1, cord: 1 }, "bench"),
  make("Fieldcraft", "pack", { spruce: 1, cord: 1 }, "bench"),
  make("Smithing", "boots", { bronze: 1, pitch: 1 }, "forge"),
  make("Fieldcraft", "mask", { quartz: 1, pitch: 1 }, "bench"),
  make("Fletching", "staff", { willow: 1 }, "bench"),
  make("Fletching", "rope", { cord: 1, ingot: 1 }, "bench"),
  make("Fieldcraft", "caseBag", { fiber: 2, pitch: 1 }, "bench"),
  make("Fieldcraft", "roll", { fiber: 2, cord: 1 }, "bench"),
  make("Smithing", "stove", { ingot: 1, flint: 1 }, "forge"),
  make("Fieldcraft", "cutter", { log: 5, oakHeart: 2, willow: 2 }, "bench"),
  make("Fieldcraft", "raft", { spruce: 2, cord: 1 }, "bench"),
  make("Fieldcraft", "boat", { oakHeart: 2, bronze: 1, pitch: 1 }, "bench"),
  make("Fieldcraft", "lens", { crystal: 1, quartz: 1 }, "bench"),
  make("Fieldcraft", "fertiliser", { fish: 1, leaf: 1 }, undefined, 4),
  make("Fieldcraft", "whetstone", { stone: 2, flint: 1 }, "bench", 3),
  make("Smithing", "mending", { whetstone: 1, copperBar: 1 }, "forge", 2),
  make("Alchemy", "brine", { salt: 1, leaf: 1 }, "still", 3),
  make("Fieldcraft", "kindling", { log: 1 }, undefined, 4),
  make("Cooking", "preserve", { fish: 1, brine: 1, stonebox: 1 }, "fire", 2),
  make("Cooking", "feast", { apple: 1, root: 1, pottery: 1 }, "fire", 2),
  make("Cooking", "pie", { cap: 1, root: 1 }, "fire"),
  make("Cooking", "infusion", { honey: 1, leaf: 1 }, "fire", 2),
  make("Fishing", "lure", { berry: 1, oil: 1 }, undefined, 2),
  make("Fieldcraft", "spear", { log: 2, stone: 1, fiber: 1 }),
  make("Fieldcraft", "buckler", { log: 2, fiber: 2 }, "bench"),
  make("Smithing", "waraxe", { ingot: 1, log: 1 }, "forge"),
  make("Alchemy", "wand", { quartz: 2, log: 1, leaf: 2 }, "still"),
];
export const keeperPlans: Recipe[] = [
  {
    craft: "Cooking",
    out: "goldenWafer",
    amount: 3,
    inputs: { sunFlax: 1, berry: 2 },
    at: "fire",
  },
  {
    craft: "Fletching",
    out: "hornGrip",
    amount: 1,
    inputs: { blackYew: 1, cord: 1 },
    at: "bench",
  },
  {
    craft: "Smithing",
    out: "quarrySeal",
    amount: 1,
    inputs: { starOre: 1, ingot: 1 },
    at: "forge",
  },
  {
    craft: "Alchemy",
    out: "marshTonic",
    amount: 3,
    inputs: { mirePearl: 1, leaf: 2 },
    at: "still",
  },
  {
    craft: "Fishing",
    out: "shoreHook",
    amount: 1,
    inputs: { brineGlass: 1, fiber: 2 },
    at: "bench",
  },
  {
    craft: "Fieldcraft",
    out: "threadCharm",
    amount: 1,
    inputs: { votive: 1, leaf: 2 },
    at: "bench",
  },
  {
    craft: "Smithing",
    out: "ashEdge",
    amount: 1,
    inputs: { emberCore: 1, ingot: 1 },
    at: "forge",
  },
  {
    craft: "Alchemy",
    out: "dawnDraught",
    amount: 2,
    inputs: { emberCore: 1, cap: 1 },
    at: "still",
  },
];

export const fieldPlans: Recipe[] = [
  make(
    "Smithing",
    "greatblade",
    { heartwood: 1, rainsteel: 2, hide: 1 },
    "forge",
  ),
  make("Smithing", "paired", { argent: 1, ingot: 1, cord: 1 }, "forge"),
  make("Smithing", "rainsteel", { argent: 1, iron: 1 }, "forge", 2),
  make(
    "Smithing",
    "stormEdge",
    { rainsteel: 1, tideAmber: 1, quartz: 1 },
    "forge",
  ),
  make("Smithing", "splitGuard", { rainsteel: 1, hide: 1 }, "forge"),
  make("Fletching", "counterGrip", { heartwood: 1, cord: 1 }, "bench"),
  make(
    "Fletching",
    "rimeArrow",
    { moonleaf: 1, willow: 1, flint: 1 },
    "bench",
    12,
  ),
  make("Fishing", "silverFly", { argent: 1, fiber: 2 }, "bench"),
  make("Cooking", "glassPie", { glassfin: 1, root: 1 }, "fire", 2),
  make("Alchemy", "nightTonic", { moonleaf: 1, berry: 2 }, "still", 2),
  make("Alchemy", "brumeOil", { moonleaf: 1, fishOil: 1 }, "still", 2),
  make("Alchemy", "afterlight", { tideAmber: 1, leaf: 1 }, "still", 2),
  make("Cooking", "saltBread", { lampSalt: 1, berry: 2 }, "fire", 3),
];
export const relicPlans = [...keeperPlans, ...fieldPlans];
export const recipeBook = [...recipes, ...relicPlans];
export function remember(l: Survival, stock: Stacks) {
  for (const plan of relicPlans) {
    const mat = Object.keys(plan.inputs)[0] as Item;
    if ((stock[mat] || stock[plan.out]) && !l.recovered?.includes(plan.out))
      l.recovered = [...(l.recovered ?? []), plan.out];
  }
}
export function stationPiece(
  l: Survival,
  p: Position,
  kind: Station,
  improved: boolean,
) {
  return local(l.home, p.x, p.z)
    .filter(
      (q) =>
        q.kind === kind &&
        !!q.fitted === improved &&
        distance(q, p) <= 4 &&
        reachable(l.home, p, q, 4),
    )
    .sort((a, b) => distance(a, p) - distance(b, p))[0];
}
export function fit(l: Survival, id: Item, p: Position, land: boolean) {
  const kind = fitting(id);
  if (!kind || !l.bag[id] || !land) return false;
  const q = stationPiece(l, p, kind, false);
  if (!q) return false;
  give(l, { [id]: -1 });
  q.fitted = true;
  return true;
}
// Reuse wear and the fitted forge. Only an owned worn piece can be reforged.
export function reforge(l: Survival, p: Position, id: Item) {
  if (
    !l.bag[id] ||
    !l.wear?.[id] ||
    !l.bag.rainsteel ||
    !stationPiece(l, p, "forge", true)
  )
    return false;
  give(l, { rainsteel: -1 });
  delete l.wear[id];
  if (!Object.keys(l.wear).length) delete l.wear;
  grant(l, "focus", 90);
  return true;
}
export function repairCost(id: Item): Item {
  return id === "scale" || id === "bronzePick" || id === "bronzeAxe"
    ? "copper"
    : "iron";
}
export function repair(l: Survival, id: Item, p: Position, land: boolean) {
  const input = repairCost(id);
  if (
    !land ||
    !l.bag[id] ||
    !l.wear?.[id] ||
    (!(l.bag[input] && near(l, p, "forge")) && !l.bag.mending)
  )
    return false;
  give(l, { [l.bag[input] && near(l, p, "forge") ? input : "mending"]: -1 });
  delete l.wear[id];
  if (!Object.keys(l.wear).length) delete l.wear;
  return true;
}
export function near(l: Survival, p: Position, kind: Station) {
  const spot = l.stations[kind];
  return (
    (!!spot && distance(p, spot) <= 4 && reachable(l.home, p, spot, 4)) ||
    local(l.home, p.x, p.z).some(
      (q) =>
        (q.kind === kind || (kind === "fire" && q.kind === "hearth")) &&
        distance(p, q) <= 4 &&
        reachable(l.home, p, q, 4),
    )
  );
}
export function requirement(
  l: Survival,
  r: Recipe,
  p: Position,
  land: boolean,
) {
  const def = info(r.out);
  if (def.slot && l.bag[r.out]) return "Owned";
  if (def.station && (l.bag[r.out] || l.stations[def.station]))
    return l.stations[def.station] ? "Placed" : "Packed";
  if (
    r.at &&
    (!land ||
      (!(r.craft === "Cooking" && l.gear.cook === "stove") &&
        !near(l, p, r.at)))
  )
    return "Near " + items[r.at].name.toLowerCase();
  if (r.at && r.improved && !stationPiece(l, p, r.at, true))
    return "Fit " + items[fittings[r.at as Improved]].name;
  if (!land) return "Find dry ground";
  for (const [id, n] of Object.entries(r.inputs) as [Item, number][])
    if ((l.bag[id] ?? 0) < n) return "Need " + items[id].name.toLowerCase();
  return "";
}
export const portions = (l: Survival, r: Recipe, p: Position) =>
  ((["brumeOil", "nightTonic"].includes(r.out) &&
  local(l.home, p.x, p.z).some(
    (q) =>
      q.kind === "press" &&
      distance(p, q) <= 4 &&
      reachable(l.home, p, q, 4) &&
      local(l.home, p.x, p.z).some(
        (a) =>
          a.kind === "still" &&
          distance(q, a) <= 4 &&
          distance(p, a) <= 4 &&
          reachable(l.home, p, a, 4),
      ),
  )
    ? 1
    : 0) +
    r.amount +
    (r.out === "rainsteel" && stationPiece(l, p, "forge", true) ? 1 : 0)) *
  (l.gear.cook === "pot" && ["stew", "chowder"].includes(r.out) ? 2 : 1);
export function craft(l: Survival, r: Recipe, p: Position, land: boolean) {
  if (requirement(l, r, p, land)) return false;
  for (const [id, n] of Object.entries(r.inputs)) give(l, { [id]: -n });
  give(l, { [r.out]: portions(l, r, p) });
  const slot = info(r.out).slot;
  if (slot) l.gear[slot] = r.out;
  return true;
}
export function mealBenefit(id: Item): [Effect, number] | undefined {
  if (["roast", "stew", "preserve"].includes(id)) return ["savoury", 180];
  if (["pie", "feast", "bread"].includes(id)) return ["fresh", 150];
  if (
    [
      "bake",
      "chowder",
      "parcel",
      "smoke",
      "skewers",
      "grilled",
      "ration",
    ].includes(id)
  )
    return ["sea", 165];
}
export function use(l: Survival, id: Item) {
  if (!l.bag[id]) return false;
  const { slot, use } = info(id);
  if (id === "lantern") {
    if (!l.bag.oil || (l.effects?.light ?? 0) > 580) return false;
    give(l, { oil: -1 });
    grant(l, "light", 600);
    l.gear.light = id;
    return true;
  }
  if (id === "incense" && l.gear.striker !== "fireBow") return false;
  if (id === "bait") {
    l.baited = !l.baited;
    return true;
  }
  if (ammunition.includes(id as Ammo)) {
    l.ammo = id as Ammo;
    return true;
  }
  if (slot) {
    if (!remaining(l, id)) return false;
    l.gear[slot] = id;
    return true;
  }
  if (!use) return false;
  const [food, hp, energy] = use;
  const boon = info(id).boon,
    mealBuff = mealBenefit(id);
  if (!(
    (mealBuff && (l.effects?.[mealBuff[0]] ?? 0) < mealBuff[1]) ||
    (boon && (l.effects?.[boon[0]] ?? 0) < boon[1]) ||
    (food && l.food < 100) ||
    (hp && l.hp < 100) ||
    (energy && l.energy < capacity(l))
  ))
    return false;
  give(l, { [id]: -1 });
  if (boon && l.effects) {
    if (boon[0] === "emberOil") delete l.effects.rime;
    if (boon[0] === "rime") delete l.effects.emberOil;
  }
  if (boon) grant(l, ...boon);
  if (mealBuff) grant(l, ...mealBuff);
  l.food = clamp(l.food + food);
  l.hp = clamp(l.hp + hp);
  l.energy = Math.min(capacity(l), l.energy + energy);
  return true;
}
export function endure(
  l: Survival,
  dt: number,
  env: {
    zone: Zone;
    exposure?: Exposure;
    rain: number;
    night: boolean;
    swimming: boolean;
    sheltered: boolean;
    fire: boolean;
    busy: boolean;
    sprinting?: boolean;
    moving: boolean;
  },
) {
  if (!l.hp) return;
  const hazard =
    env.fire || env.sheltered ? undefined : exposed(l, env.exposure);
  const cold = env.sheltered
    ? 0
    : (env.zone === "Mountains" ? 1.5 : 0) +
      (env.night ? 0.46 : 0) +
      env.rain * 0.98 +
      (env.swimming && !l.gear.feet ? 0.32 : 0) +
      (hazard === "Wind chill" ? 0.42 : hazard === "Sea spray" ? 0.65 : 0);
  const buffs = l.effects;
  const insulation =
    l.gear.coat === "coat"
      ? 2.45
      : l.gear.coat === "mail"
        ? 1.65
        : l.gear.coat === "scale"
          ? 1.25
          : 0.83;
  const loss =
    cold -
    insulation -
    (l.gear.cloak === "furCape" ? 1.4 : 0) -
    (buffs?.incense ? 0.8 : 0) -
    (buffs?.warmth ? 1 : 0) -
    (buffs?.resistance ? 2.6 : 0);
  if (buffs?.poison)
    l.hp = Math.min(
      l.hp,
      Math.max(1, l.hp - Math.min(dt, buffs.poison) * 0.55),
    );
  l.chill = clamp(l.chill + dt * (env.fire ? -9 : loss > 0 ? loss : -1.6));
  l.food = clamp(
    l.food -
      dt *
        (env.moving ? (l.gear.carry === "pack" ? 0.168 : 0.21) : 0.115) *
        (buffs?.rested ? 0.8 : 1) *
        (buffs?.thrift ? 0.5 : 1),
  );
  // Weather only affects stamina recovery. Keep exposure independent
  // of health, healing and food consumption even at maximum chill.
  const recovery =
    hazard === "Pollen" || hazard === "Midges"
      ? 0.65
      : hazard === "Spores"
        ? 0.75
        : 1;
  if (!env.busy && !env.sprinting)
    l.energy = Math.min(
      capacity(l),
      l.energy +
        dt *
          (l.food < 15 ? 4 : 13) *
          (buffs?.endurance ? 1.6 : 1) *
          (buffs?.rested ? 1.25 : 1) *
          (buffs?.fresh ? 1.14 : 1) *
          recovery *
          (l.chill > 70 ? 0.55 : 1),
    );
  if (l.food <= 0) l.hp = clamp(l.hp - dt);
  else if (!buffs?.poison && !env.busy && l.food > 45)
    l.hp = clamp(
      l.hp + dt * ((env.fire ? 1.7 : 0.34) + (buffs?.savoury ? 0.33 : 0)),
    );
  tickEffects(l, dt);
  l.energy = Math.min(capacity(l), l.energy);
  return hazard;
}
export function revive(l: Survival) {
  l.effects = { respite: 10 };
  if (l.fleet)
    for (const h of Object.values(l.fleet))
      if (h.state === "underway") h.state = "anchored";
  for (const pet of Object.values(l.stable ?? {}))
    if (!["home", "stay"].includes(pet.order))
      Object.assign(pet, {
        x: pet.home.x,
        y: pet.home.y,
        z: pet.home.z,
        order: "home",
      });
  delete l.gear.vessel;
  l.hp = 85;
  l.food = 54;
  l.energy = 100;
  l.chill = 0;
}
