import { relicPlans } from "./provisions.ts";
import { keepers, keeperHealth } from "./keepers.ts";
import { departure, restock, project } from "./expedition.ts";
import { tool, requirementFor, yieldFor, describe } from "./activities.ts";
import { mealBenefit } from "./provisions.ts";
import { designList, fabricate } from "./craftwork.ts";
import { compare } from "./comparison.ts";
import { rollCost } from "./outfit.ts";
import { niches, type Niche } from "./calendar.ts";
import { supply, order, sourceHint } from "./workshop.ts";
import { richVein, special } from "./activities.ts";
import { habitats, advice, localRisk, type Exposure } from "./habitats.ts";
import type { Zone } from "./world.ts";
import {
  flies,
  type Fly,
  ammunition,
  effects,
  fitting,
  fittings,
  quiver,
  remaining,
  serviceLife,
  type Ammo,
  type Improved,
  type Effect,
} from "./equipment.ts";
import {
  distance,
  items,
  info,
  recipeBook as recipes,
  portions,
  capacity,
  use,
  near,
  repair,
  repairCost,
  fit,
  stationPiece,
  type Item,
  type Station,
  type Position,
  type Survival,
  type Craft,
} from "./provisions.ts";
import {
  lineLabel,
  type Conditions,
  actionName,
  fishing,
  type Work,
  type Target,
} from "./activities.ts";
import {
  ranged,
  type Beast,
  fullHealth,
  title as beastName,
  type Encounters,
} from "./encounters.ts";
import { beasts, ranges, attacks } from "./bestiary.ts";
import { risks } from "./danger.ts";
const paths: Record<string, string> = {
  knife: "M4 20L9 15M5 13L11 19M8 14L19 3L18 9L10 16",
  coat: "M4 4L9 2L12 6L15 2L20 4L23 12L19 14L17 11L18 22H6L7 11L5 14L1 12ZM12 7V21",
  bag: "M8 7V5q0-5 8 0v2 M6 6h12l3 5v9l-3 2H6l-3-2v-9z M4 10l8 3 8-3 M11 12h2v4h-2z M7 17v2h10v-2",
  shield: "M12 2 3 5v6q0 7 9 11 9-4 9-11V5ZM12 6v11m-4-7h8",
  dodge: "M3 4l7 8-7 8m10-16 7 8-7 8",
  spear: "M2 22 16 8m-3-1 9-5-5 9zm-5 6 3 3",
  sword: "M5 19 2 22m1-8 7 7m-4-4L17 4l5-2-2 6L9 19 M9 15l8-8",
  axe: "M4 22 17 3M9 5l8 3 2 7 4-6-4-6-8-1zM4 18l3 2",
  pick: "M4 22 16 6M4 4Q17-2 22 18L15 9z",
  leaf: "M3 22 16 9M6 17Q2 7 21 3q-2 18-14 16M11 14l-1-4m3 2 4 1",
  log: "M5 12 16 2q6 0 6 8L10 21M10 21Q1 23 3 14q4-6 8 3zM6 15l1 3m4-6 7-6m-4 9 5-4",
  rod: "M3 22 17 2l3 13q1 7-4 5l-1-3 2 1 M4 16q-4-4 2-5 5 2 2 6z",
  bow: "M3 3Q19 2 14 10L10 14Q2 19 3 3M3 3l18 18M10 14q-1 9 11 7 1-13-7-11M4 20 21 3m-6 0h6v6",
  arrow: "M3 21 20 4M14 4l7-1-1 7-6-6M5 19v-5l4-4v5h5l-4 4z",
  fire: "M11 2q-1 6-5 10L4 9C-4 24 22 27 21 13l-3 2Q19 7 11 2zM9 21q-2-4 3-8l3 8",
  bench: "M2 9h20v4H2zM5 13v9m14-9v9M5 17h14M8 3l6 3M13 2l-3 5",
  forge: "M2 6h20v4l-7 3v3l4 4H5l4-4v-3Q2 12 2 6zM8 6v4h13",
  still: "M3 21v-6l4-6V3h4v6l3 6v6zM4 15h9M10 4l10 5v6M18 16h4v5h-4z",
  flask: "M9 3h6m-5 0v6L4 17q-2 5 4 5h8q6 0 4-5l-6-8V3M7 14q3-2 5 0t5 0",
  gem: "M4 9 10 2l7 1 4 6-9 13zM4 9h17M11 2 9 9l3 12 4-12-3-6",
  ore: "M2 17 6 7l7-4 6 3 3 11-7 4H6zM6 7l5 4 8-5M11 11l4 9m-4-9-5 9",
  rock: "M2 18 5 8l8-4 7 5 2 9-9 2zM5 8l7 4 8-3m-8 3 1 8",
  bar: "M2 13l10-8h8l2 7-11 7H2zM2 13h8l10-8m-10 8 1 6",
  fish: "M2 12Q11 1 18 10l4-4v12l-4-4Q10 22 2 12zm6-1h1m2-4-2-4 7 4m-2 10-3 4",
  cap: "M2 13Q3-5 22 13zM10 13l-2 8h8l-2-8M9 8h1m4 1h1",
  berry:
    "M11 10q0-7 9-7-1 7-9 7M9 10 6 5M8 10a4 4 0 1 0 .1 0m8 0a4 4 0 1 0 .1 0m-8 7q4 10 8 0",
  coil: "M8 22Q-3 13 7 5q12-8 14 4t-12 8Q1 11 11 7q8 0 4 6l-4 1-1-3M4 4l16 16",
  shell: "M10 21 2 10Q11-4 22 10l-8 11zM7 6l4 14M17 6l-4 14M12 5v13",
  hide: "M8 3Q12 8 16 3l6 4Q14 11 22 17l-6 4q-4-5-8 0l-6-4q8-5 0-10z",
  bread: "M5 20Q-2 16 11 5q7-6 10 1T10 21zM6 10l5 4m-1-8 5 4",
  meat: "M6 15Q2 3 14 3t4 12q-4 5-9 2l-4 5-3-4zM14 7a2 2 0 1 0 .1 0",
  bowl: "M2 11h20q-4 15-17 5zM7 8l1-5m4 5 1-5m4 5 1-5",
  heart: "M12 21 3 12C-3 3 8 1 12 7c4-6 15-4 9 5z",
  bolt: "M14 2 4 14h7l-1 8 10-13h-7z",
  next: "M5 6l6 6-6 6m8-12 6 6-6 6",
  close: "M5 5l14 14m0-14L5 19",
  hand: "M4 12l5 3V5q1-3 3 0v5-7q2-2 3 0v7-5q3-2 3 1v5-3q3-1 3 2v6l-4 6H9z",
};
const icon = (key: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key] || paths.bag}"/></svg>`;
const text = (el: HTMLElement, v: string) => {
  if (el.textContent !== v) el.textContent = v;
};
export function interfaceKit(
  l: Survival,
  p: Position,
  actions: {
    land: () => boolean;
    makeCamp: () => string;
    conditions: () => {
      region: Zone;
      wet: boolean;
      season: string;
      locality?: Niche;
      risk?: Exposure;
      active?: Exposure;
      cave: boolean;
    };
    pause: () => void;
    play: (cue: "place" | "equip" | "craft") => void;
    save: () => void;
    stationChanged: () => void;
    station: (kind: Station, packed: boolean, index?: number) => boolean;
    preview: (kind?: Station, index?: number) => number;
    respawn: () => void;
    build: () => void;
  },
) {
  const get = (id: string) => document.getElementById(id)!;
  document
    .querySelector("section")!
    .insertAdjacentHTML(
      "afterbegin",
      `<button id="bag" aria-label="Pack and crafting">${icon("bag")}</button>`,
    );
  document.body.insertAdjacentHTML(
    "beforeend",
    `
 <div id="vitals">${["heart", "bolt", "bread"].map((k, i) => `<div>${icon(k)}<span><b id="fill${i}"></b></span><strong id="points${i}"></strong></div>`).join("")}</div>
 <div id="climate"></div><div id="injury"></div>
 <div id="feedback" role="status"></div>
 <div id="prey" hidden></div>
 <button id="strike" aria-label="Attack"></button>
 <button hidden id="guard" aria-label="Hold to block" class="defend">${icon("shield")}<small>Guard</small></button>
 <button hidden id="evade" aria-label="Dodge" class="defend">${icon("dodge")}<small>Dodge</small></button>
 <div hidden id="telegraph" role="status"></div>
 <div id="target" hidden><button id="interact"><span></span><i></i></button><button id="cycle" aria-label="Next target">${icon("next")}</button></div>
 <dialog id="kit" aria-labelledby="kitTitle">
 <div class="topline"><h2 id="kitTitle">Pack</h2><button id="toJourney">Journey</button><button id="gearLink" aria-label="Open quick gear">Gear</button><button aria-label="Close pack" id="shut">${icon("close")}</button></div>
 <nav id="tabs"><button>Inventory</button><button>Craft</button><button id="openBuild">Build</button><button>Guide</button></nav>
 <div id="siting" hidden><div id="siteTitle"></div>
 <div id="siteControls"><button id="cancelSite">Cancel</button><button id="prevSite" aria-label="Previous spot">‹</button><button id="nextSite" aria-label="Next spot">›</button><button id="confirmSite">Place here</button></div></div>
 <div id="kitBody"></div><div id="kitNote" role="status"></div></dialog>
 <dialog id="fallen"><h2>The wilds claimed you</h2><p>Return to the meadows with your pack and equipment intact.</p><button id="return">Wake at the trailhead</button></dialog>`,
  );
  const kit = get("kit") as HTMLDialogElement,
    fallen = get("fallen") as HTMLDialogElement,
    pane = get("kitBody"),
    note = get("kitNote"),
    tabs = Array.from(get("tabs").querySelectorAll("button"));
  let filter = "All",
    tab = 0,
    discipline: Craft = "Fieldcraft",
    lastHand = "",
    lastTarget = "",
    until = 0;
  let all = false;
  const opt = { equip: true, quantity: 1, chests: false, components: false };
  let starred = false,
    patterns = false,
    term = "";
  const pin = document.createElement("button");
  pin.id = "project";
  pin.hidden = true;
  pin.onclick = () => {
    if (l.pattern) {
      starred = false;
      show(1);
      patterns = true;
      paint();
      pane
        .querySelector('[data-pattern-pin="' + l.pattern + '"]')
        ?.previousElementSibling?.scrollIntoView({ block: "center" });
    } else if (l.pinned) {
      starred = false;
      show(1, recipes.find((r) => r.out === l.pinned)!.craft);
      pane
        .querySelector<HTMLElement>('[data-pin="' + l.pinned + '"]')
        ?.previousElementSibling?.scrollIntoView({ block: "center" });
    }
  };
  document.body.appendChild(pin);
  const jobs: Craft[] = [
    "Fieldcraft",
    "Cooking",
    "Smithing",
    "Alchemy",
    "Fletching",
    "Fishing",
  ];
  function notice(msg: string) {
    text(get("feedback"), msg);
    until = 2.4;
  }
  function row(
    id: Item,
    qty: number,
    hint: string,
    button: string,
    key: string,
    disabled = false,
  ) {
    const item = info(id);
    return `<div class="entry"><div class="illustration ${item.icon}">${icon(item.icon)}</div><div><strong>${item.name}${qty > 1 ? " × " + qty : ""}</strong><small>${hint}</small></div>${button ? `<button data-id="${key}" ${disabled ? "disabled" : ""}>${button}</button>` : ""}</div>`;
  }
  let currentSite: Target | undefined;
  function paint(keep = false) {
    const scroll = keep ? pane.scrollTop : 0;
    tabs.forEach((b, i) => b.setAttribute("aria-selected", String(i === tab)));
    const land = actions.land();
    const stations = Object.keys(l.stations) as Station[];
    let html = "";
    if (tab === 0) {
      const inventory = (Object.keys(l.bag) as Item[]).sort((a, b) => {
        const order = (id: Item) =>
          info(id).use ? 0 : info(id).station ? 1 : info(id).slot ? 2 : 3;
        return filter === "Recent"
          ? (l.recent?.indexOf(a) ?? 0) - (l.recent?.indexOf(b) ?? 0)
          : order(a) - order(b);
      });
      html = `<div class="kitBar"><select aria-label="Filter inventory" id="category">${["All", "Recent", "Gear", "Provisions", "Materials", "Stations", ...jobs].map((f) => `<option ${f === filter ? "selected" : ""}>${f}</option>`).join("")}</select><span class="packVitals" aria-label="Health ${Math.ceil(l.hp)}, stamina ${Math.ceil(l.energy)}, food ${Math.ceil(l.food)}">${icon("heart")}${Math.ceil(l.hp)}${icon("bolt")}${Math.ceil(l.energy)}${icon("bread")}${Math.ceil(l.food)}</span></div>`;
      html += departure(l, p);
      if (currentSite && !fishing(currentSite)) {
        const id = tool(l, currentSite),
          need = requirementFor(currentSite, l);
        html +=
          '<details class="departure"><summary>Inspect · ' +
          currentSite.label +
          "</summary>" +
          (need ||
            (id
              ? items[id].name +
                (serviceLife[id] ? " · " + remaining(l, id) + " uses" : "")
              : "By hand") +
              "<br>Base yield · " +
              describe(yieldFor(currentSite, l))) +
          (currentSite.label === "Water iris"
            ? "<br>Poisonous sap · Wear scales or use an antidote."
            : "") +
          "</details>";
      }
      if (l.effects)
        html +=
          '<div class="boons">' +
          Object.entries(l.effects)
            .map(([k, n]) => effects[k as Effect] + " " + Math.ceil(n) + "s")
            .join(" · ") +
          "</div>";
      if (l.gear.rod === "flyRod" && (filter === "Gear" || filter === "All"))
        html += `<label class="flyChoice">Fly rod · target fish<select id="fly">${flies.map((id) => `<option value="${id}" ${(l.fly ?? "dace") === id ? "selected" : ""}>${items[id].name}</option>`).join("")}</select></label>`;
      const bar = html;
      for (const id of inventory) {
        const def = info(id),
          ammo = ammunition.includes(id as Ammo),
          addon = fitting(id),
          equipped = ammo
            ? quiver(l) === id
            : def.slot && l.gear[def.slot] === id;
        const category = def.station
          ? "Stations"
          : def.use
            ? "Provisions"
            : def.slot || ammo || id === "bait" || addon
              ? "Gear"
              : "Materials";
        if (
          filter !== "All" &&
          category !== filter &&
          !(filter === "Recent" && l.recent?.includes(id)) &&
          !recipes.some(
            (r) => r.craft === filter && (r.out === id || r.inputs[id]),
          )
        )
          continue;
        const bonus = mealBenefit(id);
        html += row(
          id,
          l.bag[id]!,
          def.hint +
            (bonus
              ? " · " +
                effects[bonus[0]] +
                " " +
                bonus[1] +
                "s" +
                (l.effects?.[bonus[0]] ? " · refreshes this meal group" : "")
              : "") +
            compare(l, id) +
            (serviceLife[id]
              ? "<br>" +
                remaining(l, id) +
                "/" +
                serviceLife[id] +
                " uses · Repair with " +
                items[repairCost(id)].name +
                " at forge or use a repair kit"
              : "") +
            (addon ? "<br>Nearest unmodified station within 4 m" : ""),
          id === "roll"
            ? "Rest"
            : id === "bandage" || id === "resinOil" || id === "biteOil"
              ? "Apply"
              : id === "lure"
                ? "Apply"
                : id === "incense" || id === "torch" || id === "lantern"
                  ? "Light"
                  : equipped && def.slot === "vessel"
                    ? "Stow"
                    : addon
                      ? "Fit"
                      : id === "bait"
                        ? l.baited
                          ? "Unbait"
                          : "Bait"
                        : !remaining(l, id)
                          ? "Worn"
                          : ammo
                            ? equipped
                              ? "Loaded"
                              : "Load"
                            : equipped
                              ? "Ready"
                              : def.slot
                                ? "Equip"
                                : def.station
                                  ? "Place"
                                  : def.use
                                    ? def.icon === "flask"
                                      ? "Drink"
                                      : "Eat"
                                    : "",
          id,
          (!!equipped &&
            def.slot !== "vessel" &&
            id !== "roll" &&
            id !== "lantern") ||
            !remaining(l, id) ||
            (!!def.station && !land),
        );
      }
      if (filter === "All" || filter === "Stations")
        for (const id of stations) {
          const pos = l.stations[id]!;
          html += row(
            id,
            1,
            "Placed · " + Math.round(distance(p, pos)) + " m away · See map",
            "Pack up",
            "pack-" + id,
            !land || distance(p, pos) > 4,
          );
        }
      if (html === bar) html += "<p>No items in this category yet.</p>";
    } else if (tab === 1) {
      const work = (["fire", "bench", "still", "forge"] as Station[])
        .filter((k) => land && near(l, p, k))
        .map(
          (id) => items[id].name + (stationPiece(l, p, id, true) ? " ✦" : ""),
        );
      html = `<div class="kitBar"><select aria-label="Craft type" id="discipline"><option value="All" ${all ? "selected" : ""}>All recipes</option><option value="Patterns" ${patterns ? "selected" : ""}>Expedition</option>${jobs.map((j) => `<option ${!all && !patterns && j === discipline ? "selected" : ""}>${j}</option>`).join("")}</select><span>${work.join(" · ") || "By hand"}</span></div>`;
      const pool = supply(l, p, opt.chests);
      const storageToggle = `<button data-option="chests" aria-pressed="${opt.chests}">Storage${opt.chests ? " · " + (pool.sources.length - 1) : ""}</button>`;
      html += `<div class="orderTools"><select aria-label="Batches" id="quantity">${[1, 3, 5, 10].map((n) => `<option value="${n}" ${n === opt.quantity ? "selected" : ""}>× ${n}</option>`).join("")}</select>${storageToggle}<button data-option="equip" aria-pressed="${opt.equip}">${opt.equip ? "Make & equip" : "Craft only"}</button><button data-option="starred" aria-pressed="${starred}">★ Saved</button><button data-option="components" aria-pressed="${opt.components}">Auto parts</button></div>`;
      if (patterns || all || starred)
        html +=
          '<p>Expedition · Equipment makes one. Alternative ingredients are used when the first set is short.</p><div class="plans">' +
          designList(l, pool.stock, opt.quantity, true, starred) +
          "</div>";
      if (!patterns) {
        if (starred && !l.favourites?.length)
          html +=
            "<p>Save favourite recipes using the star beside each recipe.</p>";
        if (!starred && discipline === "Smithing" && l.wear) {
          html +=
            '<div class="boons">Forge or field repair kit · restores full condition</div>';
          for (const id of Object.keys(l.wear) as Item[]) {
            const input = repairCost(id);
            html += row(
              id,
              1,
              remaining(l, id) +
                "/" +
                serviceLife[id] +
                " uses · " +
                items[input].name +
                " " +
                (l.bag[input] ?? 0) +
                "/1" +
                (l.bag.mending ? " · " + l.bag.mending + " field kits" : ""),
              "Repair",
              "repair-" + id,
              !land ||
                (!l.bag.mending && (!l.bag[input] || !near(l, p, "forge"))),
            );
          }
        }
        recipes.forEach((r, i) => {
          const index = relicPlans.indexOf(r);
          if (index >= 0 && !l.recovered?.includes(r.out)) return;
          if (
            starred
              ? !l.favourites?.includes(r.out)
              : !all && r.craft !== discipline
          )
            return;
          const reason = order(l, p, land, r, opt, false, pool);
          const slot = info(r.out).slot,
            equipped = slot && l.gear[slot],
            batches = slot || info(r.out).station ? 1 : opt.quantity;
          const missing: string[] = [];

          const upgrade =
            r.improved && r.at ? items[fittings[r.at as Improved]].name : "";
          const installed = upgrade && stationPiece(l, p, r.at!, true);
          const needs = Object.entries(r.inputs)
            .map(([key, n]) => {
              const id = key as Item,
                count = pool.stock[id] ?? 0;
              n *= batches;
              if (count < n)
                missing.push(
                  items[id].name + " ×" + (n - count) + " · " + sourceHint(id),
                );
              return `<em class="${count >= n ? "have" : "lack"}">${items[id].name} ${count}/${n}</em>`;
            })
            .join(" · ");
          html += row(
            r.out,
            portions(l, r, p) * batches,
            `${index >= 0 ? "Recovered design · " : ""}${info(r.out).hint}${slot === "weapon" ? compare(l, r.out) : equipped && equipped !== r.out ? "<br>Using " + items[equipped].name + " · " + items[equipped].hint : ""}<br>${r.at ? '<em class="' + (land && near(l, p, r.at) ? "have" : "lack") + '">' + items[r.at].name + "</em> · " : ""}${needs}${upgrade ? '<br><em class="' + (installed ? "have" : "lack") + '">' + (installed ? upgrade + " fitted" : "Fit " + upgrade) + "</em>" : ""}`,
            reason === "Owned" || reason === "Placed" || reason === "Packed"
              ? reason
              : "Make",
            index >= 0 ? "relic-" + index : String(i),
            !!reason,
          );
          html += `<div class="recipeFoot" data-pin="${r.out}"><button data-star="${r.out}" aria-pressed="${!!l.favourites?.includes(r.out)}" aria-label="Save ${items[r.out].name}">★</button><button data-track="${r.out}" aria-pressed="${r.out === l.pinned}">${r.out === l.pinned ? "Unpin" : "Pin"}</button>${missing.length ? `<details><summary>${reason || "Using crafted parts"}</summary>${missing.join("<br>")}</details>` : ""}</div>`;
        });
      }
    } else {
      const { region, wet, active, risk, cave, season, locality } =
        actions.conditions();
      const place = habitats[region][wet ? 1 : 0];
      const danger = localRisk[region];
      const dry = habitats[region][0],
        lush = habitats[region][1];
      html = `<article>
      <div class="habitat"><small>${season} · ${region} · ${cave ? "Underground" : active ? active + " nearby" : risk ? "Protected" : "Calm"}</small>
      <h3>${cave ? "Under the hills" : place.name}</h3>
      ${advice[danger]} A fire or shelter also gives relief. Weather never costs health.</div>
      ${locality ? `<h3>${niches[locality][0]}</h3>${niches[locality][2]} Extra ${niches[locality][1] === "water" ? "fish" : niches[locality][1]} from matching finds within 9 m.` : ""}
      <h3>Wildlife and danger</h3>
      ${ranges[region]
        .map((id) => {
          const q = beasts[id];
          return (
            "<strong>" +
            q.name +
            "</strong> · " +
            (q.temper === "shy"
              ? "passive"
              : q.temper +
                " · " +
                attacks[q.pattern].label +
                " · weak to " +
                q.weak)
          );
        })
        .join("<br>")}<br>
      Avoid ${risks[region].name.toLowerCase()} or use ${risks[region].defence.toLowerCase()}. Trail incense and barkskin also protect you.
      <h3>From the trail</h3>Use Journey for animals, sails, signs and engravings. Open Gear to swap weapons and set a defensive style. In Craft, pin a recipe to see shortages as you travel. Tap the list to return to that recipe.<h3>Below the split sun</h3>Follow the brass uphill to leave. The stair landing is safe. Listen at three carved stones in the eastern or western side room. Tap the nearest glyph in the order on the lintel. A wrong note resets the tune. Cloth can conceal another path. Walk around a grate or disarm it from the edge. Tap the compass on a stair landing for a second dungeon. Read the lintel before aligning lights or sounding bells. Cross a pulsing grate when it dims. The far altar returns you to the stairs. See Field notes → Visited ruins for clues. Recovered designs stay in Craft after the last ingredient is spent. Keepers change tactics below half health. Red lines mark locked attacks. Sidestep a line, leave a circle, or time a guard. <h3>Prepare for the wilds</h3>In Craft, select Expedition to make hunting tools, armour, weapon fittings and oils. Compare impact, recovery time, range and stamina cost in Inventory. Open ✥ → Field to inspect tracks within four paces, skin remains and change the Dawn staff between fire, frost, lightning and nature. Hold Attack for a stronger cast. Use Field cast on the bank to make a short-lived ice crossing. Sleep at dusk in a bed or trail shelter. Carry one cooked game dish, one bread or produce dish and one fish dish to combine three benefits.
      <h3>Below the arch</h3>The first steps are safe. Urns in the nave hold supplies. Read the lintel in the side chapel and sound the three stones in order. Search behind the screen for a tide chest, then look for a second passage. Approach the edge of a glowing grate to disarm it. A keeper guards the lowest hall. Retreat to the upper stairs to disengage. Check the journal for weaknesses and Craft → All recipes for designs revealed by recovered materials.<h3>Defend yourself</h3>Tap Attack (R) or hold for a heavy release. Guard then strike to bash. A held spear throws. Use ✥ (T) for the gear wheel and control options, ◎ (X) to focus and Run (Z) to switch gait. Hold Guard (C) facing an attack. An equipped roundshield fully blocks with a one-handed weapon. Otherwise bracing costs more stamina and some damage gets through. Raise guard just before contact to parry, then strike the staggered enemy for 50% extra damage. Dodge (V) in the stick direction or step back with the stick centred. Red lines mark committed attacks. Leave the circle for a sweep. Gilded beasts carry amethyst.<br>Hunters can draw in a companion after dark. A fire turns them back. Leave the firelight to fight a roaming keeper. When a prowler approaches, close the door and wait, or head outside to meet it.
      <h3>Living off this land</h3>
      <div class="supplies">
      <div>${icon("log")}<div><strong>${dry.name}</strong> · dry ground<br>Cut windfalls for oak and spruce. Mine green mixed seams for iron, copper and tin.</div></div>
      <div>${icon("gem")}<div><strong>${lush.name}</strong> · damp ground<br>Cut resin tangles for willow and pine resin. Pale shellstone holds quartz, salt and shell. A metal pick frees amethyst.</div></div>
      </div>
      Look for poppies, holly and saxifrage on drier ground. Fungi and iris favour damp soil. Grow a garden from your finds.
      <h3>Trail incense</h3>
      Carry warmth and protection from local hazards for four minutes. Above 70% cold, stamina returns more slowly.
      <div class="supplySteps">${(
        ["copperBar", "fireBow", "fishOil", "incense"] as Item[]
      )
        .map((id) => {
          const r = recipes.find((r) => r.out === id)!;
          return `<button data-recipe="${id}">${icon(items[id].icon)}<span>${items[id].name}<small>${r.craft} · ${items[r.at!].name}</small></span><i>${l.bag[id] ? "× " + l.bag[id] : "View"}</i></button>`;
        })
        .join("")}</div>
      Cook an unbaited river fish over a fire. Blend the oil with herbs and pine resin. Choose Light in Inventory with the fire bow ready.
      <h3>Fishing beyond home waters</h3>
      Make a fly rod in Fletching. Equip it and choose a fish in Inventory. Every bank can yield any one species. For a larger catch, fish its native waters with bait or a spinner.
      <h3>The turning year</h3>Four days to a season. Spring brings extra herbs, summer berries, autumn mushrooms and winter river fish. Rain helps fungi too. Cold only affects stamina.<h3>Field notes</h3>Open the map and journal. Add notes to any sketch. Carry clay back to ancient works and press a cast there. Keep it on a display shelf.<h3>Time at home</h3>Build a hearth, lay rugs and light the house. Rest at a seat or bed. Give plants a well, channel or trough within 5 m before sowing. Grow crops faster under glass. Place flowers near hives and put traps in the shallows.<h3>On the move</h3>Use Storage in Craft to draw from reachable containers. Auto parts makes intermediate ingredients at nearby stations. Star favourites and pin a recipe to track pack supplies. Equip a boat or raft in Gear and enter deep water. Dive to swim or stow it to remain in the water. Light a torch or lantern under Provisions.<h3>From flint to metal</h3>Metal picks extract a bonus mineral from rich veins. Start with ordinary iron or bog iron. Mix bog tin with woodland copper bars for bronze. Iron tools work fast and give bulk supplies. Bronze costs less stamina and preserves crystals and special wood. Both can work magnetite, amethyst, woodland oak and dwarf spruce. Repair worn equipment in Smithing near any forge.<h3>Improve your workshop</h3>Build permanent stations in Build. Craft fittings in Fieldcraft at a bench. In Inventory choose Fit near the permanent station. Bellows allow spring steel, a jig enables recurves and bodkins, and a condenser strengthens potions. Salvage returns fittings.<h3>Prepare for the bank</h3>In Craft → Fishing make a copper reel or berry bait. Choose Bait in Inventory. One is spent per cast. The spinner catches regional fish without bait. A star means a quicker bite and a bonus regional fish. Fish meadow and mountain banks by day, forests and coasts in rain and marshes at night.<h3>Gather with care</h3>Water iris sap poisons for 40 seconds. Take an antidote, wear bronze scales or cultivate the iris safely. Plots in a plant’s native landscape give a bonus. Timed benefits appear in Inventory and pause in menus. Eating or drinking the same benefit refreshes the timer. Hearth warmth reduces cold, Steady breath restores stamina faster and Well fed halves hunger. Sure hands shortens gathering time. Barkskin softens bites and Frost ward protects in snowstorms.<h3>Archery</h3>Use Load in Inventory to change arrows. A ring marks shell arrows and a diamond marks steel. Empty stacks switch automatically. The recurve draws quickly at short range. Heavy bodkins reduce range but hit hard.<h3>Settlement</h3>Choose Build or press G on dry land. Tap the terrain to aim. Place a foundation, rotate the walls onto its edges and roof two opposite sides. Close all four sides to keep out the cold. Use the chevrons to switch between nearby doors, beds, chests and garden plots. Permanent stations use the same materials as portable ones.<br><h3>First camp</h3>Walk up to a tree or a deposit. Tap the named action or press F and stay close. Use the chevrons or Tab to change targets. Tools switch automatically. One tree and one deposit give enough for a campfire.<h3>Work with your hands</h3>Choose Craft, then Fieldcraft. Choose Place in Inventory. Use the arrows to preview clear spots and confirm with Place here. Work within 4 m. Pack it up nearby. Placed stations appear on the map. A bench opens up the forge and herbal still.<h3>Find materials</h3>Meadow rocks hold quartz. Find copper in woodland, iron in mountains and bogs, and salt on the coast. Trees and cattails yield fibre. Pick berries for food and flowers for remedies.<h3>Fish from shore</h3>Face deep water. Choose Cast and wait for the float to dip. Tap Reel when a fish bites. Give a depleted spot time to recover.<h3>Hunt and defend</h3>Tap or hold the weapon, or press R. Face the target with your bow. Arrows fly toward the highlighted animal. Approach for a knife strike. Back away at the dodge warning. A campfire repels wolves. Animals yield meat and hides.<h3>Stay warm</h3>Cold on peaks and in bad weather slows stamina recovery above 70%. A coat or nearby campfire helps. Eat to recover and keep your stamina up. If you fall, you keep your gear. Open your pack with B or the bag icon.</article>`;
    }
    pane.innerHTML =
      tab < 2
        ? '<div class="packFind"><input type="search" maxlength="60" id="kitFind" placeholder="Search this list" aria-label="Search this list"><small id="found" aria-live="polite"></small></div>' +
          html
        : html;
    const find = get("kitFind") as HTMLInputElement | null;
    if (find) {
      const update = () => {
        term = find.value;
        let count = 0,
          total = 0;
        for (const item of pane.querySelectorAll<HTMLElement>(
          ".entry, [data-make]",
        )) {
          const sibling = item.nextElementSibling as HTMLElement | null;
          const foot = sibling?.classList.contains("recipeFoot")
            ? sibling
            : null;
          const ok = (item.textContent + " " + (foot?.textContent ?? ""))
            .toLowerCase()
            .includes(term.trim().toLowerCase());
          item.hidden = !ok;
          if (foot) foot.hidden = !ok;
          count += Number(ok);
          total++;
        }
        get("found").textContent = count + "/" + total;
      };
      find.value = term;
      find.oninput = update;
      find.onkeydown = (e) => e.stopPropagation();
      update();
    }
    pane.scrollTop = scroll;
    const quantity = get("quantity") as HTMLSelectElement | null;
    if (quantity)
      quantity.onchange = () => {
        opt.quantity = Number(quantity.value);
        paint(true);
      };
    const fly = get("fly") as HTMLSelectElement | null;
    if (fly)
      fly.onchange = () => {
        l.fly = fly.value as Fly;
        actions.save();
        text(note, "Fly tied for " + items[l.fly].name);
      };
    const category = get("category") as HTMLSelectElement | null;
    if (category)
      category.onchange = () => {
        filter = category.value;
        note.textContent = "";
        paint();
      };
    const select = get("discipline") as HTMLSelectElement | null;
    if (select)
      select.onchange = () => {
        starred = false;
        patterns = select.value === "Patterns";
        all = select.value === "All";
        term = "";
        if (!patterns && !all) discipline = select.value as Craft;
        note.textContent = "";
        paint();
      };
  }
  function show(t = 0, d?: Craft) {
    if (fallen.open) return;
    actions.pause();
    filter = "All";
    tab = t;
    patterns = false;
    all = false;
    term = "";
    if (d) {
      starred = false;
      discipline = d;
    }
    note.textContent = "";
    kit.showModal();
    paint();
  }
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        filter = "All";
        if (i === 2) {
          kit.close();
          actions.build();
          return;
        }
        tab = i;
        patterns = false;
        all = false;
        term = "";
        note.textContent = "";
        paint();
      }),
  );
  get("bag").onclick = () => show();
  for (const [id, dest] of [
    ["toJourney", "roam"],
    ["gearLink", "quick"],
  ])
    get(id).onclick = () => {
      kit.close();
      get(dest).click();
    };
  get("shut").onclick = () => kit.close();
  let selected: Station | undefined,
    spot = 0,
    count = 0;
  const site = get("siting");
  function choose(id: Station, index: number) {
    count = actions.preview(id, index);
    if (!count) {
      text(note, "Find open, flatter ground");
      return;
    }
    selected = id;
    spot = index;
    text(
      get("siteTitle"),
      items[id].name + " · Spot " + (spot + 1) + " of " + count,
    );
    get("prevSite").hidden = get("nextSite").hidden = count === 1;
    site.hidden = false;
    kit.classList.add("placing");
    document.body.classList.add("siting");
  }
  function finish() {
    if (!selected) return;
    actions.preview();
    selected = undefined;
    site.hidden = true;
    kit.classList.remove("placing");
    document.body.classList.remove("siting");
  }
  get("prevSite").onclick = () => choose(selected!, (spot + count - 1) % count);
  get("nextSite").onclick = () => choose(selected!, (spot + 1) % count);
  get("cancelSite").onclick = finish;
  get("confirmSite").onclick = () => {
    if (!selected) return;
    const id = selected;
    const ok = actions.station(id, false, spot);
    if (ok) actions.play("place");
    finish();
    if (ok) actions.save();
    text(note, ok ? items[id].name + " placed" : "No longer clear");
    paint(true);
  };
  kit.oncancel = (e) => {
    if (selected) {
      e.preventDefault();
      finish();
    }
  };
  kit.onclose = () => {
    finish();
    actions.pause();
  };

  kit.onkeydown = (e) => {
    if (e.code === "KeyB") {
      e.stopPropagation();
      kit.close();
    }
  };
  pane.onclick = (e) => {
    const button = (e.target as HTMLElement).closest("button");
    const data = button?.dataset;
    if (data?.id?.startsWith("relic-")) {
      const r = relicPlans[Number(data.id.slice(6))];
      const why = order(l, p, actions.land(), r, opt, true);
      if (!why) actions.play("craft");
      text(note, why || "Made " + items[r.out].name);
      actions.save();
      paint(true);
      return;
    }
    if (data?.restock) {
      if (!actions.land()) return;
      const lines = restock(l, p, +data.restock, true);
      text(
        note,
        lines.length
          ? "Restocked · " + lines.length + " stacks"
          : "No reachable supplies",
      );
      actions.save();
      paint(true);
      return;
    }
    if (data?.pattern) {
      if (l.pattern === data.pattern) delete l.pattern;
      else {
        delete l.pinned;
        l.pattern = data.pattern as Item;
      }
      actions.save();
      paint(true);
      return;
    }
    if (data?.make && (patterns || all || starred)) {
      const msg = actions.land()
        ? fabricate(
            l,
            p,
            +data.make,
            opt.chests,
            opt.quantity,
            opt.equip,
            opt.components,
          )
        : "Find dry ground";
      if (msg.startsWith("Made ")) actions.play("craft");
      text(note, msg);
      actions.save();
      paint(true);
      return;
    }
    if (data?.option) {
      if (data.option === "starred") {
        patterns = false;
        all = false;
      }
      if (data.option === "starred") starred = !starred;
      else if (data.option === "equip") opt.equip = !opt.equip;
      else if (data.option === "components") opt.components = !opt.components;
      else opt.chests = !opt.chests;
      paint();
      return;
    }
    if (data?.star || data?.track) {
      const id = (data.star || data.track) as Item;
      if (data.star) {
        const fav = (l.favourites ??= []);
        if (fav.includes(id)) fav.splice(fav.indexOf(id), 1);
        else fav.push(id);
      } else if (l.pinned === id) delete l.pinned;
      else {
        delete l.pattern;
        l.pinned = id;
      }
      actions.save();
      paint(true);
      return;
    }
    const recipe = button?.dataset.recipe;
    if (recipe) {
      const index = recipes.findIndex((r) => r.out === recipe);
      starred = false;
      patterns = false;
      all = false;
      term = "";
      discipline = recipes[index].craft;
      tab = 1;
      note.textContent = "";
      paint();
      const entry = pane.querySelector<HTMLElement>(
        `[data-id="${index}"]`,
      )!.parentElement!;
      pane.scrollTop +=
        entry.getBoundingClientRect().top -
        pane.getBoundingClientRect().top -
        pane.querySelector(".kitBar")!.clientHeight;
      entry.classList.add("wanted");
      return;
    }
    const key = button?.dataset.id;
    if (!key) return;
    let msg = "";
    if (key.startsWith("repair-")) {
      const id = key.slice(7) as Item;
      if (!repair(l, id, p, actions.land())) return;
      actions.play("craft");
      msg = items[id].name + " repaired";
    } else if (tab === 1) {
      const r = recipes[Number(key)];
      if (order(l, p, actions.land(), r, opt, true)) return;
      actions.play("craft");
      const def = info(r.out);
      msg =
        def.name +
        (def.slot && opt.equip
          ? " equipped"
          : def.station
            ? " made · Place from Inventory"
            : " crafted");
    } else {
      const pack = key.startsWith("pack-"),
        id = key.replace("pack-", "") as Item,
        def = info(id);
      if (id === "lantern") {
        msg = use(l, id)
          ? "Lantern lit · 10 min"
          : !l.bag.oil
            ? "Brew starflower oil in Alchemy"
            : "Lantern just filled";
      } else if (id === "roll") {
        msg = actions.land() ? actions.makeCamp() : "Find dry ground";
      } else if (def.slot === "vessel" && l.gear.vessel === id) {
        delete l.gear.vessel;
        msg = "Stowed";
      } else if (fitting(id)) {
        if (fit(l, id, p, actions.land())) {
          actions.play("equip");
          actions.stationChanged();
          msg = def.name + " fitted";
        } else
          msg =
            "Stand by an unmodified permanent " +
            items[fitting(id)!].name.toLowerCase();
      } else if (def.station) {
        if (!pack) {
          choose(def.station, 0);
          return;
        }
        msg = actions.station(def.station, pack)
          ? def.name + (pack ? " packed" : " placed")
          : "Find open, flatter ground";
      } else if (id === "incense" && l.gear.striker !== "fireBow") {
        msg = "Make a fire bow in Fletching to light incense";
      } else {
        const used = use(l, id);
        if (used && def.slot) actions.play("equip");
        msg = used
          ? id === "bait"
            ? l.baited
              ? "Bait ready · one per cast"
              : "Bait removed"
            : def.name +
              (def.slot
                ? " equipped"
                : ammunition.includes(id as Ammo)
                  ? " loaded"
                  : " used")
          : "Already replenished";
      }
    }
    text(note, msg);
    actions.save();
    paint(true);
  };
  fallen.oncancel = (e) => e.preventDefault();
  get("return").onclick = () => {
    actions.respawn();
    // Keep the game paused until the home save is reloaded.
  };
  const meters = [0, 1, 2].map((i) => [get("fill" + i), get("points" + i)]);
  const strike = get("strike"),
    action = get("interact"),
    prompt = action.querySelector("span")!,
    cycle = get("cycle"),
    progress = action.querySelector("i")!;
  const prey = get("prey"),
    guard = get("guard"),
    dodge = get("evade"),
    telegraph = get("telegraph");
  function defence(
    f: Encounters,
    hide: boolean,
    w: Beast | undefined,
    shield: boolean,
  ) {
    guard.hidden = dodge.hidden = hide;
    guard.classList.toggle("raised", f.guarding);
    dodge.classList.toggle("spent", f.fatigue > 0 || l.energy < rollCost(l));
    strike.classList.toggle("riposte", f.opening > 0);
    text(guard.querySelector("small")!, shield ? "Block" : "Guard");
    const move = w && attacks[w.pattern ?? beasts[w.species].pattern];
    const prompt =
      w?.keeper === "reef" && w.pattern === "sweep"
        ? "Claw · Cross to the unmarked side"
        : w?.keeper === "veil" && w.pattern === "spit"
          ? "Jet · Sidestep or thrust a spear"
          : move
            ? move.label +
              " · " +
              (move.label === "Sweep"
                ? "Back away"
                : move.label === "Bite"
                  ? "Block or dodge"
                  : "Sidestep")
            : f.opening > 0
              ? "Counter now · +50%"
              : f.recoil
                ? "Off balance"
                : f.alert;
    telegraph.hidden = hide || !prompt;
    if (prompt) text(telegraph, prompt);
    telegraph.classList.toggle(
      "ready",
      !w &&
        (f.opening > 0 ||
          prompt.startsWith("Unseen ·") ||
          prompt.startsWith("Distracted ·")),
    );
  }
  function update(
    dt: number,
    t: Target | undefined,
    count: number,
    job: Work | undefined,
    victim: Beast | undefined,
    blocked: boolean,
    hurt: number,
    warm: boolean,
    safe: boolean,
    homeLabel: string,
    protectedHome: boolean,
    weather: Conditions,
    exposure?: Exposure,
  ) {
    const target = project(l);
    pin.hidden = !target || !l.hp;
    if (target && !pin.hidden) {
      const left = Object.entries(target.inputs).filter(
        ([id, n]) => (l.bag[id as Item] ?? 0) < n,
      );
      text(
        pin,
        "◆ " +
          items[target.out].name +
          " · " +
          (left.length
            ? left
                .map(
                  ([id, n]) =>
                    items[id as Item].name +
                    " " +
                    (n - (l.bag[id as Item] ?? 0)),
                )
                .join(", ")
            : "Packed ingredients"),
      );
    }
    if (!l.hp && !fallen.open) {
      actions.pause();
      if (l.bedroll) {
        fallen.querySelector("p")!.textContent =
          "Return to your camp once. Your permanent bed selection will remain.";
        get("return").textContent = "Wake at the bedroll";
      } else if (l.home?.spawn) {
        fallen.querySelector("p")!.textContent =
          "Your bed is waiting. You keep your pack and equipment.";
        get("return").textContent = "Wake at my bed";
      }
      fallen.showModal();
    }
    if (until > 0) {
      until -= dt;
      if (until <= 0) text(get("feedback"), "");
    }
    for (const [i, n] of [l.hp, l.energy, l.food].entries()) {
      const v = String(Math.ceil(n));
      if (meters[i][1].textContent !== v) {
        text(meters[i][1], v);
        meters[i][0].style.width =
          (n * 100) / (i === 1 ? capacity(l) : 100) + "%";
      }
    }
    text(
      get("climate"),
      l.effects?.poison
        ? "Poison · " + Math.ceil(l.effects.poison) + "s"
        : protectedHome
          ? "Sheltered"
          : warm
            ? "Fireside"
            : l.chill > 16
              ? "Cold · " + Math.ceil(l.chill) + "%"
              : l.food < 20
                ? "Hungry"
                : (exposure ?? ""),
    );
    get("injury").style.opacity = String(Math.max(0, hurt - 0.31));
    const weapon = l.gear.weapon!,
      bow = ranged(weapon),
      ammo = bow ? quiver(l) : undefined,
      amount = ammo ? l.bag[ammo] : 0,
      key = weapon + (bow ? ammo + String(amount) : "");
    strike.hidden = safe;
    if (lastHand !== key) {
      strike.innerHTML =
        icon(info(weapon).icon) +
        (bow
          ? "<small>" +
            (ammo === "bodkin" ? "◆ " : ammo === "shellArrow" ? "◌ " : "") +
            amount +
            "</small>"
          : "");
      lastHand = key;
    }
    prey.hidden = !victim;
    if (victim)
      text(
        prey,
        (blocked ? "Blocked · " : "") +
          beastName(victim) +
          " · " +
          Math.ceil(victim.hp) +
          " / " +
          (keeperHealth(victim) ?? fullHealth(victim.species, victim.elite)) +
          (victim.keeper
            ? " · " +
              (victim.awakened ? "II" : "I") +
              " · " +
              keepers[victim.keeper].weak
            : "") +
          (victim.stagger > 0
            ? " · Staggered"
            : victim.burn
              ? " · Burning"
              : victim.chill
                ? " · Slowed"
                : victim.rooted
                  ? " · Rooted"
                  : !victim.angry && victim.idle
                    ? " · " + victim.idle
                    : ""),
      );
    const site = job?.target ?? t;
    currentSite = site;
    get("target").hidden = !site && !homeLabel;
    if (homeLabel && !job) {
      text(prompt, homeLabel);
      lastTarget = homeLabel;
      cycle.hidden = count < 2;
      progress.style.width = "0%";
      action.classList.remove("bite");
    } else if (site) {
      const bite = job && fishing(site) && job.elapsed >= job.duration;
      const label = bite
        ? "Reel now!"
        : job
          ? fishing(site)
            ? "Wait for a bite…"
            : site.label
          : actionName(site) +
            " · " +
            (fishing(site)
              ? lineLabel(site, l, weather)
              : site.label === "Water iris"
                ? "Iris · toxic sap"
                : richVein(site)
                  ? "Silver · " + site.label
                  : special(site) === "heartwood"
                    ? "Ironbark"
                    : special(site) === "moonleaf"
                      ? "Sorrel · rain or night"
                      : site.label);
      if (label !== lastTarget) {
        text(prompt, label);
        lastTarget = label;
      }
      cycle.hidden = !!job || count < 2;
      action.classList.toggle("bite", !!bite);
      progress.style.width =
        (job
          ? 100 *
            (bite
              ? 1 - (job.elapsed - job.duration) / job.window
              : job.elapsed / job.duration)
          : 0) + "%";
    }
  }
  return {
    kit,
    fallen,
    show,
    update,
    notice,
    action,
    cycle,
    strike,
    guard,
    dodge,
    defence,
  };
}
