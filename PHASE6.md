# Phase 6 · Keepers of the drowned halls

[Play Wilderland](https://wilderland-three.vercel.app/) · [All recipes](CATALOGUE.md) · [Original World Depth routes](DEPTH.md)

Walk beneath the split sun in a settlement, fort or Meridian. The first eight metres inside are safe. The brass lines descend to the keeper. Side passages lead to offerings and the remains of a chapel. You can leave by the same arch at any time. No key, quest, boss kill or character statistic controls entry.

See [The second stair](SECOND_STAIR.md) for the 6.2–6.4 changes to these encounters, route choices and recovered designs. The original Phase 6 release is documented below.

## Encounter catalogue

Every district has a patrol in its yard and another in its nave. Forts and Meridian sites have a second yard patrol. A second guard watches the side wing in those sites and some villages. The district determines the guard species and the material recovered from its shrines. Meridian retains its surrounding biome, with its own violet lighting, long return route and a Kiln in the lower hall.

| District | Residents | What to watch for | Material and use |
| --- | --- | --- | --- |
| Meadows | Briarback, Emberlynx | The broken field chapel has a short outer aisle and threshing teeth | Sun flax for Sunbread, a filling meal that slows hunger |
| Woodland | Oakmantle, Shadetooth | The root gallery doubles back behind the screen. Snares drain 22 stamina | Buried yew for a bow and throwing grip that costs extra stamina in close combat |
| Mountains | Cairnhorn, Flintmaw | A high gallery runs around the fort. Kiln vents hit hardest | Star iron for a quarry seal. Extra stone and timber cost three stamina per dodge while worn |
| Marshlands | Mire tusk, Fenwhistle | Side drains lead to a flooded archive. Sap immunity protects against fume grates | Fen pearls for three protective cordials |
| Coastlands | Reefwarden, Brinesail | A salt gallery loops behind the sanctum. Sea protection reduces the surge's stamina drain | Brine glass for a prism hook. Favourable casts bring another fish with a shorter reel window |

**In the outer annex**, skirt drifting pollen, spores, sulphur, bog gas or salt mist. Lingering for more than 1.2 seconds drains stamina. A quartz diving mask works in all five environments. Sea protection works in coastal mist and sap immunity covers the other four.

**At a grate**, stand at the edge and tap Disarm or press F. You can skirt it, roll across or step away during the warning. A crossing gives 1.55 seconds of warning, or 2.55 with the dial. A hit costs 5–10 health before protection, leaves at least one health and gives eight seconds of cooldown. These are floor mechanisms. Weather causes no damage.

**At a chapel**, read the lintel. Sound Sun, Moon and Tide in the local order. Forts and the Meridian show the order backwards. An incorrect note resets the chimes without consuming anything. Progress survives a reload. The first solution awards a Dial of the Ebb and a votive. Solving another while carrying the dial yields two votives and one local material.

**Behind the screen**, go around the bend to find the tide chest. Follow the wall past it for a short dogleg leading to the names of the drowned. The memorial tile, chest and offering yield one, three and two local materials respectively, plus a broken votive each. The tile also yields an iron bar and the chest an amethyst. The nave urn holds a bandage and six arrows. Each find is unique to that district. A broken votive and wild herbs make a Hearth braid for extra roots and fungi.

Open **Craft → All recipes** with a rare ingredient in the pack or accessible storage to see recovered designs. They use the existing batch, station and storage rules. You can also see a design while carrying its finished item. The journal records encounters and finds under **Map → Field notes**. Underground entries point back to the entrance.

## Keepers

All keepers change their attack sequence at half health, cancel their current wind-up and leave a pause before resuming. Charge and sweep expose them for a counter. A charge locks its heading for 1.08 seconds, pounce for 0.81 and spit for 1.24. A sweep affects the marked circle after 1.15 seconds. You can dodge, parry or move out of danger. Cover blocks shots and strikes. Retreat up the stairs to break contact.

| Keeper | Where | Health | First sequence → second sequence | Preparation |
| --- | --- | ---: | --- | --- |
| [The Orchard Widower](review/tell-hart.jpg) | Meadow and woodland halls | 312 | Charge, pounce → sweep, charge, charge | An axe splits the grafts. The stag follows its locked line even if you sidestep |
| [Kiln of the Ninth Bell](review/tell-kiln.jpg) | Mountain forts and the Meridian | 295 | Sweep, spit → charge, sweep, spit | Magic bypasses its plating. Physical damage falls by 35% until it is exposed |
| [The Salt Bride](review/tell-veil.jpg) | Coast and marsh halls | 278 | Spit, sweep → spit, spit, pounce | Use a spear between jets. Her mantle shortens burns |
| [Vesperwing](review/tell-wing.jpg) | Dry meadows, woods and highlands | 310 | Pounce, charge → spit, pounce, pounce | Aim for the pale eyes. Arrows gain another 40% impact during wind-up |
| [The Walking Shoal](review/tell-reef.jpg) | Banks in marsh and coast biomes | 345 | Sweep, charge → sweep, spit, sweep | Use a blade. Its shell reduces incoming arrow damage by 45% until exposed |

A keeper yields **two living cinders**, one amethyst and three units of a material specific to that keeper. One kill is enough to try both cinder designs. Forge a slower edge for 25% extra melee damage against keepers or distil a pair of Dawn draughts for temporary protection. The extra supplies are pine resin, iron ore, sea holly, willow staves and sea salt respectively.

## Technical notes

- The procedural surface, district identities, floor heights and previous walkable tiles are preserved. The new niche adds two tiles. Mirroring, passages, scratches, chants, sentries and world patrol homes derive from the existing seed and district wear.
- The game stores one-time claims, disarmed plates, unfinished chimes and defeat timers in the existing world change ledger. Inventory, equipment and illustrated entries travel with normal version 1 backups. No save migration is needed. Back up before moving between browsers or domains.
- Guards return after eight minutes and keepers after 45 minutes of wall time. Occupied halls stay clear until you leave. New arrivals have 2.5 seconds of grace before winding up, shortened if attacked. Unfinished fights reset on unloading or reloading. There is no persistent partial boss HP.
- Open-world keepers patrol a local area, with at most one candidate per 176 m region, outside the central 155 m. Water, cliffs, landmarks, vegetation and construction may veto a spawn. The usual nine-creature outdoor limit applies. Interiors have at most three enemies. The inside scene replaces surface rendering and uses a 4 m masonry index for sight lines, foot placement and projectile checks.
- All new models, glyphs and journal illustrations are original procedural art under the project licence. The five articulated rigs reuse the vertex-colour builder, with moving legs, arms, wings, tendrils or claws. The renderer builds parts on demand, reuses them and culls distant fixtures. Attack sounds use Wilderland's existing synthesised cues. No external assets were added.
- The halls share a modular language and one optional chime puzzle family with six orders and two reading directions. Natural caves retain their existing traversal. Patrols use local steering and can catch on tight corners. Decorative finds can be walked through. A keeper is one combat target, including when the animated antlers or wings extend beyond its hit volume.

## Verification

The images below are captures from the game in Chromium at 932 × 480 CSS pixels. The test uses a separate local save on seed 732 for each location. It positions the character with a sword and mail to make the views reproducible. The game generates the enemies and treasure. The script taps Attack, waits for a wind-up, and captures the live frame. For the chest it taps Open, reloads and opens the resulting journal page.

| Root Halls | Watchers’ Crypt |
| --- | --- |
| ![Charge in the Root Halls](review/tell-hart.jpg) | ![Kiln's sweep](review/tell-kiln.jpg) |
| Silt Archive | Mountains |
| ![Salt jet](review/tell-veil.jpg) | ![Pounce on a snowy ridge](review/tell-wing.jpg) |
| Coastlands | Tide Ledger |
| ![Walking Shoal](review/tell-reef.jpg) | ![A hidden coffer](review/depth-coffer.jpg) |

![A page recorded by opening the chest](review/tide-journal.jpg)

### Automated results

- Production build and full `npm test` passed locally. The build warns about the size of the main JavaScript bundle, approximately 368 kB compressed. After tuning, the targeted encounter, combat, profession, depth and environment suites were run again.
- `depth-test.mjs` checked 472 districts across eight seeds, 226 distinct floor plans, 403,551 traversal steps and 56,454 legacy positions. These checks include connectivity, collision correction, entrance, exit, camera clipping, restoration and deterministic architecture.
- `phase6.mjs` checked 71 districts on seed 732, 98 yard patrol positions, five material types, all six chime orders, the hidden rooms, occlusion, trap and mask behaviour, non-duplicating claims, a partially completed puzzle across export/import and all eight recovered recipes. It found 81 potential roaming homes across 289 regions before live obstacle checks. These are candidate homes, not simultaneous spawns.
- The combat tests check grace, timing, avoidance, second-stage transitions, damage, drops, timer expiry, remaining clear while occupied, and repopulation on return. The isolated timing checks set HP to trigger thresholds. Separate full-health duels use ordinary equipment, stamina, wear and timed dodges. They begin at close range and do not measure human difficulty or travel time.
- `environment-audit.mjs` checked 131 journal subjects and backup validation. The standard regression suite covers old saves, settlements, inventory, gathering, crafting, equipment, wildlife, movement, swimming, graphics fallbacks and audio.

| Full-health duel | Weapon | Simulated seconds | Player attacks | Enemy wind-ups started |
| --- | --- | ---: | ---: | ---: |
| Orchard Widower | War axe | 11.96 | 6 | 5 |
| Kiln | Wand | 25.20 | 9 | 9 |
| Salt Bride | Spear | 16.00 | 10 | 6 |
| Vesperwing | Longbow | 9.22 | 5 | 4 |
| Walking Shoal | Sword | 9.48 | 8 | 4 |

### Rendering and mobile controls

Chromium 156 passed the five encounter views, attack input, chest reload and journal checks. Linux WebKit 27.2 passed the Kiln and coffer cases. The existing mobile checks exercised both hands across 28 layouts, recovery and control resizing. A traversal regression that cleared the movement stick when crossing a portal was corrected. The subsequent portrait entry, journal, save, reorientation and landscape exit passed at 14 calls and 44,735 triangles in the resumed nave. The previous empty-hall test of fewer than 10 calls was replaced by a populated-hall check that requires a keeper, at most 30 calls and fewer than 72,000 triangles.

| Chromium wind-up sample | Draw calls | Triangles |
| --- | ---: | ---: |
| Orchard Widower | 16 | 46,191 |
| Kiln | 17 | 40,068 |
| Salt Bride | 17 | 51,758 |
| Vesperwing | 57 | 84,990 |
| Walking Shoal | 78 | 127,385 |

Short timing samples in headless Linux WebKit at 932 × 480 **fell below 30 FPS**. Over 24 frames after the first attack tell, the Kiln averaged 21.13 FPS with a peak of 17 calls and 40,068 triangles. Vesperwing averaged 11.65 FPS with a peak of 69 calls and 109,532 triangles. Reproduce with `WILDERLAND_WEBKIT=1 SAMPLE_FRAMES=1 node phase6-view.mjs kiln wing`. These short cloud samples are sensitive to host load and do not predict hardware Safari performance.

An earlier attempt at the legacy sentry test timed out during concurrent browser runs. Its isolated rerun passed with the original timeout, no damage, a single reward and persisted cooldown. The Linux WebKit controls and recovery suite passed separately from Chromium's controls and recovery checks.

The outdoor numbers include streamed vegetation, water and other wildlife. These are single-frame renderer counters. The 30 FPS target on iPhone and iPad Safari remains unverified for this release. For a device check, use Pause → Show FPS while playing and save a performance report after repeated entrance crossings, a full boss fight and a daylight roaming encounter. Check for sustained slow intervals, thermal throttling and crashes after resuming Safari.

### Reproduce

Use Node 24 and run `npm ci`, `npm run build` and `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist`. In another Cloud shell run `npm test`, `npm run test:touch`, `npm run test:webkit` and `npm run test:keepers` individually. The browser harness uses Playwright Core. Set `CHROME` to the Chromium executable and install Playwright WebKit with its Linux dependencies. For the WebKit encounter subset use `WILDERLAND_WEBKIT=1 node phase6-view.mjs`. The optional `SAMPLE_FRAMES=1` flag records short timing samples. The browser tests use disposable local profiles.
