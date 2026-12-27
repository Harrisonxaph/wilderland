# Field refinements

## 5.6 • Keep the world safe

Old JSON saves and export format v1 remain readable. Autosave checks for a stale tab and pauses on invalid input. Pause → World saves offers the original bytes on failed load, the prior local snapshot (rotated every 90 seconds), an IndexedDB recovery checkpoint and the manual import undo slot. The secondary checkpoint writes changed survey pages and the character/world state atomically. A synchronous local copy protects against background interruption. Export to Files periodically because browser storage can be evicted.

Maps index 4 m cells in 16 × 16 pages. A synthetic 100 km route retained all 325,113 cells in 168,477 JSON characters for the pages. Large worlds still serialise buildings and their compact map on checkpoint. The measured size is not a device timing.

The expedition bench accepts costlier local substitutes. The three-seed test branches from a real workshop and gathered inventory for each of 28 patterns in each biome. It also exercises 86 core recipes. Added recovery, corruption, stale-tab and counterattack regressions. Shelter blocks attacks before payment, dangerous areas block instant bedroll use and occupied pens require release.

## 5.7 • Gilded sentries

Watch the gold-bound pack at an elite's home. Tap Walk twice to Sneak. The creature watches a forward sector and hears nearby movement. Leave bait at the edge of its route via Quick gear → Field, move behind cover and approach while it investigates. Within 2.2 m use Open supply pack. The sentry must be over 2.6 m away or staggered. Combat remains optional. Materials, arrows and bandages return after 15 real minutes, independently of the creature. No new spawn slots or unique treasure.

Focus cycles visible opponents. A dodge cancels a committed wind-up at its stamina cost. Entering shelter refunds an interrupted wind-up. Rain shortens burns and improves conduction. Aiming through the centre of a creature earns the charged bow bonus. Field snares retain their original three-minute clock across streaming. Tests cover watch, retreat behind the guard, taking supplies without damage, single reward, cooldown transfer, snares, four elements and weapon behaviour. Browser captures in review use real seeded gameplay with prepared equipment.

## 5.8 • The tide cuts

Additional side loops branch from old halls. Coast and marsh galleries have shallow spillways, the woodland and Meridian have side routes, and the ridge and meadow gain annexes. Marks under a broken shaft echo those in the hidden chamber. Existing destinations and floor heights stay fixed. The eight-seed traversal run reached all cells across 472 sites and identified 45 floor plans. The touch test entered, annotated the journal by discovery, reloaded in the nave, rotated and walked out.

Map layers only show recorded sightings. Journal links appear after two related observations. The five threads connect physical evidence of floods, abandonment, old animals and ancient sky watching. Shoals turn together, swimming near the bed disturbs sediment, and grass gusts travel in broad fronts. Fallen crossings share a surface with movement. Herds sample drinking sites, wounded animals leave blood trails and territorial animals warn at their boundary.

## 5.9 • Expedition preparation and home

Quick gear → Arrange saves three named sets per world with ammunition and staff element. Missing or broken items prevent a partial change. The old device sets remain available for migration. Inventory has Recent and trade filters. Craft → All recipes searches both lists, with a craft-only toggle and batch quantities up to ten. Storage is used only when explicitly selected. Rich veins reward a metal pick. Meals show group benefits and can be eaten for a missing benefit at full health and food. Sprint uses distinct drain and recovery windows. Bedroll rests take three quiet seconds.

Open a furnishing to move it. The private preview goes through normal placement validation, preserving identity, inventory and production times on commit. Check a chart, bed or board for nearby production and bed counts. Water and roof proximity improve pen yields. Name animals in their pen, mulch soil with fibre and a herb, and replant from the harvest. Plants follow real elapsed time. The full npm test plus 28 Chromium touch layouts, naming, recipe search and crafting passed.
