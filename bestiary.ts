import type { Item } from "./provisions.ts";
import type { Zone } from "./world.ts";

// The same timings drive the warning, pose, hit volume and recovery.
export const attacks = {
  bite:   { label:"Bite",   tell:.56, reach:2.1, hit:14, rest:1.64, cue:"snarl" },
  rush:   { label:"Charge", tell:1.08,reach:4.7, hit:19, rest:2.15, cue:"bellow" },
  rake:   { label:"Pounce", tell:.81, reach:3.2, hit:16, rest:1.72, cue:"snarl" },
  sweep:  { label:"Sweep",  tell:1.15,reach:2.85,hit:17, rest:2.05, cue:"rattle" },
  spit:   { label:"Spit",   tell:1.24,reach:7.5, hit:12, rest:2.35, cue:"hiss" },
} as const;
export type Pattern = keyof typeof attacks;
export type Shape = "hart"|"hare"|"boar"|"lynx"|"ram"|"drake"|"crab"|"wolf";
type Temper = "shy" | "territorial" | "hunter";
export type Weakness = "arrow"|"axe"|"spear"|"magic"|"blade";
function species(name:string, form:Shape, temper:Temper, pattern:Pattern,
  hp:number, weak:Weakness, material:Item, fur:number, trim:number, size=1){
  return {name,form,temper,pattern,hp,weak,material,fur,trim,size};
}
export const beasts = {
  stag: species("Stag","hart","shy","bite",24,"arrow","fiber",0xa65d2e,0xe6bd80),
  wolf: species("Wolf","wolf","hunter","bite",52,"spear","iron",0x524f50,0xada599),
  clover: species("Cloverlop","hare","shy","bite",16,"arrow","honey",0xc28448,0xffe1a6,.82),
  briar: species("Briarback","boar","territorial","rush",65,"spear","pitch",0x75462f,0xa6b452),
  ember: species("Emberlynx","lynx","hunter","rake",46,"blade","poppy",0xbb4726,0xffb94e),
  fallow: species("Fernhart","hart","shy","bite",26,"arrow","oakHeart",0x76513b,0xa6cb64),
  oak: species("Oakmantle","ram","territorial","sweep",70,"axe","oakHeart",0x50382b,0x95bc4f,1.09),
  shade: species("Shadetooth","lynx","hunter","bite",53,"magic","willow",0x343042,0x58d7cb),
  snow: species("Rimefoot","hare","shy","bite",18,"arrow","frostleaf",0xd4e6ee,0x758eaf),
  cairn: species("Cairnhorn","ram","territorial","rush",76,"magic","iron",0x586477,0x9ddcfa,1.12),
  flint: species("Flintmaw","drake","hunter","sweep",62,"axe","quartz",0x3d4754,0xffac59),
  reed: species("Reedrunner","drake","shy","bite",22,"arrow","iris",0x3f8069,0xc9e371,.78),
  bog: species("Mire tusk","boar","territorial","bite",60,"blade","tin",0x503948,0xe19855),
  fen: species("Fenwhistle","drake","hunter","spit",42,"arrow","morel",0x275459,0xe6fb7b),
  foam: species("Foamclaw","crab","shy","bite",22,"arrow","shell",0xe97147,0xffe6bb,.72),
  reef: species("Reefwarden","crab","territorial","sweep",72,"axe","salt",0x2d6a77,0xf49a51,1.11),
  brine: species("Brinesail","drake","hunter","rake",56,"spear","holly",0x254660,0x5ff5f0),
};
export type Species = keyof typeof beasts;
export const ranges:Record<Zone, [Species,Species,Species]> = {
  Meadows:["clover","briar","ember"], Woodland:["fallow","oak","shade"],
  Mountains:["snow","cairn","flint"], Marshlands:["reed","bog","fen"],
  Coastlands:["foam","reef","brine"]
};
export function population(zone:Zone, hostile:boolean, roll:number):Species {
  if(roll<.18) return hostile?"wolf":"stag";
  return ranges[zone][!hostile?0:roll<.57?1:2];
}

export const arms = {
  knife: {range:2.55, damage:14, energy:8, delay:.39, draw:0, kind:"blade"},
  sword: {range:3.15, damage:33, energy:14, delay:.59, draw:0, kind:"blade"},
  waraxe:{range:2.85, damage:42, energy:21, delay:.94, draw:.32, kind:"axe"},
  spear: {range:4.45, damage:24, energy:12, delay:.64, draw:.15, kind:"spear"},
  wand: {range:18, damage:29, energy:19, delay:.87, draw:.22, kind:"magic"}
} as const;
export const arm=(id?:Item)=>arms[id as keyof typeof arms]??arms.knife;
export const oneHand=(id?:Item)=>id==="knife"||id==="sword"||id==="spear"||id==="waraxe";
export const damageFor=(base:number,kind:Weakness,weak:Weakness,counter:boolean)=>
  Math.round(base*(kind===weak?1.25:1)*(counter?1.5:1));
