/// <reference types="vite/client" />
import { recordKit, dressKit, unavailable } from "./packing.ts";
import "./belt.css";
import { physical, elements, lore, rollCost } from "./outfit.ts";
import { designList, fabricate } from "./craftwork.ts";
import type { Position } from "./provisions.ts";
import { info, items, use, type Item, type Survival } from "./provisions.ts";
import { ranged, type Encounters } from "./encounters.ts";
import { arm } from "./bestiary.ts";
import { bowStats, quiver } from "./equipment.ts";
const slots = [
  "Primary",
  "Secondary",
  "Bow",
  "Magic",
  "Remedy",
  "Food",
  "Utility",
];
type Config = {
  left: boolean;
  large: boolean;
  raised: boolean;
  numbers: boolean;
  auto: boolean;
  quick: (Item | null)[];
  sets: Item[][];
};
function read() {
  const prefs: Config = {
    left: false,
    large: false,
    raised: false,
    numbers: true,
    auto: true,
    quick: [],
    sets: [[], [], []],
  };
  try {
    const o = JSON.parse(localStorage.getItem("wild.touch.v1") || "{}");
    for (const k of ["left", "large", "raised", "numbers", "auto"] as const)
      if (typeof o[k] === "boolean") prefs[k] = o[k];
    if (Array.isArray(o.quick))
      prefs.quick = o.quick
        .slice(0, 7)
        .map((k: Item) => (Object.hasOwn(items, k) ? k : null));
    if (Array.isArray(o.sets))
      for (let i = 0; i < 3; i++)
        if (Array.isArray(o.sets[i]))
          prefs.sets[i] = o.sets[i]
            .filter((k: Item) => Object.hasOwn(items, k) && info(k).slot)
            .slice(0, 40);
  } catch {}
  return prefs;
}
export function belt(
  l: Survival,
  foes: Encounters,
  pause: () => void,
  save: () => void,
  notice: (s: string) => void,
  p: Position,
  land: () => boolean,
  play: (cue: "reedCall") => void,
) {
  const config = read(),
    body = document.body;
  body.insertAdjacentHTML(
    "beforeend",
    `<div id="tactics"><button aria-label="Quick gear" id="quick">✥</button><button id="focus" aria-label="Lock target">◎</button><button id="pace" aria-label="Travel stance">Walk</button></div>
 <div id="foeDir" hidden>▲</div><div id="charge" hidden></div><div id="statusStrip"></div>
 <dialog id="ready"><div class="beltHead"><b>Expedition belt</b><button id="field">Field</button><button id="tune">Arrange</button><button id="dismiss">Done</button></div><div id="beltPanel"></div></dialog>`,
  );
  const get = (id: string) => document.getElementById(id)!;
  const menu = get("ready") as HTMLDialogElement,
    panel = get("beltPanel"),
    focus = get("focus"),
    pace = get("pace"),
    quick = get("quick");
  const keys = () =>
    Object.keys(l.bag).filter((k) => Object.hasOwn(items, k)) as Item[];
  const fits = (id: Item, i: number) => {
    let d = info(id);
    return i < 2
      ? d.slot === "weapon" && !ranged(id) && id !== "wand"
      : i === 2
        ? ranged(id)
        : i === 3
          ? id === "wand"
          : i === 4
            ? d.icon === "flask" && !!d.use
            : i === 5
              ? !!d.use && !!d.use[0]
              : !!d.use || !!d.slot;
  };
  const pick = (i: number) =>
    config.quick[i] ?? keys().filter((id) => fits(id, i))[i === 1 ? 1 : 0];
  function sync() {
    for (const key of ["left", "raised", "large"] as const)
      body.classList.toggle("ctl-" + key, config[key]);
    foes.controls.numbers = config.numbers;
    foes.controls.auto = config.auto;
    try {
      localStorage.setItem("wild.touch.v1", JSON.stringify(config));
    } catch {}
  }
  sync();
  function choose(i: number) {
    const id = pick(i);
    if (!id || !l.bag[id]) return notice("Assign an available item in Arrange");
    if (foes.winding) return notice("Finish your swing");
    if (id === "roll") return notice("Use the bedroll on land from the pack");
    if (!use(l, id)) return notice("Cannot use " + items[id].name + " yet");
    notice(items[id].name);
    save();
    menu.close();
  }
  function setAt(i: number) {
    return (
      l.outfits?.[i] ?? {
        name: ["Trail", "Hunt", "Dive"][i],
        worn: config.sets[i],
        ammo: undefined,
        element: undefined,
      }
    );
  }
  function substitute(s: ReturnType<typeof setAt>) {
    const ammo = quiver(l);
    return s.ammo && !l.bag[s.ammo] && ammo ? { ...s, ammo } : s;
  }
  function paint(edit = false) {
    get("tune").textContent = edit ? "Wheel" : "Arrange";
    panel.innerHTML = edit
      ? `<div class="slots">${slots
          .map(
            (v, i) =>
              `<label>${v}<select aria-label="${v}" data-slot="${i}"><option value="">Automatic</option>${keys()
                .filter((id) => fits(id, i) && id !== "roll")
                .map(
                  (id) =>
                    `<option value="${id}" ${config.quick[i] === id ? "selected" : ""}>${items[id].name}</option>`,
                )
                .join("")}</select></label>`,
          )
          .join("")}</div>
 <h3>Device controls</h3><div class="choices">${(
   [
     ["left", "Left hand"],
     ["large", "Larger buttons"],
     ["raised", "Raise controls"],
     ["numbers", "Hit numbers"],
     ["auto", "Auto sidearm"],
   ] as const
 )
   .map(
     ([id, label]) =>
       `<button data-set="${id}" aria-pressed="${config[id]}">${label}</button>`,
   )
   .join("")}</div>
 <h3>Equipment sets</h3>${[0, 1, 2]
   .map((i) => {
     const s = setAt(i),
       alt = substitute(s),
       missing = unavailable(l, alt);
     return `<div class="outfit"><input data-name="${i}" maxlength="22" aria-label="Name set ${i + 1}"><button data-store="${i}">Save worn</button><button data-wear="${i}" ${!s.worn.length || missing.length ? "disabled" : ""}>${alt !== s ? "Use " + items[alt.ammo!].name : "Equip"}</button><small>${missing.length ? "Missing or worn · " + missing.map((k) => items[k].name).join(", ") : s.worn.length + " items · " + (s.ammo ? items[s.ammo].name + " · " : "") + (s.element ?? "")}</small></div>`;
   })
   .join("")}`
      : `<div class="wheel">${slots
          .map((label, i) => {
            const id = pick(i),
              a = (2 * Math.PI * i) / 7;
            return `<button data-pick="${i}" style="left:${50 + 37 * Math.sin(a)}%;top:${50 - 38 * Math.cos(a)}%" ${!id || !l.bag[id] ? "disabled" : ""}><small>${label}</small>${id ? items[id].name : "—"}</button>`;
          })
          .join("")}<b>✥</b></div>`;
    for (const input of panel.querySelectorAll<HTMLInputElement>(
      "[data-name]",
    )) {
      input.value = setAt(+input.dataset.name!).name;
      input.onkeydown = (e) => e.stopPropagation();
    }
    panel.querySelectorAll("select").forEach(
      (v) =>
        (v.onchange = () => {
          config.quick[+v.dataset.slot!] = (v.value as Item) || null;
          sync();
        }),
    );
  }
  function field(msg = "") {
    const s = foes.trail.state;
    get("tune").textContent = "Arrange";
    panel.innerHTML = `<div class="kitIndex"><div id="fieldNote" role="status">${msg || "Wind to " + ["S", "SE", "E", "NE", "N", "NW", "W", "SW"][(Math.round((s.wind * 4) / Math.PI) + 8) % 8] + " · Noise " + s.noise.toFixed(1) + " m" + (s.cover ? " · In cover" : "")}</div>
 <div class="choices">${[
   ["read", "Inspect / skin"],
   ["call", "Call"],
   ["bait", "Bait"],
   ["snare", "Snare"],
   ["scope", s.zoom ? "Lower glass" : "Far glass"],
 ]
   .map(([id, name]) => `<button data-field="${id}">${name}</button>`)
   .join("")}</div>
 <p>Walk into the wind in Sneak. Approach remains and tracks to inspect them. Tap Focus to cycle visible threats. Gilded sentries patrol gold-bound packs. Sneak behind them or place bait away from the pack. Break sight before suspicion fills, then stand still to search for a moment. A stagger opens it instantly. Rain weakens burns and extends lightning arcs.</p>
 ${l.bag.roll ? `<button data-camp="1">${l.bedroll ? "Clear" : "Set"} one-use bedroll respawn</button>` : ""}
 <details id="staff" ${l.gear.weapon === "wand" ? "open" : ""}><summary>Dawn staff · ${l.element || "fire"}</summary>
 <div class="choices">${elements.map((el) => `<button data-element="${el}" aria-pressed="${el === (l.element || "fire")}">${el}</button>`).join("")}</div><p>${lore[l.element ?? "fire"]}</p>
 ${l.element === "lightning" ? "" : '<button data-invoke="1">Field cast · 24 stamina</button>'}</details>
 <details><summary>Worn kit · Roll ${rollCost(l)} stamina</summary><div class="plans">${(Object.values(l.gear) as Item[]).map((id) => `<button data-stow="${id}">${items[id].name}<small>${items[id].hint}</small>${["weapon", "pick", "rod", "axe"].includes(info(id).slot!) ? "" : " · Stow"}</button>`).join("")}</div></details>
 <details open><summary>Field patterns</summary><div class="plans">${designList(l)}</div></details></div>`;
  }
  get("field").onclick = () => field();
  panel.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button")?.dataset;
    if (!b) return;
    if (b.camp && l.bag.roll) {
      if (l.bedroll) delete l.bedroll;
      else if (land() && ![...foes.herd.values()].some((c) => c.angry))
        l.bedroll = { x: p.x, z: p.z };
      else return field("Find safe dry ground");
      save();
      field(l.bedroll ? "Bedroll marked for one return" : "Bedroll packed");
      return;
    }
    if (b.element) {
      const el = elements.find((x) => x === b.element);
      if (!el) return;
      l.element = el;
      save();
      field("Attuned · " + el);
      (get("staff") as HTMLDetailsElement).open = true;
      return;
    }
    if (b.invoke) {
      const msg = land() ? foes.fieldMagic(p) : "Find dry ground";
      save();
      field(msg);
      return;
    }
    if (b.stow) {
      const id = b.stow as Item,
        slot = info(id).slot;
      if (
        slot &&
        !["weapon", "pick", "rod", "axe"].includes(slot) &&
        l.gear[slot] === id
      ) {
        delete l.gear[slot];
        save();
        field("Stowed " + items[id].name);
      }
      return;
    }
    if (b.field || b.make) {
      if (!land()) return field("Find dry ground");
      const msg = b.field
        ? foes.trail.action(p, b.field)
        : fabricate(l, p, +b.make!);
      if (b.field === "call" && msg === "call active") play("reedCall");
      save();
      if (msg.startsWith("Glass ")) {
        menu.close();
        notice(msg);
      } else field(msg);
      return;
    }
    if (b.pick) return choose(+b.pick);
    if (b.set) {
      let k = b.set as "auto";
      config[k] = !config[k];
    }
    if (b.store) {
      const i = +b.store;
      recordKit(
        l,
        i,
        panel.querySelector<HTMLInputElement>(`[data-name="${i}"]`)!.value,
      );
      save();
      paint(true);
      return;
    }
    if (b.wear) {
      const s = substitute(setAt(+b.wear));
      if (foes.winding || !dressKit(l, s))
        return notice("Check missing equipment or finish your swing");
      save();
      notice(s.name + " equipped");
      menu.close();
      return;
    }
    sync();
    paint(true);
  };
  get("tune").onclick = () => paint(!panel.querySelector(".slots"));
  get("dismiss").onclick = () => menu.close();
  function open() {
    pause();
    paint();
    menu.showModal();
  }
  quick.onclick = open;
  let timer = 0;
  quick.onpointerdown = () => {
    timer = window.setTimeout(() => {
      if (!menu.open) open();
    }, 370);
  };
  quick.onpointerup =
    quick.onpointerleave =
    quick.onpointercancel =
      () => clearTimeout(timer);
  focus.onclick = () => {
    foes.toggleLock(p);
    focus.setAttribute("aria-pressed", String(foes.locked));
  };
  pace.onclick = () => {
    foes.controls.stance = (foes.controls.stance + 1) % 3;
    pace.textContent = ["Walk", "Run", "Sneak"][foes.controls.stance];
    pace.setAttribute("aria-pressed", String(foes.controls.stance !== 0));
  };
  const cost = get("charge"),
    direction = get("foeDir"),
    strip = get("statusStrip");
  let elapsed = 0;
  function update(dt: number, hidden: boolean, draw: number, yaw: number) {
    get("tactics").hidden = hidden;
    const threat = foes.threat;
    direction.hidden = hidden || threat === undefined;
    if (threat !== undefined)
      direction.style.transform =
        "rotate(" + (yaw - threat) + "rad) translateY(-62px)";
    const w = l.gear.weapon,
      c =
        (ranged(w) ? bowStats(w, quiver(l)).energy : arm(w).energy) +
        physical(l, w).energy;
    cost.hidden = hidden || !draw;
    if (draw)
      cost.textContent =
        draw >= 0.46
          ? "Release · " + (c + 6)
          : "Draw · " + Math.ceil((100 * draw) / 0.46) + "%";
    if ((elapsed -= dt) <= 0) {
      elapsed = 0.2;
      strip.hidden = hidden;
      const ammo = quiver(l),
        charged = draw >= 0.46,
        rain = foes.trail.state.rain;
      const spell = {
        fire: rain > 0.55 ? "Fire · rain 1s" : "Fire · dry 3s",
        frost: "Frost " + (charged ? 5 : 3) + "s",
        lightning: "Arc +" + (charged || rain > 0.4 ? 2 : 1),
        nature: "Nature +" + (charged ? 8 : 4),
      };
      const ice = foes.ice.length
        ? "Ice " + Math.ceil(Math.min(...foes.ice.map((t) => t.left))) + "s · "
        : "";
      strip.textContent =
        ice +
        (w === "wand"
          ? spell[l.element ?? "fire"] + " · "
          : ranged(w)
            ? ammo
              ? items[ammo].name + " ×" + l.bag[ammo] + " · "
              : "Empty · "
            : "") +
        "⚡ " +
        (c + (charged ? 6 : 0)) +
        (l.energy - c - (charged ? 6 : 0) < rollCost(l)
          ? " · Low for dodge · "
          : "  ·  ") +
        (foes.controls.stance === 2
          ? "Noise " + foes.trail.state.noise.toFixed(1) + " m · "
          : "") +
        (foes.locked ? "Focus · " : "") +
        Object.entries(l.effects ?? {})
          .slice(0, 2)
          .map(([k, v]) => k + " " + Math.ceil(v) + "s")
          .join(" · ");
    }
  }
  return {
    menu,
    update,
    open,
    choose,
    cycle: () => pace.click(),
    lock: () => focus.click(),
  };
}
