# Wilderland Phase 1 verification

Archived baseline. See the [Phase 2 audit](PHASE2.md) for the current build.

## Review status

The player provisionally passed an earlier iPhone build. Physical frame times for the expanded biomes and stonework remain unmeasured. Final art acceptance, sustained FPS measurements and iPad verification remain open. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 46 modules, 209.90 kB compressed JavaScript. Vite warns about the 745.38 kB uncompressed bundle. |
| Landforms | Pass | Eight seeds reproduced terrace locations. Checked pool depths and dry lips, a wet and dry point on the tidal shelf, the flooded floor and lower exit of the sinkhole and the depth of the ravine. Confirmed the plume cycle, distance and shelter rules. |
| Weather | Pass | Eight seeds produced a first-day storm, a flash with delayed thunder, mist that thins at altitude and a nighttime aurora. Checked midnight continuity and suppressed rain and lightning in shelter. The standard and compact rain caps were 2,000 and 1,000 streaks. Chromium suppressed lightning with Reduce Motion enabled and restored it when disabled. Rain continued during the test. |
| Ambient animals | Pass | Checked 1,250 combinations of position and detail level against all three animal limits and the shared geometry capacity. Fish animation changed over time and reproduced after moving away and returning. Checked wet, sheltered, underwater and daytime behaviour. |
| Seeded watercourses | Pass | Checked 4,071 centreline samples on 103 courses in six seeds. Verified a sea-level mouth, monotone water heights, wading depths, two drops per course and repeatability after cache eviction. |
| Hidden places | Pass | Each tested seed has a drop over 18 m high and a dry tree site beside a submerged spring bed. Seed 732 has four falls in the starting window. Moving 3 km on both axes disposed of the large fall, its mist and bow. Checked finite grove positions, distance visibility and hiding while submerged. |
| Woodland density | Pass | In seed 732 the starting 49 chunks contain 1,083 woodland trees including 171 saplings. Before the stonework update there were 1,085 woodland trees. The new placement exclusions clear small approaches to the relics. |
| Environmental audio | Pass | Chromium rendered eight three-second 44.1 kHz stereo mixes using OfflineAudioContext. The mixes had distinct RMS levels, nonzero channel differences and peak amplitudes from 0.0540 to 0.1412 on a unit scale. The browser test checked no audio before a gesture, a running context after input and a saved mute setting after reload. These checks do not measure perceived loudness or playback on iPhone. |
| Underground travel | Pass | In a 1,230 m radius across six seeds, tested 134 cave routes (68 mountain, 38 sea, 22 crystal and six waterfall). Stepped into each, checked headroom along the centre, restored the underground layer and distinguished it from the roof at identical coordinates. Pushed against the far and side bounds and returned to the surface. Both diving probe directions retained 1.1 m depth approaching each sea entrance. |
| Stone arches | Pass | Checked 91 sampled arches across six seeds. The centre route remained open and contact with a representative support moved the player outside its collision radius. |
| Formation streaming | Pass | Tested deterministic site lists after eviction. Checked finite vertex data for the starting meshes, disposal after moving to a distant region and restoration of the starting count. |
| WebKit cave traversal | Pass | Linux WebKit entered each of the four default-seed cave types from the surface, reloaded in the chamber and exited with movement keys. Sea cave entry, reload and departure maintained 1.1 m depth. The starting fixtures are 25 cm outside the mouth. The test does not automate finding a cave from spawn. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals, three colour channels, four surface weights and all four river attributes. |
| Terrain texture | Pass | Verified both periodic axes at 256 points each within 1e-10. Compared all 65,536 baked RGB pixels with the source generator. The browser checked the loaded image. A separate context intercepted the image request and rendered the fallback terrain with visible grass. |
| Forest geometry | Pass | Checked finite attributes and texture coordinates on trunks and three crown types at both levels. Distant foliage uses only the opaque atlas region. Distant oak and willow vertex positions differ. |
| Distant visibility | Pass | A 48-object scene over 48 portrait and landscape views retained all 366 object-view pairs with sampled vertices in view, including 156 seen only in the mirrored projection. Rejected 1,921 pairs. Checked colour and matrix pairing, trunk counts, unchanged uploads while stationary and reset to zero. |
| Tree shade | Pass | Compared 40,000 texels across a grid shift and 32,400 more while streaming over x = 48 in seed 732, including 15,949 nonzero values. No mismatches. Reversed the sun direction, removed the test tree and verified that an unchanged camera and sun avoided a texture upload. |
| Terrain-aware shade | Pass | Compared 196,608 receiver heights with collision across three windows, including negative coordinates. Maximum error was under 0.000004 m. The darkest part of a reference crown landed 5.5 m uphill, 8 m on level ground and 16 m downhill with a 25% grade. Checked both shade channels, the midpoint of the blend and recentering during the transition. |
| Ground cover | Pass | A 625-tuft fixture retained all 341,757 visible vertex samples across 48 portrait and landscape views at rest and at two conservative bend extremes. Verified colour pairing, stable uploads, empty-buffer reset and retention of every root within 16, 13.5 and 11 m. |
| Plant placement | Pass | 1,419 dry-ground blooms matched reference IDs and coordinates in 162 cells across seeds 732 and 999. All 3,426 nearby entries matched across the x = 4 m handover. Tested eviction and return, trampling, timed recovery, both range transitions, and distinct finite geometry for all five herb forms. |
| Height sampling | Pass | The initial 25 cells used 625 height evaluations. Moving one cell east used another 125. Trampling and recovery required zero new heights. Previously, the three-sample floor function ran once for each of 320 candidates in a fresh cell, totalling 960 evaluations per cell. The new lattice uses 25. |
| Foot placement | Pass | 384 analytical reach, drop and ankle-angle checks across three grades and both legs. A further 2,280 planted ankle samples held steady to within 0.0000001 m on straight paths at four fixed speeds and three grades. This analytical check isolates the stance curve and leg solver. Turning and speed changes may still produce sliding. |
| Outer terrain | Pass | All 4,032 boundary coordinates and heights matched the terrain across six windows. Checked coarse heights against world generation, triangle winding, total projected area, and no buffer change on movement inside one tile. |
| Reflection scheduling | Pass | For 240 simulated frames each, stationary, slow-pan and rapid-pan cameras requested 41, 61 and 120 captures at normal detail and 21, 31 and 61 at compact detail. Verified immediate refresh on aspect ratio change, detail change and water re-entry. |
| Reflection clipping | Pass | A renderer stub at eye heights of 0.18, 1 and 7 m checked above-water and underwater projection and restoration of the sky, tree geometry, visibility and render target after normal and interrupted captures. |
| Ripple texture | Pass | Checked 128 samples along each periodic axis to 1e-10 and verified all 16,384 RGB texels against the source generator. The browser checked the loaded image. A separate context intercepted both PNGs and rendered with fallback textures. |
| Wake | Pass | Verified that the five-ring buffer emits only in water, retains the world location of older rings during movement, handles a change of heading and clears expired rings. The swimming render checks forward movement with at least two active rings. |
| Seabed continuity | Pass | All 86 shallow plant and rock transforms, colours and types in the test window matched during descent. Returning to the site reproduced all 188 underwater objects and their shading texture. Checked placement against the bed and water level, stable texture uploads and group visibility. |
| Water visibility | Pass | The camera aimed above the loaded terrain rejected water. A view across the lake retained a subset of the wet triangles. Holding the view avoided a second index upload. Looking away and back restored the same count. Two full camera orbits (24 angles each in portrait and landscape) retained all 15,181 intersecting triangle bounds. |
| Report analysis | Pass | Synthetic samples validated duration weighting and detection of low-FPS periods. Synthetic 64, 32 and 16 FPS segments checked the displayed average, lowest interval and P95, plus the 900-window export bound. |
| Shoreline | Pass | Checked 60,853 indexed wet triangle centroids against terrain elevation across four streamed windows, including 3,072 m from spawn. The index layout includes collapsed faces at cave mouths. Also checked empty-window reset. |
| Collision | Pass | 90 vertical Three.js raycasts matched the movement height calculation within 0.00001 m. |
| Streaming and repeatability | Pass | Four window changes including negative coordinates and a 3 km jump retained 49 meshes. Original resource list reproduced exactly on return. A different seed changed the terrain sample. |
| Biomes | Pass | Seed 732 contained trees, deposits and habitat samples for every biome in the initial loaded area. No progression flags exist. |
| Regeneration | Pass | All three timer types checked just before and at expiration. Browser loaded a save fixture with an expired and a live environmental entry, retaining only the latter. This test did not wait five real minutes for a flower. |
| Canvas projection | Pass | Checked 256 point projections across landscape and portrait, both camera ranges, multiple render scales, orientation swaps, resize and tablet dimensions. Verified the inverse projection, viewport and scissor, 1.5 megapixel cap and reuse of the drawing buffer. |
| Browser regression | Pass | Chromium with SwiftShader exercised simultaneous movement and orbit, jumping, pause and resume, portrait resize, and nighttime lighting. No page or console errors. |
| Performance panel | Pass | Chromium opened the regular pause panel with inspection enabled, checked that it fit at 667 × 320 and 390 × 844, toggled the in-game counter, downloaded non-empty JSON, resumed and verified the preference after reload. The [menu screenshot](review/Performance.jpg) shows a software renderer under concurrent test load. Those numbers do not estimate phone performance. |
| Map and saves | Pass | Discovery grew from 113 to 135 cells during movement. Named waypoint and exact player X/Z survived reload. Waypoint deletion persisted. A second seed used independent state. |
| Surface swimming | Pass | A legacy deep-water save in seed 812 at (31, −14) started at zero depth, hid Jump, showed Dive and allowed forward movement. Shore entry and exit were not separately timed. |
| Diving | Pass | In a portrait Chromium viewport, touch input on Dive submerged the player, forward input moved them underwater, reloading restored the saved depth and touch input on Rise returned them to the surface. An upward touch drag tilted the view toward the surface while keeping the camera between the bed and waterline. On ascent, the above-water tilt limit, land vegetation, wake and reflections returned. |
| Camera and bottom clearance | Pass | Simulated descent to the bottom, depth hold, ascent and a shallow-ground reset. Checked 160 underwater camera positions against the surface and seabed at the deep-water test location. These samples do not cover every bank shape. |

