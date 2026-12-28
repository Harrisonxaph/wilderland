# The second stair · Wilderland 6.2–6.4

[Play](https://wilderland-three.vercel.app/) · [Original halls](PHASE6.md) · [Materials and recipes](CATALOGUE.md)

## Finding the new dungeons

Walk through the split-sun arch. Stop on the luminous compass about four metres down the first stair. Tap **Enter** to visit the district’s other dungeon. Keep walking straight to explore the original one. On the new landing, the same control returns to the original floor. Walking uphill through either arch always exits to the surface.

Every district receives one additional wing. Its theme follows the district style and its seeded wear value. Two districts can share a theme. No quest, item or keeper kill is needed. The apse has a return shortcut. With a pick equipped, lifting the memorial tile also reveals a way back to the landing.

| District | Wing | Feature | Route | Chapel |
|---|---|---|---|---|
| Hearthfield | Granary of the Last Sun | Golden seed heads | Court | Scales |
| Hearthfield | Abbey of Mute Bells | Bronze bells | Switchback | Echo |
| Yewfold | The Inverted Grove | Hanging roots | Twin galleries | Stars |
| Yewfold | Amber Apiary | Preserved honeycomb | Court | Scales |
| Cairnwatch | The Breathing Foundry | Glowing furnace vents | Switchback | Scales |
| Cairnwatch | Ossuary of the First Giant | Ribs suspended over the crossing | Twin galleries | Echo |
| Reed Court | Reedbound Library | Flood shelves | Court | Echo |
| Reed Court | The Verdigris Still | Apothecary vessels | Twin galleries | Scales |
| Salt Ward | Sanctuary of the Conch | Golden spirals | Switchback | Echo |
| Salt Ward | Pearlglass Grotto | Blue prisms | Twin galleries | Stars |
| The Meridian | The Broken Zenith | Suspended star rings | Switchback | Stars |

**Court** offers a short passage and a longer path through the chapel. **Switchback** takes you through the offering side or around the back of the sanctum. **Twin galleries** adds a patrol to the long bypass. The short route has a pulsing grate. Follow its warning, disarm it from the edge or wear a tide dial to read the countdown. An antidote absorbs a pulse inland and a fish meal does the same at the coast, at a small stamina cost. A quartz mask helps with drifting clouds.

Read the lintel. **Echo** uses three ordered chimes. **Scales** toggles individual weights. **Stars** changes the selected star and its neighbours. Match the lit symbols to the inscription. Partial combinations persist. The chapel, coffer, offering, urn and memorial have independent states on each floor. Urns in the new wings carry shell arrows and berries, repair and medical supplies, or provisions and an antidote.

## Fighting the keepers

| Keeper | Opening |
|---|---|
| Orchard Widower | Draw a charge towards a stone pier. Sidestep and strike the caught antlers with an axe. |
| Kiln of the Ninth Bell | A charged blow during a wind-up can crack the plate. A sweep opens the vents. Magic bypasses armour. |
| Salt Bride | Use a spear against a forming jet. Move out of the turquoise pool before it scalds. |
| Vesperwing | Aim for open wings. Move in during the grounded recovery before it banks away. |
| Walking Shoal | Claws alternate sides. Cross out of the marked half-circle and cut the exposed flank. |

Leave the firelight to attack a roaming keeper. A dodge earns a counter only when the incoming attack would have connected. A shell arrow striking stone can distract a nearby idle dungeon sentry for up to five seconds. Keepers ignore it.

## Bringing discoveries home

Open **Map → Field notes → Visited ruins** to see district coordinates, missed finds, keeper return estimates, field clues and a map shortcut. Visits are recorded separately from the illustrated first sightings. Earlier saves can reconstruct locations with surviving loot, puzzle or encounter records. A previous visit without evidence is recorded on your next trip.

All eight recovered designs remain available after spending their materials. Star them, pin one for shopping or inspect missing resources and workstations. On loading an older save the game checks the bag and stored items for rare materials and finished designs. A design with no surviving evidence can be relearned by finding its material. The existing Discovery shelf displays up to six stored finds. Nearby crafting leaves them untouched.

## Verification

- TypeScript and the production build passed. The production bundle still triggers Vite’s chunk-size warning at about 374 kB compressed.
- The full npm test suite passed, including the Chromium world and touch smoke test. After binding charged hits to their own projectile, the build, Phase 5 and 6 combat suites, discovery checks and refinement tests passed again.
- The keeper tests replay the two 60-second firelight cases and off-lane dodges. Neither camp trial damaged a keeper. Neither off-lane roll granted a counter. In the seed 732 close-range sword-and-mail test, staying still and attacking won one fight out of five, down from five. All five appropriate-weapon duels with timed dodges succeeded. These are specific scripted tactics, not player win rates.
- The wing tests checked 449 generated districts on eight seeds. All 11 themes occurred. The three shortest paths from the first tile to the keeper tile measured 11, 12 and 13 grid steps. A half-metre flood test used the collision solver to check access to residents, fixtures and the apse. The tests also solved the mechanisms and checked transfer, exit, export, import and single claims.
- Discovery tests covered all eight depleted recipes, stars, pins, old inventories, pulse protection, shell distractions, district state and display geometry. Linux WebKit touch automation switched wings, reloaded, returned, opened the district map link and pinned an exhausted design. The original coffer reload and Kiln warning checks passed in WebKit.
- The captures below use seeded saves in the running Chromium game at 932 × 480. The four frames recorded 17–18 draws and 35,868–49,086 triangles. These counters do not establish sustained frame rate. Physical iPhone and iPad Safari testing, visual polish and optimisation remain for the final pass.

### Gameplay captures

[Inverted Grove](review/wing-root.jpg) · [Breathing Foundry](review/wing-flue.jpg) · [Abbey of Mute Bells](review/wing-bell.jpg) · [Broken Zenith](review/wing-orbit.jpg)

The new interiors retain the original masonry, entrance and keeper families. Eleven decorated themes share three route structures. These are side wings inside existing ruins, with no new surface generation or Phase 7 systems. All added geometry is generated in the project from original code.
