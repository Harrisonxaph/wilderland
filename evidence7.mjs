import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const path = "review/release/",
  read = (tag) => JSON.parse(readFileSync(path + tag + ".json"));
const before = read("before"),
  after = read("after");
assert.equal(after.length, 16);
const lines = [
  "# Wilderland · Phase 7 render log",
  "",
  "Vite production builds on Linux Playwright WebKit with software rendering. Reused [save inputs](saves.json), inspection camera, weather, lighting hour and mobile viewport. Full measurements are in [before.json](before.json) and [after.json](after.json). The controller adapts independently in both runs. Atmospheric time, enemies and player motion advance during capture. Each row has 24 frame intervals after at least 20 warm-up frames. Startup is elapsed navigation to observing the first inspect frame, including first render and polling. It is local and excludes WAN latency.",
  "",
];
function table(head, rows) {
  const row = (xs) => "| " + xs.join(" | ") + " |";
  lines.push(row(head), row(head.map(() => "---")), ...rows.map(row), "");
}
const compare = (a, b) => {
  assert.equal(a.length, b.length);
  table(
    [
      "Scene",
      "Start ms",
      "FPS",
      "P95 ms",
      "Over 50 ms",
      "Draws",
      "Triangles",
      "Geometries",
      "Textures",
    ],
    a.map((q, i) => {
      const r = b[i];
      assert.equal(q.id, r.id);
      const delta = (k, j) =>
        [q, r]
          .map(
            (x) =>
              (j !== undefined ? x[k][j] : x[k]) || (k === "over50" ? 0 : "–"),
          )
          .join(" → ");
      return [
        q.id,
        delta("boot"),
        delta("fps"),
        delta("p95"),
        delta("over50"),
        delta("draws", 1),
        delta("triangles", 1),
        delta("geometry", 2),
        delta("textures"),
      ];
    }),
  );
};
lines.push(
  "## Original comparison",
  "",
  "Left values are ccfd599, right values are Phase 7. Draws and triangles are mean submissions for the main reported render, geometry and texture figures are peak geometry count and final texture count. A dash means unavailable. These counters do not measure resident bytes or GPU time.",
  "",
);
compare(before, after);
lines.push(
  "## Phase 7 frame breakdown",
  "",
  "First and last 12 frames. Stage values are sampled CPU peaks in ms within rolling measurement windows, sometimes across a window boundary. Zero can mean that work did not run or the window had reset. Render submission may include driver waits. Stage peaks need not be simultaneous. Detail is the tree range in metres and scale is the pixel ratio.",
  "",
);
table(
  [
    "Scene",
    "Early → late FPS",
    "Range",
    "Scale",
    "CPU",
    "Render",
    "Mirror",
    "Entities",
    "Streaming",
    "Save",
  ],
  after.map((q) => [
    q.id,
    q.first + " → " + q.last,
    q.detail.join("/"),
    q.ratio.join("/"),
    ...["cpu", "render", "mirror", "entities", "stream", "save"].map(
      (s) => q.stage?.[s + "Ms"] ?? "–",
    ),
  ]),
);
lines.push(
  "## Extended woodland control",
  "",
  "Identical untouched forest, 90 intervals per build, sequential. Adaptive range and scale settled at 24 and 0.7. A single small cloud sample is sensitive to host load.",
  "",
);
table(
  [
    "Build",
    "FPS",
    "First → last 45",
    "P95 ms",
    "Over 50 ms",
    "Draws",
    "Triangles",
  ],
  ["65", "66", "7"].map((k) => {
    const r = read("control" + k)[0];
    return [
      "[" + { 65: "6.5", 66: "6.6", 7: "7" }[k] + "](control" + k + ".json)",
      r.fps,
      r.first + " → " + r.last,
      r.p95,
      r.over50,
      r.draws[1],
      r.triangles[1],
    ];
  }),
);
if (existsSync(path + "retry66.json")) {
  lines.push(
    "## Repeat of slower outdoor scenes",
    "",
    "60 intervals per scene in reverse build order, first [Phase 7](retry7.json), then [6.6](retry66.json). Shown in the same column order as above. Original results retained.",
    "",
  );
  compare(read("retry66"), read("retry7"));
}
lines.push(
  "## Storm control",
  "",
  "180 intervals on the same shoreline, one browser at a time. See [6.6](storm66.json) and [Phase 7](storm7.json).",
  "",
);
compare(read("storm66"), read("storm7"));
lines.push(
  "## Production captures",
  "",
  "First and later captures come directly from the game. Select the files for full size. Moving subjects and timings vary.",
  "",
);
table(
  ["Scene", "Phase 6.6", "Phase 7"],
  after.flatMap(({ id }) =>
    ["", "-late"]
      .filter((s) => existsSync(path + "before-" + id + s + ".jpg"))
      .map((s) => [
        id + s,
        ...["before", "after"].map((k) => {
          const file = k + "-" + id + s + ".jpg";
          assert(existsSync(path + file));
          return "![" + id + " " + k + "](" + file + ")";
        }),
      ]),
  ),
);
writeFileSync(path + "README.md", lines.join("\n"));
