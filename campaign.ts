import type * as T from "three";
import {
  advance,
  begin,
  catchSpot,
  deploy,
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
  yaw: number;
  region: Zone;
  rain: number;
  night: boolean;
  swimming: boolean;
  submerged: boolean;
  cave: boolean;
  moving: boolean;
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
) {
  const life = restore(saved);
  const p = hero.position;
  let env: Context | undefined,
    job: Work | undefined,
    targets: Target[] = [],
    index = 0,
    nextScan = 0,
    held = false,
    attackAngle = 0;
  const ui = interfaceKit(life, p, {
    land: () => !!env?.land,
    pause: () => {
      reset();
      held = false;
      job = undefined;
    },
    save,
    station: (id, packed) => {
      if (!env?.land) return false;
      const ok = packed
        ? pack(life, id, p)
        : deploy(life, id, world, p, env.yaw, env.nodes, changes);
      if (ok) refresh();
      return ok;
    },
    respawn: () => {
      revive(life);
      returnHome();
    },
  });
  const foes = encounters(world, life, changes, ui.notice, save);
  const art = fieldArt(scene, rig.limbs[1].elbow, rig.spine, life);
  function scan() {
    nextScan = 0.2;
    const old = targets[index];
    targets = [];
    index = 0;
    if (!env?.land || !env.resources) return;
    const resources = env.resources.nearby(p, 2.95, changes);
    const water = catchSpot(world, p, env.yaw, changes);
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
    if (old)
      index = Math.max(
        0,
        targets.findIndex((t) => t.id === old.id),
      );
  }
  function resolve(reel: boolean, dt: number) {
    if (!job) return;
    const result = advance(job, dt, life, p, changes, !!env?.land, reel);
    if (result) {
      if (changes[job.target.id]) {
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
    if (!env?.land || !life.hp) return;
    if (job) {
      if (fishing(job.target)) resolve(true, 0);
      return;
    }
    if (foes.cooldown > 0) return;
    const t = targets[index];
    if (!t || changes[t.id]) return;
    job = begin(t, life, p, Math.random());
    if (!job) ui.notice("Catch your breath");
  }
  function cycle() {
    if (!job && targets.length) index = (index + 1) % targets.length;
  }
  function attack() {
    if (!env || env.swimming || env.cave || !life.hp || foes.cooldown > 0)
      return;
    job = undefined;
    const angle = foes.strike(p, env.yaw);
    if (angle !== undefined) attackAngle = angle;
    else held = false;
  }
  ui.action.onclick = interact;
  ui.cycle.onclick = cycle;
  ui.strike.onpointerdown = (e) => {
    ui.strike.setPointerCapture(e.pointerId);
    held = true;
    attack();
  };
  ui.strike.onlostpointercapture = () => (held = false);
  ui.strike.onclick = (e) => {
    if (!e.detail && foes.cooldown === 0) attack();
  };
  function key(code: string) {
    if (code === "KeyB") ui.show();
    if (code === "KeyF") interact();
    if (code === "Tab") cycle();
    if (code === "KeyR") attack();
  }
  function animate(dt: number, e: Context, time: number) {
    env = e;
    foes.step(p, dt, e.night, e.swimming || e.cave, e.nodes);
    if (e.swimming || e.cave) held = false;
    if (held && foes.cooldown === 0) attack();
    if (foes.hurt > 0.73 && job) {
      job = undefined;
      ui.notice("Interrupted by a wolf");
    }
    resolve(false, dt);
    if ((nextScan -= dt) <= 0 && !job) scan();
    const fire = !e.cave && near(life, p, "fire");
    endure(life, dt, {
      zone: e.region,
      rain: e.rain,
      night: e.night,
      swimming: e.swimming,
      sheltered: e.cave,
      fire,
      busy: !!job || foes.cooldown > 0 || foes.hurt > 0,
      moving: e.moving,
    });
    if (!life.hp) save();
    const weapon = life.gear.weapon,
      bow = ranged(weapon),
      swing = foes.cooldown > 0;
    let hand: Item | undefined = e.swimming ? undefined : weapon;
    const arm = rig.limbs[1],
      other = rig.limbs[0];
    if (job) {
      const t = job.target;
      hand = tool(life, t);
      hero.rotation.y = Math.atan2(p.x - t.x, p.z - t.z);
      const beat = Math.sin(job.elapsed * 10);
      arm.arm.rotation.z = 0.36;
      arm.arm.rotation.x = fishing(t) ? 0.38 : hand ? 0.82 + 0.81 * beat : 0.66;
      arm.elbow.rotation.x = fishing(t) ? 0.38 : 0.87;
      rig.spine.rotation.x = hand ? -0.18 : -0.78;
      rig.spine.rotation.y = hand ? 0.19 * beat : 0;
    } else if (!e.swimming) {
      if (swing) hero.rotation.y = attackAngle;
      arm.arm.rotation.z = bow ? 0.38 : 0.24;
      const phase = Math.min(
        1,
        foes.cooldown / (bow ? 0.76 : weapon === "sword" ? 0.59 : 0.39),
      );
      arm.arm.rotation.x = bow
        ? swing
          ? 1.37
          : 0.46
        : 0.12 + 1.36 * Math.sin(phase * Math.PI);
      arm.elbow.rotation.x = bow ? 0.21 : 0.27 + 0.65 * phase;
      if (swing) {
        rig.spine.rotation.y = bow ? 0.36 : 1.55 * (phase - 0.5);
        if (bow) {
          other.arm.rotation.x = 0.92;
          other.elbow.rotation.x = 1.6;
        }
      }
    }

    const victim =
      e.swimming || e.cave ? undefined : foes.target(p, e.yaw, bow);
    art.update(p, foes, hand, job, time, e.submerged || e.cave, e.yaw, victim);
    ui.update(
      dt,
      e.land ? targets[index] : undefined,
      targets.length,
      job,
      victim,
      foes.hurt,
      fire,
      e.swimming || e.cave,
    );
  }
  return {
    life,
    animate,
    key,
    group: art.group,
    release() {
      held = false;
    },
    get aiming() {
      return job ? fishing(job.target) : ranged(life.gear.weapon);
    },
    get paused() {
      return ui.kit.open || ui.fallen.open;
    },
    inspect: () => ({
      life,
      targets: targets.map((t) => t.label),
      job: job?.target.label,
      creatures: [...foes.herd.values()],
      shots: foes.arrows.length,
    }),
  };
}
