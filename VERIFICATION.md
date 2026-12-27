# Wilderland Phase 1 verification

## Review status

The player provisionally passed the iPhone playtest. Final art acceptance, sustained FPS measurements and iPad verification remain open. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 35 modules, 185.00 kB compressed JavaScript. Vite warns about the 681.89 kB uncompressed bundle. |
| Seeded watercourses | Pass | Checked 4,071 centreline samples on 103 courses in six seeds. Verified a sea-level mouth, monotone water heights, wading depths, two drops per course and repeatability after cache eviction. |
| Hidden places | Pass | Each tested seed has a drop over 18 m high and a dry tree site beside a submerged spring bed. Seed 732 has four falls in the starting window. Moving 3 km on both axes disposed of the large fall, its mist and bow. Checked finite grove positions, distance visibility and hiding while submerged. |
| Woodland density | Pass | In seed 732 the starting 49 chunks contain 1,096 woodland trees including 180 saplings. The previous build had 944. Channels and the woodland opening remove some former tree sites. |
| Environmental audio | Pass | Chromium rendered seven three-second 44.1 kHz stereo mixes using OfflineAudioContext. The mixes had distinct RMS levels, nonzero channel differences and peak amplitudes from 0.0498 to 0.1401 on a unit scale. The browser test checked no audio before a gesture, a running context after input and a saved mute setting after reload. These checks do not measure perceived loudness or playback on iPhone. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals, three colour channels, four surface weights and all four river attributes. |
| Terrain texture | Pass | Verified both periodic axes at 256 points each within 1e-10. Compared all 65,536 baked RGB pixels with the source generator. The browser checked the loaded image. A separate context intercepted the image request and rendered the fallback terrain with visible grass. |
| Forest geometry | Pass | Checked finite attributes and texture coordinates on trunks and three crown types at both levels. Distant foliage uses only the opaque atlas region. Distant oak and willow vertex positions differ. |
| Distant visibility | Pass | A 48-object scene over 48 portrait and landscape views retained all 366 object-view pairs with sampled vertices in view, including 156 seen only in the mirrored projection. Rejected 1,921 pairs. Checked colour and matrix pairing, trunk counts, unchanged uploads while stationary and reset to zero. |
| Tree shade | Pass | Compared 40,000 texels across a grid shift and 32,400 more while streaming over x = 48 in seed 732, including 16,013 nonzero values. No mismatches. Reversed the sun direction, removed the test tree and verified that an unchanged camera and sun avoided a texture upload. |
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
| Water visibility | Pass | The camera aimed above the loaded terrain rejected water. A view across the lake retained a subset of the wet triangles. Holding the view avoided a second index upload. Looking away and back restored the same count. Two full camera orbits (24 angles each in portrait and landscape) retained all 15,391 intersecting triangle bounds. |
| Report analysis | Pass | Synthetic samples validated duration weighting and detection of low-FPS periods. Synthetic 64, 32 and 16 FPS segments checked the displayed average, lowest interval and P95, plus the 900-window export bound. |
| Shoreline | Pass | Checked 61,660 wet triangle centroids against terrain elevation across four streamed windows, including 3,072 m from spawn. Also checked empty-window reset. |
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

## Graphics regression

