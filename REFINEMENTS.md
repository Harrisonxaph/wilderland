# Field refinements

## 5.6 • Keep the world safe

Old JSON saves and export format v1 remain readable. Autosave checks for a stale tab and pauses on invalid input. Pause → World saves offers the original bytes on failed load, the prior local snapshot (rotated every 90 seconds), an IndexedDB recovery checkpoint and the manual import undo slot. The secondary checkpoint writes changed survey pages and the character/world state atomically. A synchronous local copy protects against background interruption. Export to Files periodically because browser storage can be evicted.

Maps index 4 m cells in 16 × 16 pages. A synthetic 100 km route retained all 325,113 cells in 168,477 JSON characters for the pages. Large worlds still serialise buildings and their compact map on checkpoint. The measured size is not a device timing.

The expedition bench accepts costlier local substitutes. The three-seed test branches from a real workshop and gathered inventory for each of 28 patterns in each biome. It also exercises 86 core recipes. Added recovery, corruption, stale-tab and counterattack regressions. Shelter blocks attacks before payment, dangerous areas block instant bedroll use and occupied pens require release.

## 5.7 • Gilded sentries

Watch the gold-bound pack at an elite's home. Tap Walk twice to Sneak. The creature watches a forward sector and hears nearby movement. Leave bait at the edge of its route via Quick gear → Field, move behind cover and approach while it investigates. Within 2.2 m use Open supply pack. The sentry must be over 2.6 m away or staggered. Combat remains optional. Materials, arrows and bandages return after 15 real minutes, independently of the creature. No new spawn slots or unique treasure.

Focus cycles visible opponents. A dodge cancels a committed wind-up at its stamina cost. Entering shelter refunds an interrupted wind-up. Rain shortens burns and improves conduction. Aiming through the centre of a creature earns the charged bow bonus. Field snares retain their original three-minute clock across streaming. Tests cover watch, retreat behind the guard, taking supplies without damage, single reward, cooldown transfer, snares, four elements and weapon behaviour. Browser captures in review use real seeded gameplay with prepared equipment.

## 5.8 • The tide cuts

Additional side loops branch from old halls. Coast and marsh galleries have shallow spillways, the woodland and Meridian have side routes, and the ridge and meadow gain annexes. Marks under a broken shaft echo those in the hidden chamber. Existing destinations and floor heights stay fixed. The eight-seed traversal run reached all cells across 472 sites and identified 45 floor plans. The touch test entered, annotated the journal by discovery, reloaded in the nave, rotated and walked out.

Map layers only show recorded sightings. Journal links appear after two related observations. The five threads connect physical evidence of floods, abandonment, old animals and ancient sky watching. Shoals turn together, swimming near the bed disturbs sediment, and grass gusts travel in broad fronts. Fallen crossings share a surface with movement. Herds sample drinking sites, wounded animals leave blood trails and territorial animals warn at their boundary.

## 5.9 • Expedition preparation and home

Quick gear → Arrange saves three named sets per world with ammunition and staff element. Missing or broken items prevent a partial change. The old device sets remain available for migration. Inventory has Recent and trade filters. Craft → All recipes searches both lists, with a craft-only toggle and batch quantities up to ten. Storage is used only when explicitly selected. Rich veins reward a metal pick. Meals show group benefits and can be eaten for a missing benefit at full health and food. Sprint uses distinct drain and recovery windows. Bedroll rests take three quiet seconds.

Open a furnishing to move it. The private preview goes through normal placement validation, preserving identity, inventory and production times on commit. Check a chart, bed or board for nearby production and bed counts. Water and roof proximity improve pen yields. Name animals in their pen, mulch soil with fibre and a herb, and replant from the harvest. Plants follow real elapsed time. The full npm test plus 28 Chromium touch layouts, naming, recipe search and crafting passed.

## 5.10 • Sight, sound and touch

Pause → Touch & visibility lets you adjust look and aim independently, dim the controls, increase warning contrast and drag visible movement, combat and dive buttons. Move controls → Reset restores the defaults for the active screen size and control preset. Portrait, landscape and different handedness keep separate layouts on that device. Rotation cancels a drag. If Safari changes the viewport size, the default layout stays usable until the previous size returns.

