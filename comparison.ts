import { physical } from "./outfit.ts";
import { affinity, arm, attacks, beasts, type Species } from "./bestiary.ts";
import { bowStats, quiver } from "./equipment.ts";
import { parts } from "./hunt.ts";
import { items, info, type Item, type Survival } from "./provisions.ts";
export function weaponLine(l: Survival, id: Item) {
  const current = ["bow", "longbow", "recurve"].includes(id)
      ? bowStats(id, quiver(l))
      : arm(id),
    mod = physical(l, id);
  return (
    Math.round(current.damage * mod.impact) +
    " impact · " +
    (current.delay * mod.delay).toFixed(2) +
    " s · " +
    current.range +
    " m · " +
    (current.energy + mod.energy) +
    " stamina"
  );
}
export function compare(l: Survival, id: Item) {
  const slot = info(id).slot;
  if (!slot) return "";
  const old = l.gear[slot];
  return (
    (slot === "weapon" ? "<br>" + weaponLine(l, id) : "") +
    (old && old !== id
      ? "<br>Wearing " +
        items[old].name +
        " · " +
        (slot === "weapon" ? weaponLine(l, old) : items[old].hint)
      : "")
  );
}
export function notes(id: Species) {
  const b = beasts[id],
    a = attacks[b.pattern];
  const tell =
    b.temper === "shy"
      ? "Shy · approach upwind"
      : (b.temper === "hunter" ? "Hunter" : "Territorial") +
        " · " +
        a.label +
        " · " +
        a.tell +
        " s warning · " +
        a.reach +
        " m · " +
        {
          spit: "Sidestep or deflect",
          rush: "Brace with a spear",
          bite: "Parry the bite",
          sweep: "Back out of reach",
          rake: "Dodge across the leap",
        }[b.pattern];
  return (
    tell +
    ". Weak to " +
    b.weak +
    (affinity[id]
      ? ". Magic · weak to " +
        affinity[id]![0] +
        ", resists " +
        affinity[id]![1]
      : "") +
    ". Yields " +
    items[b.material].name +
    " and " +
    items[parts[b.form]].name +
    "."
  );
}