The checked-in Chromium captures use the updated environments and six-frame shade schedule. The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. SwiftShader captured all five biomes, a moving surface swimmer, two underwater views, a moonlit coast, a turned lake view and a running pose at 960 × 540, plus a 390 × 844 frontal portrait. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Main triangles | Main draws | Distant objects submitted / loaded | Grass submitted / loaded | Water triangles submitted / loaded | Reflection triangles | Reflection draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Buttercups](review/Buttercups.jpg) | 100,879 | 42 | 302 / 1,073 | 2,615 / 6,425 | 3,351 / 11,919 | 59,031 | 30 |
| [Compact](review/Compact.jpg) | 93,482 | 42 | 302 / 1,073 | 1,527 / 6,425 | 3,351 / 11,919 | 59,031 | 30 |
| [Sunbow](review/Sunbow.jpg) | 79,212 | 43 | 346 / 1,128 | 931 / 4,434 | 1,575 / 14,603 | 49,445 | 29 |
| [Glimmerwood](review/Glimmerwood.jpg) | 137,205 | 52 | 307 / 804 | 1,422 / 4,725 | 2,764 / 11,232 | 96,372 | 39 |
| [NorthFalls](review/NorthFalls.jpg) | 147,874 | 57 | 296 / 940 | 1,378 / 4,763 | 5,849 / 13,836 | 66,340 | 33 |
| [SouthFalls](review/SouthFalls.jpg) | 100,656 | 58 | 316 / 1,124 | 1,348 / 4,877 | 1,663 / 14,603 | 52,290 | 33 |
| [RiverMouth](review/RiverMouth.jpg) | 111,200 | 55 | 330 / 1,071 | 637 / 3,875 | 6,889 / 17,020 | 68,020 | 37 |
| [SurfaceLight](review/SurfaceLight.jpg) | 18,818 | 16 | 0 / 1,008 | 0 / 0 | 0 / 17,020 | 0 | 0 |
| [Swim](review/Swim.jpg) | 108,073 | 59 | 311 / 1,042 | 125 / 2,679 | 6,128 / 17,020 | 65,522 | 35 |
| [Underwater](review/Underwater.jpg) | 22,912 | 15 | 0 / 1,005 | 0 / 0 | 0 / 17,020 | 0 | 0 |
| [Traveller](review/Traveller.jpg) | 81,338 | 47 | 97 / 1,083 | 883 / 5,877 | 305 / 14,603 | 36,902 | 24 |
| [Meadows](review/Meadows.jpg) | 118,329 | 57 | 348 / 1,086 | 2,056 / 5,877 | 3,665 / 14,603 | 64,011 | 33 |
| [Mountains](review/Mountains.jpg) | 123,770 | 50 | 200 / 844 | 0 / 0 | 2,913 / 10,748 | 45,473 | 22 |
| [LakeTurn](review/LakeTurn.jpg) | 84,924 | 43 | 223 / 1,071 | 466 / 3,875 | 7,502 / 17,020 | 55,242 | 32 |
| [Woodland](review/Woodland.jpg) | 153,484 | 56 | 265 / 861 | 2,490 / 5,430 | 1,663 / 11,304 | 53,349 | 31 |
| [Coastlands](review/Coastlands.jpg) | 111,200 | 55 | 330 / 1,071 | 637 / 3,875 | 6,889 / 17,020 | 68,020 | 37 |
| [Marshlands](review/Marshlands.jpg) | 138,923 | 61 | 306 / 948 | 1,544 / 4,284 | 3,700 / 17,020 | 64,301 | 32 |
| [Moonlight](review/Moonlight.jpg) | 111,200 | 55 | 330 / 1,071 | 637 / 3,875 | 6,889 / 17,020 | 68,020 | 37 |
| [Stride](review/Stride.jpg) | 115,863 | 57 | 352 / 1,086 | 1,721 / 5,877 | 3,665 / 14,603 | 64,215 | 31 |
| [Edelweiss](review/Edelweiss.jpg) | 162,026 | 54 | 289 / 871 | 1,487 / 3,679 | 3,060 / 10,703 | 58,948 | 27 |
| [Boughs](review/Boughs.jpg) | 124,106 | 52 | 366 / 1,092 | 2,254 / 6,599 | 4,654 / 11,919 | 68,516 | 32 |
| [Turned](review/Turned.jpg) | 110,375 | 48 | 312 / 1,092 | 2,151 / 6,599 | 3,168 / 11,919 | 55,040 | 28 |

The Sunbow and Glimmerwood images use normal camera controls and local position fixtures. A daylight approach shows the bow against the great fall. A dusk approach shows the illuminated blossom and woodland spring. NorthFalls and SouthFalls check that a wading player has visible water, active wake rings and a bed below the surface. RiverMouth checks that the bank batches contain both driftwood and rocks. The harness does not score rainbow shape, check every possible camera angle or assess audio quality.

Boughs and Turned use the same location and afternoon light, with the camera rotated by 0.82 radians. The first sight line crosses an oak trunk. The traveller remains visible beneath the canopy and the ground stays shaded. The second view shows the trunk beside the traveller. Dithering can be seen along some nearby leaf edges. The stills do not rule out flicker in motion.

