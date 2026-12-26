# Wilderland Phase 1 verification

## Review status

Phase 1 remains open for art and mobile performance acceptance. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 21 modules, 165.62 kB compressed JavaScript. Vite warns about the 632.37 kB uncompressed bundle. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals, three colour channels and four surface weights. |
| Terrain texture | Pass | Verified both periodic axes at 256 points each within 1e-10. Compared all 65,536 baked RGB pixels with the source generator. The browser checked the loaded image. A separate context intercepted the image request and rendered the fallback terrain with visible grass. |
| Ground cover | Pass | A 625-tuft fixture retained all 341,686 visible vertex samples at rest and both wind extremes across 48 portrait and landscape views. Matrix and colour pairing, stable frame uploads and empty-buffer reset also passed. |
| Foot placement | Pass | 384 analytical reach, drop and ankle-angle checks across three grades and both legs. A further 2,280 planted ankle samples held steady to within 0.0000001 m on straight paths at four fixed speeds and three grades. This analytical check isolates the stance curve and leg solver. Turning and speed changes may still produce sliding. |
| Water visibility | Pass | The camera aimed above the loaded terrain rejected water. A view across the lake retained a subset of the wet triangles. Holding the view avoided a second index upload. Looking away and back restored the same count. Two full camera orbits (24 angles each in portrait and landscape) retained all 9,698 intersecting triangle bounds. |
| Report analysis | Pass | Synthetic samples validated duration weighting and detection of low-FPS periods. No physical-device data is included. |
| Shoreline | Pass | Checked 58,380 wet triangle centroids against terrain elevation across four streamed windows, including 3,072 m from spawn. Also checked empty-window reset. |
| Collision | Pass | 90 vertical Three.js raycasts matched the movement height calculation within 0.00001 m. |
| Streaming and repeatability | Pass | Four window changes including negative coordinates and a 3 km jump retained 49 meshes. Original resource list reproduced exactly on return. A different seed changed the terrain sample. |
| Biomes | Pass | Seed 732 contained trees, deposits and habitat samples for every biome in the initial loaded area. No progression flags exist. |
| Regeneration | Pass | All three timer types checked just before and at expiration. Browser loaded a save fixture with an expired and a live environmental entry, retaining only the latter. This test did not wait five real minutes for a flower. |
| Browser regression | Pass | Chromium with SwiftShader exercised simultaneous movement and orbit, jumping, pause and resume, portrait resize, and nighttime lighting. No page or console errors. |
| Map and saves | Pass | Discovery grew from 113 to 135 cells during movement. Named waypoint and exact player X/Z survived reload. Waypoint deletion persisted. A second seed used independent state. |
| Swimming | Pass | Browser loaded a deep-water fixture in seed 812 at (31, −14), entered swimming mode, hid jump and moved forward. Shore entry and exit were not separately timed. |

## Graphics regression

The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. SwiftShader captured all five biomes, a moonlit coast and a running pose at 960 × 540, plus a 390 × 844 frontal portrait. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Main triangles | Main draws | Grass submitted / loaded | Water triangles submitted / loaded | Reflection triangles | Reflection draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Meadows](review/Meadows.jpg) | 112,117 | 41 | 1,785 / 2,325 | 6,466 / 13,659 | 83,008 | 28 |
| [Mountains](review/Mountains.jpg) | 103,277 | 38 | 0 / 0 | 2,613 / 9,804 | 56,536 | 19 |
| [Woodland](review/Woodland.jpg) | 127,267 | 43 | 2,087 / 2,349 | 1,953 / 10,486 | 84,602 | 27 |
| [Coastlands](review/Coastlands.jpg) | 105,488 | 40 | 721 / 1,784 | 9,114 / 16,076 | 84,544 | 32 |
| [Marshlands](review/Marshlands.jpg) | 130,201 | 45 | 1,075 / 1,410 | 6,784 / 16,076 | 108,002 | 28 |
| [Moonlight](review/Moonlight.jpg) | 105,488 | 40 | 721 / 1,784 | 9,114 / 16,076 | 84,544 | 32 |
| [Traveller](review/Traveller.jpg) | 89,205 | 34 | 950 / 2,325 | 0 / 13,659 | 0 | 0 |
| [Stride](review/Stride.jpg) | 113,027 | 41 | 2,038 / 2,325 | 6,466 / 13,659 | 70,712 | 26 |

Across the eight views, the renderer submitted 9,377 of 14,302 loaded grass tufts. The view tests skipped 34.4% of the tufts, or 24,625 blade triangles in total. This comparison uses the full loaded buffers for these views. It does not measure GPU time, frame rate or energy use.

The graphics harness checks for thirteen bones, non-empty reflection passes when water is visible, meadow oak and flower, woodland fern, alpine gravel, marsh cattail and willow instances plus nighttime lighting. During a sideways run it also checks changes in spine, neck and knee angles across five frames. The samples use Three.js renderer.info for the current main view including any shadow work and the most recent offscreen view. While wet bounds are in view, the extra pass normally updates every fourth or eighth frame after startup. Raw data is in review/results.json. For the running capture the sampled position can differ slightly from the frame saved by the browser. The main totals already include water. The portrait camera looks away from the lake, skipping both the surface and its reflection. These figures measure scene submissions and cannot establish the sustained frame rate.

## Unverified physical performance

Sustained 30 FPS on iPhone and iPad Safari remains unverified. The Cloud executor has no attached iOS device. Chromium software rendering cannot establish Safari GPU throughput or thermal stability.

For device acceptance, record the device, OS, orientation and power mode. After warmup, traverse woodland, mountains, marshland and coast, swim, cross multiple tile boundaries, rotate the device and reopen the saved world. Use pause to record recent and average FPS throughout two six-minute cycles. Check sustained 30 FPS, stalls at tile changes, camera clipping, background recovery and touch responsiveness. Repeat on both form factors. Device testing and visual approval remain outstanding.
