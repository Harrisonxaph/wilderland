# Wilderland · Phase 7 render log

Vite production builds on Linux Playwright WebKit with software rendering. Reused [save inputs](saves.json), inspection camera, weather, lighting hour and mobile viewport. Full measurements are in [before.json](before.json) and [after.json](after.json). The controller adapts independently in both runs. Atmospheric time, enemies and player motion advance during capture. Each row has 24 frame intervals after at least 20 warm-up frames. Startup is elapsed navigation to observing the first inspect frame, including first render and polling. It is local and excludes WAN latency.

## Original comparison

Left values are ccfd599, right values are Phase 7. Draws and triangles are mean submissions for the main reported render, geometry and texture figures are peak geometry count and final texture count. A dash means unavailable. These counters do not measure resident bytes or GPU time.

| Scene | Start ms | FPS | P95 ms | Over 50 ms | Draws | Triangles | Geometries | Textures |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| meadow | 5054 → 4172 | 15.79 → 13.42 | 85 → 94 | 21 → 23 | 65 → 61 | 133054 → 119082 | 80 → 79 | 16 → 16 |
| forest | 3187 → 2774 | 9.88 → 9.21 | 146 → 168 | 24 → 24 | 83 → 78 | 183425 → 167674 | 92 → 88 | 16 → 16 |
| marsh | 2848 → 2796 | 10.91 → 13.25 | 174 → 107 | 23 → 22 | 80 → 77 | 150350 → 130558 | 92 → 91 | 16 → 16 |
| coast | 2515 → 2392 | 12.79 → 13.03 | 114 → 119 | 23 → 24 | 75 → 66 | 139316 → 108528 | 83 → 80 | 16 → 16 |
| snow | 2802 → 3135 | 16.02 → 14.61 | 88 → 109 | 17 → 20 | 61 → 58 | 136936 → 120403 | 84 → 83 | 16 → 16 |
| falls | 2393 → 2803 | 14.45 → 11.32 | 89 → 118 | 21 → 23 | 73 → 66 | 132323 → 117358 | 89 → 87 | 16 → 16 |
| rain | 2511 → 3857 | 13.75 → 8.32 | 120 → 187 | 21 → 24 | 70 → 68 | 131782 → 126686 | 92 → 91 | 16 → 16 |
| dive | 2136 → 2750 | 28.54 → 20.41 | 52 → 57 | 2 → 12 | 20 → 20 | 24998 → 24998 | 23 → 23 | 10 → 10 |
| cave | 2257 → 2057 | 25.61 → 27.3 | 60 → 47 | 2 → 1 | 9 → 9 | 29278 → 29279 | 7 → 7 | 7 → 7 |
| village | 3102 → 2488 | 10.23 → 11.36 | 198 → 123 | 22 → 24 | 84 → 82 | 174457 → 155866 | 94 → 94 | 16 → 16 |
| night | 2323 → 4338 | 14.08 → 6.51 | 110 → 319 | 22 → 24 | 63 → 59 | 140377 → 106654 | 78 → 77 | 16 → 16 |
| stairs | 2243 → 4027 | 10.63 → 7.49 | 136 → 243 | 24 → 24 | 77 → 73 | 183428 → 166266 | 93 → 93 | 16 → 16 |
| sail | 2168 → 2790 | 15.17 → 14.85 | 107 → 95 | 20 → 22 | 56 → 56 | 87538 → 88085 | 75 → 80 | 16 → 16 |
| duel | 2532 → 2885 | 13.17 → 8.87 | 103 → 180 | 24 → 24 | 84 → 81 | 138488 → 128667 | 93 → 92 | 16 → 16 |
| wing | 1544 → 1686 | 19.14 → 17.37 | 67 → 75 | 6 → 17 | 16 → 16 | 47882 → 47882 | – → 18 | – → 5 |
| boss | 1472 → 2233 | 16.38 → 12.55 | 87 → 132 | 21 → 21 | 14 → 12 | 38848 → 36076 | – → 14 | – → 5 |

## Phase 7 frame breakdown

First and last 12 frames. Stage values are sampled CPU peaks in ms within rolling measurement windows, sometimes across a window boundary. Zero can mean that work did not run or the window had reset. Render submission may include driver waits. Stage peaks need not be simultaneous. Detail is the tree range in metres and scale is the pixel ratio.

| Scene | Early → late FPS | Range | Scale | CPU | Render | Mirror | Entities | Streaming | Save |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| meadow | 13.03 → 13.82 | 31/24 | 0.85/0.7 | 67 | 52 | 11 | 6 | 0 | 2 |
| forest | 7.83 → 11.17 | 24 | 0.7 | 94 | 74 | 20 | 2 | 1 | 0 |
| marsh | 12.67 → 13.89 | 24 | 0.7 | 60 | 45 | 12 | 2 | 0 | 0 |
| coast | 12.27 → 13.89 | 31/24 | 0.85/0.7 | 74 | 72 | 13 | 5 | 0 | 2 |
| snow | 16.93 → 12.85 | 31/24 | 0.85/0.7 | 111 | 109 | 12 | 4 | 0 | 1 |
| falls | 11.14 → 11.51 | 31/24 | 0.85/0.7 | 65 | 52 | 15 | 7 | 0 | 1 |
| rain | 8.21 → 8.44 | 31/24 | 0.85/0.7 | 63 | 59 | 0 | 1 | 0 | 0 |
| dive | 20.55 → 20.27 | 31 | 0.85 | 27 | 19 | 0 | 2 | 1 | 0 |
| cave | 30 → 25.05 | 31 | 0.85 | 34 | 28 | 0 | 2 | 1 | 2 |
| village | 11 → 11.74 | 24 | 0.7 | 71 | 58 | 10 | 1 | 0 | 0 |
| night | 6.27 → 6.76 | 24 | 0.7 | 95 | 82 | 0 | 3 | 0 | 0 |
| stairs | 8.15 → 6.93 | 24 | 0.7 | 80 | 73 | 0 | 1 | 0 | 0 |
| sail | 13.82 → 16.04 | 31/24 | 0.85/0.7 | 56 | 42 | 14 | 4 | 0 | 1 |
| duel | 8.39 → 9.4 | 24 | 0.7 | 99 | 57 | 43 | 5 | 1 | 0 |
| wing | 16.95 → 17.8 | 31/24 | 0.85/0.7 | 19 | 17 | 0 | 1 | 0 | 0 |
| boss | 10.65 → 15.29 | 31/24 | 0.85/0.7 | 17 | 15 | 0 | 3 | 0 | 1 |

