import type { Survival, Item } from "./provisions.ts";
export const elements = ["fire", "frost", "lightning", "nature"] as const;
export type Element = (typeof elements)[number];
export const palette = {
  fire: 0xff7d32,
  frost: 0x7cdfff,
  lightning: 0xe0a2ff,
  nature: 0x74ff82,
};
export const lore = {
  fire: "Scorch for three seconds, one in rain or water. Charge to spread flame to nearby enemies. Raise a light outside battle.",
  frost:
    "Slow the target. A charged bolt briefly freezes it. Cast over shallow water to lay ice.",
  lightning:
    "Arc to one nearby enemy, or two in rain or on charge. Cover blocks arcs.",
  nature:
    "Heal 4 on hitting a hostile creature, or 8 on charge. A charged hit also roots. Tend nearby planted crops outside battle.",
};
export function rollCost(l: Survival) {
  const g = l.gear;
  return (
    16 +
    (g.neck === "quarrySeal" ? 3 : 0) -
    (l.effects?.sea ? 2 : 0) +
    Number(g.head === "helm") * 2 +
    (g.legs === "greaves" ? 2 : g.legs === "wraps" ? -2 : 0)
  );
}
export function physical(l: Survival, id: Item | undefined) {
  const g = l.gear;
  const clarity = l.effects?.clarity ? 2 : 0;
  if (id === "wand")
    return { energy: (g.ring2 ? -3 : 0) - clarity, impact: 1, delay: 1 };
  if (id === "bow" || id === "longbow" || id === "recurve")
    return {
      energy:
        -clarity +
        (g.hands === "bracer" ? -2 : 0) -
        (g.grip === "hornGrip" ? 3 : 0),
      impact: 1,
      delay: 1,
    };
  return {
    energy:
      (g.edge === "stormEdge" ? 3 : 0) +
      (g.grip === "counterGrip"
        ? -3
        : g.grip === "oakGrip" || g.grip === "hornGrip"
          ? 2
          : 0),
    impact:
      (g.grip === "counterGrip" ? 0.89 : 1) *
      (g.edge === "steelBit" ? 1.14 : 1) *
      (g.grip === "willowGrip" ? 0.9 : g.grip === "oakGrip" ? 1.14 : 1),
    delay:
      (g.grip === "willowGrip" ? 0.83 : 1) *
      (g.grip === "counterGrip" ? 0.92 : 1) *
      (g.edge === "stormEdge"
        ? 1.22
        : g.edge === "ashEdge"
          ? 1.12
          : g.edge === "steelBit"
            ? 1.08
            : 1),
  };
}
export function guardValue(l: Survival, pattern: string) {
  const g = l.gear;
  return (
    (g.guard === "splitGuard"
      ? pattern === "sweep"
        ? -2
        : ["rake", "bite"].includes(pattern)
          ? 4
          : 0
      : 0) +
    (g.head === "helm" && ["rush", "sweep"].includes(pattern) ? 3 : 0) +
    (g.legs === "greaves" && ["bite", "rake"].includes(pattern) ? 2 : 0) +
    (g.cloak === "shellCape" && pattern === "spit" ? 4 : 0)
  );
}
export const moveFactor = (l: Survival, swimming: boolean) =>
  (l.gear.weapon === "greatblade"
    ? 0.89
    : l.gear.weapon === "paired" && !swimming
      ? 1.06
      : 1) *
  (l.gear.coat === "mail"
    ? 0.959
    : l.gear.coat === "scale" && !swimming
      ? 0.98
      : 1) *
  (l.gear.head === "helm" ? 0.975 : 1) *
  (l.gear.legs === "greaves" ? 0.97 : 1) *
  (swimming && l.gear.cloak === "shellCape" ? 1.18 : 1);
