import type { World, Zone } from "./world.ts";
export const seasons = ["Spring", "Summer", "Autumn", "Winter"] as const;
// A season lasts 24 minutes at the normal outdoor clock rate. The solar
// phase and ground tones meet exactly at midnight on either side of the year.
export function calendar(day: number, hour: number) {
  const phase = ((((day % 16) + 16) % 16) + hour / 24) / 4;
  const weight = (i: number) =>
    Math.max(0, Math.min(1, 2.5 - 4 * Math.abs(((phase - i + 5.5) % 4) - 2)));
  const winter = weight(3),
    summer = weight(1),
    autumn = weight(2),
    spring = weight(0);
  const shift = (summer - winter) * 1.3,
    sunrise = 6 - shift,
    sunset = 18 + shift;
  const solar =
    hour < sunrise
      ? (6 * hour) / sunrise
      : hour > sunset
        ? 18 + (6 * (hour - sunset)) / (24 - sunset)
        : 6 + (12 * (hour - sunrise)) / (sunset - sunrise);
  return {
    season: seasons[Math.floor(phase)],
    winter,
    summer,
    autumn,
    spring,
    solar,
  };
}
export const niches = {
  flowers: [
    "Wildflower vale",
    "herb",
    "The deepest cups of the pale blooms were full of bees. The flowers tucked between them smell of thyme.",
  ],
  apples: [
    "Lost orchard",
    "fruit",
    "Even the oldest trees stand in pairs. A line of grafts survives on every trunk.",
  ],
  spring: [
    "Chalk spring",
    "herb",
    "A silver thread bubbles out of chalk among the roots. Bright leaves crowd the wet rim.",
  ],
  grazing: [
    "Grazing plain",
    "fibre",
    "Two paths divide the long grass. Shed hair clings to the stems.",
  ],
  lavender: [
    "Lavender field",
    "herb",
    "Purple flowers, heavy with scent, bend in long ripples.",
  ],
  hollow: [
    "Hollow elder",
    "wood",
    "There is a sheltered pocket inside this old trunk. A woodpecker has stashed acorns there.",
  ],
  ravine: [
    "Moss gully",
    "fungus",
    "Green velvet covers the shaded side of the stones. Look for pale caps along the cleft.",
  ],
  circle: [
    "Fairy ring",
    "fungus",
    "The ring returns each year a little wider. Little teeth mark the edges of the caps.",
  ],
  fallen: [
    "Blowdown",
    "wood",
    "The great storm took the oldest trunks. New mushrooms thrive in the shelter of the fallen limbs.",
  ],
  clearing: [
    "Fern clearing",
    "herb",
    "A well of sunlight caught between the trees. Delicate fronds unroll in its warmth.",
  ],
  tarn: [
    "Alpine tarn",
    "water",
    "Clear water mirrors the crags. A school of silver backs breaks the stillness.",
  ],
  ice: [
    "Blue ice grotto",
    "crystal",
    "Cold blue light gathers under the translucent arch. Thin mineral seams run along its feet.",
  ],
  steam: [
    "Hot spring",
    "ore",
    "Warm mist hangs above a ring of ochre limestone. Iron has stained the lip red.",
  ],
  vein: [
    "Exposed seam",
    "ore",
    "A line of mineral teeth has pushed through the high ground. The green stains betray the copper.",
  ],
  snow: [
    "Snowfield",
    "crystal",
    "Wind has piled snow on the lee side. Quartz fragments stand out against the blue shadows.",
  ],
  glow: [
    "Lantern caps",
    "fungus",
    "Long after sunset their gills shine green, like tiny windows in the peat.",
  ],
  peat: [
    "Peat pool",
    "herb",
    "Amber pools hide roots and a layer of soft black earth.",
  ],
  flood: [
    "Drowned copse",
    "wood",
    "The water has left pale bands across the bark. The highest mark is well above my head.",
  ],
  mist: [
    "Mist island",
    "herb",
    "Through the shifting vapour I can hear wings but see no birds.",
  ],
  reeds: [
    "Reed maze",
    "fibre",
    "The wind whistles through corridors cut in the reeds. Fish shelter in the bends.",
  ],
  tide: [
    "Tidal pools",
    "shell",
    "Shallow bowls of water full of shell fragments. Small bubbles give the living ones away.",
  ],
  cliffs: [
    "White bluff",
    "ore",
    "Chalk breaks into long white faces. Look among the fallen stones for salt.",
  ],
  cove: [
    "Stillwater cove",
    "water",
    "Gulls circle in the lee of the rocks where the water is calmest.",
  ],
  coral: [
    "Coral garden",
    "shell",
    "Under the swell, tiny antlers of red and gold reach towards the light.",
  ],
  stacks: [
    "Sea stacks",
    "water",
    "The headland has worn away. Only pillars remain at the edge of the sea.",
  ],
  smithy: [
    "Cold smithy",
    "ore",
    "A broken hearth and an anvil with two grooves for a forked tool. There are no matching tools left.",
  ],
  terrace: [
    "Old terraces",
    "fruit",
    "Low walls still hold the earth. Fruit trees have sprung up along the old channels.",
  ],
  cistern: [
    "Buried cistern",
    "herb",
    "The stone collar opens onto black water below. An overflow channel is carved in the shape of a fish.",
  ],
  road: [
    "Sunken road",
    "wood",
    "Wheels wore twin tracks between the stones. An arrow on the marker points towards the old settlements.",
  ],
  temple: [
    "Drowned shrine",
    "shell",
    "A tideline crosses the altar above its offering bowl. There is a second, higher one on the pillars.",
  ],
  effigy: [
    "Giant stone",
    "crystal",
    "The carved ribs measure more than the length of my arm. Could the sprawling skeletons once have carried these horns?",
  ],
  dial: [
    "Solstice court",
    "ore",
    "The sun rises through the eastern notch. Smaller notches mark where dawn came in the long days.",
  ],
  garden: [
    "Physic garden",
    "herb",
    "The old herb garden has gone wild. Purple blooms still follow a crumbling spiral of pale stones.",
  ],
} as const;
export type Niche = keyof typeof niches;
const native: Record<Zone, Niche[]> = {
  Meadows: ["flowers", "apples", "spring", "grazing", "lavender"],
  Woodland: ["hollow", "ravine", "circle", "fallen", "clearing"],
  Mountains: ["tarn", "ice", "steam", "vein", "snow"],
  Marshlands: ["glow", "peat", "flood", "mist", "reeds"],
  Coastlands: ["tide", "cliffs", "cove", "coral", "stacks"],
};
export const historical: Niche[] = [
  "smithy",
  "terrace",
  "cistern",
  "road",
  "temple",
  "effigy",
  "dial",
  "garden",
];
export type Pocket = {
  x: number;
  y: number;
  z: number;
  kind: Niche;
  region: Zone;
  angle: number;
};
export function pocket(w: World, i: number, j: number): Pocket | undefined {
  const rand = w.hash(i + 783, j - 88);
  if (rand < 0.2) return;
  const x = 32 * i + 9 + 14 * w.hash(i - 82, j),
    z = 32 * j + 9 + 14 * w.hash(i, j + 913);
  if (
    Math.hypot(x, z) < 11 ||
    w.ruins.clear(x, z, false, 9) ||
    w.history.clear(x, z) ||
    w.land.clear(x, z) ||
    w.formations.clear(x, z) ||
    w.giants.nearby(x, z, 10).length
  )
    return;
  const y = w.floorAt(x, z),
    region = w.zone(x, z, y),
    water = w.surfaceAt(x, z),
    depth = water - y;
  const a = w.hash(i + 756, j - 166);
  let kind =
    rand > 0.855
      ? historical[Math.floor(a * 8)]
      : native[region][Math.floor(a * 5)];
  if (depth > 0.2) {
    if (depth > 4.5 || water > 0) return;
    kind =
      rand > 0.93
        ? "temple"
        : a < 0.45
          ? "coral"
          : a < 0.65
            ? "stacks"
            : a < 0.82
              ? "flood"
              : "cove";
  } else if (depth > -0.08) return;
  else if (kind === "temple") kind = "cistern";
  else if (kind === "coral") kind = "tide";
  const riseX = w.floorAt(x + 2, z) - w.floorAt(x - 2, z),
    riseZ = w.floorAt(x, z + 2) - w.floorAt(x, z - 2);
  const steep = Math.hypot(riseX, riseZ);
  if (
    steep > 2.1 &&
    !["ravine", "vein", "snow", "cliffs", "stacks"].includes(kind)
  )
    kind =
      region === "Coastlands"
        ? "cliffs"
        : region === "Woodland"
          ? "ravine"
          : "vein";
  if (
    steep > 0.62 &&
    ["spring", "tarn", "steam", "peat", "tide", "dial"].includes(kind)
  )
    kind =
      native[region][
        region === "Meadows" ? 4 : region === "Marshlands" ? 0 : 1
      ];
  return { x, z, y, region, kind, angle: Math.atan2(riseX, riseZ) };
}
