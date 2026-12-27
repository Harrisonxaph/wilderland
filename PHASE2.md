# Wilderland · Gathering, crafting and survival audit

[Play the production game](https://wilderland-three.vercel.app/) · [Controls and first expedition](README.md) · [Art sources](ART.md) · [Build checks](https://github.com/Harrisonxaph/wilderland/actions)

## What changes in play

A fresh character or an existing Phase 1 traveller receives a flint knife, hatchet, pick, willow rod and two loaves. Recipes are visible from the start. Equipment, materials and proximity to a placed station determine what can be made. There is no XP, character or skill level, training tree, experience meter or level gate. All five biomes stay open. This build stops at Phase 2.

| System | In play | Automated coverage |
| --- | --- | --- |
| Woodcutting, mining and gathering | Approach a named resource, cycle if necessary, then stay close during the action. The equipped tool controls speed and yield. | Real seed sites, removed nodes, yield by type, stamina, interruption, cooldown and regrowth |
| Fishing | Face deep water from a bank. Wait for a bite and reel before the opportunity ends. The upgraded reel lengthens the window and doubles the catch. | Bank and dry-ground queries, premature and missed bites, leaving land, successful catch and shoal depletion |
| Pack and equipment | Materials and provisions stack. Crafting gear equips it, with older gear still available in the pack. | Empty stacks, corrupt quantities, gear ownership, full vitals, reload, legacy pins and discovery cells |
| Fieldcraft and stations | Make and place a campfire or workbench. Use the bench to build a herbal still and a forge. | Placement, water rejection, 4 m working radius, packing and persistence |
| Cooking, alchemy, fletching and smithing | Prepare food, medicine, ammunition, weapons, tools and armour. | All 22 recipes including fieldcraft, failed transactions, exact costs, equipment slots and repeat crafting |
| Survival | Stamina pays for work, jumps and attacks. Food supports recovery. Severe cold and starvation cost health. Fire and insulation help. | Hunger, weather, swimming exposure, shelter, camp warmth, armour, lethal damage and recovery |
| Wildlife and combat | Stags flee. Wolves pursue and signal a bite. Melee turns toward nearby animals. A bow assists aim in a forward cone and fires a travelling arrow. | Seeded spawning, pursuit, range, melee cooldown, dodge by moving, fire avoidance, arrow use and impact, tree interception, meat, hides and return timers |

## Reproducing the checks

- Use Node 24, `npm ci`, `npm run build` and a production server on port 3000 serving `dist`. `npm test` passed locally. It runs the new Phase 2 tests followed by the world, rendering, sound and Chromium movement and persistence checks. The workflow retains its historical name, **Phase 1 browser checks**. It also runs `npm run visuals` to validate and capture the 52 world views on each push. Its review artifact holds the fresh world screenshots. The older galleries in the repository document earlier visual passes.
- `node phase2.mjs` passed. The economy check applies actual resource yields from seed 732, two fishing sites and five simulated wolf kills. It places all stations, smelts the required bars, executes every recipe and round-trips the resulting save. This samples the economy without timing a continuous playthrough.
- `python phase2_smoke.py` with Playwright Linux WebKit and software WebGL passed on the production build with touch input. It starts with a Phase 1 save and carries it between known terrain coordinates, checking an old pin and explored cell. It gathers herbs, cuts timber, mines quartz, catches and cooks a fish, reloads the camp, eats and packs up. Extra material stacks supply the remaining station and equipment tests. The browser forges a sword, brews a tonic, makes ammunition and a bow, changes weapons, fires and checks ammunition. At a coastal wolf it takes a bite, strikes twice and checks saved loot. A zero-health save tests recovery at the trailhead. Separate simulated encounters check projectile damage and survival over time.
- The [historical Phase 1 results](VERIFICATION.md) describe the earlier world, graphical checks and provisional iPhone feedback. The Phase 2 performance target remains **30 FPS sustained on mobile Safari**. Linux browser timings and screenshots cannot establish that. No physical iPhone or iPad frame-time or thermal measurements were taken for this build.

## Captures from the game

| Working in the meadow | Fishing from shore |
| --- | --- |
| ![Gathering timber](review/Harvest.jpg) | ![Casting from the coast](review/Fishing.jpg) |
| Camp equipment | Wolf attack warning |
| ![Workstations](review/Fireside.jpg) | ![A wolf prepares to bite](review/Wolf.jpg) |

[Inventory](review/Satchel.jpg) · [Smithing at the forge](review/Smithing.jpg) · [Portrait view](review/Trail.jpg)

At 932 × 430 in the Cloud WebKit run, the fishing capture reported 72 draw calls and 129,746 triangles, the camp 72 and 134,799, and the wolf encounter 77 and 155,507. At 390 × 844 the portrait view reported 45 and 72,180. These are individual renderer samples from adaptive settings. They do not measure total GPU work, frame pacing or thermal stability.

## Engineering review

- The existing per-seed local storage key `wild.1.<seed>` and the terrain, landmark and resource ID generators are unchanged. The optional `life` record contains the inventory, equipped slots, station positions and survival state. Old plant changes still expire. Walking across flowers now leaves them available to pick. Harvested plants, trees and minerals recover after 5 minutes, 2 hours and 4 hours. Shoals take 45 seconds and downed animals take 4 minutes. These expiries use wall time. Hunger and cold accrue only while playing.
- The review found and corrected a reload that could replenish the last loaf, passive recovery at zero health, a race between returning home and saving the previous position, and attacks from inside caves. The death dialog now keeps play paused through the reload. Recovery retains inventory, equipment, stations and exploration.
- The pack and map pause simulation. A work action can be interrupted by movement or injury. Selection uses the existing local resource window, sampled at 5 Hz. The camera moves over the shoulder to clear the view while fishing or using a bow. Nearby work surfaces fade across the camera ray.
- Two instanced batches draw up to nine local animals in total. The game reuses equipment geometry and bounds loaded actors and arrows. The original adaptive resolution, detail ranges and reflection budget remain active. Mesh tests check 17 models for finite vertices, normals and colours. The build emits a Vite size warning for the single JavaScript bundle at about 779 kB minified, 225 kB gzip.
- The activity, item, combat, rendering and interface modules have separate responsibilities. Recipes and slots are data. A future change to progression can consume activity outcomes without changing the map or assigning unlocks to biomes.

## Limits and suggested improvements

1. **Verify sustained performance and balance on devices.** Record two day cycles in Safari on iPhone and iPad using Pause → Save performance report. Include forest fights, all four stations, storms, portrait rotation and swimming. Compare the worst intervals and 95th-percentile frame times with the earlier build. Measure time to first cooked meal and first iron tool before tuning costs.
2. **Improve combat clarity.** Local steering can snag on trees or steep banks. Target selection uses distance and angle. Arrows test terrain, trunks and deposits, with simplified bounds. Melee and gathering do not raycast every obstruction. Better obstacle avoidance and a clearer blocked-shot indication would help. Current interactive creatures are stags and wolves. Birds, insects and fish schools remain ambient. Shore fishing uses local shoals.
3. **Improve camp handling.** There is one portable station of each kind per world and no freeform building. Placement searches nearby open ground automatically. Closely spaced stations can overlap labels on the map. A placement preview, grouped camp markers and material filters would make larger inventories and camp moves easier.
4. **Protect saves and refine feedback.** Saves are local to the same browser and origin. Eviction or clearing site data can remove them. In-flight arrows, unfinished jobs and individual living animal poses and wounds are transient. A validated export and import option would protect long sessions. More precise hand contacts, animal foot placement, distinct tool sounds and impact cues would improve readability.

These are follow-up suggestions only. No Phase 3 work is included.
