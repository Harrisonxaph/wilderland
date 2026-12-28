import * as T from "three";
import { model } from "./fieldArt.ts";
import { hull } from "./living.ts";
import {
  items,
  give,
  type Survival,
  type Item,
  type Position,
} from "./provisions.ts";
import {
  berth,
  range,
  kinds,
  load,
  ships,
  hold,
  navigation,
  wind,
  type Ship,
} from "./marine.ts";
import type { World, Changes } from "./world.ts";
import type { Isle } from "./archipelago.ts";
import { transferable } from "./settlement.ts";

function islandArt(w: World, s: Isle) {
  const { block: b, rod: r, shape, finish } = model(),
    stone = 0x706d60,
    oak = 0x855134;
  const floor = (x: number, z: number) => w.floorAt(x + s.x, z + s.z);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * 9,
      z = Math.sin(a) * 9,
      y = floor(x, z);
    if (y < 0) continue;
    if (i % 3 === 0) {
      r([x, y - 0.3, z], [x + 0.46, y + 3, z], 0.19, oak, 0.11);
      for (let j = 0; j < 4; j++)
        shape(
          [
            [x + 0.4, y + 1.5 + j * 0.6, z, 1.45 - j * 0.26, 1.35 - j * 0.24],
            [x + 0.45, y + 3.2 + j * 0.6, z, 0.09, 0.12],
          ],
          j % 2 ? 0x3d654b : 0x426849,
        );
    } else
      for (let j = -2; j <= 2; j++)
        r(
          [x, y - 0.1, z],
          [x + j * 0.38, y + 0.62 + 0.29 * Math.cos(j), z + 0.38 * Math.sin(j)],
          0.16,
          j % 2 ? 0x969049 : 0x588252,
          0.025,
        );
  }
  if (s.kind === "wreck") {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.78,
        z = 9;
      for (const a of [-1, 1])
        r(
          [x, -1, z],
          [x + 0.16, 1.5 + 0.52 * Math.sin(i), z + a * 1.64],
          0.14,
          oak,
          0.098,
        );
    }
    for (let i = 0; i < 5; i++)
      b(
        -0.55,
        0.27 + i * 0.23,
        10 + i * 0.11,
        6 - i * 0.55,
        0.19,
        0.13,
        i % 2 ? oak : 0x503728,
      );
    r([-1, -1, 9], [2, 5, 8], 0.21, oak, 0.13);
    r([-0.7, 4, 8], [2.6, 2.8, 8], 0.076, oak);
  } else if (s.kind === "temple") {
    for (const a of [-1, 1])
      for (const z of [-4, 0, 4]) {
        const n = z === 4 ? 3 : 8;
        for (let j = 0; j < n; j++)
          b(
            a * 3,
            j * 0.65,
            z,
            1.1 + 0.1 * Math.cos(j),
            0.63,
            1.1,
            j % 2 ? stone : 0xa79c84,
          );
        if (z <= 0) b(0, 5.26, z, 7.3, 0.43, 1.42, stone);
      }
  } else {
    for (const a of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        const z = i * 1.56;
        shape(
          [
            [a * 3, -0.3, z, 1.75, 1.9],
            [a * 3, 3.4, z, 1.35, 1.76],
            [a * 2.3, 5.4, z, 2.62, 1.55],
            [a * 1.5, 6 + Math.cos(i), z, 0.4, 0.63],
          ],
          i % 2 ? stone : 0x575958,
        );
        r([a * 1.7, 2, z], [a * 1.5, 2.52, z], 0.15, 0x6ad6ca, 0.012);
      }
  }
  const y = floor(0, 0);
  b(0, y + 0.26, 0, 0.7, 0.63, 0.52, 0x805236);
  for (const x of [-0.23, 0.23]) b(x, y + 0.26, 0, 0.06, 0.66, 0.55, 0xddad62);
  return finish();
}
export function voyages(
  w: World,
  l: Survival,
  p: Position,
  changes: Changes,
  scene: T.Scene,
  save: () => void,
  reset: () => void,
) {
  const nav = navigation(w, l, p);
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const boats = new Map<Ship, T.Mesh>(),
    coast = new Map<string, T.Mesh>();
  let islands: Isle[] = [],
    last = "",
    heading = 0,
    clock = 0,
    storm = 0,
    inside = false;
  const open = document.createElement("button"),
    panel = document.createElement("dialog");
  open.id = "roam";
  open.textContent = "Journey";
  panel.id = "journey";
  document.body.append(open, panel);
  let tab = "Sail",
    message = "";
  const pages = new Map<string, () => void>();
  const actions: (() => void)[] = [];
  function line(text: string) {
    const el = document.createElement("p");
    el.textContent = text;
    panel.append(el);
  }
  function button(label: string, fn: () => void, active = false) {
    const el = document.createElement("button");
    el.textContent = label;
    el.dataset.act = String(actions.push(fn) - 1);
    el.classList.toggle("chosen", active);
    panel.append(el);
  }
  function say(msg: string) {
    message = msg;
  }
  function paint() {
    panel.replaceChildren();
    actions.length = 0;
    const title = document.createElement("h2");
    title.textContent = "Journey";
    panel.append(title);
    button("Resume", () => panel.close());
    for (const name of pages.keys())
      button(
        name,
        () => {
          tab = name;
          message = "";
          panel.scrollTop = 0;
        },
        tab === name,
      );
    if (message) line(message);
    pages.get(tab)!();
  }
  panel.onclick = (e) => {
    const t = e.target as HTMLElement;
    if (!t.dataset.act) return;
    message = "";
    actions[+t.dataset.act]?.();
    if (panel.open) {
      save();
      paint();
    }
  };
  open.onclick = () => {
    reset();
    message = "";
    paint();
    panel.showModal();
    panel.scrollTop = 0;
  };
  const current = () => islands.find((s) => range(s, p) < 17);
  pages.set("Sail", () => {
    if (inside) {
      line("Return outdoors to launch a vessel.");
      return;
    }
    const s = current();
    if (s) {
      line(
        s.name +
          " · " +
          (s.kind === "wreck"
            ? "A snapped mast in a hidden cove"
            : s.kind === "temple"
              ? "The roof of a drowned watch"
              : "A passage through lantern stone"),
      );
      if (range(p, s) < 2.6 && !changes["salvage:" + s.id])
        button("Salvage sea chest", () => {
          changes["salvage:" + s.id] = Number.MAX_SAFE_INTEGER;
          give(l, { brineGlass: 1, cord: 2 });
          say("Brine glass and two lashings recovered");
        });
    }
    line(
      "Equip a vessel at the water’s edge. Steer with the stick. Anchor to fish. Dive to leave. A damaged hull can always limp home.",
    );
    line(
      "Wind towards " +
        ["N", "NW", "W", "SW", "S", "SE", "E", "NE"][
          Math.round((wind(w, clock) * 4) / Math.PI) % 8
        ] +
        (storm > 0.5 ? " · Rough seas" : ""),
    );
    if (!kinds.some((k) => l.bag[k]))
      line("Make a raft, fishing boat or cutter at a workbench in Fieldcraft.");
    for (const k of kinds) {
      const h = berth(l, k);
      if (!h) continue;
      const aboard = nav.active === k,
        d = range(h, p);
      line(
        items[k].name +
          " · " +
          h.hp +
          "/" +
          ships[k].hp +
          " hull · " +
          h.state +
          (h.state !== "packed" ? " · " + Math.round(d) + " m" : ""),
      );
      if (!aboard && (h.state === "packed" || d < 4))
        button(h.state === "packed" ? "Launch" : "Board", () => {
          if (!nav.board(k, heading)) say("Swim into deeper water first");
        });
      if (aboard) {
        const anchor = h.state === "underway";
        button(anchor ? "Anchor" : "Weigh anchor", () =>
          nav.command(k, anchor ? "anchored" : "underway"),
        );
        button("Moor", () => {
          if (!nav.command(k, "moored"))
            say("Move within five metres of a dock");
        });
        if (k === "cutter")
          button(h.reef ? "Raise sail" : "Reef and row", () =>
            nav.command(k, "reef"),
          );
        button("Disembark", nav.leave);
      }
      if (h.state !== "packed")
        button("Recover to pack", () => nav.command(k, "recover"));
      if (h.hp < ships[k].hp)
        button("Repair · 1 log", () => {
          if (!nav.command(k, "repair")) say("Bring a log to the hull");
        });
      if (h.state === "packed" || d > 4) continue;
      line("Cargo · " + load(h) + "/" + ships[k].slots);
      for (const id of Object.keys(h.hold) as Item[])
        button("Take " + items[id].name + " ×" + h.hold[id], () =>
          hold(l, k, id, -h.hold[id]!, p),
        );
      for (const id of Object.keys(l.bag) as Item[])
        if (transferable(id))
          button("Stow " + items[id].name + " ×" + l.bag[id], () => {
            if (!hold(l, k, id, 1, p)) say("Hold full");
          });
    }
  });
  function update(
    dt: number,
    yaw: number,
    time: number,
    rain: number,
    t: number,
    hidden: boolean,
  ) {
    heading = yaw;
    clock = time;
    storm = rain;
    inside = hidden;
    open.hidden = !l.hp;
    const key = Math.floor(p.x / 12) + "," + Math.floor(p.z / 12);
    if (last !== key) {
      last = key;
      islands = w.islands.nearby(p.x, p.z, 94);
      for (const [id, m] of coast)
        if (!islands.some((q) => q.id === id)) {
          m.removeFromParent();
          m.geometry.dispose();
          coast.delete(id);
        }
      for (const s of islands)
        if (!coast.has(s.id)) {
          const m = new T.Mesh(islandArt(w, s), material);
          m.position.set(s.x, 0, s.z);
          m.castShadow = m.receiveShadow = true;
          scene.add(m);
          coast.set(s.id, m);
        }
    }
    for (const k of kinds) {
      const h = l.fleet?.[k];
      let m = boats.get(k);
      if (m) m.visible = false;
      if (!h || h.state === "packed" || range(h, p) > 66) continue;
      const sail = k === "cutter" && !h.reef;
      if (!m || m.userData.sail !== sail) {
        if (m) {
          m.removeFromParent();
          m.geometry.dispose();
        }
        m = new T.Mesh(hull(k !== "raft", sail), material);
        m.userData.sail = sail;
        scene.add(m);
        boats.set(k, m);
      }
      m.visible = true;
      m.position.set(h.x, 0.04 + Math.sin(2 * t) * 0.042, h.z);
      m.rotation.set(
        0.025 * Math.cos(2 * t),
        h.yaw,
        (0.03 + rain * 0.035) * Math.sin(t * 1.75),
        "YXZ",
      );
    }
    const h = nav.hull;
    open.textContent = h
      ? h.state === "underway"
        ? Math.round(nav.speed) + " m/s · " + h.hp + " ♥"
        : "Anchored"
      : (current()?.name ?? "Journey");
  }
  return { panel, nav, update, pages, line, button, say, current };
}