## Earlier environment CPU sample

`node environment-profile.mjs` ran on Node 24.22.3 in Cloud. It moves the observer around a nine-metre radius in seed 732. Each row uses 1,800 measured updates per detail setting after 240 warm-up updates. The script advances simulated time in fixed steps. It measures the JavaScript work for weather, nearby animals and the new site visibility and plume updates. It excludes drawing, uploads to the GPU, shader cost, Web Audio, terrain streaming and the rest of the frame.

| Route | Peak animals, standard / compact | Standard median / P95 | Compact median / P95 |
| --- | ---: | ---: | ---: |
| Inlet | 40 / 20 | 0.025 / 0.169 ms | 0.010 / 0.061 ms |
| Dive | 24 / 12 | 0.012 / 0.064 ms | 0.009 / 0.053 ms |
| Meadow | 32 / 16 | 0.022 / 0.086 ms | 0.010 / 0.045 ms |
| Springs | 16 / 8 | 0.013 / 0.065 ms | 0.007 / 0.013 ms |

These are single-run CPU samples. They vary with system load and cannot predict sustained FPS, battery use or thermal throttling on a phone.

## Earlier shade update timing

The renderer now spreads ordinary crown projection across six frames. At seven changes of sun direction or origin, both texture channels matched the synchronous version byte for byte. The previous field remained intact for each of the first five calls. An interrupted shift followed by an immediate refresh also matched.

