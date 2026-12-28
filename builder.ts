import { relocate, movable } from "./settlement.ts";
import {
  fixture,
  furnishings,
  comfort,
  rest,
  passive,
  produce,
  collect,
  farming,
  processes,
  processStock,
  lessons,
  walkable,
} from "./homestead.ts";
import { care, drill } from "./garrison.ts";
import type { Encounters } from "./encounters.ts";
import { project, shopping } from "./expedition.ts";
import { cropSeconds, shelterGap } from "./settlement.ts";
import { give, use as equip, info } from "./provisions.ts";
import { describe as supplies } from "./activities.ts";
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
  foes: Encounters,
  dawn: () => boolean,
  onPlace: () => void,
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
 ${[
   ["Specialist workshops", 0, 7],
   ["Growing and water", 7, 14],
   ["Furniture", 14, 20],
   ["Storage and signs", 20, 27],
   ["Travel and fishing", 27, 31],
   ["Defences", 31, 41],
   ["Camp and practice", 41, 51],
   ["Old designs and improvements", 51, Object.keys(furnishings).length],
 ]
   .map(
     ([name, a, b]) =>
       `<optgroup label="${name}">${options(Object.keys(furnishings).slice(Number(a), Number(b)) as Part[])}</optgroup>`,
   )
   .join("")}
 </select>
 <button id="material">Timber</button><button id="buildExit">Done</button>
 </div>
 <div id="buildBottom"><div id="quote"><b id="bill"></b><span id="advice" role="status"></span></div>
 <div class="buildTools"><button id="removeMode">Salvage</button><button id="rotatePiece" aria-describedby="bill">↻ Turn</button><button id="buildNow">Place</button></div></div>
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
  let moving: Piece | undefined;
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
    const proposal = moving
        ? relocate(moving, false, ...args())
        : plan(...args()),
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
      : heading[dir] + " · " + (moving ? "Move " + parts[moving.kind] : amount);
    get("advice").textContent =
      message ||
      warning ||
      (remove
        ? selected && selected.id === l.home?.spawn
          ? "Removes your selected respawn bed"
          : "Returns all materials"
        : (kind() === "roof" || ["wall", "window", "door"].includes(kind())) &&
            l.home?.pieces.length
          ? shelterGap(l.home, q) || "Sheltered"
          : "Tap ground to snap · Turn to rotate");
    get("advice").classList.toggle("bad", !message && !!warning);
    turn.textContent = remove ? "Next" : "↻ Turn";
    turn.disabled = remove && candidates.length < 2;
    go.disabled = !!warning;
    go.setAttribute("aria-describedby", "bill advice");
    go.textContent = moving ? "Move" : remove ? "Remove" : "Place";
    salvage.disabled = !!moving;
    salvage.setAttribute("aria-pressed", String(remove));
    salvage.textContent = remove ? "Build" : "Salvage";
    selector.disabled = remove || !!moving;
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
    moving = undefined;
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
    if (moving) {
      const result = relocate(moving, true, ...args());
      if (result.reason) {
        message = result.reason;
        draw();
        return;
      }
      view.refresh();
      persist();
      panel.close();
      notice("Moved " + parts[moving.kind]);
      return;
    }
    const result = remove ? demolish(l, selected) : build(...args()).reason;
    if (!result) {
      onPlace();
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
    if (q.label) return q.label.slice(0, 20);
    if (q.kind === "gate") return q.open ? "Close gate" : "Open gate";
    if (q.kind === "door") return q.open ? "Close door" : "Open door";
    if (q.kind === "chest") return "Open chest";
    if (farming(q.kind))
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
    get("houseTitle").textContent = q.label?.slice(0, 24) || parts[q.kind];
    let html = "";
    const list = local(l.home, q.x, q.z),
      score = comfort(list, q);
    if (q.store) {
      const from = deposit ? l.bag : q.store;
      html = `<div class="transferBar"><button data-mode="in" aria-pressed="${deposit}">Store</button><button data-mode="out" aria-pressed="${!deposit}">Take</button><button data-bulk>${deposit ? "Store all" : "Take all"}</button></div>`;
      if (deposit)
        html += "<button data-bulk data-match>Store matching stacks</button>";
      const ids = (Object.keys(from) as Item[])
        .filter(transferable)
        .sort((a, b) => items[a].name.localeCompare(items[b].name));
      if (!ids.length)
        html += `<p>${deposit ? "No supplies to store. Gear and portable stations stay in your pack." : "This chest is empty."}</p>`;
      for (const id of ids) {
        html += `<div class="stock"><span>${items[id].name} × ${from[id]}<small>Chest · ${q.store[id] ?? 0}</small></span><button data-item="${id}">One</button><button data-item="${id}" data-all="1">All</button></div>`;
      }
    } else if (q.kind === "bed") {
      const active = l.home?.spawn === q.id;
      html = `<p>${active ? "If you fall, you will wake here." : "Choose this bed to wake here after falling. Your previous return point will be replaced."}</p><button id="sleepHere">${active ? "Return to trailhead instead" : "Set respawn here"}</button>`;
    } else if (farming(q.kind)) {
      if (q.crop) {
        const left = Math.ceil((1 - grow(q)) * cropSeconds(q));
        html = `<p>${q.watered ? "Irrigated" : "Dry soil"} · ${q.rich ? "Composted" : "Plain soil"} · ${grow(q) < 0.25 ? "Sprouting" : grow(q) < 0.75 ? "Leafing" : left ? "Ripening" : "Mature"}</p><progress max="1" value="${grow(q)}"></progress><p>${crops[q.crop].name} · ${left ? Math.floor(left / 60) + "m " + (left % 60) + "s to harvest" : "Ready to harvest"}</p><button data-crop="${q.crop}" ${left ? "disabled" : ""}>Harvest × ${cropYield(q)}</button>`;
      } else {
        html =
          "<p>Plant one from your pack. Crops grow while away. Native plants yield one extra.</p>";
        for (const id of Object.keys(crops) as Crop[])
          html += `<div class="stock"><span>${crops[id].name} × ${l.bag[id] ?? 0}<small>${crops[id].minutes} min · yields ${crops[id].yield}${habitat[id] ? " · +1 in " + habitat[id] : ""}</small></span><button data-crop="${id}" ${l.bag[id] ? "" : "disabled"}>Plant</button></div>`;
      }
    }
    if (q.crop && !q.rich)
      html += `<button data-apply ${l.bag.fertiliser ? "" : "disabled"}>Add fertiliser · +2 yield</button>`;
    if (q.kind === "bed" || q.kind === "bivvy")
      html += "<button data-dawn>Sleep until dawn</button>";
    if (q.kind === "bed" || q.kind === "seat" || q.kind === "bivvy")
      html += `<p>Comfort ${score} · Rest for faster work and stamina recovery. Food lasts longer.</p><button data-rest>Rest · ${60 + 45 * score} s</button>`;
    if (fixture(q.kind)) {
      const k = q.kind;
      if (lessons[k]) html += `<p>${lessons[k]}</p>`;
      if (passive(k)) {
        const { wait, item, quantity } = produce(q, list);
        html += `<p>${items[item].name} × ${quantity}</p><button data-take ${wait ? "disabled" : ""}>${wait ? wait + " s until ready" : "Gather"}</button>`;
      }
      for (const [i, s] of (processes[k] ?? []).entries())
        html += `<p>${supplies(s.need)} → ${supplies(s.out)}</p><button data-step="${i}">${s.name}</button>`;
      if (k === "pen")
        html +=
          "<button data-feed>" +
          (q.animal ? "Feed " + q.animal : "Tame a grazer") +
          "</button>" +
          (q.animal
            ? "<button data-release>Release into the wild</button>"
            : "");
      if (k === "dummy")
        html +=
          '<button data-drill="tap">Practice quick attack</button><button data-drill="heavy">Practice charged attack</button>';
      if (k === "stand") html += "<button data-show>Display worn coat</button>";
      if (k === "chart")
        html +=
          "<p>" +
          list
            .filter((r) => r !== q)
            .slice(0, 16)
            .map(
              (r) =>
                parts[r.kind] +
                " · " +
                Math.round(Math.hypot(q.x - r.x, q.z - r.z)) +
                " m",
            )
            .join("<br>") +
          "</p><p>" +
          foes.trail.signs.filter((s) => Math.hypot(q.x - s.x, q.z - s.z) < 18)
            .length +
          " field signs within 18 m</p>";
      if (k === "grinder" || k === "repairBench")
        for (const id of Object.keys(l.wear ?? {}) as Item[])
          html += `<button data-grind="${id}">${items[id].name} · 1 stone</button>`;
      if (k === "rack" || k === "stand")
        for (const id of Object.keys(l.bag) as Item[])
          if (info(id).slot)
            html += `<button data-equip="${id}">${items[id].name}</button>`;
    }
    if (q.crop && grow(q) >= 1)
      html += `<button data-crop="${q.crop}" data-replant>Harvest & replant one</button>`;
    if (q.crop && !q.rich && l.bag.fiber && l.bag.leaf)
      html += "<button data-mulch>Mulch · 1 fibre + 1 herb</button>";
    if (q.id === l.home?.spawn)
      html += "<p>Moving this bed moves your return point.</p>";
    if (movable(q))
      html += "<button data-move>Move without dismantling</button>";
    if (q.kind === "chart" || q.kind === "bed" || q.kind === "board") {
      const near = list.filter((r) => Math.hypot(r.x - q.x, r.z - q.z) < 10);
      const count = (test: (r: Piece) => boolean) => near.filter(test).length;
      html += `<h3>Within ten paces</h3><p>${count((r) => r.kind === "bed")} beds · ${count((r) => !!r.store)} stores · ${count((r) => station(r.kind))} workshops · ${count((r) => !!r.animal)} animals · ${count((r) => grow(r) >= 1)} harvests ready</p><small>Crops and grazing use real time. Sleeping advances daylight.</small>`;
      const plan = project(l),
        raw = plan && shopping(plan, l.bag).short;
      const countdown = (n: number) => (n <= 0 ? "ready" : Math.ceil(n) + "s");
      const now = Date.now();
      const stores = near
        .filter((r) => r.store)
        .map((r) => {
          const name = (r.label || parts[r.kind] + " " + r.id)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;");
          const stacks = Object.entries(r.store!).map(
            ([id, n]) => n + " " + items[id as Item].name,
          );
          return name + " · " + (stacks.join(", ") || "empty");
        });
      const tending = near.flatMap((r) =>
        r.crop
          ? [
              (raw?.[r.crop] || plan?.inputs[r.crop] ? "◆ " : "") +
                items[r.crop].name +
                " ×" +
                cropYield(r) +
                " · " +
                countdown((1 - grow(r, now)) * cropSeconds(r)) +
                (r.rich ? " · mulched" : "") +
                (r.watered ? " · watered" : ""),
            ]
          : r.animal
            ? [
                r.animal +
                  " · feed " +
                  countdown(((r.fed ?? 0) + 120000 - now) / 1000),
              ]
            : [],
      );
      html += "<p>" + (shelterGap(l.home, q) || "Under cover") + "</p>";
      if (tending.length)
        html +=
          "<h3>Garden & pens</h3>" +
          tending.join("<br>") +
          "<p>Mulch adds two crops. Water adds one. Glass shortens growing time by 40%.</p>";
      if (stores.length) html += "<h3>Camp stores</h3>" + stores.join("<br>");
    }
    if (q.kind === "pen" && q.animal)
      html +=
        "<p>" +
        q.animal +
        " · " +
        (Date.now() - (q.fed ?? 0) < 120000
          ? "Resting after food"
          : "Ready to feed") +
        "</p><small>Give the pen a water trough within 5 m and a roof nearby for extra fibre.</small>";
    if (
      q.store ||
      q.kind === "sign" ||
      q.kind === "board" ||
      (q.kind === "pen" && q.animal)
    )
      html =
        `<div class="rename"><input maxlength="100" placeholder="${q.store ? "Name this storage" : q.animal ? "Name this animal" : "Write a message"}" aria-label="Inscription"><button data-label>Save</button></div>` +
        html;
    houseList.innerHTML = html;
    const field = houseList.querySelector("input");
    if (field) field.value = q.label ?? "";
  }
  houseList.onclick = (e) => {
    const q = item,
      b = (e.target as HTMLElement).closest("button");
    if (!q || !b || !l.home) return;
    const id = b.dataset.item as Item,
      crop = b.dataset.crop as Crop;
    if (b.hasAttribute("data-move") && movable(q)) {
      house.close();
      selector.value = q.kind;
      moving = q;
      open();
      dir = q.dir;
      draw();
      return;
    }
    if (b.dataset.mode) {
      deposit = b.dataset.mode === "in";
      note.textContent = "";
      paint();
      return;
    }
    const list = local(l.home, q.x, q.z);
    if (b.hasAttribute("data-label")) {
      const name = houseList.querySelector("input")!.value.trim();
      if (name) q.label = name;
      else delete q.label;
      note.textContent = "Saved";
    } else if (b.hasAttribute("data-release") && q.animal) {
      delete q.label;
      delete q.animal;
      delete q.fed;
      note.textContent = "Returned to the wild";
      l.home!.serial++;
    } else if (b.hasAttribute("data-feed")) {
      note.textContent = care(l, q, foes.herd, changes);
    } else if (b.dataset.drill) {
      note.textContent = drill(l, b.dataset.drill === "heavy");
    } else if (b.hasAttribute("data-show")) {
      const coat = l.gear.coat;
      if (coat === "coat" || coat === "mail" || coat === "scale") {
        q.shown = coat;
        note.textContent = "Displayed " + items[coat].name;
      } else note.textContent = "Wear a coat first";
    } else if (b.hasAttribute("data-dawn")) {
      if (foes.patrol.scout || [...foes.herd.values()].some((c) => c.angry))
        note.textContent = "Wait for danger to pass";
      else if (dawn()) {
        rest(l, comfort(list, q));
        l.hp = Math.min(100, l.hp + 20);
        l.food = Math.max(1, l.food - 12);
        note.textContent = "Daybreak · Rested";
      } else note.textContent = "Return after dusk";
    } else if (b.hasAttribute("data-rest")) {
      note.textContent =
        foes.patrol.scout || [...foes.herd.values()].some((c) => c.angry)
          ? "Wait for danger to pass"
          : "Rested · " + rest(l, comfort(list, q)) + " s";
    } else if (
      b.hasAttribute("data-apply") &&
      q.crop &&
      !q.rich &&
      l.bag.fertiliser
    ) {
      give(l, { fertiliser: -1 });
      q.rich = true;
      note.textContent = "Soil enriched";
    } else if (
      b.hasAttribute("data-mulch") &&
      q.crop &&
      !q.rich &&
      l.bag.fiber &&
      l.bag.leaf
    ) {
      give(l, { fiber: -1, leaf: -1 });
      q.rich = true;
      note.textContent = "Soil enriched · +2 harvest";
    } else if (b.hasAttribute("data-take")) {
      if (!collect(l, q, list)) return;
      note.textContent = "Collected";
    } else if (b.dataset.step && fixture(q.kind)) {
      const s = processes[q.kind]![+b.dataset.step];
      note.textContent = processStock(l, s)
        ? supplies(s.out)
        : "Need " + supplies(s.need);
    } else if (b.dataset.grind) {
      const id = b.dataset.grind as Item;
      if (!l.bag.stone || !l.wear?.[id]) {
        note.textContent = "Need a stone";
        return;
      }
      give(l, { stone: -1 });
      delete l.wear[id];
      if (!Object.keys(l.wear).length) delete l.wear;
      note.textContent = "Restored";
    } else if (b.dataset.equip) {
      note.textContent = equip(l, b.dataset.equip as Item)
        ? "Equipped"
        : "Repair first";
    } else if (b.id === "sleepHere") {
      delete l.bedroll;
      if (l.home.spawn === q.id) delete l.home.spawn;
      else l.home.spawn = q.id;
      note.textContent = l.home.spawn
        ? "Respawn set · marked on map"
        : "Respawn at the trailhead";
    } else if (b.hasAttribute("data-bulk") && q.store) {
      const from = deposit ? l.bag : q.store;
      let moved = 0;
      for (const id of Object.keys(from) as Item[])
        if (
          transferable(id) &&
          (!b.hasAttribute("data-match") || !!q.store[id]) &&
          transfer(l, q, id, (deposit ? 1 : -1) * from[id]!)
        )
          moved++;
      note.textContent = moved + " stacks transferred";
    } else if (id && q.store) {
      const n = b.dataset.all ? (deposit ? l.bag : q.store)[id]! : 1;
      if (!transfer(l, q, id, deposit ? n : -n)) return;
      note.textContent =
        (deposit ? "Stored " : "Took ") + items[id].name + " × " + n;
    } else if (crop) {
      const harvest = !!q.crop,
        yieldCount = cropYield(q);
      if (!tend(l, q, crop, Date.now(), world.zone(q.x, q.z, q.y))) return;
      note.textContent =
        (harvest ? "Harvested " : "Planted ") +
        crops[crop].name.toLowerCase() +
        (harvest ? " × " + yieldCount : "");
      if (
        harvest &&
        b.hasAttribute("data-replant") &&
        tend(l, q, crop, Date.now(), world.zone(q.x, q.z, q.y))
      )
        note.textContent += " · Replanted one";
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
    if (q.kind === "door" || q.kind === "gate") {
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
      if (farming(q.kind) || passive(q.kind))
        timer = window.setInterval(() => {
          if (
            item &&
            house.open &&
            (item.crop ||
              passive(item.kind) ||
              (["bed", "chart", "board", "pen"].includes(item.kind) &&
                !house.contains(document.activeElement)))
          )
            paint();
        }, 1000);
    }
  }
  function targets() {
    return local(l.home, p.x, p.z)
      .filter(
        (q) =>
          (q.kind === "door" ||
            (!structural(q.kind) &&
              (!walkable(q.kind) ||
                ["bivvy", "seat", "glass", "trap"].includes(q.kind)))) &&
          canReach(l.home, p, q),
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
