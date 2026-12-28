import { seams } from "./seamArt.ts";
import { voyages } from "./voyages.ts";
import { touchPreferences } from "./controls.ts";
import { settlementWeather } from "./settlementWeather.ts";
import { hoofprints } from "./art.ts";
import { moveFactor } from "./outfit.ts";
import { specimens, recordEcho } from "./observations.ts";
import { living } from "./living.ts";
import { calendar, niches } from "./calendar.ts";
import {
  obstructs,
  heldNodes,
  moveHome,
  occupies,
  spawnPoint,
  surface as homeSurface,
} from "./settlement.ts";
import { descent } from "./descent.ts";
import { depthView } from "./depthView.ts";
import { names, vaultName } from "./depth.ts";
import { observations } from "./observations.ts";
import { campaign } from "./campaign.ts";
import { patchGeometry } from "./patchArt.ts";
import {
  varieties,
  type Variety,
  candidates,
  resourceWindow,
} from "./resources.ts";
import { relics } from "./relics.ts";
import { weatherAt, weatherFX } from "./weather.ts";
import { springs } from "./landforms.ts";
import { wildlife } from "./wildlife.ts";
import { passages } from "./passage.ts";
import { grottoes } from "./grottoes.ts";
import { ambience } from "./ambience.ts";
import { glade } from "./landmarks.ts";
import { banks } from "./banks.ts";
import {
  recordScene,
  costs,
  measureCost,
  governor,
  performancePanel,
} from "./meter.ts";
import { sightLine } from "./sight.ts";
import {
  bloomLimit,
  floraWindow,
  regions,
  coverRadius,
  fullRadius,
  compactRadius,
} from "./flora.ts";
import { project, viewport } from "./viewport.ts";
import { distantInstances, mirroredView } from "./distant.ts";
import { pine, broadleaf, foliageAtlas, bole } from "./forest.ts";
import { lagoon, submersion, followDiver } from "./diving.ts";
import { coverBatch } from "./cover.ts";
import { distantTerrain } from "./horizon.ts";
import { airborne, skyFragment } from "./atmosphere.ts";
import { wakeTrail, shoreline, shoreVertex, shoreFragment } from "./shore.ts";
import { cadence, foothold, solveLeg } from "./gait.ts";
import { traveller } from "./traveller.ts";
import { reflection } from "./reflection.ts";
import { generate, recover, type NodeData } from "./world.ts";
import { journal, atlas } from "./journal.ts";
import { stream } from "./stream.ts";
import * as T from "three";
import {
  paint,
  tuft,
  groundMaterial,
  deposit,
  bracken,
  wildflower,
  flowerMaterial,
  wind,
} from "./art.ts";
const { sin, cos, hypot, max, min, PI } = Math,
  clamp = T.MathUtils.clamp;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.08, 550),
  renderer = new T.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const sun = new T.DirectionalLight(0xffdfaa, 2),
  ambient = new T.HemisphereLight(0xddeeff, 0xb69178, 1.4);
scene.add(sun, sun.target, ambient);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -34,
  right: 34,
  top: 34,
  bottom: -34,
  near: 1,
  far: 110,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.045;
sun.shadow.bias = -0.0003;
const fog = (scene.fog = new T.FogExp2(0xffedcd, 0.009));
const clouds = paint("cloud");
const params = new URLSearchParams(location.search),
  log = journal(params),
  world = generate(
    log.data.seed,
    Object.values(log.data.life?.stations ?? {}).filter(
      (q) => q && Number.isFinite(q.x) && Number.isFinite(q.z),
    ),
  );
let dayIndex = Number.isSafeInteger(log.data.dayIndex) ? log.data.dayIndex! : 0;
const weather = weatherFX(world),
  fauna = wildlife(world);
scene.add(weather.group, fauna.group);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const fixture = params.has("inspect") ? (params.get("weather") ?? "") : "";
const stormHaze = new T.Color(),
  stormSky = new T.Color();
const sky = new T.Mesh(
  new T.SphereGeometry(460, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      weather: weather.state,
      h: { value: fog.color },
      strikeDir: weather.strikeDir,
      aurora: { value: 0 },
      zen: { value: new T.Color() },
      dir: { value: sun.position.clone() },
      night: { value: 0 },
      moon: { value: new T.Vector3() },
      mist: { value: clouds },
      drift: wind,
    },
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: skyFragment,
  }),
);
const air = airborne();
scene.add(air.points);
scene.add(sky);
const grain = paint("wool");
recover(log.data.changes, Date.now(), heldNodes(log.data.life?.home));
const loader = new T.TextureLoader();
const [groundMap, ripples] = await Promise.all([
  loader
    .loadAsync(new URL("./ground.png", import.meta.url).href)
    .catch(() => paint("earth")),
  loader
    .loadAsync(new URL("./ripples.png", import.meta.url).href)
    .catch(() => clouds),
]);
ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
const vents = springs(world, groundMap);
const remnants = relics(world, groundMap, ripples);
scene.add(vents.group, remnants.group);
const depths = lagoon(scene, world, ripples, sky.material.uniforms.dir);
const campWeather = settlementWeather(scene);
const wake = wakeTrail();
const bank = banks(world, grain, ripples, fog.color);
const sanctuary = glade(world);
scene.add(bank.group, sanctuary.group);
const plunge = world.rivers.greatFalls.pool;
groundMap.wrapS = groundMap.wrapT = T.RepeatWrapping;
groundMap.repeat.setScalar(8);
groundMap.anisotropy = 2;
const travel = passages(world, log.data.x, log.data.z, log.data.cave);
const caves = grottoes(world, groundMap, ripples);
scene.add(caves.group);
const outsideGround = new T.Group();
scene.add(outsideGround);
const mouth = new T.Box3();
const terrain = stream(outsideGround, world, groundMap, ripples, depths.bed);
const terrestrial = new T.Group();
scene.add(terrestrial);
function batch(
  geo: T.BufferGeometry,
  mat: T.Material,
  points: number[][],
  shadow = false,
  capacity = points.length,
) {
  const mesh = new T.InstancedMesh(geo, mat, capacity),
    o = new T.Object3D();
  points.forEach(([x, y, z, w, h, d, r, c], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.y = r;
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (c) mesh.setColorAt(i, new T.Color(c));
  });
  mesh.matrixAutoUpdate = false;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  terrestrial.add(mesh);
  return mesh;
}
const horizon = distantTerrain(world, groundMap);
scene.add(horizon.mesh);
const mirror = reflection(),
  shore = shoreline();
const water = new T.Mesh(
  shore.geometry,
  new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      light: { value: 1 },
      runoff: { value: 0 },
      weather: weather.state,
      h: { value: fog.color },
      sunDir: sky.material.uniforms.dir,
      moonDir: sky.material.uniforms.moon,
      ripples: { value: ripples },
      rings: { value: wake.rings },
      swimmer: { value: new T.Vector3() },
      keel: { value: new T.Vector3() },
      pools: {
        value: new T.Vector4(
          plunge.x,
          plunge.z - 6,
          world.grove.x,
          world.grove.z + 6,
        ),
      },
      ...mirror.uniforms,
    },
    transparent: true,
    vertexShader: shoreVertex,
    fragmentShader: shoreFragment,
  }),
);
water.frustumCulled = false;
water.renderOrder = -1;
scene.add(water);

// Each 4.8 m grid cell has at most one node. Even the full 122 m
// radius fits in 52 cells per axis including both partial edge cells.
const capacity = 52 * 52,
  nearCapacity = 17 * 17;
const trunks = batch(
  bole(),
  new T.MeshLambertMaterial({
    vertexColors: true,
    color: 0x755039,
    map: paint("bark"),
  }),
  [],
  true,
  nearCapacity,
);
const leaf = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  map: foliageAtlas(),
  alphaTest: 0.37,
});
leaf.onBeforeCompile = (shader) => {
  shader.uniforms.gust = wind;
  shader.uniforms.seasons = terrain.seasons;
  shader.fragmentShader =
    "uniform vec3 seasons;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 if(gl_FragCoord.w>.58)discard;
 float umber=seasons.y*smoothstep(.04,.31,diffuseColor.g);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.g*vec3(2.4,.74,.12),umber*.91);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.57,.65),seasons.z*.34);
 `,
    );
  shader.vertexShader =
    "uniform float gust;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    float bend=sin(gust*1.35+dot(root,vec2(.17,.22))+.21*position.y);
    transformed.x+=.0024*position.y*position.y*bend;`,
    );
};
const outerLeaves = leaf.clone();
outerLeaves.alphaTest = 0;
outerLeaves.onBeforeCompile = leaf.onBeforeCompile;
const crowns = batch(pine(), leaf, [], true, nearCapacity);
const stones = batch(
  deposit(),
  new T.MeshStandardMaterial({
    map: grain,
    vertexColors: true,
    flatShading: true,
  }),
  [],
  true,
  nearCapacity,
);
const distantPines = batch(pine(true), outerLeaves, [], false, capacity);
const oak = batch(broadleaf(false, false), leaf, [], true, nearCapacity),
  willow = batch(broadleaf(true, false), leaf, [], true, nearCapacity),
  farWillow = batch(broadleaf(true, true), outerLeaves, [], false, capacity),
  farOak = batch(broadleaf(false, true), outerLeaves, [], false, capacity);