Before the watercourse and forest changes, running `node shade-profile.mjs` on Node 24.22.3 in Cloud measured elapsed time inside the shade update function at two fixed positions in seed 732. Each row covers 144 sun changes after warmup. The six-frame version has 864 timed calls. This comparison uses the same terrain-aware calculation in both variants.

| Scene | Work per call | Median | 95th percentile |
| --- | --- | ---: | ---: |
| Meadows | Whole field | 5.25 ms | 9.27 ms |
| Meadows | One sixth | 0.88 ms | 2.28 ms |
| Woodland | Whole field | 5.45 ms | 10.72 ms |
| Woodland | One sixth | 0.72 ms | 2.89 ms |

The timing excludes GPU upload, drawing and movement across tile boundaries. First load and major changes use an immediate refresh. Spreading the work introduces a delay of five frames before a new field begins to blend. The results describe work scheduling on this Cloud host. They cannot establish a frame rate on iOS.

## Cave regression and scope

The first underwater crossing test exposed an unwanted rise to the surface. The swimmer’s forward clearance probe sampled the cliff above the opening before the body entered. Lower-layer sampling now starts when a probe passes through the mouth from the open side. The repeatable Linux test is `python cave_smoke.py`. The unmodified surface and upper cave routes use the exterior height field.

The default basin has a single cave behind the great waterfall. Additional mountain, sea and crystal chambers and arches occur in other basins. Each chamber has one way in and out. The collision tests follow the main routes. They cannot exclude clipping against decorative stones or abrupt camera shortening at the edges. The surface map has no underground floor plan.