The camera pulls in when a trunk crosses the view. Rain darkens the ground. Sparks, drifting smoke, drips below thatch and dusk garden lights share one draw call within 16 m, capped at 48 or 96 points. Attack calls follow the enemy direction in stereo. Other sounds soften under cover and during warnings. Footsteps carry gear sounds and canopy drips linger after rain. Direct weather damage stays off.

A sentry follows simulation time through pauses. Sneak displays the distance to its pack and drawing its attention away gives a distraction cue. Ordinary supplies replenish after 15 minutes of real time. No boss, legendary reward, level requirement or new magic element is involved.

### Verification guide

Serve the production build using Node 24, `npm ci`, `npm run build` and `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist`. The tests use isolated browser profiles. Set `CHROME` to the Chromium executable and `WILDERLAND_URL` to override the server URL with a trailing slash.

| Command | Coverage |
| --- | --- |
| `npm test` | World transfer, map compaction, economy, construction, survival, combat, creature limits, environment, traversal, audio, rendering and multi-touch |
| `npm run test:touch` | Chromium layouts, camp, equipment, crafting, save recovery, control editor, underground travel and Gilded sentry |
| `npm run test:webkit` | WebKit layouts, camp, equipment, crafting, recovery and control editor with the matching Playwright WebKit installation |
| `npm run visuals` | Chromium combat views, terrain, weather, underwater, vegetation, ruins, caves, character motion and reflections |

The player profile used for the woodland sentry test only supplies a starting location on seed 732. The separate bait simulation runs a 14.4 second route on flat ground at 2.25 m/s. It checks that the animal investigates and feeds, never becomes aggressive and gives up its supplies without a hit. The population survey found 52 Gilded animals among 919 non-passive creatures. The streaming test peaked at nine resident animals.

### Release checks and practical limits

- TypeScript, Vite and the full local regression suite passed during 5.10. The production bundle is about 351 kB gzipped. Vite still warns about the single large JavaScript chunk.
- Chromium 156 and Linux WebKit 27.2 both passed the 28-layout matrix, changing equipment, crafting a snare, preserving a damaged world for recovery, opening the secondary checkpoint and moving, reloading, rotating and resetting controls. Chromium also tested multi-touch, water and entering, reloading and leaving a gallery.
- The 55-view Chromium sweep covered all five biomes. Median draws were 62, with a high of 74. Submitted triangles peaked at 161,631 in the sweep. These are individual render samples. A visual review caught a blocked waterfall view despite the old brightness check passing. Camera clipping now reserves space for the carved tablet. The route tests cover 134 passages and the new image check looks for both the shaded red hood and bright water. All eight cave and arch views passed the rerun. The four separate combat captures passed the guard, dodge, attack and portrait-control checks. Rerun the cave group with `node visuals.mjs --passages`.
- On seed 732, a touch-controlled traveller crossed the last few metres to a woodland pack while the guard patrolled. Health remained at 100 and the guard kept all 95 HP. Two oak heartwood, two bandages and six arrows transferred once. The cooldown and inventory survived reload. The route uses a prepared starting position. Other seeds can require a different approach around rocks, water and trees. Patrols use local steering, so a guard may detour or stall in crowded terrain.
- The 100 km survey now round-trips through a compact file as well as autosave. Files with over 1,024 explored cells need a reader that understands survey pages to recover all map detail. Keep older backups. A secondary checkpoint shares the same device and browser storage as the main save. Export a separate copy before clearing Safari data.
- No physical iPhone or iPad benchmark was run for this release. The [performance panel capture](review/Performance.jpg) recorded 1.1 average FPS in a shared Linux software renderer during concurrent tests. It verifies the report UI. For the 30 FPS target, record ten minutes on each device across dense woods, a wet settlement and a night encounter. Rotate, background Safari and resume. Compare p95 frame time with the 33.3 ms frame budget, and inspect the lowest two-second window.

[Gilded Reefwarden](review/Gilded.jpg) · [Approach](review/Sentry.jpg) · [Unseen reward](review/Unseen.jpg) · [Waterfall chamber](review/BehindSunbow.jpg) · [Coastal rain](review/Rain.jpg) · [Marsh falls](review/NorthFalls.jpg)