// Render cheap tree silhouettes through the shadow falloff even at low detail.
const middleOak = batch(farOak.geometry, outerLeaves, [], true, 512),
  middleWillow = batch(farWillow.geometry, outerLeaves, [], true, 512),
  middleFir = batch(distantPines.geometry, outerLeaves, [], true, 512),
  middleTrunk = batch(farTrunksGeo(), trunks.material, [], true, 512);
const sight = sightLine();
for (const material of [leaf, trunks.material, stones.material])
  sight.attach(material);
function canopy(o: NodeData, near: boolean, middle = false) {
  if (o.form?.kind === "willow")
    return near ? willow : middle ? middleWillow : farWillow;
  if (o.form?.kind === "oak") return near ? oak : middle ? middleOak : farOak;
  return near ? crowns : middle ? middleFir : distantPines;
}
const distantRocks = batch(
  new T.IcosahedronGeometry(),
  new T.MeshLambertMaterial(),
  [],
  false,
  capacity,
);
function farTrunksGeo() {
  const g = new T.CylinderGeometry(0.085, 0.24, 5.2, 4, 1, true).translate(
    0,
    2.52,
    0,
  );
  g.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      new Float32Array(g.attributes.position.count * 3).fill(1),
      3,
    ),
  );
  return g;
}
const farTrunks = batch(
  middleTrunk.geometry,
  trunks.material,
  [],
  false,
  capacity,
);
const outer = distantInstances(
  [distantPines, farOak, farWillow],
  farTrunks,
  distantRocks,
);
const nearTrees = distantInstances([crowns, oak, willow], trunks, stones);
const midTrees = distantInstances(
  [middleFir, middleOak, middleWillow],
  middleTrunk,
);
const forestLists = [nearTrees, midTrees, outer];
const reflectedView = mirroredView();
function selectForest(view: T.Frustum, reflected?: T.Frustum) {
  for (const list of forestLists) list.select(view, reflected);
}
let obstacles: NodeData[] = [],
  nearby: NodeData[] = [],
  fieldNodes: NodeData[] = [],
  cell = "";
const matrix = new T.Matrix4();
function place(o: NodeData) {
  const { width, height, depth } = o.form ?? {
    width: 1,
    height: 0.8,
    depth: 0.8,
  };
  matrix
    .makeRotationY(o.x)
    .scale(scale.set(o.s * width, o.s * height, o.s * depth))
    .setPosition(o.x, o.y, o.z);
}
// Keep compact near/far instance lists. Near and middle trees cast shadows.
function regroup() {
  for (const list of forestLists) list.reset();
  const color = new T.Color();
  for (const o of obstacles) {
    const distance = hypot(o.x - p.x, o.z - p.z);
    if (log.data.changes[o.id] || distance > 122) continue;
    const near = distance < detailRange;
    const middle = distance < 44;
    const mesh = o.tree
      ? canopy(o, near, middle)
      : near
        ? stones
        : distantRocks;
    place(o);
    const x = Math.floor(o.x),
      z = Math.floor(o.z);
    color.set(o.color).multiplyScalar(0.8 + world.hash(x, z) * 0.42);
    if (o.tree) {
      const warmth = world.hash(x + 348, z - 132);
      color.r *= 0.76 + warmth * 0.96;
      color.g *= 0.94 + warmth * 0.27;
      color.b *= 1.14 - warmth * 0.58;
    }
    const list = near ? nearTrees : middle && o.tree ? midTrees : outer;
    list.add(mesh, matrix, color);
  }
}
// Reuse fixed GPU buffers as meadow tiles move in and out of range.
const coverProbe = params.has("inspect") ? params.get("cover") : null;
const reach = { value: coverProbe === "compact" ? compactRadius : fullRadius };
const blades = batch(
  tuft(),
  groundMaterial(
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    terrain.contact,
    reach,
    "grass",
  ),
  [],
  false,
  8000,
);
const blossom = groundMaterial(
  flowerMaterial(),
  terrain.contact,
  reach,
  "flower",
);
const species = regions.map((region) => {
  const mesh = batch(wildflower(region), blossom, [], false, 25 * bloomLimit);
  return { region, mesh, group: coverBatch(mesh, 1.05, true) };
});
const ferns = batch(
  bracken(),
  groundMaterial(
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      emissive: 0x101805,
    }),
    terrain.contact,
    reach,
    "fern",
  ),
  [],
  false,
  625,
);
const scree = batch(
  new T.IcosahedronGeometry(),
  groundMaterial(
    new T.MeshLambertMaterial({ flatShading: true, map: grain }),
    terrain.contact,
    reach,
    "stone",
  ),
  [],
  false,
  625,
);
// The maximum local blade displacement is (.81 * 1.4 + 1) * 1.2² * .8.
const turf = coverBatch(blades, 2.5, true),
  undergrowth = coverBatch(ferns, 0.2, true),
  stonesOnGround = coverBatch(scree, 0, true);
const patchMaterial = (fixed: boolean) =>
  groundMaterial(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    terrain.contact,
    reach,
    fixed ? "stone" : "sprig",
  );
const pliant = patchMaterial(false),
  rigid = patchMaterial(true);
const patchGroups = (Object.keys(varieties) as Variety[]).map((kind) => {
  const solid =
    varieties[kind].tag === "wood" ||
    varieties[kind].tag === "ore" ||
    kind === "amethyst" ||
    kind === "shell" ||
    kind === "bolete" ||
    kind === "morel";
  const mesh = batch(
    patchGeometry(kind),
    solid ? rigid : pliant,
    [],
    false,
    25 * candidates,
  );
  return { kind, mesh, group: coverBatch(mesh, solid ? 0 : 0.15, true) };
});
const rebuildSeams = seams(scene);
let resources: ReturnType<typeof resourceWindow> | undefined;
const groundBatches = [
  ...patchGroups.map((s) => s.group),
  turf,
  undergrowth,
  stonesOnGround,
  ...species.map((s) => s.group),
];
const groundView = new T.Frustum(),
  groundVP = new T.Matrix4();
const meadow = floraWindow(world);
let meadowX = Infinity,
  meadowZ = Infinity,
  meadowSeason = "";

function refreshMeadow() {
  const mx = Math.round(p.x / 8),
    mz = Math.round(p.z / 8);
  const season = calendar(dayIndex, hour).season;
  if (mx === meadowX && mz === meadowZ && meadowSeason === season) return;
  meadowSeason = season;
  meadowX = mx;
  meadowZ = mz;
  const field = meadow(mx, mz, log.data.changes);
  const home = log.data.life?.home;
  if (home?.pieces.length) {
    const keep = (v: number[]) => !occupies(home, v[0], v[2], 0.1);
    field.grass = field.grass.filter(keep);
    field.ferns = field.ferns.filter(keep);
    field.gravel = field.gravel.filter(keep);
    field.plants = field.plants.filter((q) => keep(q.blade));
    field.patches = field.patches.filter((q) => keep(q.point));
  }
  resources = resourceWindow(obstacles, field, 8 * mx, 8 * mz);
  rebuildSeams(resources.nearby(p, 22, log.data.changes), fieldNodes);
  landscape.rebuild(p, fieldNodes, resources.patches);
  const showPatches = resources.patches.concat(
    field.sprouts.filter((q) => !occupies(home, q.point[0], q.point[2], 0.1)),
  );
  for (const { kind, group } of patchGroups)
    group.rebuild(
      showPatches.filter((p) => p.kind === kind).map((p) => p.point),
    );
  const flowers = field.plants;
  turf.rebuild(field.grass);
  undergrowth.rebuild(field.ferns);
  stonesOnGround.rebuild(field.gravel);
  for (const { region, group } of species)
    group.rebuild(
      flowers
        .filter((f) => f.region === region)
        .map((f) => {
          const v = f.bloom.slice();
          // Keep the same pickable points, with local waves of bloom.
          const bloom =
            season === "Spring" && region === "Meadows"
              ? 1.55
              : season === "Summer" &&
                  (region === "Coastlands" || region === "Mountains")
                ? 1.35
                : season === "Autumn" &&
                    (region === "Marshlands" || region === "Woodland")
                  ? 1.42
                  : season === "Winter"
                    ? 0.76
                    : 1;
          v[3] *= bloom;
          v[5] *= bloom;
          v[4] *= Math.sqrt(bloom);
          return v;
        }),
    );
}
const scale = new T.Vector3();
const hero = new T.Group(),
  body = new T.Group();
