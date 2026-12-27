# Wilderland 5.11–5.15

A pre-Phase 6 refinement release. Existing world seeds, native materials, buildings and discovered points remain in place. No levels, classes, quests, new elements, bosses or legendary rewards were added. Weather still affects comfort and stamina without taking health.

## 5.11 · Keep the return trip safe

- Survey pages still encode 16 × 16 cells. Reader and writer share caps of 2,000,000 cells and 60,000 pages. At capacity a warning explains that mapping has stopped. Existing exploration and new gameplay changes remain saveable subject to browser storage. The limit is per world. There is no automatic map pruning.
- The journal checks new state before committing. It retains the prior validated string for the rolling recovery copy without expanding every explored page again. Cross-tab mismatch still pauses saving. A backup already over the reader limits requires a prior valid copy.
- Saved melee outfits migrate without ammunition. Missing bow ammunition offers the available substitute by name. Workstations retain four metres of working range and check obstruction and elevation. Reachable stores still use their shorter range.
- Temporary protection clears ground exposure. Stepping onto danger or losing protection starts a full warning interval. Up to twelve unskinned carcasses are remembered for 90 seconds of real time. Claiming removes the record along with the grant.

## 5.12 · Approach a Gilded pack

Observe the keeper, then use Sneak and get behind it. Bait can draw it away. A sentry checks a last known position after losing sight. Sight, noise and alarms have distinct cues. Look for feeding pauses on the coast, a lookout on a ridge, a concealed pause in the marsh and turns into the wind in woodland. These behaviours use existing residents.

Tap **Open supply pack** and hold still for 0.75 seconds. Movement, damage, an attack, detection, leaving reach or tapping again can cancel the search. Suspicion at full alert prevents looting even three metres away. A stagger or defeat allows immediate access. The reward and 15-minute cooldown persist. Cycle nearby actions to reach a door or plant instead. Guard positions and incomplete searches remain transient.

The belt shows ammunition, charge cost, remaining ice time and a warning when the attack would leave too little stamina to dodge. Fire, frost, lightning and nature show situational hints. Nature healing requires a hostile species. A charged spell can still root prey.

### Combat measurements

A controlled simulation used an 88-health wolf held in position, able to attack. Unmodified weapons, quick attacks, bodkin arrows and no evasive input. These are single-target results for this setup only.

|Weapon|Distance|Seconds to defeat|Stamina left after reserving one roll|Health lost|
|---|---:|---:|---:|---:|
|Sword|1.4 m|1.19|42|14|
|Waraxe|1.4 m|2.20|21|0|
|Spear|1.4 m|1.43|48|14|
|Longbow|5 / 12 / 22 m|1.14 / 1.39 / 1.75|40|0|
|Recurve|5 / 12 m|1.13 / 1.38|51|0|

Recurve with bodkins could not reach 22 m. The waraxe interrupted the close attack. Keep existing raw damage for now. The fixture excludes moving targets, deliberate misses, multiple opponents and player reaction time.

## 5.13 · Prepare at home

Open **Inventory → Expedition preparation** for estimated walking time, return point, ammunition, repairs, effects and successful fishing conditions. The estimate assumes continuous walking and excludes buffs. Open Inventory beside a resource to inspect base yields and tool suitability.

Save an outfit through **✥ → Arrange**. It remembers consumable counts up to six per supply and forty per ammunition type. Expedition preparation lists what can be withdrawn and from which reachable stores. Restocking draws only available shortages and leaves other inventory untouched. Older outfits need to be saved again to remember supplies.

Both recipe lists support favourite outputs, pinning, storage and auto parts. A pin remembers which recipe family was selected even for shared outputs such as cord. The ledger shows the raw shortage for one batch using standard component recipes. Directly available alternatives take precedence. Complex alternative ingredient chains are not globally optimised. The actual order validates a private inventory before committing.

## 5.14 · Explore and return

- Extra gallery connections preserve old walkable cells. Brass floor marks lead uphill at key junctions. Flower size varies by biome and season without changing the harvest ID or adding an instance.
- The journal retains a second sighting more than 96 m away for repeatable field discoveries. Select it for a return map point. Compare at least three linked subjects with a second sighting or a linked clay impression to uncover additional evidence across five historical threads. Undiscovered sites stay hidden.
- Check the bed, chart or board for nearby stock, shelter gaps, crop readiness, pinned ingredients and feeding times. Building advice names missing roofs and exposed edges. The selected bed warns about respawn consequences.

## 5.15 · Test on the move

**Pause → Touch & visibility** includes separate environment and action volumes and an optional 1.5-second extension to the fishing reaction window. Layouts reuse a nearby viewport height for the same width, hand and size profile as browser bars change. New placements store normalised centres. A height change over 120 pixels can use a separate layout.

**Pause → Save performance report** includes two-second windows, frame times, orientation and activity. The fields saveMs, streamMs and renderMs hold peak CPU milliseconds for the synchronous journal, terrain load and primary render submission. They exclude GPU completion and asynchronous storage. Run `node performance.mjs report.json` to summarise the report. Earlier reports remain supported.

## Verification and remaining limits

The build, full automated suite, Chromium 156 touch suite and Linux WebKit 27.2 suite passed locally. The first WebKit toolbar-resize test exposed a displaced attack button. Both engines passed after the centre correction. The last display-only adjustment removed a duplicate frame timing label. The full automated suite was run again after that adjustment.

|Command|Coverage|
|---|---|
|`npm run build`|TypeScript and production bundling. Vite warns about a large chunk of about 356 kB gzipped.|
|`npm test`|Map bounds and rejected writes, old saves, survival, equipment, gathering, professions, territory, scenery, audio, browser movement, swimming, imports and fallback graphics.|
|`node return-trip.mjs`|108 m continuous dry route on seed 732 with fresh inventory, gathering, crafting a fire, travel, retracing steps and restoring the save. A simulation using game collision and activity functions, without the rendered joystick or live enemies.|
|`node local-expedition.mjs`|86 recipes and 28 expedition patterns across five biomes and three seeds. Some checks branch from prepared stock.|
|`node depth-test.mjs`|472 sites, 147 distinct plans, connectivity of every floor cell, 403,551 traversal steps, 56,454 legacy position samples.|
|`npm run test:touch`|Chromium mobile layouts, control editing and recovery, crafting, touch dungeon entry and exit, no-kill supply pack, reward and cooldown after reload.|
|`npm run test:webkit`|Linux WebKit mobile layouts, equipment, crafting, recovery, changed toolbar height, rotation and settings persistence.|

The browser suites use fresh test profiles and deterministic fixtures. The woodland pack test seeds the starting location and uses touch input. The new CI jobs run touch and WebKit separately. The gallery images are browser captures, including [preparation](review/Departure.jpg), [field patterns](review/Codex.jpg) and [the sentry](review/Sentry.jpg).

### Physical acceptance remains open

Run at least ten minutes each on iPhone and iPad Safari. Cross dense woodland and water, visit a furnished rainy camp, fight two pursuers, enter a gallery, rotate, background Safari and return. Repeat with a large older save. Compare early and late windows, time below 30 FPS, 95th-percentile frame time against 33.3 ms and input response. Check the saved layout as the browser bars move. The earlier phone assessment predates this release. Cloud software rendering cannot establish sustained mobile performance.
