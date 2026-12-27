import { keepers, type Find, type Keeper } from "./keepers.ts";
import { notes as tactics } from "./comparison.ts";
import { beasts, type Species } from "./bestiary.ts";
import { niches, historical, type Niche } from "./calendar.ts";
import type { Stacks } from "./provisions.ts";
import { absolute, fort, local, threshold, type Layout } from "./depth.ts";
import type { Patch } from "./resources.ts";
import { along, bend, type Site } from "./geology.ts";
import type { World, Zone } from "./world.ts";
import type { Kind } from "./traces.ts";
import type { Beast } from "./encounters.ts";

// Only stable keys and the player's first sighting are saved. The catalogue
// contains no world positions, map hints or progression conditions.
const past = "Relics",
  nature = "Wild places",
  rock = "Cave art",
  fauna = "Wildlife",
  bones = "Ancient beasts";
const sketches = {
  water:
    "M4 23q18-17 36 0t36 0M6 32q17-13 34 0t34 0M12 41q15-9 28 0t28 0M44 3q-14 14-4 16q10 1 4-16",
  herb: "M41 51V24Q16 3 39 15Q55-8 51 18Q71 28 42 27M41 47Q19 47 13 30Q31 27 41 47M41 40Q51 26 65 32Q53 45 41 40",
  wood: "M13 46H67M31 46L38 19L25 8M50 46L42 18L56 4M36 21Q4 36 13 17T28 9Q32-4 46 7Q63-3 69 14Q76 30 47 24",
  rock: "M6 43L20 27L34 30L42 5L54 25L67 23L72 43ZM34 30L39 43M42 5L48 43M54 25L59 42",
  ruin: "M8 46H72M12 43V17L31 8V13L46 7L68 16V28M22 18V42H30V28Q39 14 49 28V42H58V18M21 19H60M61 35L70 45",
  fish: "M13 25Q35 6 58 22L72 13L69 37L58 29Q39 46 13 25M27 17Q35 25 27 34M21 24h3M35 17L45 8L53 19M33 25Q44 32 54 26",
};
const pocketNotes = Object.fromEntries(
  (Object.keys(niches) as Niche[]).map((id) => {
    const [name, tag, prose] = niches[id];
    const old = historical.includes(id);
    return [
      "site-" + id,
      [
        old ? "Old works" : "Landscapes",
        name,
        prose,
        sketches[
          old
            ? "ruin"
            : tag === "ore" || tag === "crystal"
              ? "rock"
              : tag === "wood" || tag === "fruit"
                ? "wood"
                : tag === "water" || tag === "shell"
                  ? "water"
                  : "herb"
        ],
      ],
    ];
  }),
) as Record<`site-${Niche}`, string[]>;
const samples = {
  fish: [
    "River fish",
    "The plain line brought in a fish for oil. No bait needed.",
  ],
  dace: ["Silver dace", "Can be found in the meadows, especially in daylight."],
  trout: [
    "Speckled trout",
    "Watch the woodland pools in rain. Steam it with herbs for steady breath.",
  ],
  char: ["Ice char", "Mountain rivers run silver with char in daylight."],
  eel: [
    "Reed eel",
    "Eels stir in marsh water after dark. Cook one with copper caps to work more quickly.",
  ],
  bass: [
    "Tide bass",
    "Rain draws them to coastal banks. Sea holly lends flavour to the broth.",
  ],
  quartz: [
    "Quartz",
    "Pale fragments lead to shellstone. Hard enough for optics and stills.",
  ],
  iron: [
    "Iron",
    "Rust-brown stain, dark heart. The ore smelts well with timber.",
  ],
  tin: [
    "Tin",
    "I washed pale grains from a mixed seam. A little tin makes copper hard.",
  ],
  copper: [
    "Copper",
    "Green streaks in broken rock mark deposits. Mix with tin for bronze.",
  ],
  salt: ["Salt", "The white crust on exposed shellstone tastes of the sea."],
};
type Sample = keyof typeof samples;
const samplesList = Object.keys(samples) as Sample[];
const fieldNotes = Object.fromEntries(
  samplesList.map((id) => [
    id,
    [
      ...(["fish", "dace", "trout", "char", "eel", "bass"].includes(id)
        ? ["Fishing", ...samples[id], sketches.fish]
        : ["Minerals", ...samples[id], sketches.rock]),
    ],
  ]),
) as Record<Sample, string[]>;
const sightings = {
  clover:
    "It kept its ears folded to its back until the grass stirred. A smear of honey marked the entrance to its burrow.",
  briar:
    "The ridge on its back stood up like a thorn hedge. It lowered its tusks and ran straight through the spot where I had stood.",
  ember:
    "The grasses turned rust red, then two black ears broke the line. The cat gathered its legs under it before the leap.",
  fallow:
    "The tips of its antlers look like unfurling fronds. Only the dark tongue, stripping oak leaves, gave it away.",
  oak: "Moss has taken root in the grooves of its horns. The old trees round its resting place bear a ring of fresh scars.",
  shade:
    "I heard a second low growl, far to one side. One hunted in the open while the other came through the brush.",
  snow: "Two long tracks in the snow, a gap, then a mark like a brushstroke where its white tail landed.",
  cairn:
    "There are bright chips in the horns. It bowed almost to the ground and then thundered past me in a straight line.",
  flint:
    "A line of pale spines slid between the rocks. When it wheeled about, the tail swept the gravel clean.",
  reed: "The coloured fin slipped through the reeds without breaking a single stalk. I could hardly follow it.",
  bog: "It held its ground at the edge of the peat. The snout lifted just before the tusks snapped together.",
  fen: "It tipped its head up to whistle. A jet struck the mud beyond my heel, exactly in line with the narrow snout.",
  foam: "Under each soft print I found the mark of a tiny forked claw. The whole little animal vanished among the shells.",
  reef: "I counted four pairs of legs beneath the great shell. Both claws opened together before it turned in a full circle.",
  brine:
    "Its sail stood above the shingle, blue as the water. It closed the gap between us in one bound.",
} satisfies Record<Exclude<Species, "stag" | "wolf">, string>;
const tracks = {
  hare: "M35 28Q12 3 26 4L40 24L54 4Q68 3 45 28Q59 47 40 49Q21 47 35 28M35 37h1m8 0h1m-8 5h6",
  hart: "M33 24L15 12L11 4M23 17V5M33 24V10M47 24L65 12L69 4M57 17V5M47 24V10M27 24H53L43 47H37ZM32 29l4 3m12-3-4 3",
  ram: "M24 36C-3 12 21 1 32 17L48 17C59 1 83 12 56 36Q61 19 54 21L45 46H35L26 21Q19 19 24 36ZM33 25l4 4m10-4-4 4",
  crab: "M18 27Q40 12 62 27L56 39H24ZM18 28L7 19L4 6L17 13L21 7L22 18L18 28M62 28L73 19L76 6L63 13L59 7L58 18L62 28M33 20V14m14 6V14M20 33L9 38L6 46m54-13 11 5 3 8M26 39l-9 9m37-9 9 9",
  boar: "M21 23L15 7L34 15H46L65 7L59 23L50 40H30ZM26 34Q7 39 12 20Q18 33 26 29M54 34Q73 39 68 20Q62 33 54 29M34 32h12l3 13h-18ZM35 37v4m10-4v4M28 22l6 3m18-3-6 3",
  lynx: "M14 4L31 16H49L66 4L60 25L68 36L53 34L40 48L27 34L12 36L20 25ZM24 21l9 4m23-4-9 4m-12 9h10l-5 4Z",
  drake:
    "M4 40L19 26L13 9L26 20L32 5L39 16L49 4L52 17L68 22L76 34H48L39 43ZM53 24h5m-16 5-7 6m-5-8-7 6",
};
const beastNotes = Object.fromEntries(
  (Object.keys(sightings) as (keyof typeof sightings)[]).map((id) => {
    const data = beasts[id];
    return [
      "beast-" + id,
      [
        fauna,
        data.name,
        sightings[id] + " · Weakness · " + data.weak + " · " + tactics(id),
        tracks[data.form as keyof typeof tracks],
      ],
    ];
  }),
) as Record<`beast-${keyof typeof sightings}`, string[]>;
const keeperInk = {
  hart: "M38 24L25 15 18 4M27 16L13 15 6 8M22 15V5M42 24L55 15 62 4M53 16L67 15 74 8M58 15V5M24 22L40 25 56 22 45 47H35ZM29 27L36 31M51 27L44 31M37 40H43",
  kiln: "M14 44H66L57 32V18L48 8H32L23 18V32ZM25 18H55M23 28H57M29 38L40 20 51 38ZM34 44Q40 55 46 44M10 17L4 28 13 36M70 17L76 28 67 36",
  veil: "M16 22Q40 -13 64 22L55 27 40 23 25 27ZM28 26Q42 38 18 47M37 25Q55 38 32 50M48 26Q35 41 60 45M54 27L69 39M30 20L40 12 50 20",
  wing: "M39 26Q4 -6 6 11L18 32 38 36ZM41 26Q76 -6 74 11L62 32 42 36ZM20 33L10 48 39 37 70 48 60 33M40 43V16L32 5M40 16L48 5M18 17L26 20 23 26ZM62 17L54 20 57 26Z",
  reef: "M21 33L27 14 37 19 44 3 52 20 57 15 59 33 48 42H32ZM23 27L6 19 3 7 15 16 20 11ZM57 27L74 19 77 7 65 16 60 11ZM24 34L13 44M56 34L67 44M30 30H34M46 30H50",
};
const keeperPages = Object.fromEntries(
  (Object.keys(keepers) as (keyof typeof keepers)[]).map((id) => {
    const k = keepers[id];
    return [
      "echo-" + id,
      ["Keepers", k.name, k.clue + " · Weakness · " + k.weak, keeperInk[id]],
    ];
  }),
) as Record<`echo-${keyof typeof keepers}`, string[]>;
export const catalogue = {
  ...keeperPages,
  "echo-seal": [
    "Lost craft",
    "The singing lintel",
    "Sun, moon and tide. The marks are the same in every chapel but their order changes. I must read each lintel before striking the notes.",
    "M6 14H74V38H6ZM16 22A5 5 0 1 0 18 22ZM44 19Q32 24 45 33Q26 29 44 19M52 26Q56 18 62 26T72 26",
  ],
  "echo-tablet": [
    "Lost craft",
    "A name beneath the tide",
    "Each tile bears the same tiny boat. Beneath each boat someone scratched a different name. In a hollow behind the stone I found the tools of a votive maker.",
    "M16 5H64V45H16ZM23 28L57 28 49 35H31ZM40 10V26M40 11L27 24H40M24 39H55",
  ],
  "echo-cinder": [
    "Keepers",
    "A living cinder",
    "The keeper fell. In the cold ash two embers still burned. One could temper a slow edge for hunting keepers. The other could be distilled into a protective draught.",
    "M40 4Q30 19 32 25L20 18Q13 42 40 47Q67 42 59 13L50 20ZM40 25Q24 41 40 46Q53 41 40 25",
  ],
  "echo-coffer": [
    "Lost craft",
    "The tide chest",
    "The clasps had turned green. Beneath the wrapping was a shard of the district's trade. A recovered design is visible under All recipes while I carry the material.",
    "M11 21Q13 6 23 6H57Q69 6 69 21V43H11ZM11 21H69M20 8V43M60 8V43M34 19H46V31H34ZM40 24V27",
  ],
  "echo-offering": [
    "Lost craft",
    "The vessel at the well",
    "Beneath the silt, a votive worn smooth by fingers. The thread can be bound with herbs at a bench.",
    "M24 4H56L50 14Q72 38 45 47H35Q8 38 30 14ZM30 14H50M26 22L40 33 54 22M26 31L40 42 54 31",
  ],
  "echo-dial": [
    "Lost craft",
    "Dial of the ebb",
    "Three bells sound in the order of the marks. A dial rises from the stone. Worn around the neck, it buys one extra second at a grate.",
    "M40 4A22 22 0 1 0 40 48A22 22 0 1 0 40 4M40 9V44M22 26H58M30 36L35 19 51 15 45 31Z",
  ],
  "echo-grate": [
    "Lost craft",
    "The false threshold",
    "A forked catch under the rim. I pulled it free from the edge of the plate. Someone had worn a path around it.",
    "M8 37L18 14H62L72 37ZM19 32L27 19M29 32L34 19M40 32V19M51 32L46 19M61 32L53 19",
  ],
  "echo-cache": [
    "Lost craft",
    "The last watch",
    "A dry roll of cloth and a sheaf of arrows sealed inside the urn. The watch was expected to return.",
    "M26 9H54V15Q65 28 49 46H31Q15 28 26 15ZM26 15H54M30 9L24 2M42 9L47 2M29 26H51",
  ],
  ...beastNotes,
  ...pocketNotes,
  ...fieldNotes,
  skyhorn: [
    bones,
    "The sky crown",
    "I walked under nine pairs of ribs. High above them I could make out the forked crown carved on the mountain stones. I had always thought it was a tree.",
    "M5 43Q9 9 23 24L12 5l19 11 9-14 9 14L68 5 57 24Q71 9 75 43M22 24l7 13 6 10h10l6-10 7-13M29 22l6 5-5 2zm22 0-6 5 5 2zM38 40l2-4 2 4M16 28q-6 3-6 16m54-16q6 3 6 16",
  ],
  longtusk: [
    bones,
    "The ivory road",
    "The white ridge beyond the grass curved up into the sky. A tusk. Its broken twin was wide enough to stand on. I lost count of my steps before I reached the tail.",
    "M24 24Q14 2 40 4T56 24L45 37H35ZM27 17l7 4m19-4-7 4M29 28Q5 56 6 19q8 17 20 5m25 4q24 28 23-9-8 17-20 5M37 33v10h6V33",
  ],
  elderhart: [
    bones,
    "The branch bearer",
    "I mistook it for a dead sapling. The two trunks meet in a skull. Its brow has the same fork as the bronze sentinel in the high country.",
    "M32 26 19 18 10 5m10 14-1-12m9 15V10m3 8-7-11m24 19 13-8 9-13M60 18V7M52 22V10m-3 8 7-11M30 26q10-6 20 0l-3 12-4 9h-6l-4-9ZM34 30l4 4m8-4-4 4m-2 6v4",
  ],
  longhorn: [
    bones,
    "The broken yoke",
    "One horn has snapped clean across. The other curves high enough to cradle a boat. I found no trace of a herd.",
    "M29 22Q12 25 6 9q0 20 24 20M51 22q13 2 17-8l5 3q-5 12-23 12M29 22q11-5 22 0l-5 19-6 6-7-6ZM33 28l4 3m10-3-4 3m-5 9h4",
  ],
  torhorn: [
    bones,
    "Stonecoil",
    "A curl of horn caught the snow. Inside its last turn the bone is worn smooth, as if something once hung there.",
    "M31 19C3-5 1 43 21 38c10-3 6-19-2-14M49 19c28-24 30 24 10 19-10-3-6-19 2-14M30 19q10-6 20 0l-3 14-5 11h-5l-5-11Zm4 5 4 3m8-3-4 3m-2 7v4",
  ],
  bogfang: [
    bones,
    "The mire hunter",
    "The teeth reach below the jaw. Peat has stained them almost to the tips, and one still carries a thin ring of pale enamel.",
    "M28 34Q14 10 40 9t12 25M27 29l6 18 3-16m17-2-6 18-3-16m-9 5h10M28 20l8 3m16-3-8 3m-6 6 2-3 2 3",
  ],
  strandjaw: [
    bones,
    "Above the tideline",
    "The jaw is full of needles. Sand has filled the eye sockets, but the ribs still point out to sea.",
    "M11 26Q19 7 39 15l29 13-1 5H18Zm6 4 2 11 46-3M35 32l3 5 4-5 3 5 4-5 3 5 4-5 3 5 4-5M20 22a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
  ],
  abyssal: [
    bones,
    "The deep spine",
    "The same swept horns as the shore skull. I followed the spine until the vertebrae disappeared under the sand.",
    "M9 33Q17 7 34 29M16 38q6-29 24-9M25 42q5-28 23-10M34 42q5-24 22-9M15 22l41 2 16 11-2 6-18-1-9-17 1-13 9 10m5 10 4 2",
  ],
  village: [
    past,
    "A street of empty hearths",
    "One cup stands on the shelf. I found pieces of the others in the grass beneath it.",
    "M9 29l15-14 16 14m-27-3v20h22V25M19 46V34h8v12m12-21 13-13 18 15m-26-5v21h20V23m-9 7v7",
  ],
  fort: [
    past,
    "The last watch",
    "The middle of the arch lies in the road. Beyond it the only stair leads away from the sky.",
    "M13 46V14h7v7h7v-7h6v32m14 0V14h7v7h7v-7h6v32M9 46h62M33 31q7-15 14 0M23 27v7m34-7v7",
  ],
  meridian: [
    past,
    "The Meridian",
    "An arc of green copper divides the heavens. The builders marked a place for a sun below the horizon.",
    "M10 36h60M19 35a21 21 0 0 1 42 0M40 6v41l-6-6 6-7 6 7-6 6M16 11l9 9m30 0 9-9",
  ],
  depths: [
    past,
    "Below the threshold",
    "I followed twin brass lines down the stair. A second pair disappears into a side gallery.",
    "M16 47V27a24 22 0 0 1 48 0v20M23 47V27a17 15 0 0 1 34 0v20M30 46h20m-18-6h16m-14-6h12m-10-6h8",
  ],
  hidden: [
    past,
    "The Tide Ledger",
    "Behind the hanging I found three waterlines, each higher than the last. The third cuts through the rays of the sun.",
    "M20 24a20 18 0 0 1 40 0M40 17v18m-6-18-9 10m21-10 9 10M10 31q8-6 15 0t15 0t15 0t15 0M10 39q8-6 15 0t15 0t15 0t15 0M10 47q8-6 15 0t15 0t15 0t15 0",
  ],
  steps: [
    past,
    "Steps to nowhere",
    "Grass has filled the last riser. I found the beginning of a road, or perhaps its end.",
    "M12 47h13V37h14V27h14V17h14M21 51h9V41h14V31h14V21h9M15 37V19l4-5 4 5v8",
  ],
  statue: [
    past,
    "The Keeper",
    "The bowl is empty. The worn rim is almost smooth enough to show my face.",
    "M24 50l5-23q10-33 22 0l6 23ZM32 25l8-10 8 10-8 9ZM30 36q10 20 20 0Z",
  ],
  carving: [
    past,
    "The stone stag",
    "Someone cut the branching horns deeper than the body. The grooves still hold rain.",
    "M10 31l9-5 23 3 10-15 13 3-9 5-7 14-8 1 4 13M21 32l-7 16m15-14-2 12M53 15l-9-5-3-7m8 10V4m7 11 5-10m-3 6 10-1",
  ],
  gauge: [
    past,
    "The last measure",
    "A line crosses the sun. The two people below it carry jars. Was this where the spring used to be?",
    "M25 51V17l9-9h17l5 8v35M26 23h10m-10 7h6m-6 7h10m-10 7h6M16 28h49M46 14a5 5 0 1 0 .1 0",
  ],
  quern: [
    past,
    "The abandoned mill",
    "A broken grain jar beside the millstone. The field wall still follows the slope.",
    "M14 30a26 11 0 1 0 52 0a26 11 0 1 0-52 0v9q26 21 52 0v-9M35 30a5 2 0 1 0 10 0a5 2 0 1 0-10 0M56 24V10h-4v12",
  ],
  channel: [
    past,
    "The dry cut",
    "The channel falls from one block to the next. I ran a finger along the hollow where the water went.",
    "M10 47l24-34h35L46 47ZM19 47l24-34m-6 34 24-34M19 35h34M27 24h34",
  ],
  gate: [
    past,
    "The drowned gate",
    "The road continues beneath the sea. The two halves of the sign still face one another.",
    "M16 50V26Q39-9 64 26V50h-9V28Q40 9 25 28V50ZM12 35h17m21 0h19M33 51l4-13m9 13-4-13",
  ],
  court: [
    past,
    "Court of jars",
    "I swam over a courtyard. Whoever left these jars had time to set them down in a row.",
    "M11 45h58M9 49h62M20 24h13l-2 5q9 7 0 16h-9q-9-9 0-16ZM41 13h16l-2 7q13 12 0 25H43q-13-13 0-25Z",
  ],
  shrine: [
    past,
    "A wayside Keeper",
    "There is a little sun between the hands. Red strips of cloth hang on either side of the arch.",
    "M16 50V29a24 24 0 0 1 48 0v21ZM23 50V29a17 17 0 0 1 34 0v21M39 21l-9 24h19ZM40 30a4 4 0 1 0 .1 0",
  ],
  bell: [
    past,
    "The quiet bell",
    "A clapper still hangs inside. I waited through a gust and heard only the wind.",
    "M13 51V12h54v39M9 8h62M35 22h10l9 20H26ZM31 34h18M40 43v6m0-37v10",
  ],
  font: [
    past,
    "The font",
    "A few flecks of gold float on the surface. The circle above the water is open at the foot.",
    "M26 31a18 18 0 1 1 28 0M16 32h48Q40 56 16 32ZM35 43l-6 9h22l-6-9M13 15l4 2m46 0 4-2M40 1v5",
  ],
  orrery: [
    past,
    "The sky in bronze",
    "The bands cross at different angles. A little moon hangs off its course. I wonder which way north lay when this was made.",
    "M40 5a20 20 0 1 0 .1 0M40 3v43m0-26a5 5 0 1 0 .1 0M21 35C15 26 56 5 59 15S26 45 21 35ZM27 51h26l-6-6H33Z",
  ],
  hind: [
    past,
    "The high sentinel",
    "Copper branches grow from a carved brow. Two drops of green stone hang where a living stag would flick its ears.",
    "M30 26L18 17 13 5M24 21l-1-12m7 15V12m20 14 12-9 5-12M56 21l1-12m-7 15V12M30 26h20l-7 21h-6ZM22 33v8m36-8v8M34 33l-14-7 4 6m22 1 14-7-4 6",
  ],
  crown: [
    past,
    "A crown below the tide",
    "The face is larger than my whole body. The eyes are closed. Above them is the same split sun the Keepers carry.",
    "M21 20l-3-13 11 8 11-12 11 12 11-8-3 13ZM23 23l4 21 13 7 13-7 4-21ZM28 29l8 3m16-3-8 3m-4-4-2 10h5m-8 5h10",
  ],
  fossil: [
    nature,
    "A sea made stone",
    "The spiral grows by chambers. Beneath the ribs I could feel where the shell began, small as a fingernail.",
    "M46 28c-4-8-16 0-9 7 10 9 23-5 14-15-13-14-33 3-23 19 14 22 49 1 32-22C43-6 2 17 18 46M21 22l6 4m5-16 3 7m12-8-2 6m15 1-6 5m13 9-9 1M45 51l-1-10",
  ],
  lanterns: [
    nature,
    "The lantern tree",
    "Amber light gathers beneath the caps. Each thread ends in a drop that brightens and fades.",
    "M15 21Q34-5 53 21ZM34 21l4 28h-9ZM39 35Q54 15 68 35ZM54 35l-4 14M20 21v10m6-10v7m21-7v6m14 8v8",
  ],
  lotus: [
    nature,
    "Moonpetals",
    "Three blooms share one clump of leaves. Even after sunset I could see their pink tips across the reeds.",
    "M40 41Q14 29 40 6Q66 29 40 41ZM40 41Q10 41 13 15l15 10m12 16q30 0 27-26L52 25M8 32q32 35 64 0M19 50h42",
  ],
  "Mountain cave": [
    rock,
    "The climb",
    "Four figures climb a ridge. The water is behind them. Ahead, somebody has drawn the broken sun.",
    "M9 44L68 19M19 38V21m-5 7 10-4m10 7V14m-5 8 10-4m10 7V9m-5 8 10-4M61 11a5 5 0 1 0 1 0M13 50l9-3 10 3 10-3 10 3 10-3",
  ],
  "Crystal cavern": [
    rock,
    "Twin constellations",
    "Two lines of stars mirror each other on either side of the sun. I sketched them before the crystals changed colour again.",
    "M9 41l12-12-9-13 14-8 5 13m40 20L59 29l9-13-14-8-5 13M40 18a10 10 0 1 0 .1 0M40 26v17m-4-15-5 11m13-11 5 11",
  ],
  "Waterfall cave": [
    rock,
    "The water line",
    "A single blue stroke passes through seven houses. Whoever painted it took care to leave the roofs above the line.",
    "M13 39V21l9-8 9 8v18H13m18 0V17l9-8 9 8v22H31m18 0V21l9-8 9 8v18ZM6 29h68M13 47l9-3 9 3 9-3 9 3 9-3 9 3",
  ],
  "Sea cave": [
    rock,
    "The shoal",
    "Below the surface, six fish turn towards the sun. There is no ground beneath the sign here, only waves.",
    "M8 17l7 5 14-5-14-5-7 10ZM72 17l-7 5-14-5 14-5 7 10ZM40 11a11 11 0 1 0 .1 0M12 39l9-3 10 3 9-3 9 3 10-3 9 3M12 47l9-3 10 3 9-3 9 3 10-3 9 3",
  ],
  grove: [
    nature,
    "Glimmerwood",
    "A flowering elder stands in a ring of water. Its lowest branches almost touch their reflections.",
    "M17 33q-15-13 6-16Q27-2 44 12q20-9 24 15l-6 6ZM39 32l-5 14m11-14 3 14M18 45h45M27 50h26",
  ],
  falls: [
    nature,
    "The great falls",
    "The roar reached me before the spray. From the right bank I can just make out a dark space behind the curtain.",
    "M9 24l16-14h28l15 14M16 41Q32 37 29 10m7 0-4 29m12-29 1 29m5-29q0 26 13 31M13 44h54m-46 5h38",
  ],
  vent: [
    nature,
    "The hot springs",
    "Pale rims hold the water in tiers. The ground hisses, then a white plume breaks the stillness.",
    "M9 39q31 17 62 0M16 35h47M30 33q12-15 1-25m13 24q-6-18 7-26M21 29l-6-10m42 9 8-11",
  ],
  pit: [
    nature,
    "The fallen rim",
    "Water lies in the hollow where the roof of the hill gave way. The rock runs in bands around the opening.",
    "M8 18l14 3 10 22h16l10-22 14-3M15 13q25-8 50 0M30 36h20M12 28l11 3m45-3-11 3",
  ],
  rift: [
    nature,
    "The split ridge",
    "Across the narrowest part of the cleft, the far wall almost fits the near one.",
    "M9 11h30L27 25l6 12-8 12H9m62-38H51L39 26l7 10-9 13h34M12 18h14m25 14h16",
  ],
  pools: [
    nature,
    "The rock pools",
    "The tide has left small mirrors between the rocks. Each holds a different piece of sky.",
    "M9 32l10-14 13 10 9-18 10 13 10-4 11 13ZM8 38h27m8 0h28m-51 8h36",
  ],
  arch: [
    nature,
    "The stone span",
    "Light falls through the arch in a moving strip. I walked beneath it without leaving the open air.",
    "M7 45L17 19 32 8l22 4 14 17 4 16H55Q41 4 25 45ZM7 49h66",
  ],
  aurora: [
    "Sky",
    "The night ribbons",
    "The stars stayed still as the light folded and opened above them. I could see the colours best away from the trees.",
    "M8 32Q28 1 43 23T73 12M7 39Q27 8 42 30T74 20M10 45l13-10 11 8 10-6 14 9 10-4M32 6v8m-4-4h8",
  ],
  poppy: [
    "Field finds",
    "Field poppy",
    "Red petals over a dark heart. The stems bend with the grass, then spring up before it.",
    "M40 51L38 30Q15 34 19 13l10 3Q33 4 43 13q9-8 15 1 3 21-20 16M38 47L24 36l14 5m2-11-8-11m8 11 9-12",
  ],
  bramble: [
    "Field finds",
    "Blackberry",
    "Small beads packed tight around the stem. The darkest berries leave a stain on my fingertips.",
    "M40 16Q17 22 17 8q18 0 23 8 10-12 24-7-8 12-24 7M33 18a6 6 0 1 0 .1 0m14 0a6 6 0 1 0 .1 0M33 31a6 6 0 1 0 .1 0m14 0a6 6 0 1 0 .1 0M40 40a6 6 0 1 0 .1 0",
  ],
  windfall: [
    "Field finds",
    "Windfall",
    "A winter gale split the trunks. There is still sound oak beneath the bark and straight spruce among the splinters.",
    "M8 36L29 24l16 6 22-13M36 26l-3-15 9 10 8-15m-4 23 10 7 15-3M8 36l8 7 30-7M20 31l6 7",
  ],
  tangle: [
    "Field finds",
    "Resin tangle",
    "The willow bends without breaking. I found beads of pine pitch in the knot where the branches crossed.",
    "M10 41q15-24 32-19T69 7M14 31q25 12 54-3M30 27l-6-15m17 11 8-14M55 17q-7 11 0 11t0-11M47 36l19 8",
  ],
  seam: [
    "Field finds",
    "Mixed seam",
    "The green stain gave away the copper. An iron band ran beneath it, and tin sand glittered in the cracks.",
    "M5 38l9-21 25-8 15 13 13-1 8 20ZM14 17l16 10 9-18m-9 18 2 13m0-5 24-11 12 14M9 29l14 7 21-16",
  ],
  shellstone: [
    "Field finds",
    "Shellstone",
    "I prised a shell from a crust of salt and quartz. A metal pick might open the violet heart.",
    "M9 41l7-21 19 3 12-15 12 14 9 6 5 13ZM36 39Q8 23 34 24t2 15M25 25l11 14 9-13m-10 0 1 13M47 8l-1 12 13 2-4 17",
  ],
  morel: [
    "Field finds",
    "Honey morel",
    "The ridges gleam gold in the dampest woodland. A little of the cap mashed with berries draws fish to my hook.",
    "M25 35Q14 31 33 8Q53 31 40 35ZM28 35l-3 13h16l-4-13M25 23l10 9 6-7m-13-8 12 9m-17 4 14-13m-7 16 11-11M47 36q11-33 19 0zm6 0-2 12h11l-2-12",
  ],
  bolete: [
    "Field finds",
    "Copper cap",
    "A russet dome just above the forest floor. The underside is almost the colour of bread.",
    "M9 29Q23 3 44 14q10 3 14 15ZM28 29l-4 18h16l-5-18M43 40q12-19 25 0ZM54 40v9m-38 0h48",
  ],
  bilberry: [
    "Field finds",
    "Bilberry",
    "The fruit grows low on small branches. I nearly mistook the blue bloom on the skin for drops of rain.",
    "M24 50Q47 27 44 8M38 34Q18 35 17 19q17-1 21 15M44 21Q54 3 65 11q-5 14-21 10M48 22a7 7 0 1 0 .1 0M58 31a6 6 0 1 0 .1 0",
  ],
  amethyst: [
    "Field finds",
    "Amethyst",
    "I found little violet points between the grey stones. The largest crystal has six long faces.",
    "M19 48l-8-23 4-9 10 5 5 12V16L40 4l10 12v15l10-10 9 4-8 23ZM30 16l10 4 10-4M40 20v28M23 47l-7-21m34 22 10-18",
  ],
  saxifrage: [
    "Field finds",
    "Golden saxifrage",
    "A cushion of small yellow flowers where the mountain soil thins to gravel.",
    "M39 49L28 21m11 28 11-27M28 21q-25 0-8-10 6-16 12-1 17 5-4 11M50 24q-20-2-6-10 6-16 12-2 17 10-6 12M38 48L19 34q15 0 19 14l20-15-9 15",
  ],
  iris: [
    "Field finds",
    "Water iris",
    "The violet petals turn down at the tips. I drew one before the reeds closed around it again.",
    "M39 50V26Q16 37 15 17l15 4Q29 9 39 5q12 5 10 16l16-4Q62 37 39 26M38 50L19 29l8 21m16 0 18-21-9 21",
  ],
  cotton: [
    "Field finds",
    "Cotton sedge",
    "Soft white heads above the wet grass. A few strands came away in my hand.",
    "M40 50Q33 38 24 24m17 26V17m0 33 16-21M24 24q-16-2-4-15 12 4 4 15M41 18Q27 11 43 4q10 10-2 14M57 29q-9-13 6-16 7 14-6 16",
  ],
  shell: [
    "Field finds",
    "Scallop shell",
    "Each rib fans out from the hinge. Even the broken shells have the same neat pleats.",
    "M33 46L10 22Q14 9 26 12q13-12 26 0 14-3 19 10L47 46ZM23 17l12 24m-3-31 6 31M47 10l-5 31M58 17 45 41",
  ],
  holly: [
    "Field finds",
    "Sea holly",
    "Blue flowers above sharp pale leaves, far enough up the bank to escape most of the spray.",
    "M40 51V26m-2 16L13 28l10-2-2-6 12 4 5 18m4 0 25-14-10-2 2-6-12 4-5 18M40 26l-8-8 3-10 5 2 6-2 2 10Z",
  ],
  stag: [
    fauna,
    "Field stag",
    "The ears turned first. By the time the head followed, the stag was already moving away. " +
      tactics("stag"),
    "M30 26L18 17 13 5M24 21l-1-12m7 15V12m20 14 12-9 5-12M56 21l1-12m-7 15V12M30 26h20l-7 21h-6ZM33 31l-13-5 4 6m22 1 14-7-4 6",
  ],
  wolf: [
    fauna,
    "Grey wolf",
    "It paused and lowered its head before it sprang. A heartbeat to get clear of its jaws. " +
      tactics("wolf"),
    "M16 9l15 9 18 0 15-9-4 19 5 9-11-3-14 16-14-16-11 3 5-9ZM26 26l7 4m21-4-7 4m-12 9h10l-5 5Z",
  ],
} satisfies Record<Kind, string[]> & Record<string, string[]>;
export type Subject = keyof typeof catalogue;
export type Entry = {
  id: Subject;
  x: number;
  z: number;
  region: Zone;
  day: number;
  second?: { x: number; z: number; day: number; region: Zone };
  memo?: string;
  cast?: true;
};
const zones = ["Meadows", "Woodland", "Mountains", "Coastlands", "Marshlands"];
export function recordEcho(
  entries: Entry[],
  subject: Find | Keeper,
  at: { x: number; z: number },
  region: Zone,
  day: number,
) {
  const id: Subject = `echo-${subject}`;
  if (entries.some((n) => n.id === id)) return false;
  entries.push({ id, x: Math.round(at.x), z: Math.round(at.z), region, day });
  return true;
}
export function validNotes(v: unknown): v is Entry[] {
  if (!Array.isArray(v) || v.length > Object.keys(catalogue).length)
    return false;
  const seen = new Set<string>();
  for (const n of v) {
    if (
      !n ||
      typeof n.id !== "string" ||
      !Object.hasOwn(catalogue, n.id) ||
      seen.has(n.id) ||
      (n.second !== undefined &&
        (!n.second ||
          !zones.includes(n.second.region) ||
          !Number.isSafeInteger(n.second.day) ||
          n.second.day < 0 ||
          ![n.second.x, n.second.z].every(
            (t) => Number.isFinite(t) && Math.abs(t) <= 1e7,
          ))) ||
      (n.memo !== undefined &&
        (typeof n.memo !== "string" || n.memo.length > 320)) ||
      (n.cast !== undefined &&
        (n.cast !== true ||
          !n.id.startsWith("site-") ||
          !historical.includes(n.id.slice(5)))) ||
      !zones.includes(n.region) ||
      !Number.isSafeInteger(n.day) ||
      n.day < 0 ||
      ![n.x, n.z].every((t) => Number.isFinite(t) && Math.abs(t) <= 1e7)
    )
      return false;
    seen.add(n.id);
  }
  return true;
}

