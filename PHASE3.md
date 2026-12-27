# Wilderland · Phase 3

[Play on Vercel](https://wilderland-three.vercel.app/) · [Player guide](README.md) · [Art and licences](ART.md)

![Timber and stone homesteads in the meadows](review/Settlement.jpg)

## Start a settlement

Open the bag and choose **Build**, or press **G**, while standing on dry ground. The simulation pauses. Tap or drag in the overhead view. Mint shows an available placement. Red gives a reason and disables placement. The price shows stock and cost. **Turn** rotates a quarter turn. **Done** returns to the traveller. With a keyboard, use **R** to turn and the arrows to nudge the preview when focus is outside the piece menu.

A timber cabin costs **20 timber and 3 fibre**. A stone cabin costs **25 stone, 2 timber and 3 fibre**. These totals cover a foundation, a door, three walls and a roof. Start with the foundation and keep the preview centred on it. Turn each wall onto a different edge. Swap in windows for light. Lay a finished floor over the foundation and add stairs at the door if the drop is high. A window counts as an enclosed side.

- Choose **Salvage**, tap a piece and use **Next** to cycle overlapping parts. **Remove** refunds its ingredients. Empty a chest or harvest a crop first. Remove supported parts before their last support.
- Approach a fixture and tap its action or press **F**. Use the chevron or **Tab** to cycle if several are close. Open the door, enter and close it. **Sheltered** means that cold exposure is receding. A roof needs two opposite supports. A shelter needs a roof on every connected tile and an unbroken outer perimeter. Closing an internal door can isolate a warm room.
- A chest holds stackable supplies. Move one item or the whole stack in either direction. Equipment and portable stations stay with the traveller. A bed can become the active respawn point. Choose the active bed again to return to the trailhead, or select a different bed. Salvaging the active bed clears its marker.
- Build any number of workbenches, campfires, forges and stills within the world piece budget. Use the same ingredients and four-metre crafting radius as portable stations. Stand near a bench when placing a forge or still. Permanent campfires give warmth and repel wolves. The existing inventory placement flow still handles portable equipment.
- Plant one item from the pack in a garden plot. Fibre yields five in three real minutes, herbs yield three in four minutes and berries yield four in five minutes. The planting timestamp travels with the save, so crops mature while away. Harvest into the pack and replant manually.

[Preview](review/Planning.jpg) · [Snapping](review/PlanWalls.jpg) · [Portrait](review/PlanPortrait.jpg) · [First cabin](review/FirstHall.jpg) · [Storage](review/Chest.jpg) · [Room cutaway](review/Shelter.jpg) · [Planting](review/Planting.jpg)

![Mature garden alongside the cottages](review/Garden.jpg)

## Integration and limits

- All five biomes use the same site tests. The editor uses a one-metre grid with four-metre foundations snapped to adjoining heights. Construction is single-storey. Stairs connect the deck to the ground. Floors finish a deck. There are no upper storeys or suspended extensions.
- Placement checks support, materials, tools, overlap, nine terrain samples, water, permanent discoveries and harvestable obstacles. High or uneven slopes, protected landmark footprints and occupied ground can reject a placement. Trees and deposits must be harvested first. Their regeneration waits while a structure covers them. The generator and discovery seeds are unchanged.
- The model uses simple collision bounds and a continuous walking slope for stair treads. Windows are sealed. Doors switch between open and closed. Cutaways keep the traveller visible in tight rooms. Roof overhangs can intersect on neighbouring gables. Very uneven terrain and vegetation can still clip decorative trim. Weather suppression applies to the camera while sheltered.
- Settlement state is optional in the existing version 1 world file. The same seed retains piece IDs, material, height, facing, door state, stacks, crop timestamps, covered resource IDs and the active bed. Imports validate data types, inventories, IDs, support and bed references before replacement. The map shows stations and the chosen bed. **Pause → World saves** exports the current world and offers recovery during import. Each browser has a finite storage quota. Keep a separate download.
- The practical ceiling is 4,096 pieces per seed. The build distance is nine metres. Both are engineering limits. Progression still depends on resources and equipped tools. There are no levels, XP or designated construction areas.

## Verification

The browser images are actual gameplay renders from Linux WebKit in touch-enabled viewports. The tests provision resources in isolated saves to avoid repeating the harvest grind. The first cabin was built through the UI. The paired cottages use a 41-piece fixture constructed through the same placement rules on seed 732. The test scripts choose viewpoints and conditions. The production game grants no extra resources.

| Check | Coverage |
| --- | --- |
| TypeScript and Vite | Production build. Vite warns about the size of the main JS bundle. |
| Settlement domain | All 15 piece types, five biomes, landmark and water rejection, both starter recipes, insufficient resources, missing tools, refunds, joined rooms, structural dependencies, door clearance, movement, shelter and exposure |
| Survival and saves | All four permanent station families, duplicate benches, campfire wildlife behaviour, three crops, chest transactions, respawn selection, malformed files, legacy worlds, held regeneration and export/import |
| Rendering | Finite geometry, disposal on streaming 4,096 metres away, recreation on return and near/far geometry counts |
| WebKit landscape | Build 13 pieces by touch, including a mixed-material home and two benches. Plant, open the door, walk inside with the keyboard, close the door, choose the bed, store one stone and verify the reloaded world. |
| WebKit portrait | Rotate the viewport, place a garden at the expected coordinate and salvage it. Harvest a mature crop, replant, download an actual save, import a test copy with zero health, wake at the bed during a storm and restore the original download. |
| Existing regression suite | Survival and combat, crafting, procedural environments, ancient remains, underground traversal, resource streaming, audio, input, diving, map and save handling |

[Timber detail](review/Longhouse.jpg) · [Work area](review/Hearth.jpg) · [Approach](review/Homestead.jpg)

## Rendering budget

Settlement meshes share a material and merge by 16 m cell. Nearby geometry casts shadows. Detail falls off at 46 m and streaming stops around 105 m. A changed door or plant reuses unchanged piece geometry. The renderer updates one distant tile at a time outside 15 m, disposes evicted geometry, and uses frustum culling. The paused editor redraws on changes. Spatial lookup and cached footprints limit collision and ground-cover queries.

The five 1024 × 576 settlement views reported 56–58 draw calls and 127,556–141,977 triangles for the full scene. These are renderer counters from the review run. They do not measure frame rate.

Three runs of the Node CPU profile used a 41-piece settlement in four batches, with 20,726 triangles nearby and 7,680 after opening a door and moving 70 metres away. Initial mesh assembly took 152–270 ms, so a cold load can hitch. Rebuilding the affected batch on opening the door took 3.1–9.5 ms. Across 3,000 warm samples per run the 95th percentile was 0.010–0.040 ms for settlement movement, walking height, batch update and periodic shelter checks. These isolated timings exclude the rest of the world, browser, GPU and frame presentation.

**Device verification remains open.** Linux WebKit with software graphics cannot validate sustained 30 FPS, thermal throttling or memory pressure on iPhone or iPad. Dense builds, entering a populated settlement, opening the editor and loading a large save deserve special attention. For a device check, use **Pause → Show FPS while playing** and **Save performance report**. Compare a clear approach, a storm, a furnished room and repeated build/salvage after at least ten minutes on each device.

## Reproduce

Use Node 24, Chromium and Python Playwright with its WebKit browser installed. Run `npm ci`, `npm run build` and serve `dist` at 127.0.0.1 port 3000. Run `npm test` and `npm run visuals`. The construction-only checks are `node settlement-test.mjs` and `node settlement-profile.mjs`. For browser checks run `python settlement_smoke.py`, `python settlement_portrait.py`, `python settlement_transfer.py` and `python settlement_tour.py`. The optional environment variable `WILDERLAND_URL` selects a deployed game URL ending in a slash.
