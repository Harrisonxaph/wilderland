# Phase 7A · Baseline review

Baseline ccfd599d7b3c453c7ed35f39016b1a266d0f58ae. Read DEPTH66, LIVING_WORLD, SECOND_STAIR, FIELD_TESTS, CATALOGUE and the regression scripts. The build reproduces index-NLvZgTnu.js (395.26 kB gzip) and index-xWidMCC4.css. Keep the original version 1 save contract, deterministic layout, progression model and all content.

P0 means a release blocker such as confirmed loss or corruption. P1 affects regular play or acceptance. P2 is local presentation or maintenance. This is a system review and test inventory, not proof of every possible procedural state.

| System | Inspection, evidence and priority |
| --- | --- |
| 0–1 renderer, terrain, forests, shade and water | P1. Near and middle trees submit all instances even behind the eye. Reuse the existing distant frustum path, retain the full shadow list and protect mirror visibility. Tile bounds are spheres. Validate foliage, normals, shoreline masks and reflection handovers with verify.mjs. |
| 1 weather, sound, seasonal terrain, diving and avatar | P2. Cold highlands show long rain lines. Torso obstruction persists near cover. Check camera and audio transitions across water and first-person obstructions. |
| 1.6 discoveries, ruins, arches, passages and archaeology | P1 continuity. Keep deterministic placement and terrain. Review stream eviction and cave entry, use depth and environment tests, preserve passive finds. |
| 2 survival, gathering, inventory and crafting | P1. The fresh return trip stops at a campfire. Separate actual starter trips from provisioned tests and explicitly check resource conservation. |
| 3 structures, shelter, storage, farming | P1. A populated court hits 214,016 submitted triangles. Camera tests islands and trees but ignores structure rails. Check construction selection, transfers, support and salvage. |
| 4 trades and preparation | P1. Cross-check recipe, process, fitting, pattern and construction dependency closure, specialist stations and depleted recipe recall. Compare equipment in the craft menu. |
| 5–5.15 combat, enemies, hunting, mobile HUD, progression and accessibility | P1. Capture cancellation differs between movement, guard and dive. Check simultaneous inputs, telegraphs, movement, sound levels, left hand, short viewports and recovery. Physical speed is unknown. |
| 6–6.4 keepers, rewards, field notes, districts and wings | P1. Interior renderer reports no memory or detail data. Check entry, keeper, returns, prize cooldowns and eviction. Keep existing attack windows. |
| 6.5 sailing, cargo, companions, maps and events | P1. Fractional wear and impact cooldown belong to a navigation closure shared by all vessels and reset on reload. Pet overlaps the player from astern. Toggling sail rebuilds hull geometry. Check stranded recovery, clues, injury and online time. |
| 6.6 dials, fittings, workshops, settlement extensions and combat | P1. Long grip follows wrist direction only. The new lantern isn't considered by the nearest night light. Check fitted gear, ordered puzzles and shared Workshop transactions. |
| Cross-cutting persistence and runtime | P1. Exercise stale tabs, quota, old worlds, bad payloads, interruption and export rollback. No confirmed P0 in the initial sample. Large startup bundle and general frame loop are technical debt. Prefer bounded shared caches to eager extra resources. |

## Repeatable controls

`release-view.mjs fixtures` generated [16 immutable save inputs](review/release/saves.json) from this baseline. Keep them for both builds. The script reads that JSON by default. It uses the existing inspect URL, fixed hour, camera and weather, same viewport and same script, including held attack and steering in two scenes. For a new run serve dist and set WILDERLAND_URL to its origin with a trailing slash. Use `node release-view.mjs trial` with Linux Playwright WebKit. The first sample follows at least 20 frames. Adaptive quality remains enabled. The screenshot precedes timed sampling. Late shots are taken afterwards. Do not treat these saves as starter playthroughs.

[Baseline measurements](review/release/before.json) include the observed startup to first inspect frame, P95, intervals above 50 ms, geometry counts and submitted work. Arrays are minimum, mean and maximum except detail and ratio, which list distinct settings. Zero geometries in the old interior inspector mean unavailable. Linux WebKit software rendering cannot clear the physical release gate. The previous 6.5 and 6.6 approach changed both the content of the clearing and the implementation. This run controls the content between 6.6 and 7.
