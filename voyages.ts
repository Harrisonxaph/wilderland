import { archive } from "./dialArt.ts";
import { signals, collect, happenings, type Flare } from "./happenings.ts";
import { signs } from "./signArt.ts";
import { charts, decipher, scraps, trace, salvage } from "./cartography.ts";
import { local } from "./settlement.ts";
import * as T from "three";
import { friends, names, active, type Pet } from "./companions.ts";
import { animal, model } from "./fieldArt.ts";
import { hull } from "./living.ts";
import {
  reforge,
  stationPiece,
  items,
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
        const crest = 2.1 + 1.3 * Math.sin(i * 5 + a);
        shape(
          [
            [a * 4.6, -0.4, z, 1.53, 1.72],
            [a * 4.15, crest, z + 0.44, 1.16, 1.02],
            [a * 3.6, crest + 0.89, z, 0.52, 0.61],
          ],
          i % 2 ? 0x666259 : stone,
          7,
        );
        for (let v = 0; v < 4; v++) {
          const offset = z + 0.23 * v;
          r(
            [a * 3.5, 5.5, offset],
            [a * 4.52, 4.13 + 0.84 * Math.sin(i + v), offset + 0.2],
            0.11,
            v % 2 ? 0x567046 : 0x394d30,
            0.024,
          );
        }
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
  const post = floor(1, 2);
  b(1, post + 0.56, 2, 0.45, 1.36, 0.38, stone);
  for (const sign of [-1, 1])
    for (let i = 0; i < 3; i++)
      r(
        [1 + sign * 0.165, post + 0.69 + i * 0.17, 2.21],
        [1, post + 0.54 + i * 0.17, 2.21],
        0.027,
        0xfbd18b,
      );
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
  game: ReturnType<typeof import("./campaign.ts").campaign>,
  hero: T.Group,
  grain: T.Texture,
  dive: () => void,
) {
  const nav = navigation(w, l, p);
  const effects = signs(scene);
  let events: Flare[] = [],
    scan = 0;
  const pets = friends(w, l, p, game.companionBlock);
  const animals: T.Mesh[] = [],
    skins = new Map<Pet, T.BufferGeometry>();
  function animatePets(dt: number, t: number) {
    pets.tick(
      dt,
      nav.hull?.yaw ?? hero.rotation.y,
      inside,
      !!nav.active,
      game.herd.values(),
      (c) => {
        const a = active(l);
        if (a && !game.obscured(a, c)) game.assist(c);
      },
    );
    let count = 0;
    if (!inside)
      for (const a of [...Object.values(l.stable ?? {}), ...pets.wild]) {
        if (range(p, a) > 40) continue;
        if (!skins.has(a.kind))
          skins.set(a.kind, animal(a.kind === "hound", a.kind));
        const geometry = skins.get(a.kind)!;
        if (!animals[count]) {
          animals[count] = new T.Mesh(geometry, material);
          animals[count].castShadow = true;
          scene.add(animals[count]);
        }
        const m = animals[count++];
        m.visible = true;
        m.geometry = geometry;
        const owned = l.stable?.[a.kind],
          walking =
            owned && active(l) === a && !nav.active && range(p, a) > 1.72;
        const angle = owned ? owned.yaw : Math.atan2(p.x - a.x, p.z - a.z);
        m.position.set(
          a.x,
          a.y +
            0.016 * Math.sin(t * 2) +
            (walking ? 0.09 * Math.abs(Math.sin(t * 9)) : 0),
          a.z,
        );
        m.rotation.set(
          walking ? 0.09 * Math.sin(9 * t) : 0,
          angle,
          owned && owned.recovery > 0 ? 1.22 : 0,
          "YXZ",
        );
        if (a.kind === "horse") m.scale.set(1.36, 1.11, 1.22);
        else m.scale.setScalar(a.kind === "hound" ? 0.9 : 0.74);
      }
    for (let i = count; i < animals.length; i++) animals[i].visible = false;
  }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  // Reuse the terrain grain on merged coastal meshes without UV seams.
  const rock = material.clone();
  rock.onBeforeCompile = (shader) => {
    shader.uniforms.strata = { value: grain };
    shader.vertexShader =
      "varying vec3 coastPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncoastPos=position;",
      );
    shader.fragmentShader =
      "uniform sampler2D strata;varying vec3 coastPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 uvRock=coastPos.xy+vec2(.61,-.37)*coastPos.z;vec3 chip=texture2D(strata,uvRock*.18).rgb;diffuseColor.rgb*=clamp(.88+(chip.r-.5)*.84+(chip.g-.48)*.77,.45,1.38);",
      );
  };
  const annals = archive(w, p, l, changes, scene, rock);
  const sailTime = { value: 0 },
    canvas = material.clone();
  canvas.onBeforeCompile = (s) => {
    s.uniforms.sailTime = sailTime;
    s.vertexShader =
      "uniform float sailTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    float hem=smoothstep(1.41,2.2,position.y)*(1.-smoothstep(2.94,3.71,position.y));
    transformed.z+=.059*hem*sin(position.y*3.65+sailTime*3.1+position.x*1.9)*smoothstep(.7,.86,-position.z);`,
      );
  };
  const hulls = new Map<string, T.BufferGeometry>();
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
  panel.setAttribute("aria-label", "Journey");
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
    if (pages.has(label)) el.setAttribute("aria-pressed", String(active));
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
    for (const [label, id] of [
      ["Pack", "bag"],
      ["Map", "atlas"],
    ])
      button(label, () => {
        panel.close();
        document.getElementById(id)?.click();
      });
    const bar = document.createElement("div");
    bar.className = "journeyBar";
    bar.append(...Array.from(panel.children));
    panel.append(bar);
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
    if (message) {
      line(message);
      panel.lastElementChild?.setAttribute("role", "status");
    }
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
    if (nav.active) tab = "Sail";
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
          const note = salvage(w, l, p, changes, s);
          say("Glass, lashings and lost journal · " + note);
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
        button("Dive", () => {
          nav.leave();
          dive();
          save();
          panel.close();
        });
      }
      if (h.state !== "packed")
        button("Recover to pack", () => nav.command(k, "recover"));
      if (h.hp < ships[k].hp)
        button("Repair · 1 log", () => {
          if (!nav.command(k, "repair")) say("Bring a log to the hull");
        });
      if (h.state === "packed" || d > 4) continue;
      line("Cargo · " + load(h) + "/" + ships[k].slots);
      for (const id of (Object.keys(h.hold) as Item[]).sort((a, b) =>
        items[a].name.localeCompare(items[b].name),
      ))
        button("Take " + items[id].name + " ×" + h.hold[id], () =>
          hold(l, k, id, -h.hold[id]!, p),
        );
      for (const id of (Object.keys(l.bag) as Item[]).sort((a, b) =>
        items[a].name.localeCompare(items[b].name),
      ))
        if (transferable(id))
          button("Stow " + items[id].name + " ×" + l.bag[id], () => {
            if (!hold(l, k, id, 1, p)) say("Hold full");
          });
    }
  });
  pages.set("Signs", () => {
    const next = events.filter((a) => !changes[a.id] && range(a, p) < 32);
    if (!next.length)
      line(
        "Listen for migrating herds and watch for sparks, petals and strange lights. Signs pass with the hours.",
      );
    for (const a of next) {
      const [name, story, label] = happenings[a.kind];
      line(name + " · " + story);
      if (range(a, p) < 3.4)
        button(label, () =>
          say(collect(a, l, p, clock, changes) || "The sign is fading"),
        );
    }
  });
  pages.set("Charts", () => {
    const maps = charts(w, changes),
      parts = scraps(changes).length;
    line(
      "Fragments · " +
        parts +
        " · Search dungeon offerings, memorials and coffers. Join two pieces, consult a cartographer’s desk or recover an island journal.",
    );
    if (parts >= 2)
      button("Join two fragments", () =>
        say(decipher(w, p, changes, "scraps")),
      );
    if (
      !inside &&
      local(l.home, p.x, p.z).some((q) => q.kind === "chart" && range(q, p) < 4)
    )
      button("Read settlement charts", () =>
        say(decipher(w, p, changes, "desk")),
      );
    const s = !inside && current();
    if (s) {
      if (!changes["salvage:" + s.id])
        line("Search the sea chest under Sail for a lost journal.");
      if (changes["seaMap:" + s.id] && !changes["buried:" + s.id])
        button(
          changes["rubbing:" + s.id] ? "Search the sand" : "Read inscription",
          () => say(trace(w, l, p, changes, s)),
        );
    }
    if (maps.length)
      line("Map → Field notes → Treasure maps shows the search areas.");
    for (const m of maps) line(m.name + " · " + m.id + " · " + m.hint);
  });
  pages.set("Animals", () => {
    if (inside) {
      line("Your animals wait outside.");
      return;
    }
    line(
      "Offer food within four paces. One animal can travel with you. Others rest at home or stay where you leave them.",
    );
    for (const a of pets.wild) {
      const d = Math.round(range(a, p));
      if (d > 5)
        line(
          names[a.kind] +
            " · " +
            d +
            " m · " +
            (a.x > p.x ? "east" : "west") +
            " and " +
            (a.z > p.z ? "south" : "north"),
        );
      else button("Feed " + names[a.kind], () => say(pets.feed(a.kind)));
    }
    for (const f of Object.values(l.stable ?? {})) {
      line(
        f.name +
          " · " +
          f.order +
          " · " +
          Math.ceil(f.hp) +
          " ♥ · " +
          Math.ceil(f.food) +
          " fed · " +
          Math.round(range(p, f)) +
          " m" +
          (f.recovery ? " · resting " + Math.ceil(f.recovery) + "s" : ""),
      );
      const input = document.createElement("input");
      input.value = f.name;
      input.maxLength = 24;
      input.setAttribute("aria-label", "Animal name");
      panel.append(input);
      button("Rename", () => {
        if (input.value.trim()) f.name = input.value.trim();
      });
      button("Feed", () => say(pets.feed(f.kind)));
      button("Set home here", () => {
        if (
          w.floorAt(p.x, p.z) >= w.surfaceAt(p.x, p.z) &&
          !nav.active &&
          !game.companionBlock(p.x, p.z)
        ) {
          f.home = { x: p.x, y: w.floorAt(p.x, p.z), z: p.z };
          say("Home assigned");
        } else say("Choose clear land near a pen or house");
      });
      for (const cmd of [
        "follow",
        "stay",
        "home",
        "defend",
        "passive",
        "ride",
      ] as const) {
        if (
          (cmd === "ride" && (f.kind !== "horse" || nav.active)) ||
          (cmd === "defend" && f.kind === "ewe")
        )
          continue;
        button(
          cmd === "ride" && f.order === "ride"
            ? "Dismount"
            : cmd === "home"
              ? "Return home"
              : cmd[0].toUpperCase() + cmd.slice(1),
          () =>
            say(
              pets.order(
                f,
                cmd === "ride" && f.order === "ride" ? "stay" : cmd,
              ),
            ),
          cmd === f.order,
        );
      }
    }
  });
  pages.set("Workshop", () => {
    line(
      "Silver seams yield more with a metal pick. Bronze axes spare ironbark hearts. Harvest moon sorrel after dark or in rain. Fish with bait or a spinner when shoals are active.",
    );
    line(
      "Craft recovered designs in Pack. Swap grips, guards and edges by equipping them. Use cold varnish or ember oil, one at a time.",
    );
    if (inside || nav.active || !stationPiece(l, p, "forge", true)) {
      line(
        "Fit forge bellows for an extra billet and to reforge worn equipment.",
      );
      return;
    }
    line("Reforge with one rain steel · full repair and 90s of focus");
    for (const id of Object.keys(l.wear ?? {}) as Item[])
      button("Reforge " + items[id].name, () =>
        say(reforge(l, p, id) ? "Reforged · Sure hands" : "Need rain steel"),
      );
  });
  pages.set("Engravings", () => annals.page(line, button, say));
  function update(
    dt: number,
    yaw: number,
    time: number,
    rain: number,
    t: number,
    hidden: boolean,
    cave: import("./geology.ts").Site | undefined,
    wet: number,
  ) {
    annals.update(hidden, cave, time, wet, t);
    heading = yaw;
    clock = time;
    storm = rain;
    inside = hidden;
    animatePets(dt, t);
    scan -= dt;
    if ((!hidden && scan <= 0) || (hidden && events.length)) {
      events = hidden
        ? []
        : signals(w, p, time).filter((a) => !game.companionBlock(a.x, a.z));
      game.signs(events);
      scan = hidden ? 0 : 0.45;
    }
    effects(events, time, t, changes);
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
          const m = new T.Mesh(islandArt(w, s), rock);
          m.position.set(s.x, 0, s.z);
          m.castShadow = m.receiveShadow = true;
          scene.add(m);
          coast.set(s.id, m);
        }
    }
    sailTime.value = t;
    for (const k of kinds) {
      const h = l.fleet?.[k];
      let m = boats.get(k);
      if (m) m.visible = false;
      if (!h || h.state === "packed" || range(h, p) > 66) continue;
      const sail = k === "cutter" && !h.reef;
      if (!m || m.userData.sail !== sail) {
        const key = sail ? "canvas" : k === "raft" ? "logs" : "planks";
        if (!hulls.has(key)) hulls.set(key, hull(k !== "raft", sail));
        if (!m) {
          m = new T.Mesh(hulls.get(key), material);
          scene.add(m);
        } else m.geometry = hulls.get(key)!;

        m.material = sail ? canvas : material;
        m.userData.sail = sail;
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
    const near = events.find((a) => !changes[a.id] && range(a, p) < 6);
    const caption = near
      ? happenings[near.kind][0]
      : h
        ? h.state === "underway"
          ? Math.round(nav.speed) + " m/s · " + h.hp + " ♥"
          : "Anchored"
        : (current()?.name ?? "Journey");
    if (open.textContent !== caption) open.textContent = caption;
  }
  return {
    get events() {
      return events;
    },
    get gale() {
      return events.some((a) => a.kind === "veil" && range(a, p) < 32);
    },
    collide: annals.collide,
    pets,
    panel,
    nav,
    update,
    pages,
    line,
    button,
    say,
    current,
  };
}
