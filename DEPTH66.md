# Wilderland 6.6 · Discovery and survival

[Play](https://wilderland-three.vercel.app/) · [Field catalogue](CATALOGUE.md) · [Production screenshots](review/depth66) · [Measurements](review/depth66/results.txt)

## A route to try

Look for a ring of brass on an old monument, in a ruined court, at a natural arch or deep in a cave. Stand near it and open **Journey → Engravings**. Read the symbols from the foot of the carving towards the rim. A wrong note only resets the sequence. Visit during rain or after dark to get a second mineral. No map pin will lead you there.

In **Pack → Craft**, check Smithing after mining a silver seam. Take an ironbark heart and two billets of rain steel to a forge for a Tide cleaver. A discovered cave design lets you use two more hearts to build a Bell watchtower. If you prefer a shield, keep your sword and fit a Galvanic edge. Pack a wand, choose one of its four elements and time a counter to carry that element into melee.

## Audit and boundaries

The starting point was [6.5](LIVING_WORLD.md), commit `cd323cd`. It already had visits, charts, tomb puzzles, keeper rewards, repair, fittings, permanent shops, gardens, domestic animals, bridges, trophy racks, armour stands, charged attacks, parries, spoor and elemental casting. The gaps were largely between systems. A monument rarely changed how one built at home. Ordinary gathering sites offered few visually identifiable special materials. Orchard and hive siting had little effect on each other. Two weapon styles and species-specific spell matchups were missing.

6.6 keeps the existing seed, height field, biome access, save envelope, inventory and time systems. There is no new objective list, XP, skill tree, required boss, weather damage, paid service or multiplayer. All additions use original procedural models, the game's existing materials and synthesised effects. No new runtime dependencies or external assets.

## A · The surveyors and the rising water

The four accounts form a loop. Each can be the first find. An independent coordinate hash selects 27% of candidate landmarks before suitability checks. The order of Reed, Wave and Sun varies by site. The same location gives its reward once. Other sites of that type still give materials and a physical collection piece.

| Variant | Evidence | Plan | Main mineral |
| --- | --- | --- | --- |
| Sun reader on a monument | Split sun lens and the old waterline | Sun banner | Tide amber |
| Bell court in the ruins | Silent bell and the last alarm | Vaulted root cellar | Lamp salt |
| Sounding arch | Ivory sounding key and a depth gauge | River parapet bridge | Tide amber |
| Echo vault in a dry cave | The boatwright’s circlet and missing passengers | Bell watchtower | Lamp salt |

Two units of the main mineral are guaranteed. Rain above 0.25 or a local hour before 06 or after 18 adds one of the other mineral. Amber also reveals Afterlight cordial. Lamp salt reveals Lamplighter’s loaf. The cave veil conceals the existing end chamber, fades at contact and clears permanently on solving the dial. It does not seal the route. No terrain was excavated. Archives avoid occupied foundations, use at most four nearby meshes and reuse carved geometries. Partial and solved sequences and the four plan flags share the existing saved changes dictionary. Displaying or storing a find cannot unlearn the plan.

## B · Eight professions

The [generated catalogue](CATALOGUE.md) lists recipe costs, workstations, effects, fittings, repairs, structures and specialist processes. The regular recipe book now has 108 entries comprising 87 general, eight keeper and 13 new field designs including the two weapons in D. The 28 expedition patterns remain separate. Finding the lead material reveals each field design. The Workshop commits recovered designs with the order, including parts made during that order.

| Profession | New decisions |
| --- | --- |
| Mining | Roughly one in seven ore or crystal IDs has a rich seam. White silver is a by-product. A starter pick recovers one flake, metal picks two. The grade survives regrowth. |
| Smithing | One flake plus iron ore yields two rain steel, three with fitted bellows. Spend a billet at a fitted forge through **Journey → Workshop** for a full reforge of worn gear and 90 seconds of Sure hands. Ordinary repair remains cheaper. |
| Woodcutting | About one in nine eligible trees carries pale shelf fungi. Bronze axes yield two ironbark hearts instead of one. Hearts compete between weapons, hafts and load-bearing structures. |
| Fletching | An ironbark haft saves three stamina and recovers faster at lower impact. Twelve rime shafts per batch trade damage and range for slowing prey. |
| Fishing | The Silver shimmer hook replaces the shore hook and adds a glassfin at night. Bait or a spinner can also find it on rainy nights or with a lucky matched cast. The native catch remains. |
| Cooking | Glassfin pasties aid stamina recovery for 180 seconds. Lamplighter’s loaves slow hunger for 145 seconds. The base can also seal fruit with wax. |
| Herblore | About one in five herb IDs has pale moon sorrel shoots. Harvest them at night or in rain. Grow the crop at home for three leaves per five-minute cycle. |
| Alchemy | Reed infusion saves energy on shots and spells for 150 seconds. Chill varnish slows enemies on contact for 85 seconds and replaces ember oil. Afterlight lasts four minutes. |

Fittings use the existing edge, grip and guard slots. Galvanic edges arc on heavy melee but cost time and three extra stamina. A petal guard is suited to rakes and bites at the cost of sweep protection. New marks share one local batch capped at 36 sites. A mark outside this budget can still be harvested.

## C · Settlement catalogue

Ten additions bring the furnishing and specialist fixture set to 61. The four archive designs are permanent and cost normal building materials each time. The stair tower and freestanding stepped balcony support walking. The parapet bridge uses the crossing rules and side rails. The turf-covered root cellar provides storage and preservation through a hatch panel. It has no walk-in basement. This avoids changing the height field under older homes.

The other six pieces are the ironbark balcony, counterweight defence, amber lantern, honey press, surveyor’s cabinet and carved settle. The counterweight interrupts a hostile for 2.25 seconds with a six-second per-creature reset. The lantern and banner use kiln-fired sea glaze. The cabinet holds real finds and is excluded from automatic ingredient withdrawals. Existing trophy storage and armour stands remain usable, with a helmet added to the dressed stand. Storage sorts by name and **Store matching stacks** fills existing stacks only.

A hive and orchard within five metres give one extra unit each. Flowers and irrigation still apply. Press honey into beeswax for the lantern or cellar preserves. Brew heather mead from sorrel, fruit and honey. Keep the press, player and a permanent still within four metres of each other with clear access for an extra dose of Reed infusion or Chill varnish.

## D · Fighting styles and wildlife

| Style | Choice |
| --- | --- |
| Sword and shield | Bash from guard or time a parry, release guard and answer during the 1.25-second opening. Choose a guard to suit the enemy. |
| Two-handed | Tide cleaver has 3.64 m reach, 49 base damage, 26 base stamina and a 0.43 s commitment. Heavy blows expose ordinary unbraced targets. Movement is slower and a shield is unavailable. |
| Dual | Reed twins have 2.32 m reach, 16 damage and eight stamina. Chain within 0.67 s for the third cut. A timed parry returns five stamina. No shield. |
| Spear | At the outer edge of a thrust, interrupt a committed ordinary attacker. Holding the attack still throws the spear. |
| Ranged | Use light shafts for damage at distance, rime for control or the existing specialist alternatives. Clarity reduces shot costs. |
| Magic and hybrid | Staff bolts use the table below. For a melee alternative, carry a wand and strike an exposed foe with the Galvanic edge to invoke the selected element. No fifth element or permanent class. |

Staff hits against ordinary creatures use 1.30× for a weakness and 0.72× for a resistance. Resistance suppresses the spell's extra effect. Existing keeper mechanics and physical damage rules remain separate. Read tracks to learn the matchup.

| Creature | Weak | Resists | Creature | Weak | Resists |
| --- | --- | --- | --- | --- | --- |
| Briarback | Fire | Nature | Emberlynx | Frost | Fire |
| Oakmantle | Lightning | Nature | Shadetooth | Nature | Frost |
| Cairnhorn | Nature | Lightning | Flintmaw | Fire | Frost |
| Mire tusk | Frost | Nature | Fenwhistle | Lightning | Fire |
| Reefwarden | Lightning | Frost | Brinesail | Nature | Fire |

Moon-marked variants use 6.8% of eligible non-elite hostile spawn rolls beyond 68 m. They weave at night, carry silver and sorrel, and have the normal health budget. A second hunter can circle while a leader commits. Territorial animals can disengage. Fresh and fading signs help with tracking. Enemies crouch into attacks, recoil on impact and show an amber final 190 ms of the existing warning. The paired and two-handed animations use the existing rig, with the long grip aligned from the two hands. New short attack sounds use the existing Web Audio path.

## E · Verification and balance

[Selected console output, build hashes and scene measurements](review/depth66/results.txt)

- **A through D** each passed a production TypeScript/Vite build, the non-interactive regression chain through sound rendering and dedicated production browser checks. The full general Chromium journey at the end of `npm test` ran in E. Revised shots have numeric suffixes. A statue placement through a tree was moved, near-camera foliage was cut back, bridge and balcony rail collisions were checked, and equipment variants were made to refresh after changing fittings.
- **E** passed the full 27-script `npm test` chain including the original touch, export, dive, reduced-motion and missing-texture tests. An initial isolated test copy was missing ground.png. The rerun included both source textures. The existing `npm run test:webkit` suite passed, including 28 touch layouts, left-handed controls, crafting, relocation and save recovery. Extended focused checks additionally passed press reach, defence cooldown, display isolation, failed-order rollback and auto-crafting.
- **Expedition** used a single seed-732 character and saved change set. It solved the real Echo vault at night, harvested ironbark and silver from generated nodes, ordered rain steel, a cleaver and a Galvanic edge, built a Bell watchtower with the vault plan, then beat a 65 HP Briarback and survived with 100 HP. Export and reimport preserved the tower, equipment, creature cooldown and spent dial. The script supplies iron, hide, quartz, lashings, logs and access to a forge. It moves between actual sites by coordinates. This is a simulation integration test. Browser runs separately approached the tower on foot with the resulting save, solved the dial by touch, fought seeded residents and ordered rain steel and its follow-up edge by touch. A discovered design used to require reloading after a Workshop order. Both browsers verified immediate availability after the fix.
- **Availability** sampled 144 chunks per seed for 732, −505 and 31. Each of 15 seed/biome combinations had eligible silver and ironbark nodes. Counts ranged from four to 256 silver and nine to 309 ironbark in the sampled biome areas. Counts depend on biome area and include deposits that need stronger tools. They do not guarantee a short walk from any particular camp. Existing local routes for 87 standard recipes and 28 expedition patterns passed in all 15 combinations. The new chains use separate transaction and harvest tests. No claim of every rare plan having been played from a fresh start in each biome.
- **Repeatability** preserves the normal harvest on rare sites. Grade is stable, plants can be cultivated, and the arch or ruin can be visited without solving anything. A solved dial gives no duplicate reward after reload. Other sites, different combinations and variable harvest conditions support continued exploration. The story has four accounts, so the lore eventually repeats. A Moon-marked hunt is an alternative source of silver and sorrel. It is never required.

### Before and after

These are JPEG captures of the Vite production game loaded with reproducible local saves in a touch-enabled browser. No concept art or compositing. The left column uses the original 6.5 build at the same coordinates. These compare composition and features. Simulated time, camera motion, adaptive detail and the contents of the save can differ.

| Stage | 6.5 | 6.6 |
| --- | --- | --- |
| A · End of the cave | ![Original cave](review/depth66/before-cave.jpg) | ![Echo vault](review/depth66/A-cave.jpg) |
| B · Fitted equipment, night | ![Starting kit](review/depth66/before-yard-night.jpg) | ![Fitted sword and shield](review/depth66/B2-kit-night-ready.jpg) |
| C · Woodland clearing | ![Cleared site](review/depth66/prior3-village.jpg) | ![Twelve-piece settlement](review/depth66/C3-village.jpg) |
| D · Briarback | ![Sword at Briarback](review/depth66/past-duel.jpg) | ![Two-handed wind-up](review/depth66/D-duel-wind.jpg) |
| E · Approach after the expedition | ![Original approach](review/depth66/old-venture-compact.jpg) | ![Watchtower and forge](review/depth66/solo-venture-compact.jpg) |

| Stage | Additional visual checks |
| --- | --- |
| A | [Veil removed](review/depth66/A-cave-open.jpg) · [Night court](review/depth66/A2-court-night.jpg) · [Storm arch](review/depth66/A-arch-storm-tall.jpg) · [Statue](review/depth66/A4-statue-storm-tall.jpg) |
| B | [Resource marks](review/depth66/B2-seam.jpg) · [Day stance](review/depth66/B2-kit-ready.jpg) · [Portrait rain](review/depth66/B2-kit-storm-tall-ready.jpg) |
| C | [Stairs](review/depth66/C2-stairs.jpg) · [Cellar](review/depth66/C2-cellar.jpg) · [Bridge](review/depth66/C-bridge.jpg) · [Night](review/depth66/C3-village-night.jpg) · [Portrait storm](review/depth66/C3-village-storm-tall.jpg) |
| D | [Strike](review/depth66/D-duel-strike.jpg) · [Paired night attack](review/depth66/D-pair-night-tall-strike.jpg) · [Storm cast](review/depth66/D-magic-storm-strike.jpg) · [Moon-marked pounce](review/depth66/D-moon-night.jpg) |
| E | [Crafting in portrait](review/depth66/E2-work-day-tall-revealed.jpg) · [Landscape](review/depth66/E2-work-revealed.jpg) · [Night movement](review/depth66/E2-venture-night-approach.jpg) · [Storm approach](review/depth66/E2-venture-storm-tall-approach.jpg) |

Visual review covered surface shading, light and shadow, silhouettes, hand and equipment alignment across poses, terrain contact, view obstruction and mobile controls. Construction review uses a provisioned clearing and display stock. The isolated bridge shot uses a saved fixture. Sampled terrain, crossing, support, traversal, arm transforms, grass bounds and texture continuity also have automated checks. Review is representative. It cannot certify every procedural intersection, hand pose, garment or light combination. Foliage can still hide feet and hand contact on the long grip is approximate.

### Renderer evidence and limitations

Playwright Core 1.66.1 on Linux, WebKit build 2413 and Chromium with SwiftShader enabled. New views use 800 × 418 or 390 × 760 CSS pixels. A sample covers 36 changing game frames without screenshot or menu work during the sample. P95 is the 35th sorted frame interval. Renderer counters include the passes active for that frame. Memory is resident Three.js geometry and texture counts, not device RAM. The night Chromium expedition recorded 69,424,293 bytes of JS heap at the final snapshot. WebKit exposes no equivalent heap figure here. No GPU memory estimate or long-duration leak test was obtained.

| WebKit view | FPS | P95 ms | Draw calls | Triangles | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Open cave | 17.89 | 86 | 7–10 | 21,856–29,100 | 9 |
| B · Equipped traveller | 6.87 | 225 | 67–87 | 125,707–159,664 | 82–83 |
| C · Furnished court | 6.16 | 257 | 76–100 | 154,532–246,178 | 94 |
| D · Combat | 5.61 | 303 | 74–96 | 122,227–156,755 | 93 |
| E · Night woodland | 5.32 | 295 | 74–94 | 159,455–217,902 | 92 |
| E · Portrait storm | 6.34 | 244 | 56–78 | 123,260–184,491 | 75–77 |
| E · Isolated day, 6.5 | 12.21 | 123 | 69–85 | 152,741–204,352 | unavailable |
| E · Isolated day, 6.6 | 10.95 | 124 | 71–93 | 158,988–220,943 | 90–92 |

The first six samples shared a cloud machine with other checks and are unsuitable for ranking the builds. The last two ran sequentially with one browser. The new scene includes the earned tower, forge and equipment. It was about 10% slower in this brief comparison. At detail range 31 the furnished court added six draws and 20,069 triangles over the cleared site. The renderer stepped down to 24 during the cave, equipment and settlement probes. [Compact court](review/depth66/LOD-village-compact.jpg) and [compact combat](review/depth66/LOD-duel-compact.jpg) retain the tower and weapon silhouettes. Outdoor snapshots used 16 textures, cave snapshots seven. The concurrent Chromium night portrait sample measured 2.27 FPS with 708 ms P95. Vite warns about the 1.19 MB main JavaScript bundle, 395 kB gzip.

**Sustained 30 FPS has not been demonstrated.** None of these figures measures iPhone or iPad Safari. Device acceptance remains open. On physical phones and tablets test a 15-minute route between a dense base, combat, streaming woodland and a cave, in both orientations and in a storm. Record model, OS, heat and power mode, save the in-game performance report, inspect frame pacing and memory pressure, then background, resume and reimport a copy of an older save. Recheck simultaneous movement and guarding, camera clearance on narrow stairs and long-grip alignment at close range.

### Reproduction

Use Node 24 and a clean checkout. The browser commands require local Chromium and Playwright WebKit with Linux browser libraries. Set CHROME if Chromium is outside /usr/bin/chromium. Run the server in a separate shell.

```sh
npm ci
npm run build
python3 -m http.server 3166 --bind 127.0.0.1 --directory dist
```

```sh
export WILDERLAND_URL=http://127.0.0.1:3166/
npm test
npm run test:webkit
WILDERLAND_WEBKIT=1 npm run test:depth66
WILDERLAND_WEBKIT=1 WILDERLAND_PROFILE=1 node depth66-view.mjs check cave kit village duel
node depth66-view.mjs check work venture-night-tall
```

The separate baseline server used the production output of `cd323cd`. Run the same view script with that URL and the tags `before`, `prior3`, `past` and `old` for the original cave, clearing, combat and expedition respectively. The viewer seeds only its isolated browser context. The player save format and production HUD remain shared with the ordinary game.

Work stops at 6.6.
