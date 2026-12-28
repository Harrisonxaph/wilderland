import type { World, Changes } from "./world.ts";
import { absolute, threshold, names, vaultName } from "./depth.ts";
import { wingOf } from "./wings.ts";
import { guardianOf, keepers, seeps } from "./keepers.ts";

// Index actual visits and old persistent finds. Do not reveal unexplored districts.
export function ruinsLog(w: World, changes: Changes, now = Date.now()) {
  const visited = new Set<string>();
  for (const key of Object.keys(changes)) {
    const match =
      /^(?:visit|coffer|deep|note|chord|dial|cache|grate|offering|tablet|hall):((?:wing:)?-?\d+,-?\d+)$/.exec(
        key,
      );
    if (match) visited.add(match[1]);
  }
  return [...visited].reverse().flatMap((key) => {
    const wing = key.startsWith("wing:"),
      id = key.replace(/^wing:/, "");
    const [i, j] = id.split(",").map(Number);
    const site = w.ruins.cell(i, j);
    if (!site || site.id !== id) return [];
    const here = absolute(site, 0, threshold + 0.65),
      theme = wingOf(site);
    const has = (what: string) => changes[what + ":" + key];
    const time = (has("deep") ?? 0) - now;
    const chapter = has("dial")
      ? "Chapel solved"
      : has("note") || has("lenses")
        ? "Chapel started"
        : "Chapel unsolved";
    const boss = keepers[guardianOf(site)];
    const clue = wing
      ? theme.lore +
        " " +
        [
          "A short stair cuts through the court. The chapel gallery skirts the grate.",
          "Beyond the chapel, the long gallery leads around the flue.",
          "Take the offering hall for the long way round. Mine back from the memorial tile.",
        ][theme.route]
      : "A second stair opens from the compass on the landing. Look behind the chapel for a hidden chamber.";
    const status = [
      chapter,
      has("coffer") ? "Coffer opened" : "Coffer hidden",
      has("tablet") ? "Memorial found" : "Memorial missing",
      has("offering") ? "Offering taken" : "Offering remains",
      has("grate") ? "Grate disabled" : "Active grate",
    ].join(" · ");
    const watch =
      time > 0
        ? "Returns after departure · " + Math.ceil(time / 60000) + " min"
        : "Watch for " + boss.name;
    const prep =
      seeps[site.zone] +
      " · " +
      (site.zone === "Coastlands" ? "Bring a fish meal" : "Bring an antidote") +
      " or a quartz mask.";
    return [
      {
        key,
        ...here,
        title: wing ? theme.title : vaultName(site),
        district: names[site.style] + " · " + id,
        status,
        clue,
        watch,
        prep,
        weakness: boss.clue,
      },
    ];
  });
}
