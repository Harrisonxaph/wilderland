import {
  effects as benefits,
  quiver,
  remaining,
  serviceLife,
} from "./equipment.ts";
import {
  items,
  recipeBook as recipes,
  info,
  repairCost,
  type Survival,
  type Item,
  type Position,
  type Stacks,
  type Recipe,
} from "./provisions.ts";
import { spawnPoint, transfer } from "./settlement.ts";
import { designs, patternRecipe } from "./craftwork.ts";
import { supply } from "./workshop.ts";
import { describe } from "./activities.ts";

export function project(l: Survival, stock = l.bag) {
  if (l.pattern) {
    const plan = designs.find((d) => d.out === l.pattern);
    return plan && patternRecipe(plan, stock);
  }
  if (l.pinned) return recipes.find((r) => r.out === l.pinned);
}
// Show a one-batch breakdown without spending items. Carry spare outputs
// between branches just as the workshop does.
export function shopping(r: Recipe, stock: Stacks) {
  const left = { ...stock },
    short: Stacks = {},
    stations = new Set<string>();
  function walk(plan: Recipe, count: number, depth: number) {
    if (plan.at)
      stations.add((plan.improved ? "Improved " : "") + items[plan.at].name);
    for (const [id, n] of Object.entries(plan.inputs) as [Item, number][]) {
      let need = n * count - (left[id] ?? 0);
      const sub = recipes.find((q) => q.out === id);
      if (need > 0 && sub && depth < 8) {
        const batches = Math.ceil(need / sub.amount);
        walk(sub, batches, depth + 1);
        need -= batches * sub.amount;
      }
      if (need > 0) short[id] = (short[id] ?? 0) + need;
      left[id] = Math.max(0, -need);
    }
  }
  walk(r, 1, 0);
  return { short, stations: [...stations] };
}
const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function restock(
  l: Survival,
  p: Position,
  index: number,
  commit = false,
) {
  const needs = { ...l.outfits?.[index]?.supplies };
  const lines: string[] = [];
  const pool = supply(l, p, true);
  for (const [id, limit] of Object.entries(needs) as [Item, number][]) {
    let missing = limit - (l.bag[id] ?? 0);
    for (const s of pool.sources.slice(1)) {
      if (missing <= 0) break;
      const n = Math.min(missing, s[id] ?? 0);
      if (!n) continue;
      const box = l.home?.pieces.find((q) => q.store === s);
      if (!box || (commit && !transfer(l, box, id, -n))) continue;
      lines.push(
        escapeText(box.label || "Store " + box.id) +
          " · " +
          n +
          " × " +
          items[id].name,
      );
      missing -= n;
    }
  }
  return lines;
}
export function provisionsForTrip(l: Survival) {
  const kit: Stacks = {};
  for (const id of Object.keys(l.bag) as Item[]) {
    if (
      info(id).use ||
      [
        "arrow",
        "shellArrow",
        "bodkin",
        "bait",
        "bandage",
        "mending",
        "snare",
      ].includes(id)
    )
      kit[id] = Math.min(
        l.bag[id]!,
        id.endsWith("Arrow") || id === "arrow" || id === "bodkin" ? 40 : 6,
      );
  }
  return kit;
}
export function departure(l: Survival, p: Position) {
  const bed = l.bedroll ?? spawnPoint(l.home),
    ammo = quiver(l),
    r = project(l);
  const worn = (Object.values(l.gear) as Item[])
    .filter((id) => serviceLife[id])
    .map(
      (id) =>
        items[id].name +
        " · " +
        remaining(l, id) +
        "/" +
        serviceLife[id] +
        " · repair with " +
        items[repairCost(id)].name,
    );
  const supplyLines = (l.outfits ?? [])
    .map((set, i) => {
      if (!set?.supplies) return "";
      const pulls = restock(l, p, i);
      return (
        "<p>" +
        escapeText(set.name) +
        " · " +
        (describe(set.supplies) || "No supplies saved") +
        "</p>" +
        (pulls.length
          ? pulls.join("<br>") +
            '<br><button data-restock="' +
            i +
            '">Take listed supplies</button>'
          : "No matching shortages in reachable stores.")
      );
    })
    .join("");
  const effects = Object.entries(l.effects ?? {}).map(
    ([id, n]) =>
      benefits[id as keyof typeof benefits] + " " + Math.ceil(n) + "s",
  );
  const plan = r && shopping(r, l.bag);
  return `<details class="departure"><summary>Expedition preparation</summary>
 <p>Return · ${bed ? (l.bedroll ? "One-use bedroll before bed" : "Selected bed") + " · " + Math.round(Math.hypot(bed.x - p.x, bed.z - p.z)) + " m" : "Starting point"}<br>
 Food · ${Math.ceil(l.food)} · about ${Math.floor(l.food / (l.gear.carry === "pack" ? 0.168 : 0.21) / 60)} min walking before buffs<br>
 ${ammo ? items[ammo].name + " ×" + l.bag[ammo] : "No arrows"} · ${l.bag.bandage ?? 0} bandages<br>
 ${effects.join(" · ") || "No active effects"}</p>
 ${worn.join("<br>")}
 ${r && plan ? `<p>◆ ${items[r.out].name} · one batch with auto parts<br>${plan.stations.join(" · ") || "By hand"}<br>${describe(plan.short) || "Materials packed"}</p>` : ""}
 <h3>Restock from nearby stores</h3>Save worn gear in Arrange to remember supplies, up to 6 of each and 40 per arrow type. Only shortages are taken.
 ${supplyLines}
 <h3>Angler’s notes</h3>
 ${l.catches?.map((t) => items[t.fish].name + " · " + t.region + " · " + items[t.rod].name + (t.bait ? " + bait" : "") + " · " + (t.night ? "night" : "day") + (t.rain ? " in rain" : "")).join("<br>") || "Land a fish to record its tackle and conditions."}
 </details>`;
}
