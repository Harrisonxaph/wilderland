# Wilderland · Expeditions and combat, 5.1–5.5

[Play](https://wilderland-three.vercel.app/) · [Materials and costs](CATALOGUE.md) · [Original combat guide](PHASE5.md)

![A camp built on procedural terrain](review/MeadowWatch.jpg)

## First outing

1. Open the pack, choose Craft, then Expedition. Make a loop snare with one log and three fibre. Carry an apple or a few berries.
2. Open ✥, choose Field and check the wind. Approach a grazer with the wind blowing towards you in Sneak. Try a reed call or put down bait and back away.
3. The first drops from a kill go straight to the pack. Stand by the remains and use Inspect / skin for bone, sinew and a species-specific part. A skinning blade improves recovery. Tracks, nests and shed antlers also respond to inspection.
4. Make a fitting or piece of clothing. Put a sidearm, bow, remedy and food on the belt using Arrange. Save a set there to recall owned gear later.
5. Return to a shelter after dusk. Sleep until dawn when the perimeter is quiet. A bed sets a permanent return point. With a bedroll in the pack, Field can set a one-use return on safe dry land.

## 5.1 · Controls and combat

| Control | Action |
| --- | --- |
| Attack / R | Tap for a quick hit. Hold at least 0.46 seconds for a heavy release costing six more stamina. |
| Guard / C | Face the hit. Time a parry or attack with a shield while guarding to bash. Brace a spear against a charge. |
| Dodge / V | Steer the roll. A successful dodge opens a counter window. |
| ◎ / X | Toggle nearby target focus and strafe. Cover and weapon range still apply. |
| Walk / Z | Cycle walking, running and sneaking. Running drains stamina and increases noise. |
| ✥ / T | Gear wheel, field actions and control preferences. Number keys 1–7 use belt slots. |

Three quick sword swings reward the third hit. The heavy axe can clip adjacent enemies. Charge a spear to throw it up to 13 m. It remains equipped. Bows use ammunition, reward accurate charged shots and can recover an arrow on a kill. Sneak increases opening damage with a knife or bow. The directional marker, wind-up pose, impact sparks, guard feedback, weapon trail and roll animate during play.

![The expedition belt](review/ExpeditionBelt.jpg)

## 5.2 · Living habitats

The game streams up to nine regular creatures plus the existing settlement logic. At most two can pursue at once. Nearby animals periodically choose activities using season, daylight, weather, other animals and field signs. A smaller juvenile can follow an adult. Territorial animals defend nearby young. Predators pursue prey and can drive it away. A reed call draws grazers. Bait attracts both hunters and prey. Snares restrain the first animal through the loop. Up to two of each field lure or trap can be active.

The field panel shows downwind direction and noise radius. Cover, mail, speed and the leaf mantle change detection. An equipped far glass toggles magnification from Field. Watch for bird movement and listen for a flush. The map journal adds attack warnings, weaknesses, ways to respond and material yields to sketches of animals encountered.

## 5.3 · Gear and the four elements

A single Dawn staff uses stamina. Choose an element in ✥ → Field. Basic and charged attacks share one control. No secondary magic resource or permanent specialisation is required.

| Element | In a fight | Other use |
| --- | --- | --- |
| Fire | Burning pulses, nearby spread on a charged hit | Field cast provides 55 seconds of torchlight |
| Frost | Slows, briefly freezes on a charged hit | Face the bank for a 15 second crossing over shallow water |
| Lightning | Arcs to another visible enemy, up to two during rain or on a charged cast | Use rain and positioning to line up enemies |
| Nature | Restores health on impact and roots on a charged hit | Waters nearby dry planted beds and advances growth by 30 seconds |

Field casts cost 24 stamina. Weather never inflicts direct damage. Gear can be changed between encounters. Swap a steel edge for a tusk hook, change a willow grip to oak or exchange the claw and bone guards. Use Ember oil on melee weapons and Spine oil for arrows. Fittings are carried with the character and affect compatible equipment. Stow individual additions under Worn kit. Extra layers attach to the animated rig. Leg and head protection trade mobility for protection from particular blows. Light wraps help dodge, fur insulates and a tide cape helps swimming. See the recipe catalogue for exact parts and workstations.

![Choosing nature in the staff panel](review/FourElements.jpg)

## 5.4 · Camp and settlement

- Build palisades and banded gates. Approach towers and archery stands from the low side. Stakes briefly stagger a pursuer. A wire restrains it. Defensive ditches and banks reduce its speed. A bell warns of nearby threats and a fire post repels hunters.
- Use the sparring figure to compare quick and heavy practice without spending ammunition. The armour stand can show a copy of a worn coat. Store finds at a trophy mount. Read the cartographer’s desk for local structures and field signs.
- The arrow chest, apothecary cabinet, healing table and mender’s bench support preparation. Store all and Take all move transferable stacks. Gear and portable stations stay in the pack. Automatic crafting leaves display shelves and trophy mounts alone.
- Use a grazing pen near a deer or hare. With an apple or berries, tame a nearby grazer. Subsequent feeds after two minutes yield fibre and fur or horn.
- A trail shelter gives cover and rest. Sleeping through the night restores energy and a little health at a food cost. Three meal categories can coexist. Game improves passive recovery, bread and prepared produce help stamina, and cooked seafood makes dodging cheaper. Eating the same category refreshes its timer.

## 5.5 · Mobile interface and rendering

In Craft choose Expedition for the patterns also found on the belt. Search matches the current list including ingredients. Storage draws first from the pack and then reachable containers, excluding display shelves and trophy mounts. Patterns produce one batch, and costs are validated before anything is spent. Open Inventory to compare weapons with the current attachments and arrow choice. Select handedness, button size and height, hit feedback and automatic sidearm behaviour in Arrange.

The renderer bends nearby grass around up to two animals, adds shallow-water splashes from a fixed pool, flickers existing light sources and adjusts the shadow camera and refresh rate under load. Animal routines run on a slower tick than combat. Signs are capped at 60 and drawn as one instanced batch. The existing governor adjusts pixel ratio and detail using frame times. Pause to inspect FPS.

![Filtering the expedition patterns](review/PatternSearch.jpg)

## Compatibility and limits

- Existing version 1 saves remain readable. Equipment, staff choice, meal timers, camp return, stored materials, pen occupants, stand displays and gate state travel in the world backup. Device preferences, wheel shortcuts and saved equipment sets stay in the browser. A set equips available pieces and leaves other slots unchanged.
- Tracks, remains, ground lures, snares, ice and individual animal intentions are local and temporary. Seasonal movement stays near home territory. Predator pursuit drives flight without offscreen population depletion. A pen is a stationary husbandry interaction. The training figure reports attack measurements at its menu. It does not simulate a full sparring opponent.
- Earthworks use a local walkable surface and visual mesh. There is no terrain excavation, global navigation mesh, siege destruction or large-scale herd simulation. A thrown spear returns automatically. Steering focus and assisted aim remain optional.
- All five biomes stay open. No XP, levels, class locks, quests, dungeon bosses or legendary treasure are introduced.

## Verification

Integration builds ran through GitHub Actions on Linux with Node 24, TypeScript and Vite. The main suite used Chromium with software WebGL. A separate Playwright run used Linux WebKit 27.2. The screenshots in this guide come from the running game on a seeded test save with equipment and supplies provided. The camp uses the game's placement function. These checks exercise game logic and browser interaction. They cannot establish thermals, input latency, WebGL driver behaviour or sustained 30 FPS on iPhone or iPad Safari.

| Stage | Targeted verification | GitHub Actions |
| --- | --- | --- |
| 5.1 | Sword chain, bash, spear throw, charged attacks, targeting, belt and left-handed hit areas | [Run](https://github.com/Harrisonxaph/wilderland/actions/runs/52169738759) |
| 5.2 | Predator and prey behaviour, stealth, snaring, skinning, item restore and craft routes | [Run](https://github.com/Harrisonxaph/wilderland/actions/runs/52170206117) |
| 5.3 | Four spell effects, attachment and armour tradeoffs, save rejection, guard, dodge and touch attacks | [Run](https://github.com/Harrisonxaph/wilderland/actions/runs/52170650696) |
| 5.4 | Construction and salvage of all 51 fixtures, gate collision, lookout elevation, shelter, trap, bell, meals, animal pen and bedroll restore | [Run](https://github.com/Harrisonxaph/wilderland/actions/runs/52171094043) |
| 5.5 | Storage rollback, material use, comparison, species notes, sound, touch, selection and crafting | [Run](https://github.com/Harrisonxaph/wilderland/actions/runs/52172330426) |

An early full browser run timed out during Guard against the Briarback. The instrumented rerun checked the actual touch target and the held guard state. The full runs on [5.2](https://github.com/Harrisonxaph/wilderland/actions/runs/52170382646), [5.3](https://github.com/Harrisonxaph/wilderland/actions/runs/52170909332) and [5.4](https://github.com/Harrisonxaph/wilderland/actions/runs/52171295821) passed. The final main workflow also runs the production scene, environment, construction, crafting and combat regressions.

[Live Vercel checks](https://github.com/Harrisonxaph/wilderland/actions/runs/52172724213) exercised the wheel, staff selection, crafting and combat on the published 5.5 build. An expanded layout check found an overlap with enlarged controls. After adjusting the controls, both [Chromium](https://github.com/Harrisonxaph/wilderland/actions/runs/52173255564) and [Linux WebKit](https://github.com/Harrisonxaph/wilderland/actions/runs/52173290779) passed the following checks.

- Each of the eight movement, targeting and combat controls met a minimum 44 × 44 CSS pixels, stayed inside the viewport and avoided the other seven in 28 configurations per engine. The test used 390 × 844, 844 × 390, 812 × 375, 667 × 375, 1024 × 768, 768 × 1024 and 932 × 480 with both handedness settings at standard size and with enlarged, raised controls.
- Touch actions selected a staff from the belt, changed its element, searched patterns and made a snare. These are simulated inputs, with no physical device attached.
- The seeded creature survey covered 17 species in five regions and observed a maximum of nine active creatures. Vite reports a main bundle around 1.05 MB before gzip, 340 KB compressed. Asset and shader costs still need profiling on iOS.

For a cloud rerun, install locked dependencies with `npm ci`, run `npm run build`, serve `dist` on port 3000 and run `npm test`, `npm run refine-views` and `npm run visuals`. Set `CHROME` to the installed Chromium executable. With Playwright WebKit and its Linux dependencies installed, run `WILDERLAND_WEBKIT=1 npm run refine-views` for the alternate engine. Run the review scripts in a disposable checkout because they refresh screenshots.

### Suggested device check

In landscape, enable FPS in Pause. Run through woodland at dusk, fight two pursuers while moving and rotating the camera, then return to a furnished camp during rain. Repeat in portrait with left-handed controls. Check raised and large controls, switching a gear set, a frost crossing, a night at the shelter and export/import with a fed pen. Compare frame rate and input after ten minutes of continuous play. Prior device reports predate these changes.
