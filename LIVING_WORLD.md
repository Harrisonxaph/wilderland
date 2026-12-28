# Wilderland 6.5 · The Living World

[Play Wilderland](https://wilderland-three.vercel.app/) · [Recipes](CATALOGUE.md) · [Previous dungeon report](SECOND_STAIR.md) · [Encounter catalogue](PHASE6.md)

Open **Journey** below the biome name. This button changes to show your speed and hull strength, a nearby island or a passing event. The game pauses while the panel is open. All four features are optional. Every coast, chart and animal is available without a character level, quest or boss kill.

## Audit of the 6.4 baseline

The review started at `af90afa` with the world, terrain and save code, gameplay modules, recipe catalogue, encounter reports and previous regression evidence. The largest gap was continuity between activities. Vessels acted as equipped travel aids, livestock belonged to a pen and the two dungeon floors recorded discoveries without giving much reason to take a particular route back to the surface.

| System | Decision in 6.5 | Further recommendation |
|---|---|---|
| Terrain, water, streaming and discoveries | Sculpt the existing terrain only in screened deep water. Retain old land, discovery IDs and entrances. | Sample older player-built piers and offshore bases across more seeds, including narrow passages. |
| Survival, gathering and eight professions | Reuse workbenches, bait, tools, food, potion effects and material sinks. No weather damage to the player. | Compare the cost of a return trip by rowing, sailing and swimming before adjusting wear or food costs. |
| Construction and farming | Give docks, pens and cartography desks expedition uses. | Test small farms as provisioning stops. Keep wild food viable for nomadic play. |
| Animals, combat and settlement danger | Share the outdoor encounter pool, obstacle checks and damage path. Companions wait outside interiors. | Check whether defending pets attract unintended packs near guarded sites and whether players can still sneak past. |
| Dungeons, keepers and rare designs | Turn optional offerings, tablets and coffers into fragment sources. Preserve the original halls, 11 themed wings and boss rewards. | Compare how often different routes lead to useful finds, especially for players avoiding keepers. |
| Map, field notes and history | Reuse the atlas and journal. Give the player landmarks and bearings within a broad search area. | Blind-test the clues with players who have never seen the seed or the solution. |
| Saves, input and graphics | Extend the existing single-player record and use existing touch controls, shaders, meshes and procedural art. | Prioritise long device sessions, interrupted saves and accessibility before tuning rendering or adding more content. |

These are recommendations for validation. No Phase 7 work, new service, fee, multiplayer system or levelling track is included.

## A · Maritime travel

Make a hull under **Fieldcraft** at a workbench. Equip it and wade into deep seawater, or use **Journey → Sail → Launch** while swimming. Steer with the movement stick. Release it to slow down. The cutter benefits most from a following wind. Reef to row with less wear in rough seas.

| Hull | Materials | Base speed in m/s | Hull | Cargo units | Use |
|---|---|---:|---:|---:|---|
| Spruce raft | 2 spruce billets, 1 waxed lashings | 4.7 | 45 | 12 | Tightest turns |
| Oak fishing boat | 2 oak heartwood, bronze, pine resin | 7.2 | 80 | 32 | Fast rowing and one extra common fish on ordinary anchored casts nearby. Tied flies retain their chosen catch. |
| Reed-sail cutter | 5 timber, 2 oak heartwood, 2 willow staves | 5.3 plus wind | 120 | 64 | Long hauls, slower turns |

**Anchor** to stop and use the existing fishing controls. **Moor** beside a dock within five metres. **Disembark** leaves the hull in place. **Dive** also starts a downward stroke. Cargo transfers use the same item restrictions as settlement storage and require proximity to the deployed hull. Load reduces speed. Hard landings and distance sailed cost hull strength. One timber restores up to 35 points. Even at zero strength, rowing at 1.8 m/s remains possible.

One hull per type follows the equipment model. Death clears the equipped vessel. **Recover to pack** can retrieve a stranded boat remotely, including its sealed cargo. Relaunch in deep water to access the hold. The active animal rides along. Sailing retains the outdoor combat controls.

The world generator tries up to five positions per 112 m square beyond 220 m from the origin. It samples seabed depth and rejects conflicts with legacy discoveries, including colossal remains. Height queries, streamed terrain, swimming and collision use the same island surface. A recessed southern approach leads to each site. Existing land heights are retained. A deep-water modification can still affect the view from an old coastal build.

## B · Companions

Approach within four paces and use **Journey → Animals → Feed**. One suitable meal tames an animal. Give it a name and choose **Set home here** on clear land. The first home is its original location.

| Animal | Food | Special use |
|---|---|---|
| Ash hound | Meat, roast, grilled fish or fish | Defend against nearby engaged enemies |
| Dun horse | Apple, root or berry | Ride on land at 1.68 times normal movement speed or defend on foot |
| Hill ewe | Berry, apple or leaf | Feed for fleece every 120 seconds. A nearby pen doubles the fibre return from two to four. |

One animal of each species can be owned. Only one travels. Switching sends the previous traveller home. Follow and Passive travel without attacking. Defend enables combat for hounds and horses. Stay leaves the animal in place. Return home relocates it to its assigned area. Mount a fed horse within three metres and use Dismount to leave it. Swimming, boarding and entering an interior interrupt riding.

The follower tests alternate headings, ground height and obstructions. After prolonged obstruction or separation it attempts a safe nearby placement. This is local steering with recovery, without a long-range path planner. A downed defender returns home and recovers to half health after 45 seconds of simulation. Food can speed recovery. Death never deletes ownership.

## C · Charts and treasure

Join two distinct fragments under **Journey → Charts**, consult a settlement chart desk, or salvage the chest at an island. A failed chart search leaves fragments intact. Each sea chest supplies brine glass, two lashings, a fragment and a journal lead. Old dungeon rewards remain intact.

Select **Map → Field notes → Treasure maps** and show the area. The dashed square spans 112 metres. Find the landmark, stand beside the carved post and choose **Read inscription**. Follow the clue, then **Search the sand**. A missed search costs nothing. The journal records the result. The cache itself has no automatic waypoint.

| Landmark | What to look for | Cache |
|---|---|---|
| Broken Keel | Ship ribs and a tilted mast in a sheltered inlet | 2 buried yew, brine glass |
| Saltwatch | Three pairs of ruined pillars | 2 star iron, broken votive |
| Lantern Cave | A short walk-through rock vault with blue-green mineral tips | 2 fen pearls, sun flax |

Charts are issued only after sampling the approach, inscription and cache paths. The clue area is reserved from resource and construction overlaps. The cave is an outdoor overhang, with no separate dungeon floor. Locations repeat across the sea with seeded placement and handedness.

## D · Passing events

Watch for environmental cues, then open **Journey → Signs** nearby. All rewards are optional and use existing items or timed benefits.

| Sign | Where and what happens |
|---|---|
| Fallen star | Meadows and mountains. Wait for impact, then mine star iron and iron with a pick. A steel pick yields more iron. |
| Seasonal crossing | Small groups of local wildlife. Collect shed fibre and fur. |
| Moonflower tide | Meadows, woodland and marshes. Gather leaves, caps and a fen pearl. |
| Storm salvage | Coastal shallows and islands. Retrieve willow, resin, lashings and a fragment. |
| The gilded trail | A roaming elite. Read its spoor for 90 seconds of focus. New elite spawns avoid nearby settlements and immediate contact. |
| The turquoise gale | Mist, aurora and rougher sailing. Catch the wind for 120 seconds of endurance. |
| Awakening | Ancient stones outside the meadows. Trace a rune for a votive and fragment. |

The seed, region, square and elapsed game hours determine events. Each square has staggered four-hour windows with a 17% skip chance and site suitability checks. A sign lasts 1.6–2.85 world hours, leaving at least 1.15 hours before another window in that square. No offline raid or structural damage is simulated.

## Save model and runtime limits

- Version 1 remains the interchange format. Older saves can omit both `life.fleet` and `life.stable`. A legacy equipped raft or boat creates its hull on first use. Existing pen livestock remain in their enclosures. Travelling companions are acquired separately.
- `backups.ts` checks hull ownership, cargo, capacities, states, names, positions, recovery and the single active animal. Journal and event claims use distinct persistent keys in the existing changes dictionary. Reopening the same save cannot pay a claimed reward twice. Importing an older backup intentionally rewinds the entire single-player world, including its inventory.
- Island lookups use up to 144 cached cells. Coastal landmarks stream within 94 m on a 12 m grid and dispose of departed geometry. Deployed hulls render within 66 m. The original procedural model builder and terrain grain supply the new geometry and materials. No downloaded art or additional runtime dependency was introduced.
- The outdoor herd stays capped at nine, including migrations and elites. Four local tameable animals and up to three owned animals are separate. Companion decisions run at most ten times per second. Mounted and deck transforms track each frame. The nearest two event signs within 58 m are considered on a 0.45 second scan interval.

## Verification

The final integrated build, full regression suite and all five browser scenarios passed in the cloud. The browser checks passed in both Chromium and Linux WebKit. The production build uses TypeScript and Vite. Each checkpoint ran the complete existing regression command in a separate snapshot served locally, with its new checks added cumulatively. [Recorded test excerpts](review/living-verification.txt) include browser scene counts and the baseline comparison.

| Checkpoint | Build and regression | Additional evidence |
|---|---|---|
| A · Sailing | Passed | Three recipes, 37 islands around seed 732, shoreline collisions, anchor, cargo capacity, repair, death, retrieval and export. The final test also compares sail, rowing and emergency speed, turning, dock proximity and fishing. |
| B · Animals | Passed | All species, required food, commands, mount transition, blocked follow recovery, injury, passive behaviour, death and ownership after import. |
| C · Cartography | Passed | 264 reachable routes on seeds 732, 31, −505, 43 and 8, duplicate fragments, desk discovery, chart bounds, inscription order and claims after reload. |
| D · Events | Passed | 1,492 event windows sampled across 100 cells and 72 game hours. Two independently generated worlds agreed. All seven event families, spacing, bounds, expiry and repeat claims were exercised. |

**Regression fixes.** Early checks caught a conflict with the existing recipe supply test and island placement near ancient remains. The cutter now uses willow staves and oak heartwood. Island candidates exclude those discoveries. The full local profession routes still cover 87 recipes in each biome. Browser runs also exposed a wrapped helm label, overlapping swimming controls and passenger lag. Inspection of the death path led to persisting home elevation and testing the animal's return coordinates.

**Existing worlds.** A real version 1 export produced from 6.4 commit `af90afa` contained an equipped raft, a built timber foundation, a waypoint and explored area. The focused test in `marine-test.mjs` launches the migrated raft and reimports the updated export. The world day, inventory, map, foundation and hull all survived. A direct comparison of 6.4 and 6.5 floor heights sampled both axes from −800 to 800 in ten-metre steps on the five chart seeds. All 88,340 originally nonnegative samples were unchanged. Of 129,605 total samples, 1,793 changed, all originally below −1.75 m. This is a sample, without user-specific base layouts.

**Integrated expedition.** `expedition65.mjs` supplies the recipe materials, meat and a workbench at seed 732. It crafts a cutter, feeds an Ash hound, moves from the home shore at (518, 269) to the water, sails to Lantern Cave, anchors, lands, salvages the sea chest, reads the inscription, retrieves the cache and interacts with Storm salvage. It stows a pearl, sails home, unloads it and checks the animal, loot and claim flags after export and reimport. This runs the gameplay modules with scripted walking and steering. It does not replay the entire expedition through the rendered UI.

**Browser coverage.** `living65-view.mjs` uses isolated seeded saves, a 932 × 480 mobile viewport, touch controls and pointer drags on the movement stick. It checks console and page errors, sailing motion with a passenger, storing cargo and anchored reload, disembarking, the salvage sign, journal and map, walking to the cache, the missing search action after reload, feeding and naming a hound, selecting Defend, mounting a horse and rendering the wreck. The captures below are unedited Chromium game frames. The scripted saves provide supplies, controlled time and daylight weather.

[Approach](review/living-crossing.jpg) · [After steering](review/living-underway.jpg) · [Broken Keel](review/living-wreck.jpg) · [Lantern Cave](review/living-cove.jpg) · [Field notes](review/living-journal.jpg) · [Map](review/living-map.jpg) · [Hound](review/living-hound-owned.jpg) · [Horse](review/living-saddle-owned.jpg)

![A cutter with a canine passenger approaching Lantern Cave](review/living-crossing.jpg)

![Storm salvage and the inscription under the rock vault](review/living-cove.jpg)

![Riding the Dun horse](review/living-saddle-owned.jpg)

### Reproduction in the cloud

Use Node 24, npm ci and a Chromium executable. Set CHROME when the executable is outside /usr/bin/chromium. Install the matching Playwright WebKit browser and Linux libraries for the additional engine check. These tools are for testing only.

```sh
npm run build
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist &
npm test
npm run test:living
WILDERLAND_WEBKIT=1 npm run test:living
```

### Remaining limits and physical checks

Browser automation runs on Linux. Neither engine establishes sustained 30 FPS on iPhone or iPad Safari. Recorded draw and triangle counts are individual scene samples. Vite still warns about the main JavaScript chunk, approximately 1.16 MB minified and 387 kB compressed. Bundle tuning and final visual polish are deferred.

1. On an older supported iPhone and an iPad, enable **Pause → Show FPS while playing**. Record device, OS, graphics setting, average, slowest window and frame times during a 20-minute sail through rain, a busy settlement and a migration. Check heat and memory pressure.
2. Background Safari at sea, reopen it and board again. Test a full hold, an injured animal, a portal, return home, death offshore and a save export/import. Check cargo, animal location and claim counts after each interruption.
3. Try both orientations, including safe areas. Steer and orbit together, anchor and cast, disembark and dive. Walk through the cave mouth, circle the pillars and ride near fences and steep slopes.
4. Use a pre-expansion coastal save and check existing docks, submerged discoveries and bases. Island approaches, cargo and animals use simplified collisions and attachment points. Watch for clipping at narrow shores, on small rafts or on steep ground. Companion catch-up can visibly relocate an animal. Specialised naval combat, breeding and a new underground dungeon layer are outside this expansion.
