# Wilderland · Phase 1

Open [the production game](https://wilderland-three.vercel.app/) in a WebGL 2 browser. Move with the left stick or WASD, drag the view to orbit and press ↑ or Space to jump. Enter deep water to swim automatically and walk ashore to leave it. Pause displays recent and average FPS. Landscape gives the widest view.

## Swimming and diving

Swim out into deeper water, then hold **Dive** (Q) or **Rise** (E or Space). Release to hover, or tap for a short stroke. Use the movement stick and drag to turn as on land. The map button shows depth in metres. If it says **Too shallow**, move farther out. Rising near the waterline returns you to surface swimming. Shallower ground also lifts the swimmer. There is no breath timer. Depth saves with the character. Older saves start at the surface.

![Swimming below the surface](review/Underwater.jpg)

## Physical Safari measurement

Open [benchmark mode](https://wilderland-three.vercel.app/?benchmark) on iPhone or iPad. After a warmup, play through two day cycles in the foreground. Include all five biomes, surface swimming, diving and camera turns. Pause and choose **Save performance report** before leaving the page. The JSON file stays on the device. It includes the browser user agent, screen dimensions and approximately two-second windows of FPS, 95th-percentile frame interval, biome at the end of the window, resolution scale and detail distance. No data uploads automatically. Record device model and thermal conditions separately. Reloading clears the measurements. Run `node performance.mjs report.json` in Cloud with an exported report to calculate duration-weighted FPS, worst window, time below 30 FPS and biome breakdown. This summary cannot establish device authenticity or visual acceptance.

## Exploration

Tap the biome name beneath the mountain emblem or press M. Drag the map, use + and − to zoom and Locate to return to the gold player dot. Tap a location, enter a label and press Mark. Select a saved name to recenter or delete it. Dark areas are undiscovered. The map shows a four-metre sample of each explored cell. At closer zoom, dots show suitable wildlife habitat at the cell centre. Tap a point to check its biome, typical resources and local habitat. Wildlife simulation is outside this build.

The default world uses seed 732. Append ?seed=812 to the preview to start or resume a separate world, and ?seed=732 to return. The bare URL loads the last active seed. Use signed 32-bit integers. Sessions save locally every three seconds, on hiding or leaving the page and on map edits. The same browser profile and origin are required. Clearing site data, private browsing or browser storage eviction may remove progress. Avoid simultaneous tabs in the same world. There is no account or cloud save service.

## Architecture

- world.ts defines biome profiles, seeded integer hashing, elevation, terrain interpolation, habitat suitability, resource IDs and real-time regeneration intervals. Five profiles control tree colour, density and scale, ground cover, mineral colour and habitat. Flora and deposits share low-poly geometry. Natural distribution varies with elevation and local noise. Walking on flowering plants flattens them for five minutes. Tree and mineral timers are available for future interactions. There is no harvesting, crafting, construction, character progression or combat.
- ground.mjs generates the packed terrain texture. cover.ts culls ground vegetation and loose stones in eight-metre cells while keeping plant identifiers and trampling independent of the camera.
- stream.ts keeps a seven-by-seven window of 48 m tiles. Each has 24 × 24 cells. Heights, surface colours and normals sample global coordinates including adjacent terrain. Leaving tiles dispose of geometry. Returning tiles regenerate from the seed. horizon.ts joins the playable window to a coarser world-aligned surface. Extra distant peaks serve as scenery. The playable surface has no artificial edge. Very large coordinates remain subject to WebGL precision limits.
- journal.ts handles versioned per-seed local saves, four-metre discovery cells, waypoint controls and canvas cartography. Environmental changes use sparse ID-to-expiry entries. Regeneration continues while the game is closed.
- forest.ts generates the foliage atlas, branches, roots and distant tree silhouettes. distant.ts selects visible distant instances across the main and mirrored views. shade.ts projects soft tree shade beyond the detailed shadow range.
- traveller.ts builds the weighted skeleton and costume.ts generates the outfit and animated cloak. gait.ts computes cadence, ground contacts and two-link leg poses.
- diving.ts bounds the swimmer and underwater camera against terrain and animates the surface underside, plant beds and drifting particles.
- main.ts coordinates movement and rendering. Grounding follows the rendered triangle diagonal. Uphill movement slows and deep water changes speed and animation. Nearby trees and rocks deflect movement and temporarily hide when they obstruct the camera. The lighting cycle, animated water and traveller respond to the environment. Near objects cast shadows, distant geometry is simplified and resolution scales down when sampled FPS drops. Vegetation uses instanced buffers. Chunk creation and local save writes are synchronous and may cause frame spikes.

## Cloud build

Use Node 24, npm ci and npm run build. Vite emits dist for Vercel. Serve dist at port 3000 and run npm test with Chromium installed. CHROME overrides the Chromium binary path. The included GitHub Actions workflow runs the same tests and uploads review screenshots. Import the directory as the repository root. No art editor or external asset downloads are required. The repository includes one generated ground texture. Run npm run ground to regenerate it in Cloud after editing ground.mjs. Tests compare it against the generator. The remaining textures and models are generated at runtime. Three.js uses the MIT licence.

See VERIFICATION.md for results and open device checks.

## Phase 1 graphical review

[Art sources, licences and limitations](ART.md) · [Verification](VERIFICATION.md) · [Render samples](review/results.json)

Run npm run visuals against the local production server to capture ten real WebGL views. The harness selects known coordinates using local saves in isolated browser contexts. These are rendered gameplay images with no post-processing.

![Meadows at sunrise](review/Meadows.jpg)

![Lake after a camera turn](review/LakeTurn.jpg)

![Moonlit shore](review/Moonlight.jpg)

| Woodland | Mountains |
| --- | --- |
| ![Woodland](review/Woodland.jpg) | ![Mountains](review/Mountains.jpg) |
| Marshlands | Coastlands |
| ![Marshlands](review/Marshlands.jpg) | ![Coastlands](review/Coastlands.jpg) |

[Portrait view of the traveller](review/Traveller.jpg) · [Running across the meadow](review/Stride.jpg)
