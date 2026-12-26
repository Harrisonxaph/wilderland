# Wilderland Phase 1 verification

## Review status

Phase 1 remains open for art and mobile performance acceptance. See [ART.md](ART.md) for asset provenance, the Phase 0 comparison, rendering choices and remaining shortcomings. No Phase 2 systems are included.

## Automated results

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 0 preflight | Pass | Original browser suite completed before migration. No critical regression identified in covered behaviour. |
| TypeScript and Vite | Pass | 14 modules, 150.10 kB compressed JavaScript. Vite warns about the 585.30 kB uncompressed bundle. |
| Chunk continuity | Pass | 2,100 shared border samples across 49 tiles checked for equal height, normals and red colour channel. |
| Collision | Pass | 90 vertical Three.js raycasts matched the movement height calculation within 0.00001 m. |
| Streaming and repeatability | Pass | Four window changes including negative coordinates and a 3 km jump retained 49 meshes. Original resource list reproduced exactly on return. A different seed changed the terrain sample. |
| Biomes | Pass | Seed 732 contained trees, deposits and habitat samples for every biome in the initial loaded area. No progression flags exist. |
| Regeneration | Pass | All three timer types checked just before and at expiration. Browser loaded a save fixture with an expired and a live environmental entry, retaining only the latter. This test did not wait five real minutes for a flower. |
| Browser regression | Pass | Chromium with SwiftShader exercised simultaneous movement and orbit, jumping, pause and resume, portrait resize, and nighttime lighting. No page or console errors. |
| Map and saves | Pass | Discovery grew from 113 to 135 cells during movement. Named waypoint and exact player X/Z survived reload. Waypoint deletion persisted. A second seed used independent state. |
| Swimming | Pass | Browser loaded a deep-water fixture in seed 812 at (31, −14), entered swimming mode, hid jump and moved forward. Shore entry and exit were not separately timed. |

## Graphics regression

The functional browser harness uses 900 × 540 and 390 × 844 CSS pixels. A separate 960 × 540 SwiftShader run captured all five biomes. The smoke checks assert the region, populated scene, screenshot size, image luminance and contrast, and absence of browser or shader errors. These checks detect blank and severely broken frames. They cannot score reference-game fidelity or animation quality.

| Gameplay image | Triangles | Draws |
| --- | ---: | ---: |
| [Meadows](review/Meadows.jpg) | 135,407 | 89 |
| [Mountains](review/Mountains.jpg) | 115,206 | 87 |
| [Woodland](review/Woodland.jpg) | 139,299 | 89 |
| [Coastlands](review/Coastlands.jpg) | 122,625 | 93 |
| [Marshlands](review/Marshlands.jpg) | 159,147 | 89 |

Counts are sampled from Three.js renderer.info near capture time. Shadow updates occur on alternating frames. Raw samples are in review/results.json. These are submission counts, not frame-time measurements. This pass adds geometry and draw calls for the traveller, branches and distant trunks. CPU rendering in Cloud cannot establish the net performance effect on mobile GPUs.

## Unverified physical performance

Sustained 30 FPS on iPhone and iPad Safari remains unverified. The Cloud executor has no attached iOS device. Chromium software rendering cannot establish Safari GPU throughput or thermal stability.

For device acceptance, record the device, OS, orientation and power mode. After warmup, traverse woodland, mountains, marshland and coast, swim, cross multiple tile boundaries, rotate the device and reopen the saved world. Use pause to record recent and average FPS throughout two six-minute cycles. Check sustained 30 FPS, stalls at tile changes, camera clipping, background recovery and touch responsiveness. Repeat on both form factors. Device testing and visual approval remain outstanding.