## Environmental regression

The first render review exposed isolated wet triangles outside the thermal banks. The sculpted shoulder now extends beyond the last water vertex. The first ravine mesh showed repeated spikes. The revised walls use jointed blocks with sediment grain. A separate seed sweep exposed a raised ravine floor where the seed produced a low coast. The generator now lifts the flanks before cutting the channel. The camera checks a lower sight line at the steep new rims. A follow-up capture exposed the traveller’s hood and shoulders, but a very steep bank can still hide the lower body.

The visual harness fixes weather with the inspection flag so the same scene can be compared under rain, lightning and clear skies. The normal game uses saved time, day, elevation, location and seed. The lightning view holds the peak for capture. Real flashes decay within a second and are followed by delayed thunder. The Geyser view holds the plume during eruption. Real eruptions cycle every 21 seconds. The tests verify rendering state, animal counts and broad image properties. They cannot establish how convincing the motion looks on a physical phone.

## Five-biome audit

The default seed generated all five requested biomes. Tree and deposit counts cover the initial 49 chunks. Plant counts use 289 sampled 8 m cells. The habitat test sampled terrain at 4 m intervals. Habitat labels describe suitable land. The ambient wildlife system renders birds, fish, butterflies and dragonflies. It does not simulate all the animals named in the habitat data.

| Biome | Trees | Deposits | Plants sampled | Habitat detected |
| --- | ---: | --- | --- | --- |
| Meadows | 117 | 78 quartz | 372 buttercups | Hare grassland |
| Woodland | 1,083 | 56 copper | 735 bluebells | Deer cover |
| Mountains | 171 | 631 iron | 828 edelweiss | Ibex ledge |
| Marshlands | 65 | 21 bog iron | 106 cattails | Heron shallows |
| Coastlands | 42 | 55 salt | 165 sea thrift | Gull nesting ground |

Linux WebKit travelled from a fresh spawn through Meadows, Coastlands, Marshlands, Woodland and Mountains in one continuous session with keyboard input. The test used the default seed and no position injection. Run `python biome_smoke.py` to repeat the route. This covers one starting region.

## Landscape diversity

Node checked 49 non-overlapping 40 m windows on seed 732. The 667 new patches had unique IDs, correct biome assignments and roots on dry terrain. The area covers the initial region and includes both sides of the coordinate axes. Counts are for groups of plants or stones, not individual flowers or crystals.

| Biome | New patches in sample |
| --- | --- |
| [Meadows](review/Bramble.jpg) | 88 field poppies and 36 blackberries |
| [Woodland](review/Caps.jpg) | 102 copper caps and 132 bilberries |
| [Mountains](review/Alpine.jpg) | 76 amethyst clusters and 55 golden saxifrage |
| [Marshlands](review/Sedge.jpg) | 29 water irises and 27 cotton sedges |
| [Coastlands](review/Dune.jpg) | 48 shell beds and 74 sea holly |

A separate scan repeated this area in seeds 0, 1, −505, 31, 42, 354, 732 and 9031. All ten varieties appeared on each seed. The largest window contained 57 patches of all types combined. Placement outside sampled regions can vary.

The tests checked finite geometry and a ceiling of 500 triangles per patch. They also checked local 3D queries for existing resources, vertical distance, streaming away and back, and simulated removal, save round-trip and timer expiry for all ten types. These tests manipulate saved changes directly. There is no harvesting or skill system. The compressed JavaScript grew by 2.44 kB over the underwater ruins build.