scene.add(hero);
hero.add(body);
const rig = traveller(body);
const { drape, limbs, skin, spine, neck } = rig;
body.scale.set(0.79, 1, 0.86);
const el = (s: string) => document.querySelector<HTMLElement>(s)!,
  menu = document.querySelector("dialog")!,
  keys = new Set<string>();
let swimming = false,
  depth = Number.isFinite(log.data.depth) ? Math.max(0, log.data.depth!) : 0;
let vertical = 0,
  divePointer = -1,
  nudge = 0,
  stroke = 0;
const dive = el("#dive"),
  rise = el("#rise");
for (const [button, direction] of [
  [dive, 1],
  [rise, -1],
] as const) {
  button.onpointerdown = (e) => {
    if (!swimming || divePointer !== -1) return;
    button.setPointerCapture(e.pointerId);
    divePointer = e.pointerId;
    vertical = direction;
    nudge = 0.43;
    stroke = direction;
  };
  button.onlostpointercapture = (e) => release(e);
}

let yaw = log.data.yaw,
  pitch = 0.115,
  walk = -1,
  look = -1,
  lx = 0,
  ly = 0,
  u = 0,
  v = 0,
  vy = 0,
  jump = 0,
  stride = 0,
  hour = log.data.hour;
function leap() {
  if (
    !jump &&
    !swimming &&
    game.life.energy >= (game.life.gear.travel === "rope" ? 3 : 6)
  ) {
    vy = 5;
    game.life.energy -= game.life.gear.travel === "rope" ? 3 : 6;
  }
}
el("#jump").onpointerdown = leap;
el("#pause").onclick = () => {
  clearInput();
  menu.showModal();
};
el("#resume").onclick = () => menu.close();
onkeydown = (e) => {
  if (
    trip.panel.open ||
    game.paused ||
    menu.open ||
    book.open ||
    document.querySelector<HTMLDialogElement>("#backups")!.open
  )
    return;
  if (
    [
      "KeyB",
      "KeyG",
      "KeyF",
      "Tab",
      "KeyR",
      "KeyC",
      "KeyV",
      "KeyX",
      "KeyT",
      "KeyZ",
      ...Array.from({ length: 7 }, (_, i) => "Digit" + (i + 1)),
    ].includes(e.code)
  ) {
    e.preventDefault();
    if (!e.repeat) game.key(e.code);
    return;
  }
  if (e.code === "KeyM") {
    el("#atlas").click();
    return;
  }
  keys.add(e.code);
  if (e.code === "Space") {
    e.preventDefault();
    leap();
  }
};
onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "KeyC") game.unblock();
  if (e.code === "KeyR") game.loose();
};
const stick = el("#stick"),
  knob = stick.querySelector("i")!;
let centerX = 0,
  centerY = 0;
function move(e: PointerEvent) {
  if (e.pointerId === walk) {
    const x = e.clientX - centerX,
      y = e.clientY - centerY,
      d = hypot(x, y);
    const scale = d < 3 ? 0 : Math.min(1, (d - 3) / 29) / d;
    u = x * scale;
    v = y * scale;
    knob.style.transform = "translate(" + u * 27 + "px," + v * 27 + "px)";
  } else if (e.pointerId === look) {
    const factor = sensitivity(game.aiming || game.glass || !!game.focus);
    yaw += (e.clientX - lx) * 0.006 * factor;
    pitch = clamp(
      pitch + (e.clientY - ly) * 0.005 * factor,
      depth >= 0.56 ? -1.05 : -0.38,
      1,
    );
    lx = e.clientX;
    ly = e.clientY;
  }
}
stick.onpointerdown = (e) => {
  if (walk !== -1) return;
  const b = stick.getBoundingClientRect();
  centerX = b.left + b.width / 2;
  centerY = b.top + b.height / 2;
  walk = e.pointerId;
  stick.setPointerCapture(walk);
  move(e);
};
renderer.domElement.onpointerdown = (e) => {
  if (look !== -1) return;
  look = e.pointerId;
  lx = e.clientX;
  ly = e.clientY;
  renderer.domElement.setPointerCapture(look);
};
onpointermove = move;
function release(e: PointerEvent) {
  if (e.pointerId === walk) {
    walk = -1;
    u = v = 0;
    knob.style.transform = "";
  }
  if (e.pointerId === look) look = -1;
  if (e.pointerId === divePointer) {
    divePointer = -1;
    vertical = 0;
  }
}
onpointerup = onpointercancel = release;
stick.onlostpointercapture = renderer.domElement.onlostpointercapture = release;
function clearInput() {
  game.release();
  keys.clear();
  walk = look = divePointer = -1;
  vertical = nudge = 0;
  u = v = 0;
  knob.style.transform = "";
}
onblur = clearInput;
menu.addEventListener("close", clearInput);
document.addEventListener("visibilitychange", clearInput);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    clearInput();
    clock.update();
    renderer.shadowMap.needsUpdate = true;
  }
});
window.addEventListener("orientationchange", clearInput);
const marks = Array.from({ length: 48 }, (_, i) => {
  const m = document.createElement("span");
  el("#dial").append(m);
  m.textContent =
    i % 6 ? "·" : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][i / 6];
  return m;
});
let lastYaw = NaN,
  lastMinute = -1;
let detailRange = 38;
let ratio = min(
  devicePixelRatio,
  1.5,
  Math.sqrt(1500000 / (innerWidth * innerHeight)),
);
const display = viewport(renderer, camera);
let drawScale = ratio;
function resize() {
  drawScale = display(innerWidth, innerHeight, ratio);
}
// Changing the drawing buffer clears it. Apply resizes just before drawing.
let pendingResize = false;
onresize = () => {
  pendingResize = true;
};
resize();

const measure = performancePanel(),
  adapt = governor();
const sound = ambience(world);
const probe = params.has("inspect") ? {} : null;
if (probe) {
  Object.assign(window, { wilderland: probe });
  hour = clamp(Number(params.get("hour") ?? 7.05) || 0, 0, 23.99);
}
let frameNo = 0;
let exhausted = false,
  sprintRecovery = 0;
const clock = new T.Timer(),
  p = hero.position;
const book = atlas(log, world, clearInput);
const observe = observations(world, log.data.notes!);
let nextVisit = 0;
p.x = log.data.x;
p.z = log.data.z;
const under = descent(
  world,
  p,
  depth || travel.current ? undefined : log.data.vault,
);
const places = depthView(world, scene, groundMap);
const floorAt = (x: number, z: number): number =>
  under.current
    ? under.floor(x, z)
    : travel.current
      ? travel.floorAt(x, z)
      : game.iceFloor(
          x,
          z,
          homeSurface(
            log.data.life?.home,
            x,
            z,
            bank.crossing(x, z, travel.floorAt(x, z)),
          ),
        );
let shoulderLimit = 1;
let resourcesDirty = false,
  shoulder = 0;
