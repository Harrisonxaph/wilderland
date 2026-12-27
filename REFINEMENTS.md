# Field refinements

## 5.6 • Keep the world safe

Old JSON saves and export format v1 remain readable. Autosave checks for a stale tab and pauses on invalid input. Pause → World saves offers the original bytes on failed load, the prior local snapshot (rotated every 90 seconds), an IndexedDB recovery checkpoint and the manual import undo slot. The secondary checkpoint writes changed survey pages and the character/world state atomically. A synchronous local copy protects against background interruption. Export to Files periodically because browser storage can be evicted.

Maps index 4 m cells in 16 × 16 pages. A synthetic 100 km route retained all 325,113 cells in 168,477 JSON characters for the pages. Large worlds still serialise buildings and their compact map on checkpoint. The measured size is not a device timing.

The expedition bench accepts costlier local substitutes. The three-seed test branches from a real workshop and gathered inventory for each of 28 patterns in each biome. It also exercises 86 core recipes. Added recovery, corruption, stale-tab and counterattack regressions. Shelter blocks attacks before payment, dangerous areas block instant bedroll use and occupied pens require release.
