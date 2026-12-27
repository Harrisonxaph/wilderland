# Wilderland · Living world and survival

[Play](https://wilderland-three.vercel.app/) · [All recipes, building costs and local bonuses](CATALOGUE.md) · [Earlier professions and habitat rules](PHASE4.md) · [Construction controls](PHASE3.md)

![An autumn homestead with a well, apiary and kiln](review/LivingFarm.jpg)

## A first expedition

1. Open **Pack → Guide** to check the season, habitat and any local harvest bonus. Look for an outcrop's scattered chips, a fallen branch or fish breaking the surface. Harvest a stump once for extra timber. The original tree still grows back on schedule.
2. In **Craft → Fletching**, make waxed lashings from fibre and pine resin. At a workbench, use two spruce billets and one lashing to build a raft in **Fieldcraft**. Select the raft in **Inventory**. It launches automatically in deep open water. Dive to swim underneath or stow the vessel to keep swimming on the surface.
3. Bring a pine torch for a short cave visit. A bronze lantern burns for ten minutes per starflower oil. To make oil, cook river fish for fish oil, then add herbs and resin at a still. A brewing table can press a larger batch. Use the light from **Provisions**.
4. Look for a broken road, a stone figure or a circular solar court. Open the map's journal to write on a discovery. For the eight new ancient works, return within 9 m of the recorded find and press one river clay into a cast. The journal remembers which impressions you have taken. Store a cast on a discovery shelf at home.

[Summer at the solstice court](review/Solstice.jpg) · [Winter by rowing boat](review/Passage.jpg)

## The year and the landscape

Four days make a season. At the standard outdoor clock rate a year takes 96 minutes. The season follows the saved day count. Light and terrain colours blend between seasons. Weather can affect visibility, fishing, growth opportunities and stamina recovery. It cannot drain health, increase hunger or prevent normal healing. Hunger and poison still matter.

| Season | Field advantage |
| --- | --- |
| Spring | More herbs |
| Summer | More berries and longer days |
| Autumn | More fungi. Rain also helps mushrooms. |
| Winter | Extra river fish, frost and shorter days |

The 25 natural places and eight ancient works supplement the existing habitats. Their extra yields apply to matching activities nearby. A spring, wildflower vale, fairy ring or exposed seam is a good reason to revisit a place. No location, season or profession level is required for basic supplies. Existing stags respond to nearby work and movement. Birds scatter, and small effects such as tracks, drifting leaves, luminous surf and cave echoes help the landscape signal what is happening.

![Lavender in spring](review/Vale.jpg)

## A working home

- **Food**. Plant golden roots, apples or earlier crops. Put a channel, well or trough within 5 m before sowing for one extra unit. Fertilise a live crop for two more. A greenhouse cuts growth time by 40%.
- **Returning harvests**. Orchards produce apples after four minutes, hives make honey after three and shallow fish traps catch fish after two. Pick up each harvest to start the next. Set flowers by hives and water sources by orchards.
- **Work**. Use the kiln for charcoal or pottery, the sawmill for timber and the compost bin for fertiliser. Dry fish or make barkcloth for hide recipes without hunting. Smoke a catch using split firewood. Preserve fish with brine in stone jars for a longer Well fed effect.
- **Rest**. Sit or use a bed. Different comforts within 7 m each add 45 seconds to the first minute of rest, up to nine bonuses. Repeating the same decoration gives no extra time. Rested improves stamina recovery, reduces hunger and speeds up most gathering. Orchard hotpot temporarily raises the stamina cap to 125.
- **Routes**. Lay paths, bridge a short gap or fish off a dock. Mark the route on a sign or leave yourself a message on a noticeboard. The new structures use the same local build, salvage and save systems as a cottage.

## Less time in the pack

In **Craft**, choose one, three, five or ten batches. Equipment and portable stations are made singly. Star favourites to filter the list with **★ Saved**. Pin one project to follow supplies on the play screen. Tap its tracker to reopen the recipe.

**Storage** is optional. It draws from your pack first and then from reachable nearby containers. Display shelves are excluded. **Auto parts** makes missing ingredients when the materials and stations are available. An unsuccessful order spends nothing. [See the portrait controls](review/Order.jpg).

A picking basket trades the pack frame's food savings for extra fruit and fungi. A staff helps on open ground and a climbing harness helps uphill. Other choices include a diving mask, satchel, waders, hooks, amethyst loupe, cooking pot, stove and bedroll. For a worn metal item, open **Craft → Smithing** at a forge or carry a field repair kit. A grindstone also lets you hone a piece at home.

## Compatibility and scope

Existing version 1 saves retain the seed, map, buildings, old finds and inventory. The new fields are optional when reading old saves. Export a backup from the pause menu before moving a world between browsers. No account sync, experience system, level gates or new enemy types were added.

- The new sites are small seeded additions. They leave the terrain and saved buildings in place. Some shallow pools are scenic surfaces. The world does not simulate river flow or frozen lakes. Large obstacles use simplified collision, and details can intersect steep ground.
- Watercraft use the traveller's movement controls. They cannot be moored or left as independent boats. Several tools change stats without adding a worn model.
- Wildlife reactions happen locally. There is no off-screen population simulation. Irrigation uses proximity and passive producers hold one ready harvest. Preserving gives a meal benefit without making old food spoil.
- Rendering uses bounded local detail, merged geometry, existing mobile quality controls and seasonal shader uniforms. See [art and licences](ART.md). The main bundle still triggers Vite's size warning. Test on a physical iPhone and iPad before treating sustained 30 FPS as verified.

## Verification

Run `npm ci` and `npm run build` with Node 24. Serve `dist` on port 3000, set `CHROME` to an installed Chromium executable and run `npm test` and `npm run visuals`. The optional Python Playwright tests `living_smoke.py` and `habitats_smoke.py` use WebKit with isolated saves and accept a `WILDERLAND_URL` override.

| Check | Coverage and result |
| --- | --- |
| Recipe availability | All 82 recipes crafted in each of 15 biome and seed combinations, using seeds 732, 31 and −505. The full route includes hunting for game. |
| Peaceful food supply | A separate pre-hunt save in each combination sustained two simulated hours of movement with two root plots and one berry plot. All 15 runs stayed fed. The test visits known positions directly and tends beds as soon as they mature. It measures food supply, not walking time or frame rate. |
| Weather | Storm and calm controls at maximum cold matched on health, normal healing and hunger across all five biomes. |
| Settlement | All 31 new parts placed, generated finite geometry and returned materials on salvage. Checks include storage, crossings, irrigation, comfort and all 12 specialist processes. |
| Saves and crafting | Version 1 transfers, selected recipes, timed effects, failed batches without spending ingredients and successful orders with linked storage passed. |
| Landscape | All 33 new kinds located on seed 732. Repeat positions, valid journal subjects and sampled geometry below 14,000 vertices per site passed. |
| Build and regression | Type checking, Vite build and the complete local test suite passed. Chromium covered movement, pause and performance reports, waypoints, save reload, dive and rise controls, reduced motion and missing-texture fallback. Field repair, stove and cooking pot checks also passed. |
| Touch and graphics | Headless Linux WebKit passed the portrait order, storage totals, pin reload, journal editing, clay cast and vessel checks. Four landscape views recorded 73–84 draw calls and 150,520–233,161 triangles per sampled frame. |

The five linked screenshots are live WebGL renders from the production bundle at 390 × 844 or 932 × 480. The review script supplies saves, coordinates, weather and time to make the scenes repeatable. Render counts are individual samples. Software rendering on a cloud machine cannot predict sustained Safari performance.
