import type { World, Zone } from "./world.ts";
import type { Survival } from "./provisions.ts";

// A single continuous field drives ground tint, grass, salvage and exposure.
// Sample in world space so the same site survives chunk and LOD handovers.
export const dampness = (world: World, x: number, z: number) =>
  world.noise(x / 16 + 71, z / 16 - 84);

export const habitats = {
  Meadows: [
    { name: "Honey downs", grass: 0xc2aa48, bloom: 0xffe890, ground: 0xbba155 },
    {
      name: "Clover hollows",
      grass: 0x68a643,
      bloom: 0xff9fbb,
      ground: 0x739844,
    },
  ],
  Woodland: [
    {
      name: "Russet bracken",
      grass: 0x91703a,
      bloom: 0xfdb371,
      ground: 0x926b3c,
    },
    { name: "Moss groves", grass: 0x418455, bloom: 0xb8deff, ground: 0x416247 },
  ],
  Mountains: [
    {
      name: "Heather slopes",
      grass: 0x96717b,
      bloom: 0xd19de9,
      ground: 0x987877,
    },
    { name: "Rime fields", grass: 0x9bafb4, bloom: 0xc6f3ff, ground: 0x98a6bb },
  ],
  Marshlands: [
    {
      name: "Sedge islands",
      grass: 0xb9a452,
      bloom: 0xa26b32,
      ground: 0x928039,
    },
    { name: "Peat beds", grass: 0x377b54, bloom: 0x643423, ground: 0x464f37 },
  ],
  Coastlands: [
    {
      name: "Marram dunes",
      grass: 0xe1c073,
      bloom: 0xffe0b0,
      ground: 0xe5b679,
    },
    { name: "Salt flats", grass: 0x83a59c, bloom: 0xbdadff, ground: 0x9ea69a },
  ],
} as const;
export type Exposure =
  "Pollen" | "Spores" | "Wind chill" | "Midges" | "Sea spray";
export const advice: Record<Exposure, string> = {
  Pollen:
    "Dry days on the downs slow stamina recovery. Herb-wrapped trout steadies your breath.",
  Spores:
    "Spores slow stamina recovery in rainy moss groves. Iris antidote keeps them at bay.",
  "Wind chill":
    "Rime fields feel colder at night and in rain. Wear hide or drink poppy tea.",
  Midges:
    "After dark, midges in peat beds slow stamina recovery. Barkskin keeps them off.",
  "Sea spray":
    "Swims and storms chill the salt flats. Warm food or a bronze scale coat helps.",
};
export const localRisk: Record<Zone, Exposure> = {
  Meadows: "Pollen",
  Woodland: "Spores",
  Mountains: "Wind chill",
  Marshlands: "Midges",
  Coastlands: "Sea spray",
};
export type Conditions = {
  night: boolean;
  rain: number;
  season?: string;
  bonus?: string;
};
export function hazard(
  zone: Zone,
  wet: boolean,
  weather: Conditions,
  swimming: boolean,
): Exposure | undefined {
  switch (zone) {
    case "Meadows":
      if (!wet && !weather.night && weather.rain < 0.15) return "Pollen";
      break;
    case "Woodland":
      if (wet && weather.rain > 0.25) return "Spores";
      break;
    case "Mountains":
      if (wet && (weather.night || weather.rain > 0.25)) return "Wind chill";
      break;
    case "Marshlands":
      if (wet && weather.night) return "Midges";
      break;
    case "Coastlands":
      if (wet && (swimming || weather.rain > 0.25)) return "Sea spray";
      break;
  }
}
export function exposed(l: Survival, hazard: Exposure | undefined) {
  const b = l.effects;
  if (b?.incense) return;
  switch (hazard) {
    case "Pollen":
      if (b?.endurance) return;
      break;
    case "Spores":
      if (b?.immunity) return;
      break;
    case "Midges":
      if (b?.guard) return;
      break;
    case "Wind chill":
      if (b?.warmth || b?.resistance || l.gear.coat === "coat") return;
      break;
    case "Sea spray":
      if (l.gear.feet || b?.warmth || b?.resistance || l.gear.coat === "scale")
        return;
      break;
  }
  return hazard;
}