The [five Chromium views](review/diversity.json) check the corresponding pair of instance counts and nearby resource labels in each biome. The visual tests use software rendering. A passing test cannot establish sustained mobile frame rates.

## Submerged ruins

The [two Chromium captures from the submerged ruins build](review/drowned.json) used 960 × 540 and the gameplay camera. The counts are single frames from software rendering. They provide no measurement of sustained iPhone or iPad performance.

| View | Triangles in ruin | Main triangles | Main draws |
| --- | ---: | ---: | ---: |
| [Drowned gateway](review/DrownedGate.jpg) | 2,102 | 35,236 | 18 |
| [Flooded courtyard](review/FloodCourt.jpg) | 2,792 | 35,214 | 18 |

Node found 38 gateways and 68 courtyards in 392 basins across eight seeds. The checks cover depth clearance, separation from caves, seafloor contact at each pier, collision below the tops and free passage above. All 38 gateways retained dive depth along 76 centreline samples each. Tests also cover visibility above and below water, deterministic meshes and disposal.

Linux WebKit also crossed the default gateway at 8.15 m depth, reloaded between the piers, continued through and returned to the surface. The test starts near the submerged site and uses keyboard input in a touch-enabled context. Run `python drowned_smoke.py` to reproduce it.

## Stonework regression

The focused Chromium run for the six land sites used the production build at 960 × 540 and the regular third-person camera. Each view checked the expected nearby mesh, the biome, scene and reflection state, browser errors, luminance and contrast. The automated test cannot judge whether a discovery feels subtle. The checked-in images allow visual review. The statue is partly hidden by pine branches on approach. The carving is easiest to see in oblique light and the stairway ends in the hillside.

| View | Triangles in the stonework mesh | Triangles in sampled main frame | Main draws |
| --- | ---: | ---: | ---: |
| [Worn steps](review/OldSteps.jpg) | 1,382 | 195,747 | 68 |
| [Carved stag](review/Hart.jpg) | 802 | 111,803 | 49 |
| [Hooded figure](review/Keeper.jpg) | 1,902 | 176,400 | 56 |
| [Field wall and hand mill](review/GrindingStone.jpg) | 1,378 | 110,397 | 47 |
| [Shore stone](review/HighWater.jpg) | 512 | 134,955 | 60 |
| [Dry channel](review/DryChannel.jpg) | 684 | 112,399 | 49 |

The main counts include the rest of the world and any scheduled shadow work. Each site is a single mesh. These sample counts cannot establish device frame rates. Run `npm run visuals -- --traces` to refresh these views and [the focused data](review/traces.json). The full GitHub Actions run captures all 52 scenarios.