const game = campaign(
  world,
  scene,
  hero,
  rig,
  log.data.life,
  log.data.changes,
  log.save,
  () => {
    resourcesDirty = true;
    meadowX = Infinity;
    cell = "";
  },
  clearInput,
  () => {
    const camp = log.data.life?.bedroll;
    const spawn = camp ? { ...camp, yaw: 0 } : spawnPoint(log.data.life?.home);
    if (camp && log.data.life) delete log.data.life.bedroll;
    Object.assign(log.data, {
      x: spawn?.x ?? 0,
      z: spawn?.z ?? 0,
      depth: 0,
      cave: undefined,
      vault: undefined,
      yaw: spawn?.yaw ?? 0,
    });
    log.save();
    location.reload();
  },
  sound.play,
  groundMap,
  (loot, zone) => {
    const a = log.data.notes!;
    const n = a.length;
    specimens(a, loot, p, zone, dayIndex);
    if (n !== a.length) {
      el("#atlas").classList.add("newNote");
      el("#notes").classList.add("newNote");
    }
  },
  () => {
    if (hour >= 19 || hour < 6) {
      if (hour >= 19) dayIndex++;
      hour = 6.25;
      log.data.hour = hour;
      log.data.dayIndex = dayIndex;
      return true;
    }
    return false;
  },
  (subject) => {
    if (
      !recordEcho(
        log.data.notes!,
        subject,
        under.save(p) ?? p,
        under.current?.site.zone ?? world.zone(p.x, p.z),
        dayIndex,
      )
    )
      return;
    el("#atlas").classList.add("newNote");
    el("#notes").classList.add("newNote");
  },
  (swap) => {
    under.transfer(swap);
    Object.assign(log.data, under.save(p));
  },
);
let rough = 0;
const trip = voyages(
  world,
  game.life,
  p,
  log.data.changes,
  scene,
  () => {
    Object.assign(log.data, { x: p.x, z: p.z }, under.save(p));
    log.save();
  },
  clearInput,
  game,
  hero,
  groundMap,
  () => {
    nudge = 0.65;
    stroke = 1;
  },
);
const sensitivity = touchPreferences();
log.data.life = game.life;
const landscape = living(scene, world, game.life, log.data.changes, hero);
let growthTime = 0;
let saved = 0,
  zoneName = "";
// A lost canvas can outlive several autosave windows. Freeze the simulation
// until Three has restored its GL state, without discarding a pending export.
let graphicsLost = false;
function suspend() {
  clearInput();
  sound.pause(true);
  log.save();
}
addEventListener("pagehide", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
  else clock.reset();
});
const contextMessage = document.createElement("span");
contextMessage.setAttribute("role", "status");
contextMessage.textContent =
  " Graphics paused · Waiting for the display to recover";
renderer.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  graphicsLost = true;
  suspend();
  el("#warning").append(contextMessage);
});
renderer.domElement.addEventListener("webglcontextrestored", () => {
  contextMessage.remove();
  graphicsLost = false;
  clearInput();
  clock.reset();
  pendingResize = true;
  renderer.shadowMap.needsUpdate = true;
});
clock.connect(document);
const twilight = new T.Color(0xffd5a5),
  clearAir = new T.Color(0xbed9f3),
  nightHaze = new T.Color(0x20385c),
  daySky = new T.Color(0xd0e6ff),
  bounce = new T.Color(0xb6947b),
  noon = new T.Color(0xfff6df),
  blue = new T.Color(0x357eb1);