## Extended woodland control

Identical untouched forest, 90 intervals per build, sequential. Adaptive range and scale settled at 24 and 0.7. A single small cloud sample is sensitive to host load.

| Build | FPS | First → last 45 | P95 ms | Over 50 ms | Draws | Triangles |
| --- | --- | --- | --- | --- | --- | --- |
| [6.5](control65.json) | 5.99 | 5.3 → 6.88 | 271 | 90 | 81 | 175154 |
| [6.6](control66.json) | 9.69 | 9.5 → 9.88 | 197 | 88 | 83 | 184081 |
| [7](control7.json) | 9.53 | 9.3 → 9.78 | 150 | 87 | 78 | 167634 |

## Repeat of slower outdoor scenes

60 intervals per scene in reverse build order, first [Phase 7](retry7.json), then [6.6](retry66.json). Shown in the same column order as above. Original results retained.

| Scene | Start ms | FPS | P95 ms | Over 50 ms | Draws | Triangles | Geometries | Textures |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| stairs | 3000 → 3675 | 9.59 → 9.56 | 157 → 152 | 60 → 58 | 77 → 73 | 182126 → 165273 | 93 → 93 | 16 → 16 |
| night | 3347 → 3050 | 10.63 → 12.81 | 145 → 141 | 57 → 49 | 61 → 58 | 130546 → 106624 | 78 → 77 | 16 → 16 |
| rain | 2578 → 3657 | 12.92 → 9.62 | 119 → 178 | 57 → 60 | 69 → 67 | 129494 → 125290 | 92 → 91 | 16 → 16 |
| duel | 2758 → 2937 | 8.74 → 9 | 224 → 200 | 58 → 59 | 83 → 79 | 138250 → 126967 | 93 → 92 | 16 → 16 |

## Storm control

180 intervals on the same shoreline, one browser at a time. See [6.6](storm66.json) and [Phase 7](storm7.json).

| Scene | Start ms | FPS | P95 ms | Over 50 ms | Draws | Triangles | Geometries | Textures |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| rain | 3884 → 4106 | 13.79 → 13.08 | 106 → 123 | 172 → 164 | 69 → 67 | 129717 → 125328 | 92 → 91 | 16 → 16 |

## Production captures

First and later captures come directly from the game. Select the files for full size. Moving subjects and timings vary.

| Scene | Phase 6.6 | Phase 7 |
| --- | --- | --- |
| meadow | ![meadow before](before-meadow.jpg) | ![meadow after](after-meadow.jpg) |
| forest | ![forest before](before-forest.jpg) | ![forest after](after-forest.jpg) |
| forest-late | ![forest before](before-forest-late.jpg) | ![forest after](after-forest-late.jpg) |
| marsh | ![marsh before](before-marsh.jpg) | ![marsh after](after-marsh.jpg) |
| coast | ![coast before](before-coast.jpg) | ![coast after](after-coast.jpg) |
| snow | ![snow before](before-snow.jpg) | ![snow after](after-snow.jpg) |
| falls | ![falls before](before-falls.jpg) | ![falls after](after-falls.jpg) |
| rain | ![rain before](before-rain.jpg) | ![rain after](after-rain.jpg) |
| dive | ![dive before](before-dive.jpg) | ![dive after](after-dive.jpg) |
| cave | ![cave before](before-cave.jpg) | ![cave after](after-cave.jpg) |
| village | ![village before](before-village.jpg) | ![village after](after-village.jpg) |
| village-late | ![village before](before-village-late.jpg) | ![village after](after-village-late.jpg) |
| night | ![night before](before-night.jpg) | ![night after](after-night.jpg) |
| stairs | ![stairs before](before-stairs.jpg) | ![stairs after](after-stairs.jpg) |
| sail | ![sail before](before-sail.jpg) | ![sail after](after-sail.jpg) |
| sail-late | ![sail before](before-sail-late.jpg) | ![sail after](after-sail-late.jpg) |
| duel | ![duel before](before-duel.jpg) | ![duel after](after-duel.jpg) |
| duel-late | ![duel before](before-duel-late.jpg) | ![duel after](after-duel-late.jpg) |
| wing | ![wing before](before-wing.jpg) | ![wing after](after-wing.jpg) |
| boss | ![boss before](before-boss.jpg) | ![boss after](after-boss.jpg) |
| boss-late | ![boss before](before-boss-late.jpg) | ![boss after](after-boss-late.jpg) |
