import { provisionsForTrip } from "./expedition.ts";
import {
  info,
  type PackingList,
  type Item,
  type Survival,
} from "./provisions.ts";
import { ranged, quiver, remaining, serviceLife } from "./equipment.ts";
export function recordKit(l: Survival, index: number, name: string) {
  const sets = (l.outfits ??= [null, null, null]);
  const ammo = ranged(l.gear.weapon) && quiver(l);
  sets[index] = {
    supplies: provisionsForTrip(l),
    name: name.trim().slice(0, 22) || "Set " + (index + 1),
    worn: (Object.values(l.gear) as Item[]).filter(
      (id) => id !== "roll" && id !== "lantern",
    ),
    ...(ammo ? { ammo } : {}),
    element: l.element ?? "fire",
  };
}
export function unavailable(l: Survival, set: PackingList) {
  return [
    ...set.worn,
    ...(set.ammo && set.worn.some(ranged) ? [set.ammo] : []),
  ].filter((id) => !l.bag[id] || (serviceLife[id] && !remaining(l, id)));
}
export function dressKit(l: Survival, set: PackingList) {
  if (!set.worn.length || unavailable(l, set).length) return false;
  const next: Survival["gear"] = {
    weapon: l.gear.weapon,
    axe: l.gear.axe,
    rod: l.gear.rod,
    pick: l.gear.pick,
  };
  for (const id of Object.values(l.gear))
    if (id === "roll" || id === "lantern") next[info(id).slot!] = id;
  for (const id of set.worn) next[info(id).slot!] = id;
  l.gear = next;
  if (set.ammo && set.worn.some(ranged)) l.ammo = set.ammo;
  if (set.element) l.element = set.element;
  return true;
}
