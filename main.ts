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
import { generate, biomes, recover, disturb, type NodeData } from "./world.ts";
import { journal, atlas } from "./journal.ts";
import { stream } from "./stream.ts";
import * as T from "three";
import {
  paint,
  tuft,
  breeze,
  deposit,
  bracken,
  wildflower,
  flowerMaterial,
  wind,
} from "./art.ts";
const { sin, cos, hypot, max, min, PI } = Math,
  clamp = T.MathUtils.clamp;
let seed = 732;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
const sky = new T.Mesh(
  new T.SphereGeometry(460, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      h: { value: fog.color },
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
const params = new URLSearchParams(location.search),
  log = journal(params),
  world = generate(log.data.seed);
recover(log.data.changes);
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
const depths = lagoon(scene, world, ripples, sky.material.uniforms.dir);
const wake = wakeTrail();
groundMap.wrapS = groundMap.wrapT = T.RepeatWrapping;
groundMap.repeat.setScalar(8);
groundMap.anisotropy = 2;
const { noise, floorAt } = world,
  terrain = stream(scene, world, groundMap, ripples, depths.bed);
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
      h: { value: fog.color },
      sunDir: sky.material.uniforms.dir,
      moonDir: sky.material.uniforms.moon,
      ripples: { value: ripples },
      rings: { value: wake.rings },
      swimmer: { value: new T.Vector3() },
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

const grass: number[][] = [],
  flowers: number[][] = [];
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
function canopy(o: NodeData, near: boolean, middle = false) {
  if (o.region === "Marshlands")
    return near ? willow : middle ? middleWillow : farWillow;
  if (
    o.region === "Meadows" ||
    (o.region === "Woodland" &&
      world.hash(Math.floor(o.x), Math.floor(o.z)) > 0.68)
  )
    return near ? oak : middle ? middleOak : farOak;
  return near ? crowns : middle ? middleFir : distantPines;
}
const trunkIndex = new Map<NodeData, number>();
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
const reflectedView = mirroredView();
function canopyScale(o: NodeData) {
  if (!o.tree) return 0.8;
  return {
    Woodland: 1.04,
    Marshlands: 1.16,
    Coastlands: 0.71,
    Mountains: 0.83,
    Meadows: 0.89,
  }[o.region];
}
let obstacles: NodeData[] = [],
  nearby: NodeData[] = [],
  cell = "";
const matrix = new T.Matrix4();
// Match both LODs and restore the same proportions after camera occlusion.
function place(o: NodeData, hide = false) {
  const size = hide ? 0 : o.s;
  const x = Math.floor(o.x),
    z = Math.floor(o.z);
  const width = o.tree ? 0.81 + 0.46 * world.hash(x + 27, z) : 1;
  const depth = o.tree ? 0.84 + 0.36 * world.hash(x, z + 92) : 0.8;
  const height = o.tree ? 0.83 + 0.35 * world.hash(x - 134, z) : 1;
  matrix
    .makeRotationY(o.x)
    .scale(
      scale.set(size * width, size * height * canopyScale(o), size * depth),
    )
    .setPosition(o.x, o.y, o.z);
}
// Keep compact near/far instance lists. Near and middle trees cast shadows.
function regroup() {
  const groups = [
    oak,
    willow,
    middleWillow,
    middleOak,
    middleFir,
    middleTrunk,
    trunks,
    crowns,
    stones,
  ];
  outer.reset();
  trunkIndex.clear();
  for (const g of groups) g.count = 0;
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
    o.hidden = false;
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
    if (!mesh.castShadow) {
      outer.add(mesh, matrix, color);
      continue;
    }
    o.slot = mesh.count++;
    mesh.setMatrixAt(o.slot, matrix);
    mesh.setColorAt(o.slot, color);
    if (o.tree) {
      const wood = near ? trunks : middleTrunk;
      if (near) trunkIndex.set(o, wood.count);
      wood.setMatrixAt(wood.count++, matrix);
    }
  }
  for (const g of groups) {
    g.instanceMatrix.clearUpdateRanges();
    g.instanceMatrix.addUpdateRange(0, g.count * 16);
    g.instanceMatrix.needsUpdate = true;
    if (g.instanceColor && g.count) {
      g.instanceColor.clearUpdateRanges();
      g.instanceColor.addUpdateRange(0, g.count * 3);
      g.instanceColor.needsUpdate = true;
    }
    g.computeBoundingSphere();
  }
}
function occlusion() {
  const dx = camera.position.x - p.x,
    dz = camera.position.z - p.z;
  for (const o of nearby) {
    const k = ((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz);
    const hide =
      k > 0 &&
      k < 1.6 &&
      hypot(o.x - p.x - dx * min(1, k), o.z - p.z - dz * min(1, k)) <
        o.s * (o.tree ? 1.65 : 1) + 0.22 &&
      o.y + o.s * (o.tree ? 7 : 0.8) > p.y + 0.6;
    if (o.hidden === hide) continue;
    o.hidden = hide;
    place(o, hide);
    for (const mesh of o.tree ? [trunks, canopy(o, true)] : [stones]) {
      const slot = mesh === trunks ? trunkIndex.get(o)! : o.slot;
      mesh.setMatrixAt(slot, matrix);
      mesh.instanceMatrix.addUpdateRange(slot * 16, 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

// Reuse fixed GPU buffers as meadow tiles move in and out of range.
const blades = batch(
  tuft(),
  breeze(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })),
  grass,
  false,
  8000,
);
const blossom = flowerMaterial();
const reeds = batch(wildflower(true), blossom, [], false, 600);
const blooms = batch(wildflower(), blossom, flowers, false, 600);
// Cache ground samples across overlapping tile windows and trampling updates.
const ferns = batch(
  bracken(),
  new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    emissive: 0x101805,
  }),
  [],
  false,
  280,
);
const scree = batch(
  new T.IcosahedronGeometry(),
  new T.MeshLambertMaterial({ flatShading: true, map: grain }),
  [],
  false,
  625,
);
// Wind shifts the blade tips by up to 1.4 * 0.91 * 1.2² in mesh space.
const turf = coverBatch(blades, 1.9),
  undergrowth = coverBatch(ferns),
  stonesOnGround = coverBatch(scree),
  petals = coverBatch(blooms),
  rushes = coverBatch(reeds);
const groundBatches = [turf, undergrowth, stonesOnGround, petals, rushes];
const groundView = new T.Frustum(),
  groundVP = new T.Matrix4();
const plantCache = new Map<string, Float64Array>();
let meadowX = Infinity,
  meadowZ = Infinity;
const plantIds: string[] = [];
function refreshMeadow() {
  const mx = Math.round(p.x / 8),
    mz = Math.round(p.z / 8);
  if (mx === meadowX && mz === meadowZ) return;
  meadowX = mx;
  meadowZ = mz;
  grass.length = flowers.length = plantIds.length = 0;
  const radius = detailRange < 32 ? 1 : 2;
  const retained = new Set<string>();
  const fronds: number[][] = [],
    gravel: number[][] = [];
  for (let a = mx - radius; a <= mx + radius; a++)
    for (let b = mz - radius; b <= mz + radius; b++) {
      const key = a + "," + b;
      retained.add(key);
      const cached = plantCache.has(key);
      if (!cached) plantCache.set(key, new Float64Array(320));
      const heights = plantCache.get(key)!;
      seed = 1 + Math.floor(world.hash(a + 39, b + 7) * 2147483645);
      for (let i = 0; i < 320; i++) {
        const x = (a + rand() - 0.5) * 8,
          z = (b + rand() - 0.5) * 8,
          y = cached ? heights[i] : (heights[i] = floorAt(x, z)),
          s = 0.13 + rand() * 0.28;
        if (i % 13 === 0 && y > -0.11) {
          const k = world.hash(a * 320 + i, b);
          const zone = world.zone(x, z, y);
          if (zone === "Coastlands" || zone === "Mountains" || k < 0.095) {
            const r = (0.035 + 0.23 * k * k) * (zone === "Mountains" ? 2 : 1);
            gravel.push([
              x,
              y - 0.024,
              z,
              r,
              r * (0.39 + k * 0.41),
              r * 0.68,
              i,
              zone === "Mountains" ? 0x777e89 : 0x907c63,
            ]);
          } else if (
            y > 0 &&
            fronds.length < 280 &&
            k <
              (zone === "Woodland" ? 0.71 : zone === "Marshlands" ? 0.31 : 0.21)
          ) {
            const r = 0.48 + s * 1.62;
            fronds.push([
              x,
              y - 0.039,
              z,
              r,
              r,
              r,
              i,
              zone === "Marshlands"
                ? 0x809637
                : zone === "Woodland"
                  ? 0x669442
                  : 0x93aa38,
            ]);
          }
        }
        if (y < 0 || y > 29 || noise(x * 0.45, z * 0.45) < 0.27) continue;
        const region = world.zone(x, z, y),
          profile = biomes[region],
          id = a + "," + b + "/" + i,
          depressed = !!log.data.changes[id],
          h = depressed
            ? 0.065
            : s *
              (region === "Marshlands"
                ? 2.4
                : region === "Mountains"
                  ? 0.56
                  : 1);
        grass.push([
          x,
          y - 0.048,
          z,
          s * (region === "Marshlands" ? 0.27 : 0.373),
          h,
          s * (region === "Marshlands" ? 0.235 : 0.321),
          i,
          profile.grass[rand() < 0.5 ? 0 : 1],
        ]);
        if (rand() < 0.045 && flowers.length < 600 && !depressed) {
          plantIds.push(id);
          const width =
            region === "Marshlands"
              ? 0.085
              : region === "Woodland"
                ? 0.069
                : 0.082;
          flowers.push([
            x,
            y,
            z,
            width,
            (h * 0.88 + (region === "Marshlands" ? 0.14 : 0.093)) / 3,
            width,
            i,
            profile.flower,
          ]);
        }
      }
    }
  for (const key of plantCache.keys())
    if (!retained.has(key)) plantCache.delete(key);
  turf.rebuild(grass);
  undergrowth.rebuild(fronds);
  stonesOnGround.rebuild(gravel);
  petals.rebuild(flowers.filter((f) => f[7] !== biomes.Marshlands.flower));
  rushes.rebuild(flowers.filter((f) => f[7] === biomes.Marshlands.flower));
}
const scale = new T.Vector3();
const hero = new T.Group(),
  body = new T.Group();
scene.add(hero);
hero.add(body);
const { drape, limbs, skin, spine, neck } = traveller(body);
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
  hour = log.data.hour,
  frames = 0,
  total = 0;
function leap() {
  if (!jump && !swimming) vy = 5;
}
el("#jump").onpointerdown = leap;
el("#pause").onclick = () => menu.showModal();
el("#resume").onclick = () => menu.close();
onkeydown = (e) => {
  if (menu.open || book.open) return;
  if (e.code === "KeyM") {
    el("#atlas").click();
    return;
  }
  keys.add(e.code);
  if (e.code === "Space") leap();
};
onkeyup = (e) => keys.delete(e.code);
const stick = el("#stick");
function move(e: PointerEvent) {
  if (e.pointerId === walk) {
    const b = stick.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      k = max(32, hypot(x, y));
    u = x / k;
    v = y / k;
    el("i").style.transform = "translate(" + u * 27 + "px," + v * 27 + "px)";
  } else if (e.pointerId === look) {
    yaw += (e.clientX - lx) * 0.006;
    pitch = clamp(
      pitch + (e.clientY - ly) * 0.005,
      depth >= 0.56 ? -1.05 : -0.1,
      1,
    );
    lx = e.clientX;
    ly = e.clientY;
  }
}
stick.onpointerdown = (e) => {
  walk = e.pointerId;
  stick.setPointerCapture(walk);
  move(e);
};
renderer.domElement.onpointerdown = (e) => {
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
    el("i").style.transform = "";
  }
  if (e.pointerId === look) look = -1;
  if (e.pointerId === divePointer) {
    divePointer = -1;
    vertical = 0;
  }
}
onpointerup = onpointercancel = release;
function clearInput() {
  keys.clear();
  walk = look = divePointer = -1;
  vertical = nudge = 0;
  u = v = 0;
  el("i").style.transform = "";
}
onblur = clearInput;
menu.addEventListener("close", clearInput);
document.addEventListener("visibilitychange", clearInput);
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

const diagnostics = params.has("benchmark");
const windows: {
  seconds: number;
  frames: number;
  fps: number;
  p95ms: number;
  biome: string;
  ratio: number;
  detailRange: number;
}[] = [];
const timings: number[] = [];
if (diagnostics) {
  const download = document.createElement("button");
  download.textContent = "Save performance report";
  download.onclick = () => {
    const link = document.createElement("a");
    link.download = "wilderland-performance.json";
    link.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              browser: navigator.userAgent,
              screen: [screen.width, screen.height],
              devicePixelRatio,
              windows,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  menu.append(download);
}
const probe = params.has("inspect") ? {} : null;
if (probe) {
  Object.assign(window, { wilderland: probe });
  hour = clamp(Number(params.get("hour") ?? 7.05) || 0, 0, 23.99);
}
let frameNo = 0,
  measured = 0,
  samples = 0;
const clock = new T.Timer(),
  p = hero.position;
const book = atlas(log, world, clearInput);
p.x = log.data.x;
p.z = log.data.z;
let saved = 0,
  zoneName = "";
addEventListener("pagehide", log.save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) log.save();
});
clock.connect(document);
const twilight = new T.Color(0xffd5a5),
  clearAir = new T.Color(0xbed9f3),
  nightHaze = new T.Color(0x20385c),
  daySky = new T.Color(0xd0e6ff),
  bounce = new T.Color(0xb6947b),
  noon = new T.Color(0xfff6df),
  blue = new T.Color(0x357eb1);
