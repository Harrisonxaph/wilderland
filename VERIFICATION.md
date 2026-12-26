# Wilderland Phase 1 verification

## Review status

Phase 1 remains open for art and mobile performance acceptance. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 19 modules, 158.54 kB compressed JavaScript. Vite warns about the 609.68 kB uncompressed bundle. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals and all three colour channels. |
| Foot placement | Pass | 384 analytical reach, drop and ankle-angle checks across three grades and both legs. This checks the solver, not foot sliding during play. |
| Water visibility | Pass | The camera aimed above the loaded terrain rejected water. A view across the lake retained it. |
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

The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. A separate 960 × 540 SwiftShader run captured all five biomes and a moonlit coast. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Main triangles | Main draws | Reflection triangles | Reflection draws |
| --- | ---: | ---: | ---: | ---: |
| [Meadows](review/Meadows.jpg) | 123,066 | 47 | 80,740 | 28 |
| [Mountains](review/Mountains.jpg) | 121,180 | 42 | 54,016 | 19 |
| [Woodland](review/Woodland.jpg) | 132,144 | 47 | 82,082 | 27 |
| [Coastlands](review/Coastlands.jpg) | 113,569 | 45 | 82,024 | 32 |
| [Marshlands](review/Marshlands.jpg) | 137,737 | 50 | 105,428 | 28 |
| [Moonlight](review/Moonlight.jpg) | 119,885 | 49 | 82,024 | 32 |

The graphics harness checks for eleven bones, non-empty reflection passes when water is visible, meadow oak, woodland fern, alpine gravel and marsh willow instances plus nighttime lighting. The samples use Three.js renderer.info for the current main view including any shadow work and the most recent offscreen view. While wet bounds are in view, the extra pass normally updates every fourth or eighth frame after startup. Raw data is in review/results.json. Terrain-matched shallows, undergrowth and airborne particles increase triangle and draw counts compared with the previous build. Reflection draws are listed separately. These figures do not predict frame rate.

## Unverified physical performance

Sustained 30 FPS on iPhone and iPad Safari remains unverified. The Cloud executor has no attached iOS device. Chromium software rendering cannot establish Safari GPU throughput or thermal stability.

For device acceptance, record the device, OS, orientation and power mode. After warmup, traverse woodland, mountains, marshland and coast, swim, cross multiple tile boundaries, rotate the device and reopen the saved world. Use pause to record recent and average FPS throughout two six-minute cycles. Check sustained 30 FPS, stalls at tile changes, camera clipping, background recovery and touch responsiveness. Repeat on both form factors. Device testing and visual approval remain outstanding.
