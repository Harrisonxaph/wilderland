# Wilderland Phase 1 verification

## Review status

Phase 1 remains open for art and mobile performance acceptance. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 26 modules, 172.35 kB compressed JavaScript. Vite warns about the 650.49 kB uncompressed bundle. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals, three colour channels and four surface weights. |
| Terrain texture | Pass | Verified both periodic axes at 256 points each within 1e-10. Compared all 65,536 baked RGB pixels with the source generator. The browser checked the loaded image. A separate context intercepted the image request and rendered the fallback terrain with visible grass. |
| Forest geometry | Pass | Checked finite attributes and texture coordinates on trunks and three crown types at both levels. Distant foliage uses only the opaque atlas region. Distant oak and willow vertex positions differ. |
| Distant visibility | Pass | A 48-object scene over 48 portrait and landscape views retained all 366 object-view pairs with sampled vertices in view, including 156 seen only in the mirrored projection. Rejected 1,921 pairs. Checked colour and matrix pairing, trunk counts, unchanged uploads while stationary and reset to zero. |
| Tree shade | Pass | Compared 40,000 texels across a grid shift and 32,400 more while streaming over x = 48 in seed 732, including 15,519 nonzero values. No mismatches. Reversed the sun direction, removed the test tree and verified that an unchanged camera and sun avoided a texture upload. |
| Ground cover | Pass | A 625-tuft fixture retained all 341,686 visible vertex samples at rest and both wind extremes across 48 portrait and landscape views. Matrix and colour pairing, stable frame uploads and empty-buffer reset also passed. |
| Foot placement | Pass | 384 analytical reach, drop and ankle-angle checks across three grades and both legs. A further 2,280 planted ankle samples held steady to within 0.0000001 m on straight paths at four fixed speeds and three grades. This analytical check isolates the stance curve and leg solver. Turning and speed changes may still produce sliding. |
| Outer terrain | Pass | All 4,032 boundary coordinates and heights matched the terrain across six windows. Checked coarse heights against world generation, triangle winding, total projected area, and no buffer change on movement inside one tile. |
| Reflection scheduling | Pass | For 240 simulated frames each, stationary, slow-pan and rapid-pan cameras requested 41, 61 and 120 captures at normal detail and 21, 31 and 61 at compact detail. Verified immediate refresh on aspect ratio change, detail change and water re-entry. |
| Reflection clipping | Pass | A renderer stub at eye heights of 0.18, 1 and 7 m checked above-water and underwater projection and restoration of the sky, tree geometry, visibility and render target after normal and interrupted captures. |
| Water visibility | Pass | The camera aimed above the loaded terrain rejected water. A view across the lake retained a subset of the wet triangles. Holding the view avoided a second index upload. Looking away and back restored the same count. Two full camera orbits (24 angles each in portrait and landscape) retained all 9,698 intersecting triangle bounds. |
| Report analysis | Pass | Synthetic samples validated duration weighting and detection of low-FPS periods. No physical-device data is included. |
| Shoreline | Pass | Checked 58,380 wet triangle centroids against terrain elevation across four streamed windows, including 3,072 m from spawn. Also checked empty-window reset. |
| Collision | Pass | 90 vertical Three.js raycasts matched the movement height calculation within 0.00001 m. |
| Streaming and repeatability | Pass | Four window changes including negative coordinates and a 3 km jump retained 49 meshes. Original resource list reproduced exactly on return. A different seed changed the terrain sample. |
| Biomes | Pass | Seed 732 contained trees, deposits and habitat samples for every biome in the initial loaded area. No progression flags exist. |
| Regeneration | Pass | All three timer types checked just before and at expiration. Browser loaded a save fixture with an expired and a live environmental entry, retaining only the latter. This test did not wait five real minutes for a flower. |
| Browser regression | Pass | Chromium with SwiftShader exercised simultaneous movement and orbit, jumping, pause and resume, portrait resize, and nighttime lighting. No page or console errors. |
| Map and saves | Pass | Discovery grew from 113 to 135 cells during movement. Named waypoint and exact player X/Z survived reload. Waypoint deletion persisted. A second seed used independent state. |
| Surface swimming | Pass | A legacy deep-water save in seed 812 at (31, −14) started at zero depth, hid Jump, showed Dive and allowed forward movement. Shore entry and exit were not separately timed. |
| Diving | Pass | In a portrait Chromium viewport, touch input on Dive submerged the player, forward input moved them underwater, reloading restored the saved depth and touch input on Rise returned them to the surface. The underwater camera was below zero, the reflection pass was disabled and the water surface returned on ascent. |
| Camera and bottom clearance | Pass | Simulated descent to the bottom, depth hold, ascent and a shallow-ground reset. Checked 128 underwater camera positions against the surface and seabed at the deep-water test location. These samples do not cover every bank shape. |

