# Wilderland · World Depth 1.6

[Play the production game](https://wilderland-three.vercel.app/) · [Controls and saves](README.md) · [Art sources](ART.md)

Follow the broken paving to an arch marked with the split sun. Walk through it with the left stick or WASD. The brass lines connect both stairs. A side gallery leads back to the first hall. Look behind the worn hanging in the opposite wing. Return up the entrance stair toward daylight to leave. **Map → Field notes → Show on map** points underground observations back to the entrance.

The sites are unmarked until approached. No item, quest, level, character stat or biome permission is needed. Five architectural discoveries and eight ancient beasts have illustrated field notes. They confer no rewards. The pre-existing overworld activities remain in the game. This pass adds no survival, combat, treasure, crafting, character progression or encounter logic.

## Ruins revisited

Hearthfield has lost two roof ridges. Look for an overturned beam, a cup left on a shelf and the fragments below it. On the salt road, one beacon tower has collapsed and the other is cold. In the lower halls, follow the remaining sections of brass between broken arches. You can still enter the houses and reach the hidden chamber by the same routes.

## Colossal remains

Beyond the starting area, look for a row of pale arches or the fork of a crown against the skyline. Walk into the rib cage or up to the skull or tail to add the sighting to **Map → Field notes → Ancient beasts**. Distant silhouettes give no map markers. The new pages have no items, rewards or prerequisites.

<details>
<summary>Seven WebKit gameplay captures · spoilers</summary>

![The Ivory Road across a mountain pass](review/HighPass.jpg)

![The Sky Crown beyond a stand of firs](review/FarCrown.jpg)

[The rib cage in profile](review/RidgeBones.jpg) · [Walking under the spine](review/UnderRibs.jpg) · [The broken tusk](review/IvoryRoad.jpg) · [Under the jaw](review/TuskGate.jpg) · [Hilltop skull](review/SkyCrown.jpg)

</details>

### Rarity and compatibility

The seed gives each 1,280 m square outside the origin cell a 47% chance to attempt placement. Each eligible cell can hold at most one skeleton. The generator samples up to 64 positions, follows terrain contours and rejects unsuitable slopes, water, other discoveries and dense resource cover. The central cell stays empty. An older camp on the proposed footprint takes precedence.

The eight-seed survey found **64 sites** in eight circles of radius 5.1 km, or about **one per 10.2 km²**. The counts varied from 2 to 17 per circle. This measures sample density, not a guarantee of how far you need to travel. The 41 crowned and 23 tusked specimens spanned **68.6–73.9 m** along their local axis. The mesh with the most detail had 6,796 triangles.

Compared with [the preceding release](https://github.com/Harrisonxaph/wilderland/commit/624a7644e87b76a7614903107f75d1cd68e65315), the 22,131 trees and deposits in 512 sampled central chunks, 753 historic sites, 472 districts and 256 smaller skeletons within the discovery survey radius of 1,200 m matched. The new skeletons clear narrow strips for solid bones and the central path. In the 64 remote footprints this suppressed 406 trees or deposits in total, at most nine per site. Other sampled nodes retained their positions and IDs. The save format is unchanged.

### Verification and limitations

- `node environment-audit.mjs` regenerated the sites, tested all 1,513 solid centres for separation and repeated contact, and sampled the dry central aisle every half metre. It also checked the new journal entries, camp precedence, mesh bounds, determinism and save transfer.
- `python colossus_smoke.py` opened isolated saves on seed 732 with a 960 × 540 Linux WebKit touch viewport. Five distant views kept the new entries hidden. Two close approaches recorded the correct note and opened its page. The sampled main passes reported 50–65 draw calls and 135,835–174,131 triangles including the surrounding scene.
- Only the main skull, muzzle, lower spine and grounded ribs have collision. Decorative bones and high projections can intersect the avatar or camera. Placement samples cannot exclude every overlap with vegetation, minor terrain changes or water. Physical iPhone and iPad performance has not been measured on this build. The renderer counts are point samples, not sustained FPS.

## Smaller ancient beasts

Follow a curve of ribs through the grass or look for a pair of antlers among the firs. Walk or swim within 4.6 m of the skull at roughly the same height to record a first sighting. The biome button opens the map and **Field notes → Ancient beasts**. You can revisit a find using its sketch. Bones stay in place and cannot be harvested.

<details>
<summary>Six gameplay captures · spoilers</summary>

| Habitat | Field note | Detail |
| --- | --- | --- |
| Woodland | [The branch bearer](review/BranchBearer.jpg) | A fork that also appears on an old bronze figure |
| Mountains | [Stonecoil](review/Stonecoil.jpg) | A polished curl of horn |
| Meadows | [The broken yoke](review/BrokenYoke.jpg) | An uneven pair of great horns |
| Marshlands | [The mire hunter](review/MireHunter.jpg) | A low skull with long canines |
| Coastlands | [Above the tideline](review/Strandjaw.jpg) | Sand inside the eye sockets |
| Seabed | [The deep spine](review/DeepSpine.jpg) | Swept horns and vertebrae disappearing into sediment |

</details>

The generator tries to place one example of each type in suitable habitat 53–155 m from the origin. On seed 732 the meadow specimen is farther afield. Other 320 m cells have a 64% chance to attempt a single placement. A cell can remain empty. Older landmarks and camps take precedence. No new save keys are necessary. As with other first sightings, proximity can register a find behind vegetation.

## Gameplay captures

These are in-engine screenshots from the production build on Linux Playwright WebKit with a 960 × 540 touch viewport. The capture script loads isolated saves at the listed sites and fixes clear weather and time using the existing inspection mode. The game renders the character, world and HUD. These are not physical iPhone photographs or measurements.

![Approaching the mountain gate](review/WatchRoad.jpg)

![Street through the ruined meadow settlement](review/Hearthfield.jpg)

![The nave and descending route](review/RootHalls.jpg)

<details>
<summary>Locations, interiors and discoveries on seed 732 · spoilers</summary>

| Place | Centre X, Z | What to look for |
| --- | --- | --- |
| [Hearthfield](review/Hearthfield.jpg) | −186, 54 | Four walk-in houses, shattered rafters and terracotta fragments |
| [Yewfold](review/Yewfold.jpg) | −190, −68 | Tall gables and overgrown timber frames |
| [Reed Court](review/ReedCourt.jpg) | −404, −50 | Reed roofs, plank thresholds, the Silt Archive |
| [Cairnwatch](review/Cairnwatch.jpg) | 186, −286 | Snow on broken battlements and the remains of the gate arch |
| [Salt Ward](review/SaltWard.jpg) | 206, 220 | Breached ramparts and an extinguished beacon |
| [The Meridian](review/Meridian.jpg) | 132, 200 | Broken colonnade under a fractured copper sky instrument |

[Lower chamber](review/SunChamber.jpg) · [Concealed record of the flood](review/TideLedger.jpg)

On this seed the hidden wing at Hearthfield is on the left when descending. Turn left in the first hall, cross the narrow gallery, then double back toward the entrance side of the district behind the draped screen. The short passage turns left again.

</details>

## Generation and traversal

- Each 160 m cell has a deterministic set of candidate terraces, using the existing seed with independent salts. The gate faces a downhill cardinal direction. The search is denser near the starting region, outside a 148 m spawn buffer. Approximately 9.5% of candidate styles use the Meridian. No specific landmark is guaranteed within a fixed walking distance on arbitrary seeds.
- The generator rejects conflicts with earlier discoveries, river rows, caves, exceptional landforms and saved stations. It grades the central 24 m square to the site elevation and eases back to the seeded terrain over 9 m. Rendered terrain and the movement sampler share the same vertices. Vegetation and resources are cleared locally. Existing resource IDs elsewhere retain their original coordinates.
- The chamber plan assembles 4 m cells, mirroring wings, varying the side connection and loop length, and widening the sanctum below forts and the Meridian. Walls, columns, screens and altar share a footprint between collision and rendering. Stairs have a smooth collision slope under visible treads. The camera checks wall segments, lintels and ceilings.
- The layout exposes five unoccupied local coordinates for possible later encounters, a boss, treasure, gathering and crafting. These are metadata only. They belong to the interior layer, relative to the door. No spawners consume them.
- Save version 1 keeps the original seed, world-space position, map, notes, inventory and changes. Inside, X and Z hold a safe outdoor landing. An optional vault record holds the cell ID and local position. Reload validates the room and wall clearance before entering. Invalid interior locations fall back to the landing. Import rejects malformed or contradictory layer data. Underground movement does not uncover the land above it.

## Verification

Run the following with Node 24, Chromium and Playwright's Python WebKit browser installed. Serve the built dist directory on 127.0.0.1 port 3000 for browser checks.

| Check | Coverage |
| --- | --- |
| `npm run build` | TypeScript and Vite production bundle |
| `npm test` | Existing interaction, environment, river, terrain, graphics, audio, browser and save tests, plus the new world depth test |
| `node environment-audit.mjs` | 156 skeletons within 900 m across eight seeds. Placement, cache regeneration, collision, diving, camps, finite geometry, all 54 field notes and save transfer |
| `python remains_smoke.py` | Six Linux WebKit touch views, one per habitat. Check visible mesh and field note, then tap through the journal |
| `node depth-test.mjs` | 472 districts within 1,200 m across seeds 732, 0, 1, −505, 31, 42, 354 and 9031. All six surface styles appeared on each. 16 interior floor plans. 403,551 route steps, tile connectivity, entrance and return, camera wall tests, camp precedence, anchor clearance, cache eviction, save round trips and identical mesh rebuilds |
| `python depth_smoke.py` | WebKit captures, five new observations, walk in, reload inside and walk out |
| `node depth-touch.mjs` | Chromium portrait stick input, field notes, pin preservation, reload, orientation change and exit |
| `node depth-profile.mjs` | 2,400 simulated updates of placement, collision, camera and scene management. Excludes GPU work, surrounding terrain rendering, audio and animation |

For the earlier six smaller finds, compared with [their preceding build](https://github.com/Harrisonxaph/wilderland/commit/e54e8fda6456094f5f7b243afb3b684086d314c3), all 22,131 tree and mineral records in 512 sampled chunks, 753 previous outdoor discovery records and 472 district records within 1,200 m matched across eight seeds. Small grass patches can change around the bones.

The compatibility sweep placed a prior-format character at 56,454 quarter-metre grid positions across six surface styles. Of these, 13,218 needed correction. All landed outside the wall envelopes in a single update and moved less than two metres. Repeating the original failing sweep across the nearby default districts left zero intersecting points among 27,212 corrections.

## Mobile budget and limitations

Each of the six smaller skeletons is a single mesh. The largest sampled specimen contained 2,862 triangles. Thin horns, scattered bones and ribs can overlap the player. A central capsule keeps the main body solid and allows swimming over submerged remains.

A district uses a single vertex-coloured mesh per visible LOD. Distant buildings shed details. The surface streams within about 123 m with a 55/70 m hysteresis band. Approaching a portal prepares one interior incrementally. The interior scene bypasses outdoor rendering, water reflection, sky, weather particles and distant terrain updates. Its lighting uses textured stone, analytical pools of light, a contact shadow and fog. Outdoor geometry stays resident for the return. The underlying scene, player rig and equipment are reused.

In the previous release, three Node 24 runs of the CPU microbenchmark on the shared Linux host measured the 95th percentile of the 194 approach updates at 1.39 to 5.82 ms. The 2,206 underground updates ranged from 0.065 to 0.110 ms at the 95th percentile. The single slowest samples reached 195 ms on approach and 61 ms inside. The benchmark starts cold near a settlement and includes scheduling delays. These outliers exceed a 33 ms frame budget and warrant device profiling.

The three underground WebKit captures each reported **4 draw calls and 39,041 triangles** including the avatar. The six street captures reported **42–53 draw calls and 93,035–116,571 triangles** in their sampled main passes. The same three interior views previously showed 31,566 triangles and four calls. New damage and debris increase triangle count by about 24%. These are point samples of renderer counters. They do not measure total GPU cost, sustained frame rate or thermal behaviour. Cold starts, shader compilation, LOD changes, doorway transitions and returning to a cold surface can still hitch. Vite warns about the size of the single JavaScript bundle. **30 FPS on a physical iPhone or iPad remains unverified for this build.** Use Pause → Show FPS and Save performance report to measure on device.

The doorway switches between two walkable scenes. There is no continuous sightline between the exterior and interior. The plan families and flood motif recur. Towers have accessible ground floors only. Small rubble and hanging decorations are visual details, and the camera can move close to the avatar near corners. The tests exercise every sampled site from its approach and cannot prove every possible route across an unbounded landscape. Older saves can see different ground and vegetation inside a new terrace, including the loss of a former gathering spot. The earlier landscape and camps have placement priority.
