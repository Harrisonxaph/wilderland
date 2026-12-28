# Wilderland · Phase 7 release review

**Release candidate. Physical acceptance remains open.** The production game is single-player, mobile-first and equipment-based. There are no new currencies, unlocks, mandatory journeys, level systems, services or paid dependencies. No world generator, seed, save version or artistic asset pack was replaced.

[Play](https://wilderland-three.vercel.app/) · [Gameplay guide](README.md) · [Catalogue](CATALOGUE.md) · [Baseline audit](AUDIT7.md) · [Field review PDF](review/release/FieldReview.pdf) · [Matched scenes and frame data](review/release/README.md) · [Owner checks](DEVICE7.md)

## Scope and audit

Started with `ccfd599d7b3c453c7ed35f39016b1a266d0f58ae`. The review covered [6.6](DEPTH66.md), [the Living World](LIVING_WORLD.md), [the Second Stair](SECOND_STAIR.md), [field reliability](FIELD_TESTS.md), catalogue definitions, runtime call sites and the verification suite. [7A](AUDIT7.md) records priorities by system. Save loss, broken traversal or an inaccessible core action blocks release. Frame stability and sustained device performance also remain acceptance requirements.

The review focused on how those systems interact and retained the survival model, free exploration, local substitutes and original art. Standalone story sites, ruins, archive puzzles, underwater history, bones, animals, districts, underground wings and both kinds of keeper remain in the world. This is a sampled audit. It cannot cover every procedural placement or prove the absence of defects in arbitrarily large saves.

## Final changelog

| Checkpoint | Player-facing change | Engineering change and check |
| --- | --- | --- |
| 7A · 30ea021 | Baseline preserved | Locked 16 saves and production captures for direct comparison. |
| 7B · 9212018 | Preserve nearby tree shadows and water reflections through camera turns. Reduce the size of steps down in resolution. | Cull individual near and middle instances. Keep off-camera casters in a suffix for shadow passes. Test the reflected view too. Bound terrain using tile boxes, update bounds on animated herds and hazards and reuse terrain buffers, interior geometry and hulls. |
| 7C · 0a9f7d9 | Cleaner sightlines through grass, better two-handed contact, clearer wind-ups and lit interiors, cold-weather flakes, deck boards and a stitched sail. | Move both arms toward the handle with a two-bone solve. Sweep the camera against settlement collision. Sample the winter blend and altitude, vary ground colour and steer the wake from the stern. Include the settlement lantern in local lighting and tint each wing. |
| 7D · 3aac9fd | Pack links to Gear and Journey. Journey links back to Pack and Map. Cargo is alphabetised. Compare weapon costs, reach and speed and check elemental matchups. | Track the owner of stick, camera, dive, guard and attack gestures. Release on cancellation, keep other fingers active, cache stick bounds and keep menu actions reachable through mobile layout changes. |
| 7E · b21c4b6 | Wear follows the vessel across switches and reloads. North-crossing winds turn by the shorter arc. | Save partial travel and impact grace on each hull. Carry excess metres over the 90-unit wear boundary. Add dependency and continuous starter checks. |
| 7F · 56e5d89 | Pause and checkpoint on display loss. Clear movement on interruption. Resume after graphics restoration without an automatic page reload. | Reset the simulation timer, recheck the viewport and request fresh shadows. Test a real WebGL loss extension and simulated page lifecycle. |
| 7G · 6d33845 | Biome wind, alternating footsteps, speed-sensitive sea sound, positional warnings and short crafting, building and equipment confirmations. | Use the existing procedural Web Audio sources, skip repeated gain targets, shorten underwater transitions and keep the world bus muted for paused confirmations. |
| 7H | Reusable test routes, revised guide and catalogue, screenshots and recorded traces. | Verify production across both browser engines and raw save migration. The performance export adds long frames, CPU stage peaks and scene counts, including interior and sailing windows. |

## Rendering review

The original foliage, light/shadow, reflections, underwater caustics, spray, waterfalls, seasonal colour, ambient wildlife, skinned clothing, dungeon motifs, spell and gathering effects are retained. Changes are selective. The camera shortens its arm near a rail or door jamb and extends it more slowly. Low plants bend down along the view to the traveller. Full-sized branches, cliff corners and very close furniture may still interrupt sightlines. The grip solve targets hand centres, without finger articulation. Procedural boat motion, paw contact and garment folds can still intersect at extreme poses, especially with a larger passenger. Cloth motion is shader-based. The copper sun is part of the sail mesh. Boss warnings keep the existing timings and add a pulsing emissive cue. This work uses original procedural geometry, textures and effects under the repository licence and the existing Three.js dependency. No external art, audio recordings or concept renders were used.

See the [16 paired views, including five late views](review/release/README.md). The same saves establish seed, viewpoint, direction, hour, weather and loadout. A smaller pose or shadow difference may come from the advancing simulation. Close-up checks include the night lantern, terrain contact in the dry clearing, the curve of the sail against the mast, passenger separation, the hood against foliage, stairs, wet ground, the crystal cave, a second wing and the Kiln. Snow uses the existing precipitation budget. The observed HUD and character remain legible in the sampled shots. No claim of universal clipping clearance follows from those views.

These supplementary pairs use archived 6.6 gameplay and the dedicated production checks. They illustrate activity and framing. They are separate from the timed comparison.

| Interaction | 6.6 | 7 |
| --- | --- | --- |
| Equipment and materials | [Workbench](review/depth66/E2-work-day-tall-revealed.jpg) | [Workbench](review/release/system-work-day-tall-revealed.jpg) |
| Blade raised | [Wind-up](review/depth66/D-duel-wind.jpg) | [Wind-up](review/release/system-duel-wind.jpg) |
| Blade released | [Strike](review/depth66/D-duel-strike.jpg) | [Strike](review/release/system-duel-strike.jpg) |
| Court in rain | [Portrait](review/depth66/E2-venture-storm-tall-approach.jpg) | [Portrait](review/release/system-venture-storm-tall-approach.jpg) |
| Court at night | [Approach](review/depth66/E2-venture-night-approach.jpg) | [Approach](review/release/system-venture-night-approach.jpg) |

The [22-frame motion trace](review/release/motion.json) comes from Chromium with two contacts. One moves the character, the other draws and releases an attack. The test checks continued travel, changing knee and spine angles and attack recovery. A separate 120-pose skeletal check holds the target spacing of 0.317 m within 3 mm. See also [the open chamber](review/release/system-cave-open.jpg), [equipment](review/release/system-kit-ready.jpg), [chopping](review/release/trail-wk-Chop.jpg), [mining](review/release/trail-wk-Mine.jpg), [camp after reload](review/release/trail-wk-home.jpg), [crafting](review/release/trail-wk-craft.jpg) and [Journey](review/release/trail-wk-journey.jpg).

## Performance and remaining costs

All performance figures here come from Linux software rendering. The WebKit user-agent string in an export may say Safari or Macintosh. No Apple hardware was used.

* Across 16 equally weighted scenes the mean submitted triangle count changed from 117,030 to 104,629 (−10.6%) and mean draws from 58.1 to 55.1. Woodland dropped from 183,425 to 167,674 triangles. The furnished court dropped from 174,457 to 155,866. Sailing rose from 87,538 to 88,085 with a more detailed hull and sail. The extra bounded geometry cache trades a few resident meshes for fewer rebuilds.
* Frame speed was mixed. Median of scene rates went from 14.27 to 12.79 FPS. Median scene P95 went from 105 to 118.5 ms. The number of intervals over 50 ms went from 293 to 329 out of 384. The original night and stair samples were particularly slow. This short run does **not** establish an overall FPS improvement. These observations include host variability and independent adaptation.
* The 60-interval repeats ran the candidate first, then the baseline. In baseline → candidate order the stairs were 9.59 → 9.56 FPS, night 10.63 → 12.81, duel 8.74 → 9.00 and rain 12.92 → 9.62. The rainy pass briefly shared the machine with component tests. A separate, sequential 180-interval storm check still measured **13.79 → 13.08 FPS and 106 → 123 ms P95** despite fewer triangles. Treat rainy coast performance as a specific open risk. The shader now blends drifting flakes, the ground and foliage shading changed and adaptive resolution falls more gently. These measurements cannot isolate the cause. Do not remove rain or reduce biome content on the strength of the software sample.
* The [previous investigation](DEPTH66.md) reported 12.21 versus 10.95 FPS in a day approach that had gained a tower, forge and equipment. At range 31 the court alone added six draws and 20,069 triangles. A second control used the same empty-of-buildings woodland site across 6.5, 6.6 and 7. There were 175,154, 184,081 and 167,634 mean submitted triangles at range 24 and scale 0.7. Across 90 intervals each, FPS was 5.99, 9.69 and 9.53. P95 was 271, 197 and 150 ms. The work increase in 6.6 is reproducible here. A general 10% speed penalty is not established. Changes in scene contents and execution conditions matter.
* On the first 16-view run, median observed local startup increased from 2,452 to 2,793 ms. Three.js and game code are separately cacheable. Gzipped JS increased from 395.26 kB to 398.77 kB combined. Both chunks exceed Vite's 500 kB uncompressed advisory. Both are still needed to enter play. World assets and halls stream on demand. Deferring essential movement or gear code risks a stall on first interaction. No service worker or new dependency was added.
* [Per-scene measurements](review/release/README.md) show peaks for streaming, synchronous save, entity updates, mirror and main render submission. Submission and driver stalls are often larger than the sampled gameplay costs. These counters cannot isolate GPU completion, OS memory pressure, thermals or GPU bytes. No forced GPU synchronisation was added. A multi-hour session could still expose heap or driver leaks.
* Streaming tests transfer a 49-tile window 24 times, compare returned terrain buffers including normals, water and cave masks, and alternate dungeon wings 60 times with two reused hall geometries and disposal after departure. Resolution changes are bounded to 0.10 or 0.15 down per heavy window. Four consecutive windows of headroom are required to raise quality. The separate renderer pixel budget and shadow ranges still apply.

### Sailing and stability

A [separate two-lap sail](review/release/passage.json) used the cutter and hound fixture. The WebKit browser steered around four successive legs twice. Reported geometry at the turns was 82, 87, 93, 96 then 93, 94, 95, 98. Texture count held at 16. The final coordinates were (512.482, 217.839) with 107 HP and 81.142 weighted metres of accumulated hull wear. After reload, position, partial wear and HP matched exactly, sailing resumed and the named hound was still present. An initial harness error re-seeded every navigation. The verified run seeds only once.

The game's own export captured 167 active wall seconds including initial warm-up under concurrent load, averaging 4.52 FPS with 4.23 early and 4.37 late. Every sampled window missed 30. Median window P95 was 399 ms. Worst was 3,230 ms. This is an endurance and export test under software rendering. It is unsuitable for ranking builds. Geometry counts vary with location and cache warming. The two-lap result does not establish a long-term memory plateau. The report includes WebKit's browser string, without identifying a physical Apple device.

## Survival loop and balancing

* **Discovery and gathering.** Retain local common sources and heavier substitutes. The 15 seed/biome surveys exercised all 87 regular recipes and all 28 patterns per combination. They can move between sites and use simulated time. The 21 recovered recipes have separate find, recall and transaction coverage. The [catalogue](CATALOGUE.md) now lists alternative materials, hull specifications and material costs for the core building pieces. The static checker expands bills until no more products or fixtures can be reached. It checks fitted stations, recipes, alternatives, 76 build pieces including 61 furnishings, 20 processes and repair costs for ten wear items. It assumes the named external sources, including rarities and drops. It does not prove the walking distance to each source, every order of discoveries or a particular player's luck.
* **Preparation.** Mining feeds smithing, forged picks and axes change yields, and different timber and arrows favour different targets. Fishing provides oil and food. Cooking, cultivation, herblore and alchemy support survival, medicine, coatings and encounter preparation. The tests check all twelve bow and arrow combinations, material fittings, meal families, temporary effects, repairs, workshop withdrawals and failed transaction rollback. No price or rarity sweep was justified by these samples. No item was made a compulsory gate.
* **Settlement.** Exercise both building materials, elevation, joined rooms, doors, stairs, clearance, placement and salvage, station reach, storage, water crossings, planting and preservation. Existing protection, harvest regrowth, sheltered recovery and alternative ways to feed and heal remain. Weather itself does not inflict damage.
* **Combat and rewards.** The tests cover 17 resident meshes, populations and pursuit, awareness and stealth, guard, dodge, stagger, ranged attacks and terrain, ten elemental pairings, prepared kits, armour costs, telegraphs, alternate attacks, interruption, escape and claimed prizes. Preserve ordinary health, keeper timings and optional encounters. Recheck readability on a real small screen. The 264 chart cases and 1,492 sampled event windows exercise the existing discovery rules and rarity. Replay of the same claim, recovered recipe memory, event expiry, safe offline behaviour and companion recovery use their existing persistence paths.
* **Vessels.** Preserve 12, 32 and 64 cargo units, the maximum 12% load drag, 35 HP repairs, reefing, rowing and a disabled hull's emergency speed. Previously damage progress could move to a different boat or disappear on reload. It now follows each boat independently. Wind interpolation crosses north by the shorter path. Rain affects wear under sail. The voyage tests cover all three hulls, collision, repair, held cargo, stranding, recall, death, 37 island samples, pets, chart rewards and salvage.

### Evidence without supplied resources

[Continuous starter trips](return-trip.mjs) start at the origin with the standard pack. They search dry terrain, check intermediate collision and elevation, move in 0.2 m increments and advance survival and encounters at 50 ms. Harvesting consumes normal energy and time. They craft the portable fire and spear, leave the starting area, retrace the walk, place a permanent timber foundation and validate the world after export and import. No stock injection, teleport, clock jump or pre-claimed reward is used. The test chooses the route programmatically and uses fair daytime conditions. It is a rules simulation, separate from a browser run.

| Seed | Distance | Hostiles defeated | Final HP |
| --- | ---: | ---: | ---: |
| 732 | 126 m | 0 | 100 |
| 31 | 158 m | 1 | 100 |
| −505 | 100 m | 1 | 90.32 |

[Fresh browser trip](trail7.mjs) uses a new profile, the seed selector, inspect telemetry, a held pointer on the stick and actual taps. Walk west, chop a field oak, mine, return to the origin, craft and place the portable fire, switch menus, rotate and reload. The starting inventory is asserted. This is a short starter expedition. The distant archive-to-cleaver-to-watchtower combat chain and the Lantern Cave expedition are separate provisioned or staged tests. A continuous player-input-only playthrough of every rare reward remains unverified.

## Compatibility and recovery

Keep the original version 1 envelope. Missing hull fields have zero accumulated wear and impact grace. Existing untouched holds and inventories need no rewrite. Imported data rejects out-of-range hull timers and invalid stack counts. [Sixteen frozen worlds](review/release/saves.json) pass read → export → read checks. [Downloadable test worlds](review/release/routes) use the normal import path. Dedicated fixtures cover older melee layouts, a 6.4 foundation and raft, craft knowledge, claims, homes and respawns, storage, map pages, pins, dungeon location, gear, boat cargo, pets and death recovery. The map stress case exercised 325,113 cells over 100 km with 168,477 packed characters.

The journal retains its validated autosave, rolling prior copy, stale-tab protection, downloadable original and IndexedDB mirror. Malformed JSON, bad versions and keys, oversized files, invalid writes, quota failures and interrupted restores are exercised in isolation. Browser recovery checks open the actual controls. Background tests simulate pagehide/pageshow, a viewport rotation and, in Chromium, a lifecycle freeze. Both browsers also used WEBGL_lose_context with a held movement input, checked paused frames and successfully resumed. Safari process eviction, private storage limits and power management are still manual. No web platform guarantees recovery of data that the OS discards or that could never be saved. Export before importing or changing devices.

## Audio

Original non-musical synthesis stays on the existing preference buses. The mix responds to biome, weather, depth, roof, movement, armed threats and vessel speed. Noise bursts vary their buffer offset. Positional tones respect the source pan. Steps alternate slightly and cease on deck. Menu confirmations briefly wake the effects bus and let it suspend again. Offline Chromium renders eight environmental scenes and 25 effects with nonzero, distinct RMS and sub-0.95 peak in the tested channels. A separate combined confirmation render checks audible and muted settings. Perceived loudness, fatigue, speaker versus headphone balance and Safari audio interruption require listening on devices.

## Reproduce the checks

Use Node 24 and the locked dependencies. Run the production checks in a clean checkout or copy. Some historical scripts overwrite their own review images. In this run each engine used its own copy against the same local production server. The new comparison harness keeps the original captures under separate names.

```sh
npm ci
npm run build
npx --no-install playwright-core install --with-deps webkit
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist &
export WILDERLAND_URL=http://127.0.0.1:3000/
export CHROME="$(command -v chromium || command -v google-chrome)"
npm test
npm run test:touch
npm run test:webkit
npm run test:living
WILDERLAND_WEBKIT=1 npm run test:living
npm run test:depth66
WILDERLAND_WEBKIT=1 npm run test:depth66
npm run test:release
WILDERLAND_WEBKIT=1 npm run test:release
WILDERLAND_WEBKIT=1 npm run test:wings
WILDERLAND_WEBKIT=1 node phase6-view.mjs hart kiln veil coffer wing reef
node combat-views.mjs
WILDERLAND_WEBKIT=1 node visuals.mjs
npm run test:passage
node performance7.mjs review/release/passage.json
node release-view.mjs local
```

For comparative timings, stop other checks. Build each revision separately and point the **current** harness and its unchanged save fixtures at each build's URL. Use `node release-view.mjs before` on ccfd599 then `node release-view.mjs after` on the candidate in a scratch checkout. For woodland, use `RELEASE_FRAMES=90 node release-view.mjs control65 forest` on cd323cd, then tags control66 and control7 for the next two builds. For the repeats, use `RELEASE_FRAMES=60 node release-view.mjs retry7 stairs night rain duel`, repeat against 6.6 with tag retry66, then use `RELEASE_FRAMES=180 node release-view.mjs storm66 rain` and repeat with tag storm7. Run `node evidence7.mjs` to generate the tables. `node save7.mjs --routes` recreates the portable test files. Never run these tests in a personal profile.

### Gameplay evidence

The original combat capture tool requires Chromium's multi-touch protocol. Its WebKit attempt stopped at the protocol call. Chromium completed [shield timing](review/release/combat-Briar.jpg), [a cast](review/release/combat-Dawn.jpg), [the Gilded sweep](review/release/combat-Gilded.jpg) and [a bow approach](review/release/combat-Cairn.jpg). Linux WebKit exercised the shared environment sweep and the dedicated encounters. [Unseen](review/release/combat-Unseen.jpg) shows the optional supply-pack route.

The initial Chromium touch chain passed layout, controls, crafting, recovery and dungeon traversal, then exceeded a 12-second wall timeout during the 0.75-second simulated pack search. The standalone rerun allowed the page timeout with a separate limit of 120 rendered frames. The guard remained unwounded. The two heartwood, two bandages and six arrows were awarded once and the cooldown persisted on reload. Gameplay time and the validation criteria were unchanged. The original environment suite used visible oak count as a proxy for loaded trees. In the north-facing stride check the closest oaks are actually behind the camera at low range. That test now records the same gait and screenshot before turning south and checking submission.

### Results by suite

| Suite on production code | Result and limits |
| --- | --- |
| Build and `npm test` | Passed TypeScript, Vite, core functional suites, component simulations, save checks, audio and Chromium smoke. The extended routes and export summariser were then run again independently. Large chunk advisories remain. |
| Chromium touch | All component checks passed across runs. The original chain exited at the sentry timeout described above. Only that last check was rerun. |
| Linux WebKit touch | Passed, including 28 layout combinations, control editing, crafting, prior copy, offline checkpoint, settings and rotation. |
| 6.5 in both engines | Passed crossing, cargo, disembark, charts, salvage, claim after reload, hound, saddle and wreck scenes. |
| 6.6 in both engines | Passed workbench portrait, cave, fitted kit, village, duel and daylight, night and storm approaches. The dedicated profile timings include competing tests. |
| Phase 7 browser checks in both engines | Passed fresh start, gathering, fire, rotation and reload, simulated interruption and forced GL loss/restoration. [Chromium home](review/release/trail-cr-home.jpg), [Journey](review/release/trail-cr-journey.jpg) and [Craft](review/release/trail-cr-craft.jpg). |
| Extra encounters and environment | Five wing cases and six keeper/coffer cases passed under WebKit. Four combat captures passed in Chromium. The rerun of [55 WebKit environment views](review/release/environments.json) passed, including cave hood visibility, transitions, landmarks, reflections and gait. Near oak submission changed from 0 to 3 when turning. |
| Two-lap passage | Chromium combat movement and WebKit steering, saved report and reload passed in separate runs after fixing the test setup. |

[Selected console output](review/release/checks.txt) includes evidence from the separate checkpoints. The visual and browser suites used local production output. These are Linux checks, independent of any hosted continuous integration workflow.

## Decision

Keep this candidate open for verification. There is no confirmed outstanding save-loss, blocked-route or input failure in the passing cases. Large owner settlements, long thermal runs, speaker/headset listening, actual operating-system interruption, low storage, uncommon camera and equipment intersections, and the sustained 30 FPS target remain open. Use [the 23-minute route](DEVICE7.md) independently on iPhone and iPad. Check both the first and the warm repeat. A successful deployment alone does not clear these conditions.

### Hosted verification follow-up

The first hosted [run](https://github.com/Harrisonxaph/wilderland/actions/runs/52250896099) passed both mobile jobs, including the full Chromium touch chain. The smoke job reached the underwater scene before a single-frame lower bound failed. In matched Chromium captures at 960 × 540 the [baseline](review/release/underwater-base.jpg) submitted 20,744 or 26,948 triangles and [the candidate](review/release/underwater-chromium.jpg) submitted 19,592 or 25,796. The two counts differ by the same 6,204 triangles from periodic shadow work. The camera, 2.38 m dive depth, 46 visible seabed instances and 23 kelp instances matched. The traveller, bottom lighting, rocks and plants remained visible.

The revised check spans six distinct frames. Each must contain the expected kelp and seabed populations and stay between 19,000 and 500,000 triangles. The average must still exceed 20,000. The existing reflection, camera depth, swim controls, pixel brightness and contrast checks also apply. This verification change does not touch production code. Check the [hosted workflow](https://github.com/Harrisonxaph/wilderland/actions/workflows/phase-one.yml) for the latest run.
