# Phase 7 · Mobile Safari acceptance

**Pending on iPhone and iPad.** Use real Safari with WebGL 2 and a cool device at the start. Allow about 23 minutes of active play per device plus file changes. Repeat on the oldest supported phone if available. The earlier owner play check predates these changes.

## Protect your world

Use [production](https://wilderland-three.vercel.app/) in a **separate Safari profile**. All [route files](review/release/routes) target seed 732. Import replaces that seed, including its map and inventory. Export your personal save first with Pause → World saves → Export current world. Verify the file in Files. A private session is disposable and may have different storage behaviour. Never use a personal save for deliberate corruption or low-storage tests.

Download the linked JSON files using GitHub's raw file download. In Safari use Pause → World saves → Import from file, review the seed and confirm. Let the game reload. Use default adaptive graphics, enable **Show FPS while playing** in Pause and keep the same screen brightness, audio and power settings for comparisons. Avoid screen recording during timed measurements. First run without Low Power Mode.

**Before changing files, reloading or closing a tab**, choose Pause → **Save performance report**. Rename the JSON for device, leg and run. The meter starts over on reload. Each report covers the latest 900 completed active windows of about two seconds. Clock time in menus is excluded. Use a separate report after recovery. Keep the original files.

## Repeat on both devices

| Active time | Route and checks |
| --- | --- |
| 0–3 min | [Woodland](review/release/routes/forest.json). Walk a loop among the firs, sprint, pan a full turn at the clearing and return to the same view. Watch tree shadows, foot contact and distant trees. Harvest twice. Switch hands and rotate once with a finger down. The stick must settle on release. |
| 3–7 min | [Court](review/release/routes/village.json). Approach the stairs, walk up, back down under the gallery, pan towards rails, open storage, preview and turn a piece. Watch the midday storm. Rotate to portrait, open Pack → Craft, pin a recipe and return via Journey. Also test a copy of a large owner settlement if available. This compact fixture cannot stand in for a maximal base. |
| 7–9 min | [Night court](review/release/routes/night.json). Circle the light, watch the workbench, shadows and walls. Export. Lock for 30 seconds during movement, unlock, background Safari, return and check controls, audio, time and save. |
| 9–12 min | [Cutter](review/release/routes/sail.json). Steer right into open water, then south. Turn back, reef, anchor, check the passenger and stow a transferable item if available. Export, reload, check position, cargo and hull. Dive and surface. |
| 12–14 min | [Duel](review/release/routes/duel.json). Strafe while charging the blade, release, dodge, guard and inspect enemy cues. Verify both hands and repeat with the left-hand layout. |
| 14–17 min | [Second stair](review/release/routes/wing.json). Follow the passage and return, crossing the stair threshold several times. Check rendering, exit direction, telegraphs, sound and camera near walls. |
| 17–20 min | [Keeper](review/release/routes/boss.json). Approach the Kiln, read the wind-up and retreat toward the landing. Winning is optional. Export even if defeated. Check recovery. |
| 20–23 min | Repeat the original woodland loop on the warm device. Compare the first and last runs. If time permits repeat the longer uninterrupted woodland or sailing leg for 15 minutes without importing to test sustained memory growth. |

For additional snow, waterfalls, storm, submersion and cavern views use the remaining route files. Imported files preserve hour and day. Weather evolves naturally. The automated screenshot harness forces specific weather using its inspect URL.

## Record and evaluate

| Field | Phone | Tablet |
| --- | --- | --- |
| Model, OS build, Safari version, game commit | pending | pending |
| Ambient temperature, case, battery %, plugged in, brightness, power mode, refresh limit | pending | pending |
| Screen size, graphics setting, orientation, audio and accessibility options | pending | pending |
| Report files per leg, interruptions and omitted windows | pending | pending |
| Weighted FPS, time below 30, typical and worst window P95 ms, intervals over 50 and 100 ms | pending | pending |
| First / warm repeat FPS, ratio and range, maximum geometries, textures, draws and triangles | pending | pending |
| Heat or dimming, stutter, data loss, sound, layout, visual defects or reloads | pending | pending |

Share the exports and observations for analysis. No desktop installation is needed. In the cloud run `node performance7.mjs *.json` on the downloaded performance files only. It weights by duration, groups by activity, orientation and biome, and compares up to 30 early and late windows. It cannot reconstruct a session-wide P95 from window percentiles. Blank or missing old counters are unavailable.

Target sustained 30 FPS or higher during active play. Review every leg, clusters below 30, frame times above the 33.3 ms budget, deterioration after warming and persistent changes in detail. A fast average does not clear repeated stalls. Reproduce and investigate any sustained miss, lost save, crash, stuck input, blocked exit or unreadable action before signing off. Record observed warmth or system warnings without inventing internal temperatures.