const siteCamera = camera.clone();
let viewingSite = false;
renderer.setAnimationLoop((t) => {
  clock.update();
  if (graphicsLost) return;
  sound.pause(
    trip.panel.open ||
      game.paused ||
      menu.open ||
      book.open ||
      document.querySelector<HTMLDialogElement>("#backups")!.open,
  );
  if (document.hidden) return;
  if (
    trip.panel.open ||
    game.paused ||
    menu.open ||
    book.open ||
    document.querySelector<HTMLDialogElement>("#backups")!.open
  ) {
    if (game.building) {
      if (pendingResize) {
        resize();
        pendingResize = false;
        game.redraw();
      }
      game.drawPlan(renderer, camera, (cam) => {
        water.visible = shore.select(cam);
        groundView.setFromProjectionMatrix(
          groundVP.multiplyMatrices(
            cam.projectionMatrix,
            cam.matrixWorldInverse,
          ),
        );
        selectForest(groundView);
        for (const group of groundBatches)
          group.select(groundView, p, reach.value);
      });
      viewingSite = true;
      return;
    }
    const site = game.placement();
    if (site && (site.changed || pendingResize)) {
      if (pendingResize) {
        resize();
        pendingResize = false;
      }
      viewingSite = true;
      siteCamera.copy(camera);
      const q = site.point;
      const angle = Math.atan2(p.x - q.x, p.z - q.z);
      const d = camera.aspect < 1 ? 5.9 : 3.85;
      siteCamera.position.set(
        q.x + sin(angle) * d,
        q.y + d * 1.35,
        q.z + cos(angle) * d,
      );
      siteCamera.lookAt(q.x, q.y + 0.24, q.z);
      siteCamera.updateMatrixWorld();
      groundView.setFromProjectionMatrix(
        groundVP.multiplyMatrices(
          siteCamera.projectionMatrix,
          siteCamera.matrixWorldInverse,
        ),
      );
      selectForest(groundView);
      renderer.render(scene, siteCamera);
    }
    if (!site && viewingSite) {
      viewingSite = false;
      groundView.setFromProjectionMatrix(
        groundVP.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      selectForest(groundView);
      renderer.render(scene, camera);
    }
    return;
  }
  if (pendingResize) {
    resize();
    pendingResize = false;
  }
  viewingSite = false;
  const cpuStart = performance.now();
  if (game.focus && !swimming && look < 0) {
    const a = Math.atan2(p.x - game.focus.x, p.z - game.focus.z) - yaw;
    yaw += Math.atan2(sin(a), cos(a)) * Math.min(1, clock.getDelta() * 7);
    hero.rotation.y = yaw;
  }
  exhausted = game.life.energy < 5 || (exhausted && game.life.energy < 30);
  const dt = min(0.065, clock.getDelta()),
    key = (k: string) => Number(keys.has("Key" + k)),
    roll = game.dodging > 0 && !swimming,
    ix = u + key("D") - key("A"),
    iz = v + key("S") - key("W"),
    length = hypot(ix, iz),
    x = roll ? (length > 0.2 ? ix / length : 0) : ix,
    z = roll ? (length > 0.2 ? iz / length : 1) : iz,
    speed = min(1, hypot(x, z)),
    sprinting =
      !!speed &&
      game.stance === 1 &&
      !exhausted &&
      !game.guarding &&
      !roll &&
      !swimming,
    step =
      (dt *
        moveFactor(game.life, swimming) *
        (roll
          ? 8
          : game.guarding
            ? 2.5
            : game.stance === 2
              ? 2.25
              : sprinting
                ? 6.6
                : 5)) /
      max(1, hypot(x, z));
  const dx = x * cos(yaw) + z * sin(yaw),
    dz = z * cos(yaw) - x * sin(yaw);
  const slope = floorAt(p.x + dx * step, p.z + dz * step) - floorAt(p.x, p.z);
  const gear = game.life.gear;
  const pace = swimming
    ? gear.case
      ? 0.68
      : 0.52
    : (gear.travel === "staff" ? 1.12 : 1) /
      (1 +
        (Math.max(0, slope) / Math.max(0.001, step)) *
          (gear.travel === "rope" ? 0.13 : 0.45));
  const priorX = p.x,
    priorZ = p.z;
  const helm = trip.nav.step(
    dx,
    dz,
    yaw,
    dt,
    dayIndex * 24 + hour,
    rough,
    !!(under.current || travel.current || depth),
  );
  if (!helm) {
    const gait =
      trip.pets.riding && !swimming && !under.current && !travel.current
        ? 1.68
        : 1;
    p.x += dx * step * pace * gait;
    p.z += dz * step * pace * gait;
  }
  // Warm the outdoor tiles near the exit, including a cold start from an interior save.
  const streamStart = performance.now();
  const loaded =
    under.current && under.local(p.x, p.z).z < -2
      ? undefined
      : terrain.load(p.x, p.z);
  measureCost("streamMs", streamStart);
  if (loaded) {
    obstacles = loaded;
    shore.rebuild(terrain.tiles.values());
    cell = "";
  }
  const id = Math.floor(p.x / 4) + "," + Math.floor(p.z / 4);
  if (!under.current && id !== cell) {
    cell = id;
    regroup();
    fieldNodes = obstacles.filter(
      (o) => Math.abs(o.x - p.x) < 49 && Math.abs(o.z - p.z) < 49,
    );
    nearby = fieldNodes.filter(
      (o) =>
        !log.data.changes[o.id] &&
        Math.abs(o.x - p.x) < 15 &&
        Math.abs(o.z - p.z) < 15,
    );
  }
  function avoid(a: number, b: number, r: number) {
    const d = hypot(a - p.x, b - p.z);
    if (d === 0) {
      p.x += r;
      return;
    }
    if (d < r) {
      p.x += ((p.x - a) * (r - d)) / d;
      p.z += ((p.z - b) * (r - d)) / d;
    }
  }
  if (!travel.current && !under.current) {
    for (const q of Object.values(game.life.stations)) avoid(q.x, q.z, 0.94);
    for (const root of sanctuary.roots) avoid(root.x, root.z, root.r);
    for (const { x: a, z: b, s, tree } of nearby) {
      avoid(a, b, 0.22 + s * (tree ? 0.18 : 0.79));
    }
  }
  if (!under.current) trip.collide(avoid);
  if (!under.current && !travel.current)
    moveHome(game.life.home, p, priorX, priorZ);
  if (!under.current) travel.move(p, priorX, priorZ, depth);
  const cave = travel.current;
  if (!cave && !depth) under.move(p, priorX, priorZ);
  const vault = under.current;
  const q = vault ? under.local(p.x, p.z) : undefined;
  const room = q ? vault?.cell(q.x, q.z)?.room : undefined;
  if (!cave && !vault) {
    landscape.resolve(p, priorX, priorZ);
    if (
      world.islands.blocked(p.x, p.z, 0.14) &&
      !world.islands.blocked(priorX, priorZ, 0.14)
    ) {
      if (!world.islands.blocked(p.x, priorZ, 0.14)) p.z = priorZ;
      else if (!world.islands.blocked(priorX, p.z, 0.14)) p.x = priorX;
      else {
        p.x = priorX;
        p.z = priorZ;
      }
    }
  }
  sprintRecovery = sprinting ? 0.55 : Math.max(0, sprintRecovery - dt);
  if (sprinting)
    game.life.energy = Math.max(
      0,
      game.life.energy -
        (game.life.gear.ring === "loop" ? 4 : 6) *
          (game.life.effects?.endurance ? 0.71 : 1) *
          dt,
    );
  if (speed && !game.focus) {
    const turn = Math.atan2(-dx, -dz) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-19 * dt));
  }
  vy -= 14 * dt;
  jump = max(0, jump + vy * dt);
  if (!jump) vy = 0;
  const groundY = floorAt(p.x, p.z),
    surface = vault
      ? groundY - 1
      : cave
        ? cave.kind === "Waterfall cave"
          ? cave.base
          : 0
        : world.surfaceAt(p.x, p.z);
  swimming = !vault && groundY < -0.92 && !jump;
  p.y = (vault ? groundY : max(-0.92, groundY)) + jump;
  if (!swimming) {
    vertical = nudge = 0;
    divePointer = -1;
  }
  const control = clamp(
    vertical + key("Q") - key("E") - Number(swimming && keys.has("Space")),
    -1,
    1,
  );
  const diveInput =
    control || (nudge > 0 ? stroke : depth > 0 && depth < 0.56 ? -1 : 0);
  nudge = max(0, nudge - dt);
  const previousDepth = depth;
  depth = swimming
    ? submersion(
        depth,
        diveInput,
        gear.head === "mask" ? dt * 1.35 : dt,
        p.x,
        p.z,
        hero.rotation.y,
        travel,
      )
    : 0;
  if (helm && (!swimming || depth || cave)) trip.nav.leave();
  const sailing = !!trip.nav.active;
  if (sailing && trip.nav.hull) {
    trip.nav.hull.x = p.x;
    trip.nav.hull.z = p.z;
    hero.rotation.y = trip.nav.hull.yaw;
  }
  const submerged = depth >= 0.56;
  const far = submerged ? 39 : 550;
  if (camera.far !== far) {
    camera.far = far;
    project(camera);
  }
  const prone = T.MathUtils.smoothstep(depth, 0, 0.96);
  const verticalSpeed = dt ? clamp((depth - previousDepth) / dt, -1, 1) : 0;
  body.rotation.x =
    swimming && !sailing ? -0.72 - prone * (0.72 + 0.24 * verticalSpeed) : 0;
  p.y -= depth;
  if (sailing)
    p.y = (trip.nav.active === "raft" ? 0.244 : 0.36) + 0.042 * sin(t * 0.002);
  const here = landscape.locate(p, detailRange < 32, !!cave || !!vault);

  body.position.z = -sin(body.rotation.x) * prone;
  dive.hidden = rise.hidden = !swimming || sailing;
  const region = vault?.site.zone ?? world.zone(p.x, p.z, groundY);
  const district =
    !vault && !cave && world.ruins.clear(p.x, p.z, true)
      ? world.ruins.at(p.x, p.z)
      : undefined;
  const name =
    (vault
      ? room === "secret"
        ? "The Tide Ledger"
        : (vault.theme?.title ?? vaultName(vault.site))
      : district
        ? names[district.style]
        : (cave?.kind ?? (here ? niches[here.kind][0] : region))) +
    (swimming
      ? depth > 0.05
        ? " · " + depth.toFixed(1) + " m"
        : diveInput > 0 && !depth
          ? " · Too shallow"
          : sailing
            ? gear.vessel === "cutter"
              ? " · Cutter"
              : gear.vessel === "boat"
                ? " · Rowing"
                : " · Raft"
            : " · Swimming"
      : "");
  if (name !== zoneName) {
    zoneName = name;
    el("#atlas span").textContent = name;
    el("#jump").style.visibility = swimming ? "hidden" : "";
  }
  terrain.contact.value.copy(p);
  if (!vault) horizon.follow(p.x, p.z);
  const atSurface = !submerged && groundY < surface - 0.07 && !jump;
  const underway = sailing ? Math.min(1, trip.nav.speed / 5) : speed;
  const stern = sailing ? 1.19 : 0;
  wake.update(
    p.x + stern * sin(hero.rotation.y),
    p.z + stern * cos(hero.rotation.y),
    atSurface,
    underway,
    dt,
  );
  water.material.uniforms.keel.value.set(
    sin(hero.rotation.y),
    cos(hero.rotation.y),
    sailing ? underway : 0,
  );
  water.material.uniforms.swimmer.value.set(p.x, atSurface ? 1 : 0, p.z);
  const velocity =
    dt && speed ? min(5, hypot(p.x - priorX, p.z - priorZ) / dt) : 0;
  const motion = sailing ? 0 : swimming ? speed : velocity / 5;
  const seconds = t * 0.001;
  stride += dt * (swimming ? 1.6 + 3.4 * speed : cadence(velocity));
  body.position.y = swimming
    ? 0.042 * sin(stride * 2) + 0.018 + prone * (0.92 - cos(body.rotation.x))
    : 0;
  wind.value = seconds;
  const twist = sin(stride) * motion;
  spine.rotation.set(
    -0.12 * motion + 0.018 * sin(seconds * 2.7),
    -0.16 * twist + 0.025 * sin(seconds * 1.6) * (1 - motion),
    0.047 * motion * cos(stride),
  );
  neck.rotation.set(
    (swimming ? 0.45 : 0.06 * motion) - 0.027 * sin(seconds * 2.7),
    0.11 * twist + 0.118 * sin(seconds * 1.09) * (1 - motion),
    -0.65 * spine.rotation.z,
  );
  drape(
    seconds,
    stride,
    motion,
    jump,
    swimming,
    game.life.gear.cloak === "furCape"
      ? 0xefd3ab
      : game.life.gear.cloak === "shellCape"
        ? 0x70d4ed
        : game.life.gear.cloak === "mantle"
          ? 0x8adb78
          : 0xffffff,
  );
  const grounded = !swimming && !jump && !sailing;
  const contacts = grounded
    ? limbs.map(({ s }) =>
        foothold(p.x, p.z, hero.rotation.y, s, stride, velocity, floorAt),
      )
    : [];
  if (grounded)
    body.position.y = clamp(
      min(contacts[0].hipLimit, contacts[1].hipLimit) -
        p.y -
        0.82 -
        0.048 * motion * cos(stride) ** 2,
      -0.22,
      0.08,
    );
  for (const [index, { arm, leg, shin, elbow, ankle, s }] of limbs.entries()) {
    arm.rotation.y = elbow.rotation.y = 0;
    elbow.rotation.x =
      0.36 + speed * (0.19 + 0.18 * cos(stride) * s) + (swimming ? 0.52 : 0);
    shin.rotation.x = -Math.max(0, s * cos(stride)) * 0.8 * speed - jump * 0.5;
    arm.rotation.z = swimming
      ? s * (0.98 + 0.52 * cos(stride))
      : s * (0.138 + 0.02 * sin(seconds * 2.7));
    elbow.rotation.z = swimming ? 0 : -s * 0.194;
    arm.rotation.x = swimming ? sin(stride) * 0.86 : s * twist * 0.77 - 0.16;
    leg.rotation.z = 0;
    leg.rotation.x = -arm.rotation.x + (jump ? s * 0.42 : 0);
    ankle.rotation.x = 0;
    if (sailing) {
      body.position.y = 0;
      leg.rotation.x = 0.39;
      shin.rotation.x = -0.67;
      arm.rotation.z = s * 0.48;
      elbow.rotation.x = 0.61;
      const rowing = trip.nav.active !== "cutter" || trip.nav.hull?.reef;
      arm.rotation.x = 0.47 + (rowing ? 0.34 : 0.065) * underway * sin(stride);
      spine.rotation.z = 0.55 * (0.03 + rough * 0.035) * sin(seconds * 1.75);
      elbow.rotation.z = -s * 0.13;
    }
    if (swimming && prone > 0) {
      const phase = stride + (s > 0 ? Math.PI : 0);
      arm.rotation.z +=
        prone * (s * (1.79 + 0.98 * cos(phase)) - arm.rotation.z);
      arm.rotation.x += prone * (0.45 * sin(phase) - arm.rotation.x);
      elbow.rotation.x = 0.45 + 0.27 * sin(phase);
      leg.rotation.x = 0.28 * sin(phase);
      shin.rotation.x = -0.24 - 0.21 * cos(phase);
      ankle.rotation.x = -0.34;
    }
    if (grounded) {
      const f = contacts[index];
      const angles = solveLeg(
        f.reach,
        p.y + body.position.y + 0.675 - f.ground - f.lift,
        f.grade,
      );
      leg.rotation.x = angles.hip;
      shin.rotation.x = angles.knee;
      ankle.rotation.x = angles.ankle;
    }
  }
  if (roll && !reduce.matches) {
    const phase = 1 - game.dodging / 0.34,
      theta = 2 * Math.PI * phase;
    body.rotation.x = -theta;
    body.position.y += 0.68 * (1 - cos(theta));
    body.position.z = 0.68 * sin(theta);
    spine.rotation.x -= 0.38 * sin(phase * Math.PI);
    for (const b of limbs) {
      b.leg.rotation.x = 1.3;
      b.shin.rotation.x = -1.7;
    }
  }
  if (!swimming && game.stance === 2) {
    body.position.y -= 0.17;
    spine.rotation.x -= 0.23;
  }
  if (trip.pets.riding && !swimming && !vault && !cave) {
    body.position.y = 1.03 + 0.045 * sin(stride * 1.6);
    for (const [i, b] of limbs.entries()) {
      b.leg.rotation.x = 0.91;
      b.leg.rotation.z = i ? 0.44 : -0.44;
      b.shin.rotation.x = -1.06;
    }
  }
  // Keep the hood clear of bites, bow targets and guarded packs.
  const overShoulder =
    (game.aiming || game.stance === 2 || game.inspecting) && !swimming && !cave;
  shoulder += ((overShoulder ? 1 : 0) - shoulder) * (1 - Math.exp(-10 * dt));
  const desiredFov = game.glass && !swimming && !cave ? 27 : 58;
  if (Math.abs(camera.fov - desiredFov) > 0.01) {
    camera.fov += (desiredFov - camera.fov) * (1 - Math.exp(-10 * dt));
    camera.updateProjectionMatrix();
  }
  if (shoulder < 0.001) shoulder = 0;
  if (submerged) {
    followDiver(camera, p, depth, yaw, pitch, travel);
  } else {
    pitch = max(-0.38, pitch);
    const dist = camera.aspect < 1 ? 5.3 : 4.65;
    camera.position
      .set(
        sin(yaw) * dist * cos(pitch) + shoulder * cos(yaw),
        dist * sin(pitch) + 1.45 + shoulder * 0.46,
        cos(yaw) * dist * cos(pitch) - shoulder * sin(yaw),
      )
      .add(p);
    camera.position.y = max(
      vault ? -100 : 0.18,
      camera.position.y,
      floorAt(camera.position.x, camera.position.z) + 0.55,
      (vault || cave
        ? surface
        : travel.cameraWater(camera.position.x, camera.position.z)) + 0.23,
    );
    // A cliff rim can hide the entire body even if the ray to the head
    // clears the terrain. Protect the lower torso on the new steep walls.
    const wall = !vault && !cave && world.land.cliff(p.x, p.z) > 0.1;
    const targetY = p.y + (wall ? 0.38 : 1.6);
    const vx = camera.position.x - p.x,
      vz = camera.position.z - p.z;
    const steps = wall ? 16 : 8;
    for (let i = 1; i < steps; i++) {
      const k = i / steps;
      const h = floorAt(
        p.x + (camera.position.x - p.x) * k,
        p.z + (camera.position.z - p.z) * k,
      );
      if (world.islands.blocked(p.x + vx * k, p.z + vz * k, 0.06)) {
        const d = Math.max(0.08, k - 0.65 / steps);
        camera.position.set(
          p.x + vx * d,
          p.y + 1.6 + (camera.position.y - p.y - 1.6) * d,
          p.z + vz * d,
        );
        break;
      }
      camera.position.y = max(
        camera.position.y,
        targetY + (h + (wall ? 0.32 : 0.23) - targetY) / k,
      );
    }
    camera.lookAt(
      p.x + 0.74 * shoulder * cos(yaw),
      p.y +
        1.6 -
        0.14 * shoulder +
        (reduce.matches ? 0 : game.shake * 0.31 * sin(t * 0.055)),
      p.z - 0.74 * shoulder * sin(yaw),
    );
  }
  if (!vault) travel.clip(camera, p, submerged ? -depth + 0.31 : p.y + 1.6);
  if (!cave && !submerged) under.clip(camera, p);
  if (!cave && !vault && !submerged && !game.building) {
    // Pull in gently at a trunk between the shoulder and the eye.
    const vx = camera.position.x - p.x,
      vz = camera.position.z - p.z,
      length2 = vx * vx + vz * vz;
    let limit = 1;
    if (game.life.home?.pieces.length) {
      // Sweep towards the desired boom end. Rails and door jambs are
      // narrower than a terrain sample. Use the same volumes as projectiles.
      for (let i = 5; i <= 40; i++) {
        const u = i / 40;
        if (
          obstructs(
            game.life.home,
            p.x + u * vx,
            p.y + 1.6 + u * (camera.position.y - p.y - 1.6),
            p.z + u * vz,
            false,
          )
        ) {
          limit = Math.max(0.29, u - 0.055);
          break;
        }
      }
    }
    for (const node of nearby) {
      if (!node.tree || log.data.changes[node.id]) continue;
      const dx = node.x - p.x,
        dz = node.z - p.z;
      const u = (dx * vx + dz * vz) / Math.max(0.01, length2);
      if (u <= 0.16 || u >= 1.06) continue;
      if ((dx - u * vx) ** 2 + (dz - u * vz) ** 2 < (0.23 * node.s + 0.21) ** 2)
        limit = Math.min(limit, Math.max(0.31, u - 0.14));
    }
    shoulderLimit = Math.min(limit, shoulderLimit + dt * 2.4);
    if (shoulderLimit < 1) {
      camera.position.x = p.x + vx * shoulderLimit;
      camera.position.z = p.z + vz * shoulderLimit;
      camera.position.y =
        p.y + 1.6 + (camera.position.y - p.y - 1.6) * shoulderLimit;
    }
  }
  if (t > growthTime) {
    growthTime = t + 20000;
    meadowX = Infinity;
  }
  if (!submerged && !vault) refreshMeadow();
  if (!vault) log.discover(p.x, p.z);
  Object.assign(
    log.data,
    {
      x: p.x,
      z: p.z,
      hour,
      dayIndex,
      yaw,
      depth,
      cave: cave?.id,
      vault: undefined,
    },
    under.save(p),
  );
  let restored = false;
  if (t - saved > 3000) {
    saved = t;
    if (recover(log.data.changes, Date.now(), heldNodes(game.life.home))) {
      restored = true;
      meadowX = Infinity;
      cell = "";
    }
    log.save();
  }
  sky.position.copy(camera.position);
  hour += dt / 15;
  if (hour >= 24) {
    hour %= 24;
    dayIndex++;
  }
  const year = calendar(dayIndex, hour);
  terrain.seasons.value.set(year.spring, year.autumn, year.winter);
  water.material.uniforms.runoff.value = year.spring;
  (blades.material as T.MeshLambertMaterial).color.setRGB(
    1 + 0.48 * year.autumn + 0.19 * year.summer,
    1 - 0.23 * year.autumn,
    1 + 0.84 * year.winter,
  );
  const front = weatherAt(
    world,
    dayIndex * 24 + hour,
    p.x,
    p.z,
    p.y,
    reduce.matches,
    fixture,
  );
  if (trip.gale && !cave && !vault) {
    front.mist = Math.max(front.mist, 0.29);
    front.aurora = Math.max(front.aurora, 0.78);
  }
  rough = trip.gale ? Math.max(0.55, front.rain) : front.rain;
  const entitiesStart = performance.now();
  trip.update(
    dt,
    yaw,
    dayIndex * 24 + hour,
    rough,
    seconds,
    !!(vault || cave || depth),
    cave,
    front.rain,
  );
  game.animate(
    dt,
    {
      yaw,
      region,
      rain: vault ? 0 : front.rain,
      night: year.solar < 6 || year.solar > 19,
      season: year.season,
      bonus: here ? niches[here.kind][1] : undefined,
      locality: here?.kind,
      pond: here?.kind === "tarn" || here?.kind === "tide" ? here : undefined,
      shade: nearby.some(
        (o) => o.tree && Math.abs(o.x - p.x) < 2.6 && Math.abs(o.z - p.z) < 2.6,
      ),
      swimming: swimming && !sailing,
      afloat: sailing,
      submerged,
      vault,
      cave: !!cave || !!vault,
      moving: !!speed,
      sprinting,
      sprintRecovery: !!sprintRecovery,
      land:
        sailing ||
        (!vault && !cave && !jump && !swimming && groundY >= surface - 0.08),
      nodes: fieldNodes,
      resources,
    },
    seconds,
  );
  measureCost("entitiesMs", entitiesStart);
  if (t >= nextVisit && game.life.hp) {
    nextVisit = t + 300;
    if (
      observe(
        p,
        region,
        dayIndex,
        submerged,
        cave,
        game.herd.values(),
        resources?.patches,
        front.aurora,
        vault,
        here?.kind,
      )
    ) {
      el("#atlas").classList.add("newNote");
      el("#notes").classList.add("newNote");
    }
  }
  if (lastYaw !== yaw) {
    lastYaw = yaw;
    marks.forEach((m, i) => {
      const a = (i * PI) / 24 + yaw;
      m.style.transform =
        "translateX(" + Math.atan2(sin(a), cos(a)) * 228 + "px)";
    });
  }
  if (lastMinute !== Math.floor(hour * 60)) {
    lastMinute = Math.floor(hour * 60);
    el("#time span").textContent = [
      Math.floor(hour),
      Math.floor((hour % 1) * 60),
    ]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }
  const a = ((year.solar - 6) * PI) / 12,
    day = clamp(0.38 + sin(a) * 2.4, 0, 1);
  const feet = hoofprints.value;
  feet.set(1e7, 1e7, 1e7, 1e7);
  if (!reduce.matches && !vault && !cave) {
    let n = 0;
    for (const c of game.herd.values())
      if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 13 ** 2) {
        if (!n++) {
          feet.x = c.x;
          feet.y = c.z;
        } else {
          feet.z = c.x;
          feet.w = c.z;
          break;
        }
      }
  }
  landscape.update(
    p,
    seconds,
    year,
    day,
    detailRange < 32,
    !!cave || !!vault,
    submerged,
    grounded,
    !!speed,
    game.herd.values(),
    sailing,
    reduce.matches,
  );
  caves.lamp.value = places.lamplight.value = game.life.effects?.light
    ? 1.38
    : game.life.effects?.torchlight
      ? 0.78
      : 0;
  places.update(hero, camera, vault, seconds);
  const activeScene = vault ? places.inside : scene;
  if (game.group.parent !== activeScene) activeScene.add(game.group);
  if (vault) {
    // Leave the surface scene resident. No sky, water passes or surface streaming below ground.
    sound.update(
      p.x,
      p.z,
      region,
      day,
      false,
      Infinity,
      stride,
      speed > 0 && !jump && !sailing,
      false,
      "Mountain cave",
      0,
      0,
    );
    const submit = performance.now();
    renderer.render(places.inside, camera);
    measureCost("renderMs", submit);
    measureCost("cpuMs", cpuStart);
    recordScene(renderer.info);
    frameNo++;
    if (probe)
      Object.assign(probe, {
        x: p.x,
        z: p.z,
        ...game.inspect(),
        changes: Object.keys(log.data.changes),
        vault: vault.site.id,
        memory: { ...renderer.info.memory },
        detailRange,
        pixelRatio: drawScale,
        costs: costs(),
        local: q,
        room,
        district: null,
        yaw,
        hour,
        region,
        seed: log.data.seed,
        depth,
        submerged,
        swimming,
        bed: groundY,
        cameraY: camera.position.y,
        notes: log.data.notes?.map((n) => n.id),
        frames: frameNo,
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      });
    sampleFrame(region);
    return;
  }
  const compact = detailRange < 32;
  terrain.wetness.value = Math.max(
    front.rain,
    terrain.wetness.value - dt * 0.032,
  );
  campWeather(
    game.life.home,
    p,
    day,
    front.rain,
    seconds,
    dt,
    compact,
    !!cave || submerged,
  );
  const drops = weather.update(
    front,
    camera.position,
    !!cave || submerged || game.sheltered,
    compact,
    T.MathUtils.smoothstep(p.y + year.winter * 13, 16, 29),
  );
  sky.material.uniforms.aurora.value = front.aurora;
  const flash = cave || submerged ? 0 : front.flash;

  const altitude = T.MathUtils.smoothstep(p.y, 12, 39);
  const dusk = 1 - T.MathUtils.smoothstep(sin(a), 0.04, 0.64);
  sky.material.uniforms.night.value = 1 - day;
  sky.material.uniforms.moon.value
    .set(0.82 * cos(a), 0.155 - 0.127 * sin(a), -0.91)
    .normalize();
  air.uniforms.day.value = day;
  air.uniforms.alpine.value = altitude;
  air.uniforms.time.value = t * 0.001;
  air.uniforms.scale.value = drawScale;
  sun.target.position.copy(p);
  sun.position
    .set(0.22 * cos(a), max(0.15, sin(a)), -0.91 * cos(a))
    .normalize();
  terrain.canopy.update(
    obstacles,
    log.data.changes,
    p,
    sun.position,
    restored || resourcesDirty,
    6,
  );
  resourcesDirty = false;
  terrain.canopy.advance(dt);
  sky.material.uniforms.dir.value.copy(sun.position).multiplyScalar(day);
  sun.position.multiplyScalar(50).add(p);
  sun.intensity = day * (2.7 + 0.15 * dusk);
  sun.color.set(0xffb76b).lerp(noon, clamp(sin(a), 0, 1));
  ambient.intensity = 0.77 + day * 1.24;
  fog.color
    .set(0xb7d2df)
    .lerp(twilight, dusk)
    .lerp(clearAir, altitude * 0.69)
    .lerp(nightHaze, 1 - day);
  fog.density = 0.0081 + 0.001 * dusk - 0.0039 * altitude;
  ambient.color.set(0x9abbec).lerp(daySky, day);
  ambient.groundColor.set(0x6e6386).lerp(bounce, day);
  sky.material.uniforms.zen.value.set(0x071029).lerp(blue, day);
  sun.intensity *= 1 - 0.8 * front.cloud;
  ambient.intensity =
    ambient.intensity * (1 - 0.23 * front.rain) + flash * 0.72;
  stormHaze
    .set(0xa6bbc7)
    .multiplyScalar(0.12 + day * 0.88 - 0.43 * day * front.rain + flash * 0.33);
  fog.color.lerp(stormHaze, front.cloud);
  if (here?.kind === "mist" || here?.kind === "steam") fog.density += 0.016;
  fog.density += front.mist * 0.032 + front.rain * 0.007;
  stormSky.set(0x485c7b).multiplyScalar(0.09 + 0.91 * day);
  sky.material.uniforms.zen.value.lerp(stormSky, front.cloud);
  const jet = vents.update(
    p,
    day,
    fixture === "geyser" ? 4 : front.seconds,
    !!cave || submerged,
    compact,
  );
  const animals = fauna.update(
    p,
    front.seconds,
    day,
    front.rain,
    submerged,
    !!cave,
    compact,
    game.noise,
  );
  remnants.update(p, !!cave, submerged, seconds);
  caves.update(p, day, submerged, cave);
  sanctuary.update(p, day, submerged);
  const fallsDistance = bank.update(p, day, submerged);
  sound.update(
    p.x,
    p.z,
    region,
    day,
    submerged,
    fallsDistance,
    stride,
    speed > 0 && !jump && !sailing,
    atSurface,
    cave?.kind,
    front.rain,
    front.thunder,
    game.sheltered,
    !!game.life.gear.coat,
    game.activity === "Combat",
    sailing ? underway : 0,
  );
  depths.update(p, submerged, seconds, day);
  terrain.submerged.value = submerged ? 1 : 0;
  terrain.seconds.value = seconds;
  sky.visible =
    air.points.visible =
    horizon.mesh.visible =
    terrestrial.visible =
      !submerged;
  if (front.rain > 0.18) air.points.visible = false;
  scene.background = submerged ? fog.color : null;
  if (submerged) {
    const absorption = Math.exp(-0.072 * depth);
    fog.color.set(0x196779).multiplyScalar((0.19 + 0.81 * day) * absorption);
    fog.density =
      (gear.head === "mask" ? 0.046 : 0.076) +
      0.002 * depth +
      (region === "Marshlands" ? 0.024 : 0) +
      front.rain * 0.012;
    ambient.color.set(0x8fe6eb);
    ambient.groundColor.set(0x629998);
    ambient.intensity = 1.25 + day * 0.9;
    sun.color.set(0xaffff1);
    sun.intensity = 2.2 * day * absorption;
  }
  if (cave) {
    const distance = (p.z - cave.z) * cave.dir;
    const shelter = T.MathUtils.smoothstep(distance, 0, 9);
    sun.intensity *= 1 - 0.91 * shelter;
    ambient.intensity *= 1 - 0.48 * shelter;
    air.points.visible = false;
    fog.color.lerp(
      new T.Color(cave.kind === "Crystal cavern" ? 0x422260 : 0x12354b),
      shelter,
    );
    fog.density = Math.max(fog.density, 0.022 * shelter);
  }
  water.material.uniforms.time.value = t * 0.001;
  water.material.uniforms.light.value =
    day * (1 - 0.46 * front.rain) + flash * 0.21;
  renderer.shadowMap.autoUpdate = false;
  // Stagger the offscreen pass with shadow updates.
  camera.updateMatrixWorld();
  groundView.setFromProjectionMatrix(
    groundVP.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  // Only cull the outside once the camera has passed the threshold and
  // the entire entrance is outside the frustum, including in portrait.
  let enclosed = false;
  if (cave && (camera.position.z - cave.z) * cave.dir > 1) {
    mouth.min.set(cave.x - 5, cave.base - 2, cave.z - 0.3);
    mouth.max.set(cave.x + 5, cave.base + 10, cave.z + 0.3);
    enclosed = !groundView.intersectsBox(mouth);
  }
  outsideGround.visible = !enclosed;
  if (enclosed) {
    bank.group.visible =
      sanctuary.group.visible =
      terrestrial.visible =
      horizon.mesh.visible =
      sky.visible =
        false;
    scene.background = fog.color;
  }
  const visibleWater = !enclosed && !submerged && shore.select(camera);
  if (!submerged && !enclosed) {
    sight.aim(camera, p);
    selectForest(groundView, visibleWater ? reflectedView(camera) : undefined);
    if (coverProbe !== "full" && coverProbe !== "compact")
      reach.value = coverRadius(reach.value, compact, dt);
    for (const group of groundBatches) group.select(groundView, p, reach.value);
  }
  depths.bed.update(
    p,
    !enclosed && (submerged || visibleWater),
    submerged,
    groundView,
  );

  const reflectNow = mirror.due(camera, frameNo, compact, visibleWater);
  water.visible = visibleWater;
  if (reflectNow) {
    const mirrorStart = performance.now();
    mirror.render(
      renderer,
      scene,
      camera,
      [
        water,
        weather.group,
        vents.group,
        fauna.group,
        bank.group,
        hero,
        game.group,
        air.points,
        depths.bed.weeds,
        depths.bed.stones,
        blades,
        ...species.map((s) => s.mesh),
        ...patchGroups.map((s) => s.mesh),
        ferns,
        scree,
        stones,
        distantRocks,
      ],
      compact,
      sky,
      [
        [trunks, farTrunks.geometry],
        [crowns, distantPines.geometry],
        [oak, farOak.geometry],
        [willow, farWillow.geometry],
      ],
    );
    measureCost("mirrorMs", mirrorStart);
  }
  renderer.shadowMap.needsUpdate =
    frameNo++ %
      (detailRange <= 24 && !game.focus && game.activity !== "Combat"
        ? 3
        : 2) ===
    0;
  const submit = performance.now();
  renderer.render(scene, camera);
  measureCost("renderMs", submit);
  measureCost("cpuMs", cpuStart);
  recordScene(renderer.info);
  if (probe)
    Object.assign(probe, {
      vault: null,
      local: null,
      room: null,
      district: district?.id ?? null,
      x: p.x,
      z: p.z,
      swimming,
      depth,
      submerged,
      cameraY: camera.position.y,
      pitch,
      bedAtEye: floorAt(camera.position.x, camera.position.z),
      bed: groundY,
      kelp: depths.bed.weeds.visible ? depths.bed.weeds.count : 0,
      seabedLoaded: depths.bed.loaded,
      seabedVisible: depths.bed.stones.visible
        ? depths.bed.stones.count + depths.bed.weeds.count
        : 0,
      rings: wake.rings.filter((r) => r.w > 0).length,
      packedRipples:
        ripples.image instanceof HTMLImageElement &&
        ripples.image.width === 128,
      terrestrial: terrestrial.visible,
      bones: skin.skeleton.bones.length,
      knee: limbs[0].shin.rotation.x,
      spineYaw: spine.rotation.y,
      neckYaw: neck.rotation.y,
      velocity,
      packedGround:
        groundMap.image instanceof HTMLImageElement &&
        groundMap.image.width === 256,
      reflection: mirror.stats(),
      reflectNow,
      notes: log.data.notes?.map((n) => n.id),
      remains: remnants.group.visible
        ? remnants.group.children
            .filter((m) => m.visible && m.userData.remain)
            .map((m) => m.name)
        : [],
      traces: remnants.group.visible
        ? remnants.group.children
            .filter((m) => m.visible && !m.userData.remain)
            .map((m) => m.name)
        : [],
      weather: front,
      drops,
      jet,
      animals,
      dayIndex,
      visibleWater,
      waterTriangles: visibleWater ? shore.geometry.drawRange.count / 3 : 0,
      wetTriangles: shore.total,
      oak: oak.count,
      willow: willow.count,
      conifers: crowns.count,
      surface,
      cave: cave?.kind ?? null,
      enclosed,
      formations: caves.count(),
      audio: sound.state(),
      fallsDistance,
      glade: sanctuary.group.visible,
      falls: bank.falls.size,
      logs: bank.logs.count,
      bankRocks: bank.rock.count,
      shadeVersion: terrain.canopy.map.version,
      outerLoaded: outer.total,
      outerSubmitted:
        enclosed || submerged ? 0 : farTrunks.count + distantRocks.count,
      grass: enclosed || submerged ? 0 : blades.count,
      loadedGrass: turf.total,
      coverRadius: reach.value,
      patches: Object.fromEntries(
        patchGroups.map((s) => [
          s.kind,
          submerged || enclosed ? 0 : s.mesh.count,
        ]),
      ),
      resources:
        !cave && !submerged
          ? resources?.nearby(p, 3, log.data.changes).map((s) => s.label)
          : [],
      flowers: species.reduce(
        (sum, s) => (s.region === "Marshlands" ? sum : sum + s.mesh.count),
        0,
      ),
      cattails: species.find((s) => s.region === "Marshlands")!.mesh.count,
      blooms: Object.fromEntries(
        species.map((s) => [s.region, submerged ? 0 : s.mesh.count]),
      ),
      ferns: ferns.count,
      gravel: scree.count,
      pixelRatio: drawScale,
      detailRange,
      region,
      chunks: terrain.tiles.size,
      changes: Object.keys(log.data.changes),
      ...game.inspect(),
      season: year.season,
      locality: here?.kind,
      sailing,
      noise: game.noise,
      seed: log.data.seed,
      seen: log.seen.size,
      jump,
      yaw,
      hour,
      day,
      costs: costs(),
      memory: { ...renderer.info.memory },
      triangles: renderer.info.render.triangles,
      draws: renderer.info.render.calls,
      frames: frameNo,
    });

  sampleFrame(region);
});
function sampleFrame(region: ReturnType<typeof world.zone>) {
  const sample = measure(
    clock.getDelta(),
    region,
    drawScale,
    detailRange,
    game.activity,
  );
  if (sample) {
    const limit = min(
      devicePixelRatio,
      Math.sqrt(1500000 / (innerWidth * innerHeight)),
    );
    const next = adapt(sample.fps, sample.p95ms, detailRange, ratio, limit);
    if (next.detail !== detailRange) {
      detailRange = next.detail;
      const span = detailRange <= 24 ? 28 : detailRange < 38 ? 31 : 34;
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
      });
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = true;
      cell = "";
    }
    if (Math.abs(next.ratio - ratio) > 0.0001) {
      ratio = next.ratio;
      pendingResize = true;
    }
  }
}