Buttercups and Compact use the same seeded meadow, position, yaw and camera tilt. Only the ground cover radius is pinned by the inspection URL. At 11 m the renderer submitted 1,527 tufts compared with 2,615 at 16 m, a reduction of 41.6%. Both used the same 6,425 loaded tufts. The Edelweiss view checks the alpine plant on a snowy slope below the summit. The higher Mountains capture tests a bare summit.

Across the twenty-two views, the renderer submitted 5,928 of 22,444 candidate distant trees and deposits and 26,309 of 94,050 loaded grass tufts. The camera check retains extra trees that might appear in the reflection. The submerged camera skips all terrestrial batches.

The [previous capture set](https://github.com/Harrisonxaph/wilderland/blob/c96e48c/review/results.json) shares seventeen scenarios with this run. Across those scenarios the earlier run submitted 1,564,620 main triangles and 759 main draws. This run submitted 1,779,702 triangles (+13.7%) and 809 draws (+6.6%). These samples include different phases of adaptive detail, shadow refresh and animation. They do not measure pixel cost, CPU work on shade refresh, battery consumption or sustained performance.

The graphics harness checks for thirteen bones, non-empty reflection passes when water is visible, meadow oak and flower, woodland fern, alpine gravel, marsh cattail and willow instances plus nighttime lighting. During a sideways run it also checks changes in spine, neck and knee angles across five frames. The samples use Three.js renderer.info for the current main view including any shadow work and the most recent offscreen view. A separate shoreline capture drags the camera by 1.05 radians and waits for a new reflection at full confidence. Capture frequency depends on camera motion and the detail tier. Reflection counts describe one offscreen frame, not an average across the run. Raw data is in review/results.json. For the running and swimming captures the sampled position can differ slightly from the frame saved by the browser. The main totals already include water. The portrait view includes visible water and a reflection pass. The two submerged views switch to a separate surface underside and omit planar reflections. These figures measure scene submissions and cannot establish the sustained frame rate.

## Separate Linux WebKit run

Playwright 1.62.0 ran WebKit 26.5 with WebGL 2 and software rendering in Cloud. In a touch-enabled context, the swimmer moved forward in landscape, dived, changed between 844 × 390 and 390 × 844 seven times, then surfaced in portrait. All seven immediate screenshots had visible scene contrast. The three settled captures also passed. The pause panel fit portrait and short landscape layouts. Web Audio ran during the dive. Tapping the sound switch muted the game setting. Resuming with Show FPS enabled displayed the counter. The browser reported no console or page errors. See [swimming](review/WebKitSwim.jpg), [diving](review/WebKitDive.jpg) and [surfacing](review/WebKitRise.jpg). These images are separate from the twenty-two Chromium samples.

An earlier WebKit check found a transient blank canvas with the HUD still visible immediately after a viewport swap. A six-swap diagnostic saw five blank immediate captures before the change. With the reusable buffer all 18 samples contained image detail, sampled immediately and at two later frame thresholds for each swap. The repository's webkit_smoke.py retains the seven-swap regression. Screenshot sampling cannot rule out every transient frame. A change that needs a larger allocation can still clear the canvas.

## Physical device assessment

**iPhone playability received a provisional pass.** The player reported smooth play with no noticeable sudden frame rate drops and asked to count that as a pass for now. This is firsthand evidence on the build available before the updated shade, FPS panel, environmental audio and new landscapes. No numeric FPS, model, session length or exported report was supplied. An earlier check mentioned tree shade appearing later than expected.

Sustained 30 FPS remains unmeasured on iPhone and iPad. No iPad playtest was reported. Linux WebKit and Chromium use software rendering here and cannot establish iOS GPU throughput or thermal stability. Final visual acceptance also remains open.

The next device comparison can use the regular pause menu and its optional live display. Listen to the transition from the river mouth to the falls. Check the grove at dusk, then check shadows when turning under a tree and approaching one on a slope, then traverse the five biomes, cross tile boundaries, swim above and below water and rotate the device. An exported report from two six-minute cycles can quantify frame times. Device model, OS, power mode and thermal conditions are useful context.