renderer.setAnimationLoop((t) => {
  clock.update();
  if (menu.open || book.open || document.hidden) return;
  if (pendingResize) {
    resize();
    pendingResize = false;
  }
  const dt = min(0.065, clock.getDelta()),
    key = (k: string) => Number(keys.has("Key" + k)),
    x = u + key("D") - key("A"),
    z = v + key("S") - key("W"),
    speed = min(1, hypot(x, z)),
    step = (dt * 5) / max(1, hypot(x, z));
  const dx = x * cos(yaw) + z * sin(yaw),
    dz = z * cos(yaw) - x * sin(yaw);
  const slope = floorAt(p.x + dx * step, p.z + dz * step) - floorAt(p.x, p.z);
  const pace = swimming
    ? 0.52
    : 1 / (1 + (Math.max(0, slope) / Math.max(0.001, step)) * 0.45);
  const priorX = p.x,
    priorZ = p.z;
  p.x += dx * step * pace;
  p.z += dz * step * pace;
  const loaded = terrain.load(p.x, p.z);
  if (loaded) {
    obstacles = loaded;
    shore.rebuild(terrain.tiles.values());
    cell = "";
  }
  const id = Math.floor(p.x / 4) + "," + Math.floor(p.z / 4);
  if (id !== cell) {
    cell = id;
    regroup();
    nearby = obstacles.filter(
      (o) =>
        !log.data.changes[o.id] &&
        Math.abs(o.x - p.x) < 15 &&
        Math.abs(o.z - p.z) < 15,
    );
  }
  for (const { x: a, z: b, s, tree } of nearby) {
    const d = hypot(a - p.x, b - p.z),
      r = 0.22 + s * (tree ? 0.18 : 0.79);
    if (d < r && d) {
      p.x += ((p.x - a) * (r - d)) / d;
      p.z += ((p.z - b) * (r - d)) / d;
    }
  }
  if (speed) {
    const turn = Math.atan2(-dx, -dz) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(sin(turn), cos(turn)) * (1 - Math.exp(-19 * dt));
  }
  vy -= 14 * dt;
  jump = max(0, jump + vy * dt);
  if (!jump) vy = 0;
  const groundY = floorAt(p.x, p.z);
  swimming = groundY < -0.92 && !jump;
  p.y = max(-0.92, groundY) + jump;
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
    ? submersion(depth, diveInput, dt, p.x, p.z, hero.rotation.y, world)
    : 0;
  const submerged = depth >= 0.56;
  const far = submerged ? 39 : 550;
  if (camera.far !== far) {
    camera.far = far;
    project(camera);
  }
  const prone = T.MathUtils.smoothstep(depth, 0, 0.96);
  const verticalSpeed = dt ? clamp((depth - previousDepth) / dt, -1, 1) : 0;
  body.rotation.x = swimming
    ? -0.72 - prone * (0.72 + 0.24 * verticalSpeed)
    : 0;
  p.y -= depth;
  body.position.z = -sin(body.rotation.x) * prone;
  dive.hidden = !swimming;
  rise.hidden = !swimming;
  const region = world.zone(p.x, p.z, groundY);
  const name =
    region +
    (swimming
      ? depth > 0.05
        ? " · " + depth.toFixed(1) + " m"
        : diveInput > 0 && !depth
          ? " · Too shallow"
          : " · Swimming"
      : "");
  if (name !== zoneName) {
    zoneName = name;
    el("#atlas span").textContent = name;
    el("#jump").style.visibility = swimming ? "hidden" : "";
  }
  terrain.contact.value.copy(p);
  horizon.follow(p.x, p.z);
  const atSurface = !submerged && groundY < -0.07 && !jump;
  wake.update(p.x, p.z, atSurface, speed, dt);
  water.material.uniforms.swimmer.value.set(p.x, atSurface ? 1 : 0, p.z);
  const velocity =
    dt && speed ? min(5, hypot(p.x - priorX, p.z - priorZ) / dt) : 0;
  const motion = swimming ? speed : velocity / 5;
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
  drape(seconds, stride, motion, jump, swimming);
  const grounded = !swimming && !jump;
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
    elbow.rotation.x =
      0.36 + speed * (0.19 + 0.18 * cos(stride) * s) + (swimming ? 0.52 : 0);
    shin.rotation.x = -Math.max(0, s * cos(stride)) * 0.8 * speed - jump * 0.5;
    arm.rotation.z = swimming
      ? s * (0.98 + 0.52 * cos(stride))
      : s * (0.138 + 0.02 * sin(seconds * 2.7));
    elbow.rotation.z = swimming ? 0 : -s * 0.194;
    arm.rotation.x = swimming ? sin(stride) * 0.86 : s * twist * 0.77 - 0.16;
    leg.rotation.x = -arm.rotation.x + (jump ? s * 0.42 : 0);
    ankle.rotation.x = 0;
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
  if (submerged) {
    followDiver(camera, p, depth, yaw, pitch, world);
  } else {
    pitch = max(-0.1, pitch);
    const dist = camera.aspect < 1 ? 5.3 : 4.65;
    camera.position
      .set(
        sin(yaw) * dist * cos(pitch),
        dist * sin(pitch) + 1.45,
        cos(yaw) * dist * cos(pitch),
      )
      .add(p);
    camera.position.y = max(
      0.18,
      camera.position.y,
      floorAt(camera.position.x, camera.position.z) + 0.55,
    );
    for (let i = 1; i < 8; i++) {
      const k = i / 8;
      const h = floorAt(
        p.x + (camera.position.x - p.x) * k,
        p.z + (camera.position.z - p.z) * k,
      );
      camera.position.y = max(
        camera.position.y,
        p.y + 1.6 + (h + 0.23 - p.y - 1.6) / k,
      );
    }
    camera.lookAt(p.x, p.y + 1.6, p.z);
  }
  occlusion();
  refreshMeadow();
  if (speed && !jump && !swimming)
    flowers.forEach(([x, , z], i) => {
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < 0.16) {
        disturb(log.data.changes, plantIds[i], "plant");
        meadowX = Infinity;
      }
    });
  log.discover(p.x, p.z);
  Object.assign(log.data, { x: p.x, z: p.z, hour, yaw, depth });
  let restored = false;
  if (t - saved > 3000) {
    saved = t;
    if (recover(log.data.changes)) {
      restored = true;
      meadowX = Infinity;
      cell = "";
    }
    log.save();
  }
  sky.position.copy(camera.position);
  hour = (hour + dt / 15) % 24;
  const a = ((hour - 6) * PI) / 12,
    day = clamp(0.38 + sin(a) * 2.4, 0, 1);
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
  terrain.canopy.update(obstacles, log.data.changes, p, sun.position, restored);
  sky.material.uniforms.dir.value.copy(sun.position).multiplyScalar(day);
  sun.position.multiplyScalar(50).add(p);
  sun.intensity = day * 2.7;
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
  depths.update(p, submerged, seconds, day);
  terrain.submerged.value = submerged ? 1 : 0;
  terrain.seconds.value = seconds;
  sky.visible =
    air.points.visible =
    horizon.mesh.visible =
    terrestrial.visible =
      !submerged;
  scene.background = submerged ? fog.color : null;
  if (submerged) {
    const absorption = Math.exp(-0.072 * depth);
    fog.color.set(0x196779).multiplyScalar((0.19 + 0.81 * day) * absorption);
    fog.density = 0.076 + 0.002 * depth;
    ambient.color.set(0x8fe6eb);
    ambient.groundColor.set(0x629998);
    ambient.intensity = 1.25 + day * 0.9;
    sun.color.set(0xaffff1);
    sun.intensity = 2.2 * day * absorption;
  }
  water.material.uniforms.time.value = t * 0.001;
  water.material.uniforms.light.value = day;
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
  renderer.shadowMap.autoUpdate = false;
  const compact = detailRange < 32;
  // Stagger the offscreen pass with shadow updates.
  if (submerged) camera.updateMatrixWorld();
  const visibleWater = !submerged && shore.select(camera);
  groundView.setFromProjectionMatrix(
    groundVP.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  if (!submerged) {
    outer.select(groundView, visibleWater ? reflectedView(camera) : undefined);
    for (const group of groundBatches) group.select(groundView);
  }
  depths.bed.update(p, submerged || visibleWater, submerged, groundView);

  const reflectNow = mirror.due(camera, frameNo, compact, visibleWater);
  water.visible = visibleWater;
  if (reflectNow)
    mirror.render(
      renderer,
      scene,
      camera,
      [
        water,
        hero,
        air.points,
        depths.bed.weeds,
        depths.bed.stones,
        blades,
        blooms,
        reeds,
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
  renderer.shadowMap.needsUpdate = frameNo++ % 2 === 0;
  renderer.render(scene, camera);
  if (probe)
    Object.assign(probe, {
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
      visibleWater,
      waterTriangles: visibleWater ? shore.geometry.drawRange.count / 3 : 0,
      wetTriangles: shore.total,
      oak: oak.count,
      willow: willow.count,
      conifers: crowns.count,
      shadeVersion: terrain.canopy.map.version,
      outerLoaded: outer.total,
      outerSubmitted: submerged ? 0 : farTrunks.count + distantRocks.count,
      grass: submerged ? 0 : blades.count,
      loadedGrass: turf.total,
      flowers: blooms.count,
      cattails: reeds.count,
      ferns: ferns.count,
      gravel: scree.count,
      pixelRatio: drawScale,
      detailRange,
      region,
      chunks: terrain.tiles.size,
      changes: Object.keys(log.data.changes),
      seed: log.data.seed,
      seen: log.seen.size,
      jump,
      yaw,
      hour,
      day,
      triangles: renderer.info.render.triangles,
      draws: renderer.info.render.calls,
      frames: frameNo,
    });

  if (diagnostics) timings.push(clock.getDelta() * 1000);
  total += clock.getDelta();
  frames++;
  if (total >= 2) {
    const fps = frames / total;
    if (diagnostics) {
      timings.sort((a, b) => a - b);
      windows.push({
        seconds: total,
        frames,
        fps,
        p95ms: timings[Math.ceil(frames * 0.95) - 1],
        biome: region,
        ratio: drawScale,
        detailRange,
      });
      timings.length = 0;
    }
    measured += total;
    samples += frames;
    el("#stats").textContent =
      Math.round(fps) +
      " FPS · " +
      renderer.info.render.calls +
      " draws · " +
      Math.round(samples / measured) +
      " avg over " +
      Math.floor(measured) +
      " s";
    if (fps < 29 && detailRange > 24) {
      detailRange -= 7;
      meadowX = Infinity;
      cell = "";
    }
    if (fps > 48 && detailRange < 38) {
      detailRange += 7;
      meadowX = Infinity;
      cell = "";
    }
    if (fps < 29 && ratio > 0.7) {
      ratio = max(0.7, ratio - 0.2);
      pendingResize = true;
    }
    total = frames = 0;
  }
});