export function specimens(
  entries: Entry[],
  loot: Stacks,
  p: { x: number; z: number },
  region: Zone,
  day: number,
) {
  for (const id of samplesList)
    if (loot[id] && !entries.some((q) => q.id === id))
      entries.push({ id, x: Math.round(p.x), z: Math.round(p.z), day, region });
}
export function observations(w: World, entries: Entry[]) {
  const seen = new Set(entries.map((n) => n.id));
  const places: [Subject, { x: number; z: number }, number][] = [
    ["grove", { x: w.grove.x, z: w.grove.z + 6 }, 13],
    ["falls", w.rivers.greatFalls.pool, 11],
    ["vent", w.land.vent, 13],
    ["rift", w.land.rift, 10],
    ["pit", w.land.pit, 14],
    ["pools", w.land.coast, 10],
  ];
  return function visit(
    p: { x: number; y: number; z: number },
    region: Zone,
    day: number,
    submerged: boolean,
    cave: Site | undefined,
    animals: Iterable<Beast>,
    patches: readonly Patch[] = [],
    aurora = 0,
    vault?: Layout,
    site?: Niche,
  ) {
    const first = entries.length;
    const record = (id: Subject) => {
      // "Show on map" should lead back to the doorway, never an
      // unrelated point above a chamber or an unexplored patch of land.
      const spot = vault ? absolute(vault.site, 0, threshold + 1) : p;
      if (seen.has(id)) {
        const prior = entries.find((n) => n.id === id);
        if (
          prior &&
          !prior.second &&
          id !== "aurora" &&
          Math.hypot(prior.x - spot.x, prior.z - spot.z) > 96
        ) {
          prior.second = {
            x: Math.round(spot.x),
            z: Math.round(spot.z),
            region,
            day,
          };
        }
        return;
      }
      entries.push({
        id,
        x: Math.round(spot.x),
        z: Math.round(spot.z),
        day,
        region,
      });
      seen.add(id);
    };
    if (
      vault &&
      vault.cell(local(vault.site, p).x, local(vault.site, p).z - threshold)
        ?.room === "annex" &&
      Math.abs(local(vault.site, p).x + vault.far * 4 * vault.hand) < 3
    )
      record("site-cistern");
    if (
      cave?.kind === "Mountain cave" &&
      (cave.base >= 20 || cave.phase < 2.8) &&
      along(cave, p.z) > 6
    )
      record("site-ice");
    if (site && !vault && !cave) record(`site-${site}`);
    if (vault) {
      const q = local(vault.site, p);
      record("depths");
      if (vault.cell(q.x, q.z - threshold)?.room === "secret") record("hidden");
    } else if (cave) {
      const t = along(cave, p.z);
      if (
        cave.kind !== "Stone arch" &&
        cave.length - t < 8 &&
        Math.abs(p.x - cave.x - bend(cave, t)) < 4 &&
        (cave.kind !== "Sea cave" || submerged)
      )
        record(cave.kind);
    } else {
      if (!submerged) {
        const giant = w.giants.sight(p);
        if (giant) record(giant.kind);
      }
      for (const s of w.bones.nearby(p.x, p.z, 4.6)) {
        if (
          s.deep === submerged &&
          Math.abs(p.y - s.y) < (submerged ? 3.9 : 1.88)
        )
          record(s.kind);
      }
      for (const s of w.history.nearby(p.x, p.z, 5.25)) {
        if (
          !!s.piers === submerged &&
          Math.abs(p.y - s.y) < (submerged ? 3.9 : 2.1)
        )
          record(s.kind);
      }
      if (!submerged) {
        const district = w.ruins.at(p.x, p.z);
        if (district && w.ruins.clear(p.x, p.z, true))
          record(
            district.style === "Meridian"
              ? "meridian"
              : fort(district)
                ? "fort"
                : "village",
          );
        if (aurora > 0.64) record("aurora");
        for (const patch of patches) {
          const [x, y, z] = patch.point;
          if ((x - p.x) ** 2 + (z - p.z) ** 2 + (y - p.y) ** 2 < 1.8 ** 2)
            record(patch.kind);
        }
        for (const [id, q, r] of places)
          if (Math.hypot(p.x - q.x, p.z - q.z) < r) record(id);
        if (
          !seen.has("arch") &&
          w.formations
            .nearby(p.x, p.z, 4)
            .some(
              (s) =>
                s.kind === "Stone arch" &&
                Math.abs(s.x - p.x) < 3 &&
                Math.abs(s.z - p.z) < 4,
            )
        )
          record("arch");
        for (const c of animals)
          if (!c.keeper && Math.hypot(p.x - c.x, p.z - c.z, p.y - c.y) < 8)
            record(
              !c.species || c.species === "wolf" || c.species === "stag"
                ? c.wolf
                  ? "wolf"
                  : "stag"
                : `beast-${c.species}`,
            );
      }
    }
    return entries.length !== first;
  };
}