- Node checked 392 basins across eight seeds. The sample contained 76 stairways, 78 carvings, 86 statues, 43 dry channels, 10 shore stones and 37 hand mills. Tests checked 747 tread centres, the clear walking line, blocking at stone bases, minimum site spacing from spawn, cave separation, deterministic reconstruction and mesh disposal after leaving. The post and chipped step ends share their positions with the movement code. Checks also cover offshore depth, both corners between the wall and mill, descending channel sections and the walking surface at each joint. A separate comparison with [the first stonework release](https://github.com/Harrisonxaph/wilderland/tree/cc016d4) matched all original site fields for 240 sites in the same eight seeds.
- Linux WebKit entered the steps from below, climbed, reloaded mid-stair and walked back down. The sampled walking surface was 15.007 m below the flight, 16.138 m before and after reload, 17.408 m above the flight and 15.052 m on return. The test used keyboard movement in a touch-enabled context. Use `python steps_smoke.py` to reproduce it. This test begins near the first tread and does not automate discovery from spawn.
- Linux WebKit also rendered two camera angles at each of the hand mill, shore stone and dry channel sites during development. These checks used software rendering.
- Before the stonework updates the compressed JavaScript was 198.81 kB. Together the eight discoveries add about 8.65 kB compressed and no external art files.

## Previous graphics baseline

The following 39 checked-in Chromium captures and counts are retained from [the weather and wildlife build](https://github.com/Harrisonxaph/wilderland/tree/2f7d87f/review). GitHub Actions runs the complete set on the committed code. The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. SwiftShader captured all five biomes, a moving surface swimmer, two underwater views, a moonlit coast, a turned lake view and a running pose at 960 × 540, plus a 390 × 844 frontal portrait. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Main triangles | Main draws | Distant objects submitted / loaded | Grass submitted / loaded | Water triangles submitted / loaded | Reflection triangles | Reflection draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Buttercups](review/Buttercups.jpg) | 104,086 | 44 | 298 / 1,026 | 2,615 / 6,425 | 2,944 / 11,543 | 62,461 | 31 |
| [Compact](review/Compact.jpg) | 96,689 | 44 | 298 / 1,026 | 1,527 / 6,425 | 2,944 / 11,543 | 62,461 | 31 |
| [Geyser](review/Geyser.jpg) | 94,379 | 46 | 255 / 1,169 | 368 / 3,817 | 6,842 / 15,002 | 50,055 | 27 |
| [Sinkhole](review/Sinkhole.jpg) | 98,086 | 42 | 334 / 970 | 447 / 3,604 | 109 / 16,942 | 70,395 | 32 |
| [Ravine](review/Ravine.jpg) | 96,314 | 49 | 197 / 852 | 781 / 4,038 | 4,230 / 15,997 | 62,577 | 38 |
| [RockPools](review/RockPools.jpg) | 127,381 | 52 | 295 / 788 | 0 / 826 | 1,903 / 14,332 | 95,253 | 38 |
| [Lightning](review/Lightning.jpg) | 102,668 | 51 | 333 / 1,048 | 589 / 3,875 | 6,562 / 16,644 | 70,071 | 35 |
| [Aurora](review/Aurora.jpg) | 74,580 | 33 | 0 / 860 | 0 / 0 | 0 / 10,546 | 47,244 | 23 |
| [MorningFog](review/MorningFog.jpg) | 120,942 | 59 | 353 / 1,050 | 2,056 / 5,877 | 3,496 / 14,227 | 66,549 | 34 |
| [Rain](review/Rain.jpg) | 102,272 | 50 | 334 / 1,048 | 589 / 3,875 | 6,562 / 16,644 | 70,139 | 35 |
| [Gulls](review/Gulls.jpg) | 88,206 | 46 | 162 / 826 | 497 / 3,406 | 5,073 / 10,792 | 56,084 | 33 |
| [Sunbow](review/Sunbow.jpg) | 99,946 | 50 | 323 / 1,064 | 931 / 4,434 | 1,642 / 14,227 | 49,008 | 30 |
| [Glimmerwood](review/Glimmerwood.jpg) | 139,508 | 53 | 296 / 771 | 1,422 / 4,725 | 2,618 / 10,736 | 98,905 | 40 |
| [CrystalCavern](review/CrystalCavern.jpg) | 24,730 | 4 | 0 / 688 | 0 / 707 | 0 / 18,884 | 0 | 0 |
| [BehindSunbow](review/BehindSunbow.jpg) | 100,107 | 59 | 230 / 1,039 | 308 / 1,405 | 4,266 / 14,007 | 54,326 | 34 |
| [SeaCave](review/SeaCave.jpg) | 21,274 | 5 | 0 / 687 | 0 / 4,608 | 0 / 21,799 | 0 | 0 |
| [SeaDive](review/SeaDive.jpg) | 40,432 | 17 | 0 / 691 | 0 / 0 | 0 / 21,799 | 0 | 0 |
| [MountainMouth](review/MountainMouth.jpg) | 110,897 | 46 | 294 / 918 | 1,245 / 4,768 | 4,697 / 12,422 | 62,863 | 36 |
| [MountainCave](review/MountainCave.jpg) | 20,264 | 4 | 0 / 861 | 0 / 2,069 | 0 / 12,422 | 0 | 0 |
| [SeaMouth](review/SeaMouth.jpg) | 95,693 | 49 | 225 / 699 | 90 / 3,037 | 5,325 / 21,452 | 69,649 | 36 |
| [SeaArch](review/SeaArch.jpg) | 102,302 | 48 | 302 / 844 | 0 / 860 | 2,624 / 10,792 | 97,294 | 41 |
| [NorthFalls](review/NorthFalls.jpg) | 150,073 | 59 | 293 / 936 | 1,378 / 4,763 | 5,861 / 13,460 | 68,383 | 34 |
| [SouthFalls](review/SouthFalls.jpg) | 121,171 | 65 | 281 / 1,067 | 1,348 / 4,877 | 1,795 / 14,227 | 60,853 | 36 |
| [RiverMouth](review/RiverMouth.jpg) | 115,062 | 58 | 343 / 1,048 | 637 / 3,875 | 6,562 / 16,644 | 71,965 | 39 |
| [SurfaceLight](review/SurfaceLight.jpg) | 18,998 | 17 | 0 / 992 | 0 / 0 | 0 / 16,644 | 0 | 0 |
| [Swim](review/Swim.jpg) | 114,560 | 63 | 323 / 1,022 | 125 / 2,679 | 6,103 / 16,644 | 71,572 | 38 |
| [Underwater](review/Underwater.jpg) | 23,092 | 16 | 0 / 989 | 0 / 0 | 0 / 16,644 | 0 | 0 |
| [Traveller](review/Traveller.jpg) | 79,071 | 48 | 94 / 1,050 | 883 / 5,877 | 305 / 14,227 | 39,508 | 26 |
| [Meadows](review/Meadows.jpg) | 120,942 | 59 | 353 / 1,050 | 2,056 / 5,877 | 3,496 / 14,227 | 66,549 | 34 |
| [Mountains](review/Mountains.jpg) | 127,177 | 55 | 204 / 860 | 0 / 0 | 2,913 / 10,546 | 47,244 | 23 |
| [LakeTurn](review/LakeTurn.jpg) | 103,481 | 54 | 236 / 1,048 | 466 / 3,875 | 7,105 / 16,644 | 62,388 | 35 |
| [Woodland](review/Woodland.jpg) | 158,835 | 60 | 254 / 837 | 2,484 / 6,255 | 1,663 / 10,792 | 58,086 | 33 |
| [Coastlands](review/Coastlands.jpg) | 122,164 | 64 | 342 / 1,040 | 637 / 3,875 | 6,562 / 16,644 | 71,965 | 39 |
| [Marshlands](review/Marshlands.jpg) | 141,012 | 63 | 300 / 945 | 1,544 / 4,284 | 3,766 / 16,644 | 66,140 | 33 |
| [Moonlight](review/Moonlight.jpg) | 114,918 | 57 | 343 / 1,048 | 637 / 3,875 | 6,562 / 16,644 | 71,965 | 39 |
| [Stride](review/Stride.jpg) | 118,408 | 59 | 356 / 1,050 | 1,721 / 5,877 | 3,496 / 14,227 | 66,685 | 32 |
| [Edelweiss](review/Edelweiss.jpg) | 164,904 | 58 | 278 / 864 | 1,487 / 3,679 | 3,060 / 10,525 | 60,212 | 28 |
| [Boughs](review/Boughs.jpg) | 123,768 | 53 | 363 / 1,034 | 2,254 / 6,599 | 4,327 / 11,543 | 68,281 | 32 |
| [Turned](review/Turned.jpg) | 113,544 | 50 | 308 / 1,034 | 2,151 / 6,599 | 2,723 / 11,543 | 58,470 | 29 |

The Sunbow and Glimmerwood images use normal camera controls and local position fixtures. A daylight approach shows the bow against the great fall. A dusk approach shows the illuminated blossom and woodland spring. NorthFalls and SouthFalls check that a wading player has visible water, active wake rings and a bed below the surface. RiverMouth checks that the bank batches contain both driftwood and rocks. The harness does not score rainbow shape, check every possible camera angle or assess audio quality.

Boughs and Turned use the same location and afternoon light, with the camera rotated by 0.82 radians. The first sight line crosses an oak trunk. The traveller remains visible beneath the canopy and the ground stays shaded. The second view shows the trunk beside the traveller. Dithering can be seen along some nearby leaf edges. The stills do not rule out flicker in motion.

Buttercups and Compact use the same seeded meadow, position, yaw and camera tilt. Only the ground cover radius is pinned by the inspection URL. At 11 m the renderer submitted 1,527 tufts compared with 2,615 at 16 m, a reduction of 41.6%. Both used the same 6,425 loaded tufts. The Edelweiss view checks the alpine plant on a snowy slope below the summit. The higher Mountains capture tests a bare summit.

Across the thirty-nine views, the renderer submitted 9,200 of 36,839 candidate distant trees and deposits and 33,273 of 141,647 loaded grass tufts. The camera check retains extra trees that might appear in the reflection. The submerged camera skips all terrestrial batches.

The [previous capture set](https://github.com/Harrisonxaph/wilderland/blob/9f8f186/review/results.json) shares thirty scenarios with this run. Across those scenarios the earlier run submitted 2,981,839 main triangles and 1358 main draws. This run submitted 2,987,108 triangles (+0.2%) and 1381 draws (+1.7%). These samples include different phases of adaptive detail, shadow refresh and animation. They do not measure pixel cost, CPU work on shade refresh, battery consumption or sustained performance.

The graphics harness checks for thirteen bones, non-empty reflection passes when water is visible, meadow oak and flower, woodland fern, alpine gravel, marsh cattail and willow instances plus nighttime lighting. During a sideways run it also checks changes in spine, neck and knee angles across five frames. The samples use Three.js renderer.info for the current main view including any shadow work and the most recent offscreen view. A separate shoreline capture drags the camera by 1.05 radians and waits for a new reflection at full confidence. Capture frequency depends on camera motion and the detail tier. Reflection counts describe one offscreen frame, not an average across the run. Raw data is in review/results.json. For the running and swimming captures the sampled position can differ slightly from the frame saved by the browser. The main totals already include water. The portrait view includes visible water and a reflection pass. The three submerged views switch to a separate surface underside and omit planar reflections. Looking inward from the mountain, crystal and sea chambers also skips the outdoor scene and mirror when the entrance is outside the frustum. The cave pool renders separately from the outdoor water count. These figures measure scene submissions and cannot establish the sustained frame rate.

## Earlier Linux WebKit run

Playwright 1.62.0 ran WebKit 26.5 with WebGL 2 and software rendering in Cloud. In a touch-enabled context, the swimmer moved forward in landscape, dived, changed between 844 × 390 and 390 × 844 seven times, then surfaced in portrait. All seven immediate screenshots had visible scene contrast. The measured contrast ranged from 16.4 to 34.7 on the test scale. The three settled captures also passed. The pause panel fit portrait and short landscape layouts. Web Audio ran during the dive. Tapping the sound switch muted the game setting. Resuming with Show FPS enabled displayed the counter. The browser reported no console or page errors. See [swimming](review/WebKitSwim.jpg), [diving](review/WebKitDive.jpg) and [surfacing](review/WebKitRise.jpg). These images are separate from the 39 Chromium samples.

An earlier WebKit check found a transient blank canvas with the HUD still visible immediately after a viewport swap. A six-swap diagnostic saw five blank immediate captures before the change. With the reusable buffer all 18 samples contained image detail, sampled immediately and at two later frame thresholds for each swap. The repository's webkit_smoke.py retains the seven-swap regression. Screenshot sampling cannot rule out every transient frame. A change that needs a larger allocation can still clear the canvas.

## Physical device assessment

**iPhone playability received a provisional pass.** The player reported smooth play with no noticeable sudden frame rate drops and asked to count that as a pass for now. This is firsthand evidence on the build available before the updated shade, FPS panel, environmental audio, caves and stone arches. No numeric FPS, model, session length or exported report was supplied. An earlier check mentioned tree shade appearing later than expected.

Sustained 30 FPS remains unmeasured on iPhone and iPad. No iPad playtest was reported. Linux WebKit and Chromium use software rendering here and cannot establish iOS GPU throughput or thermal stability. Final visual acceptance also remains open.

The next device comparison can use the regular pause menu and its optional live display. Walk the stairs in both directions and orbit the two carved pieces. Spend at least a full day cycle on a coast with water in view, then repeat in woodland. Include dense rain, a lightning event, a dive and the night sky. Check Reduce Motion with active weather. Save the performance report from each device and record the model, OS, orientation and power mode. Cross a cave entrance at the surface and underwater, reload below the roof and look back towards the light. Listen to the transition from the river mouth to the falls. Check the grove at dusk, then check shadows when turning under a tree and approaching one on a slope, then traverse the five biomes, cross tile boundaries, swim above and below water and rotate the device. An exported report from two six-minute cycles can quantify frame times. Device model, OS, power mode and thermal conditions are useful context.
