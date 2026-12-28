import { longGrip } from "./grip.ts";
import { rest as campRest } from "./homestead.ts";
import { dampness, hazard, type Exposure } from "./habitats.ts";
import { apparel } from "./apparel.ts";
import { belt } from "./belt.ts";
import { oneHand } from "./bestiary.ts";
import { builder } from "./builder.ts";
import { occupies } from "./settlement.ts";
import type { Piece } from "./settlement.ts";
import type { Cue } from "./ambience.ts";
import type * as T from "three";
import {
  advance,
  begin,
  catchSpot,
  requirementFor,
  deploy,
  sites,
  fishing,
  pack,
  tool,
  type Target,
  type Work,
} from "./activities.ts";
import { encounters, ranged } from "./encounters.ts";
import {
  endure,
  near,
  restore,
  revive,
  type Item,
  type Survival,
} from "./provisions.ts";
import { interfaceKit } from "./kit.ts";
import { fieldArt } from "./fieldArt.ts";
import type { World, Changes, NodeData, Zone } from "./world.ts";
import type { resourceWindow } from "./resources.ts";
import type { traveller } from "./traveller.ts";
type Context = {
  vault?: import("./depth.ts").Layout;
  pond?: import("./calendar.ts").Pocket;
  locality?: import("./calendar.ts").Niche;
  season: string;
  bonus?: string;
  shade: boolean;
  yaw: number;
  region: Zone;
  rain: number;
  night: boolean;
  swimming: boolean;
  submerged: boolean;
  cave: boolean;
  moving: boolean;
  sprinting: boolean;
  sprintRecovery: boolean;
  afloat?: boolean;
  land: boolean;
  nodes: NodeData[];
  resources?: ReturnType<typeof resourceWindow>;
};
export function campaign(
  world: World,
  scene: T.Scene,
  hero: T.Group,
  rig: ReturnType<typeof traveller>,
  saved: Survival | undefined,
  changes: Changes,
  save: () => void,
  refresh: () => void,
  reset: () => void,
  returnHome: () => void,
  play: (cue: Cue, pan?: number) => void,
  ground: T.Texture,
  record: (loot: import("./provisions.ts").Stacks, zone: Zone) => void,
  dawn: () => boolean,
  recordFind: (
    id: import("./keepers.ts").Find | import("./keepers.ts").Keeper,
  ) => void,
  transfer: (swap: boolean) => void,
) {
  const life = restore(saved);
  const p = hero.position;
  let wet = false,
    risk: Exposure | undefined,
    active: Exposure | undefined;
  let env: Context | undefined,
    job: Work | undefined,
    targets: Target[] = [],
    index = 0,
    nextScan = 0,
    buffer = 0,
    lift = 0,
    held = false,
    attackAngle = 0,
    sightTime = 0,
    blocked = false;
  let sightId = "",
    props: Piece[] = [],
    propIndex = 0;
  let skippedPack: string | undefined;
  function pause() {
    foes.watch.cancel();
    reset();
    held = false;
    job = undefined;
  }
  let resting = 0;
  function calm() {
    return (
      !foes.hurt &&
      !foes.cooldown &&
      foes.threat === undefined &&
      !foes.patrol.scout &&
      ![...foes.herd.values()].some(
        (c) => c.wolf && Math.hypot(c.x - p.x, c.z - p.z) < 12,
      )
    );
  }
  const ui = interfaceKit(life, p, {
    land: () => !!env?.land && !env.afloat,
    makeCamp: () => {
      if (!calm()) return "Move away from enemies first";
      resting = 3;
      ui.kit.close();
      ui.notice("Rest for 3 seconds · Stay still");
      return "Resting";
    },
    conditions: () => ({
      region: env?.region ?? "Meadows",
      wet,
      season: env?.season ?? "Spring",
      locality: env?.locality,
      risk,
      active,
      cave: !!env?.cave,
    }),
    pause,
    play,
    build: () =>
      env?.afloat ? ui.notice("Disembark before building") : home.open(),
    stationChanged: () => home.refresh(),
    save,
    preview: (id, index = 0) => {
      if (!id || !env?.land || env.afloat) {
        art.preview();
        if (env) art.syncCamp(p, env.yaw);
        return 0;
      }
      const candidates = sites(life, id, world, p, env.yaw, env.nodes);
      if (candidates[index]) art.preview(id, candidates[index]);
      return candidates.length;
    },
    station: (id, packed, index) => {
      if (!env?.land || env.afloat) return false;
      const ok = packed
        ? pack(life, id, p)
        : deploy(life, id, world, p, env.yaw, env.nodes, index);
      if (ok) refresh();
      return ok;
    },
    respawn: () => {
      revive(life);
      foes.revive();
      returnHome();
    },
  });
  const foes = encounters(
    world,
    life,
    changes,
    ui.notice,
    save,
    play,
    recordFind,
  );
  const tactics = belt(
    life,
    foes,
    pause,
    save,
    ui.notice,
    p,
    () => !!env?.land,
    play,
  );
  let draw = 0,
    queuedDraw = 0;
  const dress = apparel(rig, life);
  const art = fieldArt(
    scene,
    rig.limbs[1].elbow,
    rig.spine,
    life,
    rig.limbs[0].elbow,
  );
  const home = builder(
    world,
    life,
    p,
    changes,
    scene,
    ground,
    () => env,
    pause,
    () => {
      refresh();
      nextScan = 0;
      save();
    },
    ui.notice,
    (id) =>
      ui.show(
        1,
        id === "fire"
          ? "Cooking"
          : id === "forge"
            ? "Smithing"
            : id === "still"
              ? "Alchemy"
              : "Fieldcraft",
      ),
    foes,
    dawn,
    () => play("place"),
  );
  function scan() {
    nextScan = 0.2;
    const old = targets[index];
    const prior = props[propIndex],
      hadProps = props.length > 0;
    props = env?.land ? home.targets() : [];
    propIndex = prior
      ? Math.max(0, props.indexOf(prior))
      : hadProps
        ? props.length
        : 0;
    targets = [];
    index = 0;
    if (!env?.land || !env.resources) return;
    if (env.afloat) {
      const spot = catchSpot(world, p, env.yaw, changes, foes.impact);
      if (spot) targets = [spot];
      return;
    }
    const resources = env.resources.nearby(p, 2.95, changes);
    for (const n of env.nodes)
      if (
        n.tree &&
        changes[n.id] &&
        !changes["stump:" + n.id] &&
        Math.hypot(n.x - p.x, n.z - p.z, n.y + 0.48 - p.y) < 2.95 &&
        !occupies(life.home, n.x, n.z, 0.15)
      ) {
        resources.push({
          x: n.x,
          z: n.z,
          y: n.y + 0.48,
          region: n.region,
          id: "stump:" + n.id,
          label: "Stump",
          tag: "wood",
          timer: "tree",
        });
        break;
      }
    let water = catchSpot(world, p, env.yaw, changes, foes.impact);
    const pond = env.pond;
    if (!water && pond) {
      const id =
          "shoal:" + Math.floor(pond.x / 7) + "," + Math.floor(pond.z / 7),
        d = Math.hypot(p.x - pond.x, p.z - pond.z);
      if (
        !changes[id] &&
        d > 1.5 &&
        d < 6 &&
        (p.x - pond.x) * Math.sin(env.yaw) +
          (p.z - pond.z) * Math.cos(env.yaw) >
          d * 0.6
      )
        water = {
          ...pond,
          y: pond.y + 0.24,
          tag: "water",
          id,
          label: "Fishing spot",
        };
    }
    const priority: Target[] = [];
    if (water) priority.push(water);
    for (const s of resources) {
      if (
        targets.some((t) => t.label === s.label) ||
        priority.some((t) => t.label === s.label)
      )
        continue;
      if (s.tag === "ore" || s.tag === "wood" || s.tag === "crystal")
        priority.push(s);
      else targets.push(s);
    }
    targets.unshift(...priority);
    if (!targets.length && propIndex === props.length) propIndex = 0;
    if (old)
      index = Math.max(
        0,
        targets.findIndex((t) => t.id === old.id),
      );
  }
  function resolve(reel: boolean, dt: number) {
    if (!job) return;
    const before = job.elapsed;
    const result = advance(job, dt, life, p, changes, !!env?.land, reel);
    const t = job.target;
    if (!result || changes[t.id]) {
      if (fishing(t)) {
        if (result) play("reel");
        else if (before < job.duration && job.elapsed >= job.duration)
          play("nibble");
      } else if (tool(life, t)) {
        for (const beat of [0.28, 0.88]) {
          const at = beat * job.duration;
          if (before < at && job.elapsed >= at)
            play(t.tag === "wood" ? "chop" : "mine");
        }
      } else if (result) play("pluck");
    }
    if (result) {
      if (changes[job.target.id]) {
        record(job.loot, t.region);
        refresh();
        save();
      }
      job = undefined;
      targets = [];
      nextScan = 0;
      ui.notice(result);
    }
  }
  function interact() {
    if (env?.vault && life.hp) {
      if (foes.dodging || foes.cooldown > 0 || foes.guarding) return;
      const exit = foes.depths.passage(p);
      if (exit) {
        transfer(exit.swap);
        play("bell");
        save();
        return;
      }
      const result = foes.depths.claim(p);
      if (result) {
        play("bell");
        ui.notice(result);
      }
      return;
    }
    if (!env?.land || !life.hp) return;
    if (job) {
      if (fishing(job.target)) resolve(true, 0);
      return;
    }

    if (foes.cooldown > 0 || foes.guarding || foes.dodging) return;
    if (foes.watch.searching) {
      foes.watch.cancel();
      ui.notice("Search cancelled");
      return;
    }
    const pack = foes.watch.closest(p);
    if (pack && pack !== skippedPack) {
      ui.notice(foes.watch.claim(p, foes.herd));
      save();
      return;
    }
    if (props[propIndex]) {
      home.use(props[propIndex]);
      nextScan = 0;
      return;
    }
    const t = targets[index];
    if (!t || changes[t.id]) return;
    if (!fishing(t) && foes.obscured(p, t, false, t.id)) {
      ui.notice("Path blocked · Move closer");
      return;
    }
    const need = requirementFor(t, life);
    if (need) {
      ui.notice(need);
      return;
    }
    job = begin(t, life, p, Math.random(), env);
    if (job && fishing(t)) {
      if (document.querySelector<HTMLInputElement>("#slowReel")?.checked)
        job.window += 1.5;
      play("cast");
    }
    if (!job) ui.notice("Catch your breath");
  }
  function cycle() {
    if (job || foes.watch.searching) return;
    const pack = foes.watch.closest(p);
    if (pack && pack !== skippedPack) {
      skippedPack = pack;
      propIndex = index = 0;
      return;
    }
    if (
      pack &&
      ((propIndex + 1 >= props.length && !targets.length) ||
        (propIndex >= props.length && index + 1 >= targets.length))
    ) {
      skippedPack = undefined;
      return;
    }
    if (propIndex < props.length) {
      propIndex++;
      index = 0;
    } else if (index + 1 < targets.length) index++;
    else {
      propIndex = 0;
      index = 0;
    }
    if (!targets.length && propIndex >= props.length) propIndex = 0;
  }
  function attack(charge = 0.001) {
    if (
      !env ||
      env.swimming ||
      (env.cave && !env.vault) ||
      !life.hp ||
      home.active
    )
      return;

    if (home.protected) {
      ui.notice("Step outside shelter to attack");
      return;
    }
    if (foes.cooldown > 0 || foes.recoil > 0 || foes.dodging > 0) {
      if (Math.max(foes.cooldown, foes.recoil, foes.dodging) <= 0.15) {
        buffer = 0.16;
        queuedDraw = charge;
      }
      return;
    }
    buffer = 0;
    job = undefined;
    const angle = foes.strike(p, env.yaw, charge, env.sprinting);
    if (angle !== undefined) attackAngle = angle;
    else held = false;
  }
  function defend() {
    if ((!env?.land && !env?.vault) || home.active || !life.hp) return;
    buffer = 0;
    held = false;
    job = undefined;
    foes.guard(true, env.yaw);
  }
  function evade() {
    if ((!env?.land && !env?.vault) || home.active || !life.hp) return;
    buffer = 0;
    held = false;
    if (foes.dodge()) job = undefined;
  }
  let blockTouch = -1,
    weaponTouch = -1;
  const unblock = () => foes.guard(false);
  ui.guard.onpointerdown = (e) => {
    if (blockTouch !== -1) return;
    blockTouch = e.pointerId;
    ui.guard.setPointerCapture(e.pointerId);
    defend();
  };
  ui.guard.onlostpointercapture =
    ui.guard.onpointercancel =
    ui.guard.onpointerup =
      (e: PointerEvent) => {
        if (e.pointerId === blockTouch) {
          blockTouch = -1;
          unblock();
        }
      };
  ui.dodge.onpointerdown = evade;
  ui.action.onclick = interact;
  ui.cycle.onclick = cycle;
  ui.strike.onpointerdown = (e) => {
    if (weaponTouch !== -1) return;
    weaponTouch = e.pointerId;
    ui.strike.setPointerCapture(e.pointerId);
    held = true;
    draw = 0.001;
  };
  function loose() {
    if (held) attack(draw);
    held = false;
    draw = 0;
  }
  ui.strike.onpointerup = (e) => {
    if (e.pointerId === weaponTouch) {
      weaponTouch = -1;
      loose();
    }
  };
  ui.strike.onlostpointercapture = ui.strike.onpointercancel = (
    e: PointerEvent,
  ) => {
    if (e.pointerId !== weaponTouch) return;
    weaponTouch = -1;
    held = false;
    draw = 0;
  };
  ui.strike.onclick = (e) => {
    if (!e.detail && foes.cooldown === 0) attack();
  };
  function key(code: string) {
    if (code === "KeyG" && !env?.afloat) home.open();
    if (code === "KeyB") ui.show();
    if (code === "KeyF") interact();
    if (code === "Tab") cycle();
    if (code === "KeyR") {
      held = true;
      draw = 0.001;
    }
    if (code === "KeyX") tactics.lock();
    if (code === "KeyZ") tactics.cycle();
    if (code === "KeyT") tactics.open();
    if (code.startsWith("Digit")) tactics.choose(Number(code.slice(5)) - 1);
    if (code === "KeyC") defend();
    if (code === "KeyV") evade();
  }
  function animate(dt: number, e: Context, time: number) {
    if (e.vault !== env?.vault) {
      // Cancel actions which belong to the old scene, keeping the held movement stick.
      held = false;
      job = undefined;
      resting = buffer = 0;
      props = [];
      targets = [];
      nextScan = 0;
      foes.enter(e.vault);
    }
    const peaceful = e.cave && !e.vault;
    env = e;
    dress();
    home.update(dt, e.cave || e.submerged);
    foes.trail.state.rain = e.rain;
    foes.trail.state.season = e.season;
    foes.step(
      p,
      dt,
      e.night,
      e.swimming || peaceful || home.protected,
      e.nodes,
      job?.implement && !fishing(job.target) ? 15 : e.moving ? 6 : 0,
      e.shade,
      time,
      e.yaw,
    );
    if (foes.watch.searching) {
      if (
        !e.land ||
        e.moving ||
        held ||
        foes.guarding ||
        foes.dodging ||
        foes.cooldown > 0 ||
        foes.hurt > 0.73 ||
        !life.hp
      ) {
        foes.watch.cancel();
        ui.notice("Search interrupted");
      } else {
        const message = foes.watch.claim(p, foes.herd, dt);
        if (message) {
          ui.notice(message);
          save();
        }
      }
    }
    if (e.swimming || peaceful) {
      held = false;
      buffer = 0;
    }
    if (held) draw = Math.min(1.2, draw + dt);
    else draw = 0;
    if (buffer > 0 && !foes.cooldown && !foes.recoil && !foes.dodging)
      attack(queuedDraw);
    tactics.update(dt, e.swimming || peaceful || home.active, draw, e.yaw);
    buffer = Math.max(0, buffer - dt);
    if (foes.hurt > 0.73 && job) {
      job = undefined;
      nextScan = 0;
    }
    if (resting) {
      if (
        !e.land ||
        !calm() ||
        e.moving ||
        job ||
        foes.guarding ||
        foes.dodging
      ) {
        resting = 0;
        ui.notice("Rest interrupted");
      } else if ((resting -= dt) <= 0) {
        resting = 0;
        ui.notice("Rested · " + campRest(life, home.protected ? 1 : 0) + " s");
        save();
      }
    }
    resolve(false, dt);
    if ((nextScan -= dt) <= 0 && !job) scan();
    const fire = !e.cave && near(life, p, "fire");
    wet = dampness(world, p.x, p.z) >= 0.5;
    risk = e.cave ? undefined : hazard(e.region, wet, e, e.swimming);
    active = endure(life, dt, {
      exposure: risk,
      zone: e.region,
      rain: e.rain,
      night: e.night,
      swimming: e.swimming,
      sheltered: e.cave || home.protected,
      fire,
      busy:
        !!job ||
        foes.guarding ||
        !!foes.dodging ||
        foes.cooldown > 0 ||
        foes.hurt > 0,
      moving: e.moving,
      sprinting: e.sprintRecovery,
    });
    if (!life.hp) save();
    const weapon = life.gear.weapon,
      bow = ranged(weapon),
      swing = foes.cooldown > 0;
    let hand: Item | undefined = e.swimming ? undefined : weapon;
    const arm = rig.limbs[1],
      other = rig.limbs[0];
    arm.arm.rotation.y = 0;
    if (foes.hurt > 0.5) rig.spine.rotation.x += (foes.hurt - 0.5) * 0.81;
    if (job) {
      const t = job.target;
      hand = tool(life, t);
      hero.rotation.y = Math.atan2(p.x - t.x, p.z - t.z);
      const beat = Math.cos(
        ((job.elapsed / job.duration - 0.28) * Math.PI * 2) / 0.6,
      );
      arm.arm.rotation.z = 0.36;
      arm.arm.rotation.x = fishing(t) ? 0.38 : hand ? 1.02 - 0.78 * beat : 0.66;
      arm.elbow.rotation.x = fishing(t) ? 0.38 : 0.87;
      rig.spine.rotation.x = hand
        ? -0.18 - (fishing(t) ? 0 : 0.17 * beat)
        : -0.78;
      rig.spine.rotation.y = hand ? 0.19 * beat : 0;
    } else if (!e.swimming) {
      if (swing) hero.rotation.y = attackAngle;
      arm.arm.rotation.z = bow ? 0.38 : 0.24;
      const phase = Math.min(1, foes.cooldown / (foes.duration || 1));
      arm.arm.rotation.x = bow
        ? swing
          ? 1.37
          : 0.46
        : 0.12 + 1.36 * Math.sin(phase * Math.PI);
      arm.elbow.rotation.x = bow ? 0.21 : 0.27 + 0.65 * phase;
      if (swing) {
        const drive = Math.sin(Math.PI * phase);
        rig.spine.rotation.x -= drive * (bow ? 0.06 : 0.22);
        rig.spine.rotation.y = bow
          ? 0.36 * drive
          : 0.86 * Math.sin(2 * Math.PI * phase);
        arm.arm.rotation.y = bow ? -0.22 * drive : -0.82 * drive;
        arm.arm.rotation.z += bow ? 0 : 0.34 * drive;
        if (weapon === "spear" || weapon === "wand") {
          arm.arm.rotation.x = 1.26 * drive;
          arm.arm.rotation.y = 0.06;
          arm.elbow.rotation.x = 0.4 * (1 - drive);
          rig.spine.rotation.y = 0.3 * drive;
        }
        if (weapon === "knife") {
          arm.elbow.rotation.x = 0.9 - drive * 0.7;
          arm.arm.rotation.z = 0.8 * drive;
          rig.spine.rotation.y *= 0.55;
        }
        if (weapon === "waraxe") {
          arm.arm.rotation.x += foes.winding ? 0.87 : -0.19 * drive;
          rig.spine.rotation.x -= 0.16 * drive;
        }
        if (weapon === "wand")
          arm.arm.rotation.z += 0.45 * Math.sin(phase * 6.28);
        if (bow) {
          other.arm.rotation.x = 0.92;
          other.elbow.rotation.x = 1.6;
        }
      }
    }

    if (held) {
      arm.arm.rotation.x = 0.65 + Math.min(1, draw * 2);
      arm.elbow.rotation.x = 0.98;
      rig.spine.rotation.y = 0.42;
    }
    if (swing && foes.combo === 2) arm.arm.rotation.y *= -1;
    if (swing && foes.combo === 3) arm.arm.rotation.x += 0.64;
    if (foes.guarding) {
      hero.rotation.y = e.yaw;
      other.arm.rotation.x = 1.26;
      other.elbow.rotation.x = 1.12;
      other.arm.rotation.z = -0.45;
      arm.arm.rotation.x = 0.93;
      rig.spine.rotation.y = -0.45;
    }
    lift +=
      ((weapon === "greatblade" && (held || foes.winding) ? 1 : 0) - lift) *
      (1 - Math.exp(-14 * dt));
    if (!job && !e.swimming && weapon === "greatblade") {
      const progress = swing ? 1 - foes.cooldown / foes.duration : 0;
      const cut = Math.sin(Math.PI * progress);
      longGrip(arm, other, lift, cut);
      rig.spine.rotation.y = 0.35 - 0.94 * cut;
      rig.spine.rotation.x += 0.15 * lift - 0.12 * cut;
    } else if (!job && !e.swimming && weapon === "paired" && !foes.guarding) {
      const follow = foes.combo === 2 || foes.combo === 3;
      const drive = swing
        ? Math.sin((Math.PI * foes.cooldown) / foes.duration)
        : 0;
      other.arm.rotation.set(
        0.42 + (follow ? drive : 0.12),
        follow ? 0.78 * drive : 0,
        -0.44,
      );
      other.elbow.rotation.x = 0.46;
      if (foes.combo === 2) arm.arm.rotation.x = 0.39;
    }
    if (foes.dodging) {
      rig.spine.rotation.x -= 0.98 * Math.sin((foes.dodging / 0.34) * Math.PI);
    }
    const shooter = bow || weapon === "wand";
    let warning: import("./encounters.ts").Beast | undefined;
    let boss: typeof warning;
    for (const c of foes.herd.values()) {
      if (c.windup > 0) warning = c;
      if (c.keeper && c.angry) boss = c;
    }
    const victim =
      e.swimming || peaceful
        ? undefined
        : (warning ?? foes.target(p, e.yaw, shooter) ?? boss);
    sightTime -= dt;
    if (!victim) {
      blocked = false;
      sightId = "";
    } else if (sightId !== victim.id || sightTime <= 0) {
      sightId = victim.id;
      sightTime = 0.12;
      blocked = foes.obscured(p, victim, shooter);
    }
    art.update(
      p,
      foes,
      hand,
      job,
      time,
      e.submerged || peaceful,
      e.yaw,
      victim,
      blocked,
    );
    ui.defence(
      foes,
      peaceful || e.swimming || home.active,
      warning,
      !!life.gear.shield && oneHand(weapon),
    );
    const find = e.vault && foes.depths.nearest(p);
    const pack = e.land && !job ? foes.watch.closest(p) : undefined;
    if (!pack || (!targets.length && !props.length)) skippedPack = undefined;
    ui.update(
      dt,
      e.land ? targets[index] : undefined,
      targets.length + props.length + Number(!!pack && !foes.watch.searching),
      job,
      victim,
      blocked,
      foes.hurt,
      fire,
      e.swimming || peaceful,
      foes.depths.passage(p)?.label ||
        (find
          ? foes.depths.label(find)
          : pack && skippedPack !== pack
            ? foes.watch.searching
              ? "Cancel search"
              : "Open supply pack"
            : e.land && props[propIndex]
              ? home.describe(props[propIndex])
              : ""),
      home.protected,
      e,
      active,
    );
  }
  return {
    life,
    animate,
    key,
    group: art.group,
    unblock,
    loose,
    iceFloor: foes.iceFloor,
    get glass() {
      return foes.trail.state.zoom;
    },
    get stance() {
      return foes.controls.stance;
    },
    get focus() {
      return foes.focus;
    },
    get shake() {
      return Math.max(foes.impactPulse, foes.hurt - 0.89);
    },
    get dodging() {
      return foes.dodging;
    },
    get guarding() {
      return foes.guarding;
    },
    release() {
      blockTouch = weaponTouch = -1;
      draw = 0;
      unblock();
      buffer = 0;
      held = false;
    },
    placement: () => art.placement(),
    get activity() {
      if (foes.cooldown > 0 || foes.hurt > 0 || foes.arrows.length)
        return "Combat";
      if (job) return fishing(job.target) ? "Fishing" : "Gathering";
      for (const id of ["fire", "bench", "still", "forge"] as const)
        if (near(life, p, id)) return "Camp";
      return env?.afloat
        ? "Sailing"
        : env?.vault
          ? "Dungeon"
          : env?.swimming
            ? "Swimming"
            : env?.cave
              ? "Caves"
              : "Travel";
    },
    get noise() {
      return foes.trail.state.rustle > 2.6 ? 12 : foes.trail.state.noise;
    },
    get inspecting() {
      if (
        foes.depths.vault &&
        (foes.depths.passage(p) || foes.depths.nearest(p))
      )
        return true;
      for (const c of foes.herd.values()) if (c.keeper && c.angry) return true;
      return false;
    },
    get aiming() {
      return job ? fishing(job.target) : ranged(life.gear.weapon);
    },
    get sheltered() {
      return home.protected;
    },
    get building() {
      return home.active;
    },
    drawPlan: home.drawPlan,
    redraw: home.redraw,
    get paused() {
      return tactics.menu.open || ui.kit.open || ui.fallen.open || home.paused;
    },
    herd: foes.herd,
    signs: foes.signs,
    companionBlock: foes.companionBlock,
    assist: foes.assist,
    obscured: foes.obscured,
    inspect: () => ({
      wet,
      risk,
      exposure: active,
      life,
      sheltered: home.protected,
      fixtures: props.map((q) => q.kind),
      targets: targets.map((t) => t.label),
      job: job?.target.label,
      creatures: [...foes.herd.values()],
      caches: [...foes.watch.sites.values()],
      shots: foes.arrows.length,
      guard: foes.guarding,
      locked: foes.locked,
      stance: foes.controls.stance,
      roll: foes.dodging,
      counter: foes.opening,
      cooldown: foes.cooldown,
      danger: foes.alert,
      finds: foes.depths.props.filter((t) => !foes.depths.known(t)),
      patrol: foes.patrol.scout,
    }),
  };
}
