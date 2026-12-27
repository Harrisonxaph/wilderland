import * as T from "three";
import { settlementView } from "./buildingArt.ts";
import {
  items,
  type Survival,
  type Item,
  type Position,
} from "./provisions.ts";
import {
  anchor,
  build,
  canReach,
  crops,
  habitat,
  cropYield,
  demolish,
  grow,
  local,
  parts,
  plan,
  removal,
  sheltered,
  station,
  structural,
  tend,
  toggleDoor,
  transfer,
  transferable,
  type Crop,
  type Part,
  type Piece,
  type Point,
} from "./settlement.ts";
import type { World, Changes, NodeData } from "./world.ts";

type Context = { land: boolean; nodes: NodeData[]; yaw: number };
const get = <E extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as E;
const options = (names: Part[]) =>
  names.map((k) => `<option value="${k}">${parts[k]}</option>`).join("");
const heading = ["South", "East", "North", "West"];
export function builder(
  world: World,
  l: Survival,
  p: Position,
  changes: Changes,
  scene: T.Scene,
  ground: T.Texture,
  env: () => Context | undefined,
  pause: () => void,
  persist: () => void,
  notice: (msg: string) => void,
  craft: (id: Part) => void,
) {
  const view = settlementView(scene, ground, l);
  document.body.insertAdjacentHTML(
    "beforeend",
    `
 <dialog id="builder" aria-label="Settlement construction">
 <div class="buildTop">
 <select id="piece" aria-label="Building piece">
 <optgroup label="Structure">${options(["foundation", "floor", "wall", "window", "door", "roof", "stairs", "fence"])}</optgroup>
 <optgroup label="Homestead">${options(["bed", "chest", "plot"])}</optgroup>
 <optgroup label="Permanent stations">${options(["fire", "bench", "forge", "still"])}</optgroup>
 </select>
 <button id="material">Timber</button><button id="buildExit">Done</button>
 </div>
 <div id="buildBottom"><div id="quote"><b id="bill"></b><span id="advice" role="status"></span></div>
 <div class="buildTools"><button id="removeMode">Salvage</button><button id="rotatePiece">↻ Turn</button><button id="buildNow">Place</button></div></div>
 </dialog>
 <dialog id="house" aria-labelledby="houseTitle"><div class="houseBar"><h2 id="houseTitle"></h2><button id="houseExit" aria-label="Close">×</button></div>
 <div id="houseList"></div><p id="houseNote" role="status"></p></dialog>`,
  );
  const panel = get<HTMLDialogElement>("builder"),
    house = get<HTMLDialogElement>("house"),
    selector = get<HTMLSelectElement>("piece"),
    go = get<HTMLButtonElement>("buildNow"),
    turn = get<HTMLButtonElement>("rotatePiece"),
    material = get<HTMLButtonElement>("material"),
    salvage = get<HTMLButtonElement>("removeMode");
  const camera = new T.PerspectiveCamera(),
    ray = new T.Raycaster();
  const grid = new T.GridHelper(20, 20, 0xffd891, 0xfbe9ad);
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  grid.material.depthWrite = false;
  grid.material.depthTest = false;
  grid.renderOrder = 79;
  grid.visible = false;
  scene.add(grid);
  let aim: Point = { x: 0, z: 0 },
    dir = 0,
    stone = false,
    remove = false,
    selected: Piece | undefined,
    dirty = 3,
    pick = 0,
    message = "";
  const kind = () => selector.value as Part;
  function args(): Parameters<typeof plan> {
    return [
      l,
      world,
      changes,
      env()?.nodes ?? [],
      p,
      aim,
      kind(),
      stone ? "stone" : "timber",
      dir,
    ];
  }
  function draw() {
    dirty = 3;
    const proposal = plan(...args()),
      q = proposal.piece;
    const list = local(l.home, aim.x, aim.z).filter(
      (r) => Math.hypot(p.x - r.x, p.z - r.z) <= 9,
    );
    const distance = (r: Piece) => {
      const a = anchor(r);
      return Math.hypot(aim.x - a.x, aim.z - a.z);
    };
    const candidates = list
      .filter((r) => distance(r) <= 3)
      .sort((a, b) => distance(a) - distance(b) || b.id - a.id);
    selected = remove ? candidates[pick % candidates.length] : q;
    const warning = remove
      ? selected
        ? removal(l, selected)
        : "Tap a piece to reclaim it"
      : proposal.reason;
    view.preview(
      message.startsWith("Placed") ? undefined : selected,
      remove || !!warning,
    );
    view.update(p, false, true);
    const amount = Object.entries(proposal.price)
      .map(
        ([k, n]) =>
          items[k as Item].name + " " + (l.bag[k as Item] ?? 0) + "/" + n,
      )
      .join(" · ");
    material.disabled = remove || !structural(kind());
    material.textContent = material.disabled
      ? "Fixed"
      : stone
        ? "Stone"
        : "Timber";
    get("bill").textContent = remove
      ? selected
        ? parts[selected.kind] +
          " · " +
          ((pick % candidates.length) + 1) +
          " of " +
          candidates.length
        : "Salvage"
      : heading[dir] + " · " + amount;
    get("advice").textContent =
      message ||
      warning ||
      (remove
        ? "Returns all materials"
        : "Tap ground to snap · Turn to rotate");
    get("advice").classList.toggle("bad", !message && !!warning);
    turn.textContent = remove ? "Next" : "↻ Turn";
    turn.disabled = remove && candidates.length < 2;
    go.disabled = !!warning;
    go.textContent = remove ? "Remove" : "Place";
    salvage.textContent = remove ? "Build" : "Salvage";
    selector.disabled = remove;
    panel.dataset.x = String(q.x);
    panel.dataset.z = String(q.z);
    grid.position.set(Math.round(p.x), p.y + 0.06, Math.round(p.z));
  }
  function open() {
    const e = env();
    if (!e?.land || !l.hp) {
      notice("Build on dry land outside");
      return;
    }
    pause();
    remove = false;
    pick = 0;
    message = "";
    aim = {
      x: Math.round(p.x - Math.sin(e.yaw) * 4),
      z: Math.round(p.z - Math.cos(e.yaw) * 4),
    };
    dir = 0;
    grid.visible = true;
    document.body.classList.add("planning");
    panel.showModal();
    draw();
  }
  panel.onclose = () => {
    document.body.classList.remove("planning");
    grid.visible = false;
    view.preview();
    view.update(p, false);
  };
  get("buildExit").onclick = () => panel.close();
  selector.onchange = () => {
    message = "";
    draw();
  };
  material.onclick = () => {
    stone = !stone;
    message = "";
    draw();
  };
  turn.onclick = () => {
    if (remove) pick++;
    else dir = (dir + 1) % 4;
    message = "";
    draw();
  };
  salvage.onclick = () => {
    remove = !remove;
    pick = 0;
    message = "";
    draw();
  };
  function commit() {
    if (go.disabled || !selected) return;
    const result = remove ? demolish(l, selected) : build(...args()).reason;
    if (!result) {
      message = (remove ? "Reclaimed " : "Placed ") + parts[selected.kind];
      persist();
      view.refresh();
      pick = 0;
      if (!remove && structural(kind())) aim = { x: selected.x, z: selected.z };
    } else message = result;
    draw();
  }
  go.onclick = commit;
  function aimAt(e: PointerEvent) {
    const b = panel.getBoundingClientRect();
    // The portrait viewport rotates projection and canvas in opposite directions.
    const sx = ((e.clientX - b.left) / b.width) * 2 - 1,
      sy = 1 - ((e.clientY - b.top) / b.height) * 2;
    ray.setFromCamera(
      camera.aspect < 1 ? new T.Vector2(-sy, sx) : new T.Vector2(sx, sy),
      camera,
    );
    const hit = new T.Vector3();
    let y = p.y;
    for (let i = 0; i < 4; i++) {
      if (!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), hit))
        return;
      y = world.floorAt(hit.x, hit.z);
    }
    const x = Math.round(hit.x),
      z = Math.round(hit.z);
    if (x === aim.x && z === aim.z) return;
    aim = { x, z };
    pick = 0;
    message = "";
    draw();
  }
  panel.onpointerdown = (e) => {
    if (e.target === panel) {
      panel.setPointerCapture(e.pointerId);
      aimAt(e);
    }
  };
  panel.onpointermove = (e) => {
    if (panel.hasPointerCapture(e.pointerId)) aimAt(e);
  };
  panel.onkeydown = (e) => {
    if (e.target === selector && !["KeyG", "KeyR"].includes(e.code)) return;
    if (e.code === "KeyG") panel.close();
    else if (e.code === "KeyR") turn.click();
    else if (e.code.startsWith("Arrow")) {
      const x =
          Number(e.code === "ArrowRight") - Number(e.code === "ArrowLeft"),
        z = Number(e.code === "ArrowDown") - Number(e.code === "ArrowUp");
      aim = { x: aim.x + x, z: aim.z + z };
      message = "";
      pick = 0;
      draw();
    } else return;
    e.stopPropagation();
    e.preventDefault();
  };
  function drawPlan(
    renderer: T.WebGLRenderer,
    live: T.PerspectiveCamera,
    select: (cam: T.PerspectiveCamera) => void,
  ) {
    if (!dirty) return;
    dirty--;
    camera.copy(live);
    const d = Math.max(16, 12.5 / camera.aspect);
    camera.position.set(p.x, p.y + d, p.z + d * 0.48);
    camera.lookAt(p.x, p.y, p.z);
    camera.updateMatrixWorld();
    select(camera);
    renderer.render(scene, camera);
    panel.dataset.frame = String(Number(panel.dataset.frame ?? 0) + 1);
  }
  const houseList = get("houseList"),
    note = get("houseNote");
  let item: Piece | undefined,
    deposit = true;
  get("houseExit").onclick = () => house.close();
  function describe(q: Piece) {
    if (q.kind === "door") return q.open ? "Close door" : "Open door";
    if (q.kind === "chest") return "Open chest";
    if (q.kind === "plot")
      return !q.crop
        ? "Plant crop"
        : grow(q) >= 1
          ? "Harvest " + crops[q.crop].name.toLowerCase()
          : "Check crop";
    if (q.kind === "bed")
      return l.home?.spawn === q.id ? "My bed" : "Choose bed";
    return parts[q.kind];
  }
  function paint() {
    const q = item!;
    get("houseTitle").textContent = parts[q.kind];
    let html = "";
    if (q.store) {
      const from = deposit ? l.bag : q.store;
      html = `<div class="transferBar"><button data-mode="in" aria-pressed="${deposit}">Store</button><button data-mode="out" aria-pressed="${!deposit}">Take</button></div>`;
      const ids = (Object.keys(from) as Item[]).filter(transferable);
      if (!ids.length)
        html += `<p>${deposit ? "No supplies to store. Gear and portable stations stay in your pack." : "This chest is empty."}</p>`;
      for (const id of ids) {
        html += `<div class="stock"><span>${items[id].name} × ${from[id]}<small>Chest · ${q.store[id] ?? 0}</small></span><button data-item="${id}">One</button><button data-item="${id}" data-all="1">All</button></div>`;
      }
    } else if (q.kind === "bed") {
      const active = l.home?.spawn === q.id;
      html = `<p>${active ? "If you fall, you will wake here." : "Choose this bed to wake here after falling. Your previous return point will be replaced."}</p><button id="sleepHere">${active ? "Return to trailhead instead" : "Set respawn here"}</button>`;
    } else if (q.kind === "plot") {
      if (q.crop) {
        const left = Math.ceil((1 - grow(q)) * crops[q.crop].minutes * 60);
        html = `<p>${crops[q.crop].name} · ${left ? Math.floor(left / 60) + "m " + (left % 60) + "s to harvest" : "Ready to harvest"}</p><button data-crop="${q.crop}" ${left ? "disabled" : ""}>Harvest × ${cropYield(q)}</button>`;
      } else {
        html =
          "<p>Plant one from your pack. Crops grow while away. Native plants yield one extra.</p>";
        for (const id of Object.keys(crops) as Crop[])
          html += `<div class="stock"><span>${crops[id].name} × ${l.bag[id] ?? 0}<small>${crops[id].minutes} min · yields ${crops[id].yield}${habitat[id] ? " · +1 in " + habitat[id] : ""}</small></span><button data-crop="${id}" ${l.bag[id] ? "" : "disabled"}>Plant</button></div>`;
      }
    }
    houseList.innerHTML = html;
  }
  houseList.onclick = (e) => {
    const q = item,
      b = (e.target as HTMLElement).closest("button");
    if (!q || !b || !l.home) return;
    const id = b.dataset.item as Item,
      crop = b.dataset.crop as Crop;
    if (b.dataset.mode) {
      deposit = b.dataset.mode === "in";
      note.textContent = "";
      paint();
      return;
    }
    if (b.id === "sleepHere") {
      if (l.home.spawn === q.id) delete l.home.spawn;
      else l.home.spawn = q.id;
      note.textContent = l.home.spawn
        ? "Respawn set · marked on map"
        : "Respawn at the trailhead";
    } else if (id && q.store) {
      const n = b.dataset.all ? (deposit ? l.bag : q.store)[id]! : 1;
      if (!transfer(l, q, id, deposit ? n : -n)) return;
      note.textContent =
        (deposit ? "Stored " : "Took ") + items[id].name + " × " + n;
    } else if (crop) {
      const harvest = !!q.crop;
      if (!tend(l, q, crop, Date.now(), world.zone(q.x, q.z, q.y))) return;
      note.textContent =
        (harvest ? "Harvested " : "Planted ") +
        crops[crop].name.toLowerCase() +
        (harvest ? " × " + crops[crop].yield : "");
    } else return;
    persist();
    view.refresh();
    paint();
  };
  let timer = 0;
  house.onclose = () => {
    clearInterval(timer);
    item = undefined;
  };
  function use(q: Piece) {
    if (!l.home || !canReach(l.home, p, q)) return;
    if (q.kind === "door") {
      if (toggleDoor(l.home, q, p)) {
        view.refresh();
        persist();
      } else notice("Step out of the doorway");
    } else if (station(q.kind)) craft(q.kind);
    else {
      pause();
      item = q;
      deposit = true;
      note.textContent = "";
      paint();
      house.showModal();
      if (q.kind === "plot")
        timer = window.setInterval(() => {
          if (item && house.open && item.crop) paint();
        }, 1000);
    }
  }
  function targets() {
    return local(l.home, p.x, p.z)
      .filter(
        (q) =>
          (q.kind === "door" || !structural(q.kind)) && canReach(l.home, p, q),
      )
      .sort((a, b) => {
        const dist = (q: Piece) => {
          const r = anchor(q);
          return Math.hypot(p.x - r.x, p.z - r.z);
        };
        return dist(a) - dist(b);
      });
  }
  let cover = false,
    next = 0;
  function update(dt: number, hidden: boolean) {
    view.update(p, hidden);
    if ((next -= dt) <= 0) {
      cover = !hidden && sheltered(l.home, p);
      next = 0.14;
    }
    if (hidden) cover = false;
  }
  return {
    open,
    describe,
    refresh: view.refresh,
    use,
    targets,
    drawPlan,
    update,
    redraw() {
      dirty = 3;
    },
    get protected() {
      return cover;
    },
    get active() {
      return panel.open;
    },
    get paused() {
      return panel.open || house.open;
    },
  };
}