## Graphics regression

The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. SwiftShader captured all five biomes, an underwater view, a moonlit coast, a turned lake view and a running pose at 960 × 540, plus a 390 × 844 frontal portrait. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Main triangles | Main draws | Distant objects submitted / loaded | Grass submitted / loaded | Water triangles submitted / loaded | Reflection triangles | Reflection draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Underwater](review/Underwater.jpg) | 60,546 | 40 | 28 / 1,004 | 89 / 89 | 0 / 16,076 | 0 | 0 |
| [Traveller](review/Traveller.jpg) | 70,521 | 41 | 95 / 1,078 | 950 / 2,325 | 0 / 13,659 | 0 | 0 |
| [Meadows](review/Meadows.jpg) | 107,278 | 50 | 341 / 1,081 | 1,785 / 2,325 | 6,466 / 13,659 | 62,595 | 32 |
| [Mountains](review/Mountains.jpg) | 104,745 | 45 | 193 / 817 | 0 / 0 | 2,613 / 9,804 | 44,768 | 22 |
| [LakeTurn](review/LakeTurn.jpg) | 83,824 | 46 | 214 / 1,078 | 501 / 1,784 | 7,817 / 16,076 | 54,234 | 32 |
| [Woodland](review/Woodland.jpg) | 121,024 | 50 | 251 / 810 | 2,087 / 2,349 | 1,953 / 10,486 | 52,887 | 31 |
| [Coastlands](review/Coastlands.jpg) | 105,361 | 53 | 325 / 1,071 | 721 / 1,784 | 9,114 / 16,076 | 66,839 | 36 |
| [Marshlands](review/Marshlands.jpg) | 120,755 | 54 | 299 / 926 | 1,075 / 1,410 | 6,784 / 16,076 | 62,279 | 32 |
| [Moonlight](review/Moonlight.jpg) | 100,047 | 49 | 326 / 1,078 | 721 / 1,784 | 9,114 / 16,076 | 66,839 | 36 |
| [Stride](review/Stride.jpg) | 108,344 | 50 | 344 / 1,081 | 2,038 / 2,325 | 6,466 / 13,659 | 62,731 | 31 |

Across the ten views, the renderer submitted 2,416 of 10,024 candidate distant trees and deposits. The visibility checks skipped 75.9% of the candidates. Each tree counts once, including its trunk. The camera check retains extra trees that might appear in the reflection. The renderer submitted 9,967 of 16,175 loaded grass tufts, skipping 38.4% of the tufts.

The [previous capture set](https://github.com/Harrisonxaph/wilderland/blob/5619e68/review/results.json) recorded 1,115,615 main-view triangles and 449 draw calls over the same ten scenarios. The new samples total 982,445 triangles (11.9% fewer) and 478 draw calls. Keeping distant willows distinct adds batches. Frame timing, the adaptive detail tier, shadow updates and moving poses can vary across captures. These figures describe submitted geometry. The cost of drawing overlapping cutout leaves, shader work, frame rate and energy use require separate measurements.

The graphics harness checks for thirteen bones, non-empty reflection passes when water is visible, meadow oak and flower, woodland fern, alpine gravel, marsh cattail and willow instances plus nighttime lighting. During a sideways run it also checks changes in spine, neck and knee angles across five frames. The samples use Three.js renderer.info for the current main view including any shadow work and the most recent offscreen view. A separate shoreline capture drags the camera by 1.05 radians and waits for a new reflection at full confidence. Capture frequency depends on camera motion and the detail tier. Reflection counts describe one offscreen frame, not an average across the run. Raw data is in review/results.json. For the running capture the sampled position can differ slightly from the frame saved by the browser. The main totals already include water. The portrait camera looks away from the lake. The underwater view switches to a separate surface underside. Neither uses the planar reflection pass. These figures measure scene submissions and cannot establish the sustained frame rate.

## Unverified physical performance

The player reported successful device checks and noticed late tree shade on the prior build. The foliage, extended shade, avatar and dive controls still need physical review. Check the transition from soft shade to detailed shadows when approaching trees at sunrise and noon. Look for shifts on slopes and flicker in the leaf edges while rotating in the woodland. Sustained 30 FPS on iPhone and iPad Safari remains unverified. The Cloud executor has no attached iOS device. Chromium software rendering cannot establish Safari GPU throughput or thermal stability.

For device acceptance, record the device, OS, orientation and power mode. After warmup, traverse woodland, mountains, marshland and coast, swim at the surface and underwater, cross multiple tile boundaries, rotate the device and reopen the saved world. Use pause to record recent and average FPS throughout two six-minute cycles. Check sustained 30 FPS, stalls at tile changes, camera clipping, background recovery and touch responsiveness. Repeat on both form factors. Device testing and visual approval remain outstanding.
