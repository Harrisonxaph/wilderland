# Wilderland · Gathering, crafting and survival audit

[Play the production game](https://wilderland-three.vercel.app/) · [Controls and first expedition](README.md) · [Art sources](ART.md) · [Build checks](https://github.com/Harrisonxaph/wilderland/actions)

## Discovery and field notes

A gold dot on the biome button means there is a new entry. **Biome name → Field notes** opens the illustrated journal from the map. The list shows only what the traveller has encountered. Filter by subject, select a sketch and tap **Show on map** to recall the first observation. This selects the location and fills in a suggested waypoint name. Tap **Mark** to keep a permanent pin. Neither opening the book nor recalling a page spends resources or creates a waypoint.

The original 41 subjects have grown to 54 with the five [World Depth observations and eight ancient beasts](DEPTH.md). Repeated examples share a page. Previous exploration cells do not prove a close encounter, so a returning traveller begins recording on the next visit. The pages contain original drawings and brief observations, with no tracking of missing entries or rewards. The notes describe a particular traveller’s interpretation of the landscape.

### Verification

- The discovery test visits 17 types of outdoor and underwater sites, four cave interiors and seven natural landmarks. It exercises two animal species, ten ground cover varieties and the aurora with test inputs. The original test checked all 41 entries, deduplication, separate surface and interior triggers, save round-tripping and rejection of malformed, duplicate or unknown records.
- Across eight seeds, 392 terrain regions yielded 53 bronze sky instruments, 33 lantern trees, 35 antlered sentinels, 19 moonpetal clusters, 23 fossils and 108 drowned crowns. This is a fixed sample. A region can lack a particular biome or have no safe site. The default seed has all six in its starting region. Tests check placement, finite mesh data, collisions, clearance for diving and disposal of streamed geometry.
- I compared the result with [the preceding release](https://github.com/Harrisonxaph/wilderland/commit/a692f9839776484d004acfa8f05ffa2039ed3a9a). The 22,395 tree and deposit records in 512 sampled chunks and 512 previous site records within 1,200 m of spawn matched across those seeds. Small plants can clear at new bases. Camps retain priority over the new sites.
- The updated environment survey accepted 834 animal starts, 275 casts and 17,542 possible fire placements with zero sampled conflicts. The older survey below covers the preceding set of sites.
- Run `python discovery_smoke.py` against the production build on port 3000 in Linux WebKit. It carries the pages between ten known locations on seed 732, uses touch to open entries and recall map locations, checks that pins are unchanged, reloads on land and underwater, and exercises category filtering and portrait rotation.
- Linux WebKit passed the ten discovery views, including the field notes and returning to a first observation. After correcting the filter contrast I reran five of these views and checked landscape and portrait. The cave entrances, all five biomes, old stairs, crafting, combat, backup restore and underwater passage passed separately. The underwater check distinguishes render distance from discovery distance. The crown renders from the gateway, while only the gate is entered in the journal there.
- Locations use proximity and immersion checks. Branches or a camera facing away from the subject can hide a find when it is recorded. Wildlife moves after a sighting. The map shows the surface above a cave and cannot give directions through it. The field notes depend on the same per-seed local save and backups as inventory and travel. No new physical iPhone or iPad timings were taken.

<details>
<summary>Reveal the new discoveries and journal in gameplay screenshots</summary>

| Inland | Water and shore |
| --- | --- |
| [![A bronze armillary](review/Astronomer.jpg)](review/Astronomer.jpg) | [![Moonpetals at dusk](review/Moonpetal.jpg)](review/Moonpetal.jpg) |
| [![Amber gills in the woods](review/Sporelight.jpg)](review/Sporelight.jpg) | [![An ancient shell](review/Spiral.jpg)](review/Spiral.jpg) |
| [![The antlered sentinel](review/Antlers.jpg)](review/Antlers.jpg) | [![A crown under the sea](review/Crown.jpg)](review/Crown.jpg) |

[The climb](review/Exodus.jpg) · [Twin constellations](review/StarMap.jpg) · [The water line](review/Floodline.jpg) · [The shoal](review/Shoal.jpg)

[Landscape field notes](review/FieldNotes.jpg) · [Portrait field notes](review/PortraitNotes.jpg)

</details>

## What changes in play

A fresh character or an existing Phase 1 traveller receives a flint knife, hatchet, pick, willow rod and two loaves. Recipes are visible from the start. Equipment, materials and proximity to a placed station determine what can be made. There is no XP, character or skill level, training tree, experience meter or level gate. All five biomes stay open. This build stops at Phase 2.

| System | In play | Automated coverage |
| --- | --- | --- |
| Woodcutting, mining and gathering | Approach a named resource, cycle if necessary, then stay close during the action. The equipped tool controls speed and yield. | Real seed sites, removed nodes, yield by type, stamina, interruption, cooldown and regrowth |
| Fishing | Face deep water from a bank. Wait for a bite and reel before the opportunity ends. The upgraded reel lengthens the window and doubles the catch. | Bank and dry-ground queries, premature and missed bites, leaving land, successful catch and shoal depletion |
| Pack and equipment | Materials and provisions stack. Crafting gear equips it, with older gear still available in the pack. | Empty stacks, corrupt quantities, gear ownership, full vitals, reload, legacy pins and discovery cells |
| Fieldcraft and stations | Make and place a campfire or workbench. Use the bench to build a herbal still and a forge. | Placement, water rejection, 4 m working radius, packing and persistence |
| Cooking, alchemy, fletching and smithing | Prepare food, medicine, ammunition, weapons, tools and armour. | All 22 recipes including fieldcraft, failed transactions, exact costs, equipment slots and repeat crafting |
| Survival | Stamina pays for work, jumps and attacks. Food supports recovery. Starvation costs health. Cold only slows stamina recovery. Fire and insulation help. | Hunger, weather, swimming exposure, shelter, camp warmth, armour, lethal damage and recovery |
| Wildlife and combat | Stags flee. Wolves pursue and signal a bite. Melee turns toward nearby animals. A bow assists aim in a forward cone and fires a travelling arrow. | Seeded spawning, pursuit, range, melee cooldown, dodge by moving, fire avoidance, arrow use and impact, tree interception, meat, hides and return timers |

## Reproducing the checks

- Use Node 24, `npm ci`, `npm run build` and a production server on port 3000 serving `dist`. `npm test` passed locally. It runs the new Phase 2 tests followed by the world, rendering, sound and Chromium movement and persistence checks. The workflow retains its historical name, **Phase 1 browser checks**. It also runs `npm run visuals` to validate and capture the 55 world views on each push. Its review artifact holds the fresh world screenshots. The older galleries in the repository document earlier visual passes.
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

At 932 × 430 in the Cloud WebKit run, the fishing capture reported 73 draw calls and 129,254 triangles, the camp 60 draw calls and 114,850 triangles and the wolf encounter 79 draw calls and 156,863 triangles. At 390 × 844 the portrait view reported 45 draw calls and 70,806 triangles. These individual samples reflect adaptive settings. They do not measure total GPU work, frame pacing or thermal stability.

## Collision benchmark

`node obstacle-profile.mjs` compared 20,000 deterministic woodland probes against 88 local nodes. The indexed routine matched the linear check on every probe, including all 489 hits. In a Cloud Node 24 run, median total time over seven warmed trials was 3.19 ms indexed and 5.87 ms linear. This isolates queries on an already built index. Index construction, path planning, animation and rendering are excluded.

## Engineering review

- The existing per-seed local storage key `wild.1.<seed>` and the terrain, landmark and resource ID generators are unchanged. The optional `life` record contains the inventory, equipped slots, station positions and survival state. Old plant changes still expire. Walking across flowers now leaves them available to pick. Harvested plants, trees and minerals recover after 5 minutes, 2 hours and 4 hours. Shoals take 45 seconds and downed animals take 4 minutes. These expiries use wall time. Hunger and cold accrue only while playing.
- The review found and corrected a reload that could replenish the last loaf, passive recovery at zero health, a race between returning home and saving the previous position, and attacks from inside caves. The death dialog now keeps play paused through the reload. Recovery retains inventory, equipment, stations and exploration.
- The pack and map pause simulation. A work action can be interrupted by movement or injury. Selection uses the existing local resource window, sampled at 5 Hz. The camera moves over the shoulder to clear the view while fishing or using a bow. Nearby work surfaces fade across the camera ray.
- Two instanced batches draw up to nine local animals in total. The game reuses equipment geometry and bounds loaded actors and arrows. The adaptive resolution, detail ranges and reflection budget remain active. Mesh tests check 17 models for finite vertices, normals and colours. The build emits a Vite size warning for the single JavaScript bundle at about 822 kB minified, 245 kB gzip.
- The activity, item, combat, rendering and interface modules have separate responsibilities. Recipes and slots are data. A future change to progression can consume activity outcomes without changing the map or assigning unlocks to biomes.

## Follow-up audit

| Area | Changes and tests |
| --- | --- |
| Combat | A grid of 4 m cells indexes trunks and mineral bounds. Animals try alternate bearings around obstacles. The attack checks the target line or ballistic arc on release. The blocked indication updates independently. Tests cover a wolf rounding a trunk, a ridge, harvesting a blocking tree, melee and ranged resource costs and arrows intercepted in flight. |
| Sound | The Chromium offline audio test renders the existing eight ambience scenarios and each of 11 new action effects. It checks non-silent output, distinct RMS values and headroom. It cannot assess how a phone speaker sounds. |
| Equipment | A tufted mantle, layered brigandine, ammunition-sensitive quiver and weapon detailing use original procedural meshes. Tests check finite geometry. WebKit captures show a [quiver](review/Trail.jpg) and [armoured traveller](review/Wolf.jpg). |
| Camp | The player chooses among up to sixteen validated spots. Preview and commit use the same candidate function. The site check reserves regrowing trees and ore. Unit tests cover selection and marker grouping. The touch test cycles, cancels and confirms a [station preview](review/Placement.jpg), filters inventory and reloads a placed fire. |
| Backups | A versioned JSON envelope wraps the original save. Import also accepts a raw compatible journal. The 8 MiB limit, schema, coordinates, item IDs, equipment slots and station checks run before confirmation. Tests cover malformed input, quota errors and recovery. The [restore controls](review/WorldSaves.jpg) show the target seed. The old page stops writing saves before switching worlds. |
| Mobile rendering | A slow two-second window below 29.5 FPS or above 55 ms P95 lowers detail and scale. Four consecutive windows above 46 FPS and below 29 ms P95 restore one step at a time. Tests simulate drops and recovery and check the pixel cap. Distant passive animals update less frequently. The report groups windows by dominant activity and device orientation. |

## Environment check and devotional relics

The first pass exposed two problems in the previous release. Of 855 sampled animal spawns, 46 intersected solid resources. Three out of 277 fishing lines crossed terrain. Animals now try alternative positions against the same obstacle grid used for movement. Fishing checks the route from hand height to water against the bank, stonework, stations and resources. A clear alternative cast can replace a blocked one. Where no candidate works, the game skips the encounter or fishing prompt.

`node environment-audit.mjs` runs in `npm test` across eight seeds. The table counts accepted candidates after the fixes and after reserving the new sites.

| Sample | Checked | Failures |
| --- | ---: | ---: |
| Animal starts against nearby solid resources | 835 | 0 |
| Fishing routes sampled at 15 interior points | 275 | 0 |
| Campfire choices checked at 16 points around the shoreline footprint and against nearby resources | 17,593 | 0 |

These are sampled checks. The fishing probe approximates the cast from the hand. The animated line starts at the rod tip. Thin edges or a moving rod can still clip. The station survey uses the shared placement routine, and the touch test exercises individual station types.

I compared the generated worlds against [the previous release](https://github.com/Harrisonxaph/wilderland/commit/e954c25a106d92e1cba89b46f2fb78c7c3b99058). All 22,395 tree and deposit records in 512 chunks matched, including IDs. All 391 older discovery records within 1,200 m of the origin on those seeds matched. Grass and small plants can clear around new bases. An older station within 2.65 m takes priority and suppresses just the conflicting relic on load. The site can appear on a subsequent load after the station is packed.

`node verify.mjs` checked 392 terrain regions, including 42 shrines, 47 bells and 44 fonts. Tests cover footing, movement, generated geometry, stable placement after cache eviction and resource disposal. The environment audit also checks cover for melee and ranged attacks and excludes station placement at the bases.

<details>
<summary>Three unmarked discoveries — gameplay screenshots</summary>

Captured with `python relic_smoke.py` using Linux WebKit, touch emulation, software WebGL and saved positions on seed 732. See [art notes](ART.md#traces-of-the-past) for techniques and licensing.

| Wayside shrine | Mountain bell | Woodland font |
| --- | --- | --- |
| [![Keeper beneath a broken sun](review/Wayside.jpg)](review/Wayside.jpg) | [![Patinated bell among the snowfields](review/Vespers.jpg)](review/Vespers.jpg) | [![A ceremonial font beneath trees](review/Font.jpg)](review/Font.jpg) |

</details>

## Remaining limits

- Physical Safari performance and thermal behaviour are unverified. Use **Pause → Save performance report** after two day cycles. Include combat, camps, rain, a forest, portrait rotation and swimming. Record the device model and heat conditions separately. Software-rendered Cloud timings do not predict iPhone or iPad FPS.
- Obstacle avoidance steers locally. Complex concave obstacles and steep banks can still trap animals. Collision uses simplified terrain, stonework, trunk, station and mineral bounds. It cannot represent every branch or prop. A moving animal can evade an arrow after release. Models may intersect during animation.
- Each world supports one portable station of each type. Placement uses nearby spots. A camp icon can overlap a user waypoint. Files contain one world at a time. Recovery is limited to one local copy across seeds and requires available browser storage. Active jobs, arrows and temporary animal poses are transient.
- There is no XP, levelling, unlock tree or Phase 3 system.
