import { charts } from "./cartography.ts";
import { ruinsLog } from "./ruinsLog.ts";
import { measureCost } from "./meter.ts";
import { historical, type Niche } from "./calendar.ts";
import { give } from "./provisions.ts";
import { dampness, habitats } from "./habitats.ts";
import { station, validHome } from "./settlement.ts";
import type { VaultSave } from "./depth.ts";
import { catalogue, validNotes, type Entry } from "./observations.ts";
import { archive, survey } from "./survey.ts";
import { backupPanel, readWorld, maxSize } from "./backups.ts";
import { items, type Station, type Survival } from "./provisions.ts";
import { biomes, type Changes, type World } from "./world.ts";
export const threads = [
  {
    clue: "Above the third cut someone chiselled a boat with a single oar. The same boat appears upside down below it.",
    ids: [
      "hidden",
      "gauge",
      "steps",
      "gate",
      "channel",
      "font",
      "site-cistern",
    ],
    story:
      "Three cuts at rising heights. The last sits above the lintel. How long did the water take to climb that far?",
  },
  {
    clue: "A child’s sandal was pressed into the last wet step. All the other prints face uphill.",
    ids: [
      "village",
      "fort",
      "bell",
      "quern",
      "court",
      "shrine",
      "site-road",
      "site-terrace",
    ],
    story:
      "An empty grain court. A bell left in its cradle. The roads all lead uphill.",
  },
  {
    clue: "Below the antlers there is a small, empty circle. Someone has carefully scratched out the face.",
    ids: [
      "skyhorn",
      "elderhart",
      "hind",
      "statue",
      "crown",
      "carving",
      "site-effigy",
    ],
    story:
      "The same forked brow turns up in bone, in stone and on the old prayer marks.",
  },
  {
    clue: "The grooves were cut after the salt dried. Someone used these bones as a measure of the tide.",
    ids: ["abyssal", "strandjaw", "fossil", "longhorn", "longtusk"],
    story:
      "Salt still fills the hollows in the bone, even this far from the shore.",
  },
  {
    clue: "At the broken tooth, the line points to a star reflected in water beneath the dial.",
    ids: ["meridian", "orrery", "depths", "aurora", "site-dial"],
    story:
      "A line of sight between a broken dial and the northern lights. The missing teeth face the sea.",
  },
];
type Point = { x: number; z: number };
export type Save = Point & {
  life?: Survival;
  notes?: Entry[];
  seed: number;
  yaw: number;
  depth?: number;
  cave?: string;
  vault?: VaultSave;
  hour: number;
  dayIndex?: number;
  seen: string[];
  pins: (Point & { name: string })[];
  changes: Changes;
};
const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export function journal(params: URLSearchParams) {
  const requested = params.get("seed");
  let seed = 732;
  const warn = () =>
    (get("warning").textContent =
      "Local save unavailable · Changes may be lost");
  try {
    seed = Number(requested ?? localStorage.getItem("wild.active") ?? 732) | 0;
  } catch {
    warn();
  }
  const key = "wild.1." + seed;
  let data: Save = {
    seed,
    x: 0,
    z: 0,
    yaw: 0,
    hour: 7.05,
    pins: [],
    seen: [],
    changes: {},
  };
  const prior = key + ".prior";
  let restoring = false,
    blocked = false,
    previous: string | null = null,
    nextCopy = 0;
  function pause() {
    blocked = true;
    get("warning").textContent =
      "Saving paused · Open Pause → World saves for recovery";
  }
  try {
    previous = localStorage.getItem(key);
    if (previous !== null) {
      const loaded = readWorld(previous);
      if (loaded.seed !== seed) throw Error("Wrong world");
      data = loaded;
    }
  } catch {
    pause();
  }
  data.notes ??= [];
  const map = survey(data.seen),
    seen = map.cells,
    mirror = archive(seed, map);
  let packed = "",
    size = -1;
  function save() {
    if (restoring || blocked) return;
    const start = performance.now();
    try {
      if (localStorage.getItem(key) !== previous) {
        pause();
        return;
      }
      if (size !== seen.size) {
        size = seen.size;
        packed = JSON.stringify(
          size > 1024 ? { seen: [], pages: map.packed() } : { seen: [...seen] },
        );
      }
      const state = JSON.stringify({ ...data, seen: undefined });
      const raw = state.slice(0, -1) + "," + packed.slice(1);
      if (raw === previous) return;
      // Pages are validated at load and bounded by survey.add. Check only
      // the mutable state here, without decoding the entire atlas each time.
      if (raw.length > maxSize) throw Error("World too large");
      readWorld(state.slice(0, -1) + ',"seen":[]}');
      // The previous validated save is retained even if the next write fails.
      if (previous && Date.now() >= nextCopy) {
        try {
          localStorage.setItem(prior, previous);
        } catch {
          warn();
        }
        nextCopy = Date.now() + 90000;
      }
      mirror.write(state);
      localStorage.setItem(key, raw);
      previous = raw;
      localStorage.setItem("wild.active", String(seed));
    } catch {
      warn();
    } finally {
      measureCost("saveMs", start);
    }
  }
  backupPanel(
    data,
    save,
    () => {
      restoring = true;
    },
    {
      prior,
      read: mirror.read,
      raw: () => previous,
      paused: () => blocked,
      cells: () => [...seen],
    },
  );
  if (blocked) get("manage").click();
  let last = "";
  function discover(x: number, z: number) {
    const a = Math.floor(x / 4),
      b = Math.floor(z / 4),
      key = a + "," + b;
    if (last === key) return;
    last = key;
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++)
        if (i * i + j * j <= 36) map.add(a + i, b + j);
    if (map.full && !blocked)
      get("warning").textContent =
        "Map full · New exploration paused · Other progress still saves";
  }
  return { save, discover, data, seen, visible: map.visible };
}
// Cluster in screen space so nearby stations share a single readable label.
export function camps(
  stations: NonNullable<Save["life"]>["stations"],
  zoom: number,
) {
  const groups: { x: number; z: number; names: string[] }[] = [];
  for (const [id, q] of Object.entries(stations)) {
    const name = items[id as Station].name;
    const group = groups.find(
      (g) =>
        Math.abs(g.x - q.x) * zoom < 108 && Math.abs(g.z - q.z) * zoom < 22,
    );
    if (!group) groups.push({ x: q.x, z: q.z, names: [name] });
    else {
      group.names.push(name);
      group.x += (q.x - group.x) / group.names.length;
      group.z += (q.z - group.z) / group.names.length;
    }
  }
  return groups;
}
export function atlas(
  log: ReturnType<typeof journal>,
  world: World,
  reset: () => void,
) {
  const { data, seen } = log,
    book = get<HTMLDialogElement>("book"),
    canvas = get<HTMLCanvasElement>("chart"),
    ctx = canvas.getContext("2d")!,
    pins = get<HTMLSelectElement>("pins"),
    label = get<HTMLInputElement>("label");
  let x = 0,
    z = 0,
    zoom = 4,
    spot: Point = { x, z },
    down: Point | undefined,
    origin = { x, z };
  const overlay = document.createElement("select");
  overlay.setAttribute("aria-label", "Known discoveries");
  get("center").after(overlay);
  overlay.onchange = () => draw();
  let search: Point | undefined;
  function draw() {
    const w = (canvas.width = canvas.clientWidth * 2),
      h = (canvas.height = canvas.clientHeight * 2);
    ctx.setTransform(2, 0, 0, 2, w / 2, h / 2);
    const u = (a: number) => (a - x) * zoom,
      v = (a: number) => (a - z) * zoom;
    for (const [a, b] of log.visible(
      x,
      z,
      w / 4 / zoom + 4,
      h / 4 / zoom + 4,
    )) {
      if (
        Math.abs(u(a)) > w / 4 + 4 * zoom ||
        Math.abs(v(b)) > h / 4 + 4 * zoom
      )
        continue;
      const y = world.floorAt(a + 2, b + 2);
      ctx.fillStyle =
        y < world.surfaceAt(a + 2, b + 2)
          ? "#377889"
          : "#" +
            biomes[world.zone(a + 2, b + 2, y)].land
              .toString(16)
              .padStart(6, "0");
      ctx.fillRect(u(a), v(b), zoom * 4 + 1, zoom * 4 + 1);
      if (zoom >= 3 && world.habitat(a + 2, b + 2)) {
        ctx.fillStyle = "#23382577";
        ctx.beginPath();
        ctx.arc(u(a + 2), v(b + 2), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.font = "bold 14px Georgia";
    ctx.shadowColor = "#111";
    ctx.shadowBlur = 4;
    ctx.fillStyle = "white";
    for (const p of data.pins)
      ctx.fillText("◆ " + p.name, u(p.x) - 6, v(p.z) + 4);
    ctx.fillStyle = "#ffe19f";
    const groups = camps(data.life?.stations ?? {}, zoom);
    for (const q of data.life?.home?.pieces ?? []) {
      if (q.label && zoom >= 2)
        ctx.fillText("◇ " + q.label.slice(0, 24), u(q.x), v(q.z) + 13);
      if (q.kind !== "bed" && !station(q.kind)) continue;
      if (q.id === data.life?.home?.spawn) {
        ctx.fillText("✦ Home", u(q.x) - 6, v(q.z) + 15);
        continue;
      }
      const cluster = groups.find(
        (g) =>
          Math.abs(g.x - q.x) * zoom < 108 && Math.abs(g.z - q.z) * zoom < 22,
      );
      const label = q.kind === "bed" ? "Bed" : items[q.kind].name;
      if (cluster) cluster.names.push(label);
      else groups.push({ x: q.x, z: q.z, names: [label] });
    }
    for (const q of groups) {
      const label =
        q.names.length === 1 ? q.names[0] : "Camp · " + q.names.length;
      ctx.fillText("◇ " + label, u(q.x) - 6, v(q.z) - 10);
    }
    if (overlay.value) {
      ctx.fillStyle = "#a9f2dd";
      const occupied = new Set<string>();
      for (const entry of [...(data.notes ?? [])].reverse()) {
        const [category, title] = catalogue[entry.id];
        if (
          overlay.value !== category &&
          !(overlay.value === "memo" && entry.memo)
        )
          continue;
        const px = u(entry.x),
          pz = v(entry.z),
          key = Math.floor(px / 100) + "," + Math.floor(pz / 22);
        if (Math.abs(px) > w / 4 || Math.abs(pz) > h / 4 || occupied.has(key))
          continue;
        occupied.add(key);
        ctx.fillText("✧ " + title, px, pz);
      }
    }
    if (search) {
      ctx.save();
      ctx.strokeStyle = "#ffdf80";
      ctx.fillStyle = "rgba(233,184,78,.13)";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.fillRect(u(search.x - 56), v(search.z - 56), 112 * zoom, 112 * zoom);
      ctx.strokeRect(
        u(search.x - 56),
        v(search.z - 56),
        112 * zoom,
        112 * zoom,
      );
      ctx.restore();
    }
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.strokeRect(u(spot.x) - 9, v(spot.z) - 9, 18, 18);
    ctx.fillStyle = "#ffcf58";
    ctx.beginPath();
    ctx.arc(u(data.x), v(data.z), 6, 0, Math.PI * 2);
    ctx.fill();
    const known = seen.has(
      Math.floor(spot.x / 4) + "," + Math.floor(spot.z / 4),
    );
    const ground = world.floorAt(spot.x, spot.z);
    const zone = world.zone(spot.x, spot.z, ground),
      b = biomes[zone];
    get("meta").textContent =
      "Seed " +
      data.seed +
      " · " +
      Math.round(spot.x) +
      " E / " +
      Math.round(-spot.z) +
      " N · " +
      Math.round(canvas.clientWidth / zoom) +
      " m across";
    const camp = groups.find(
      (g) => Math.hypot(spot.x - g.x, spot.z - g.z) * zoom < 23,
    );
    get("info").textContent = camp
      ? camp.names.join(" · ")
      : known
        ? [
            zone,
            ground >= world.surfaceAt(spot.x, spot.z)
              ? habitats[zone][dampness(world, spot.x, spot.z) >= 0.5 ? 1 : 0]
                  .name
              : "Open water",
            b.tree,
            b.plant,
            b.mineral,
            world.habitat(spot.x, spot.z),
          ]
            .filter(Boolean)
            .join(" · ")
        : "Unexplored";
  }
  function center() {
    search = undefined;
    x = data.x;
    z = data.z;
    spot = { x, z };
    draw();
  }
  function list() {
    pins.replaceChildren(
      new Option("Waypoints", ""),
      ...data.pins.map((p, i) => new Option(p.name, String(i))),
    );
  }
  get("atlas").onclick = () => {
    reset();
    const current = overlay.value;
    overlay.replaceChildren(
      new Option("Map layers", ""),
      new Option("My notes", "memo"),
      ...[...new Set((data.notes ?? []).map((n) => catalogue[n.id][0]))].map(
        (n) => new Option(n, n),
      ),
    );
    overlay.value = current;
    book.showModal();
    list();
    center();
  };
  const folio = get<HTMLDialogElement>("folio");
  const subjects = get("subjects");
  const show = get("recall");
  const memo = document.createElement("textarea"),
    cast = document.createElement("button");
  cast.id = "cast";
  memo.id = "memo";
  memo.maxLength = 320;
  memo.placeholder = "Write a field note…";
  memo.setAttribute("aria-label", "Personal note");
  show.after(memo, cast);
  memo.hidden = cast.hidden = true;
  get("toMap").onclick = () => folio.close();
  get("notes").onclick = () => {
    folio.showModal();
    get("atlas").classList.remove("newNote");
    get("notes").classList.remove("newNote");
    const notes = data.notes!;
    subjects.replaceChildren();
    function read(entry?: Entry) {
      const [category, title, text, path] = entry
        ? catalogue[entry.id]
        : [
            "First impressions",
            "An empty page",
            "Walk close to unusual stonework, wildlife and natural landmarks. Your first sighting of each will be sketched here.",
            "M5 45l18-26 10 14L47 8l28 37M17 45l6-8 9 10 14-21 7 11 4-6 10 14M25 51h36",
          ];
      for (const row of subjects.children)
        row.setAttribute(
          "aria-pressed",
          String((row as HTMLElement).dataset.entry === entry?.id),
        );
      get("caption").textContent = entry
        ? entry.region + " · Day " + (entry.day + 1)
        : category;
      get("sketch").setAttribute("d", path);
      get("noteTitle").textContent = title;
      const prose = get("prose");
      prose.textContent = text;
      if (entry) {
        if (entry.second) {
          const q = entry.second;
          const b = document.createElement("button");
          b.textContent =
            "Second sighting · " +
            q.region +
            " · Day " +
            (q.day + 1) +
            " · " +
            Math.round(Math.hypot(q.x - entry.x, q.z - entry.z)) +
            " m apart · Map";
          b.onclick = () => {
            x = q.x;
            z = q.z;
            spot = { x, z };
            label.value = title + " II";
            pins.value = "";
            folio.close();
            draw();
          };
          prose.append(b);
        }
        for (const thread of threads) {
          if (!thread.ids.includes(entry.id)) continue;
          const links = notes.filter(
            (o) => o !== entry && thread.ids.includes(o.id),
          );
          if (!links.length) continue;
          const panel = document.createElement("div");
          panel.className = "echoes";
          panel.textContent =
            thread.story +
            (links.length >= 2 &&
            (entry.second || links.some((t) => t.second || t.cast))
              ? " " + thread.clue
              : "");
          for (const link of links) {
            const b = document.createElement("button");
            b.textContent = catalogue[link.id][1];
            b.onclick = () => {
              filter.value = "";
              for (const row of subjects.children)
                (row as HTMLElement).hidden = false;
              read(link);
            };
            panel.append(b);
          }
          prose.append(panel);
        }
      }
      show.hidden = !entry;
      memo.hidden = !entry;
      memo.value = entry?.memo ?? "";
      memo.oninput = () => {
        if (entry) {
          if (memo.value) entry.memo = memo.value;
          else delete entry.memo;
        }
      };
      cast.hidden =
        !entry ||
        !historical.includes(entry.id.slice(5) as Niche) ||
        !entry.id.startsWith("site-");
      if (entry && !cast.hidden) {
        const close =
          Math.hypot(entry.x - data.x, entry.z - data.z) < 9 &&
          !data.vault &&
          !data.cave;
        cast.disabled = !!entry.cast || !data.life?.bag.clay || !close;
        cast.textContent = entry.cast
          ? "Cast collected"
          : !close
            ? "Return here to take a cast"
            : !data.life?.bag.clay
              ? "Bring one clay"
              : "Press a clay cast";
        cast.onclick = () => {
          if (!data.life?.bag.clay || entry.cast || !close) return;
          give(data.life, { clay: -1, relic: 1 });
          entry.cast = true;
          log.save();
          read(entry);
        };
      }
      if (entry)
        show.onclick = () => {
          x = entry.x;
          z = entry.z;
          spot = { x, z };
          label.value = title;
          pins.value = "";
          folio.close();
          draw();
        };
    }
    const maps = charts(world, data.changes);
    const ruins = ruinsLog(world, data.changes);
    function chart(i: number) {
      read();
      const m = maps[i];
      get("caption").textContent = "Lost journal · " + m.id;
      get("sketch").setAttribute(
        "d",
        "M8 8l22 6 21-6 20 6v34l-20-5-21 5-22-5zM30 14v34M51 8v35M15 33q3-17 8-3t16-1l4-6m13 5 9 8m0-8-9 8",
      );
      get("noteTitle").textContent = m.name;
      get("prose").textContent =
        (m.read ? m.caption + " " : "") +
        m.hint +
        " · The dashed square covers 112 metres. Use Journey → Charts at the site.";
      show.hidden = false;
      show.onclick = () => {
        x = m.x;
        z = m.z;
        search = { x, z };
        spot = { x, z };
        label.value = m.name + " area";
        zoom = 1;
        folio.close();
        draw();
      };
    }
    get("indexPane").hidden = !notes.length && !ruins.length && !maps.length;
    function district(n: number) {
      const q = ruins[n];
      read();
      for (const row of subjects.children)
        row.setAttribute(
          "aria-pressed",
          String((row as HTMLElement).dataset.district === q.key),
        );
      get("caption").textContent = q.district;
      get("noteTitle").textContent = q.title;
      get("sketch").setAttribute(
        "d",
        "M6 48h68M14 48V14l6 4 6-4v34M54 48V14l6 4 6-4v34M26 22h28M32 48V34Q40 21 48 34V48M40 5l5 7-5 6-5-6z",
      );
      const prose = get("prose");
      prose.textContent = q.status;
      for (const text of [q.clue, q.watch, q.weakness, q.prep])
        prose.append(
          document.createElement("br"),
          document.createElement("br"),
          text,
        );
      show.hidden = false;
      show.onclick = () => {
        x = q.x;
        z = q.z;
        spot = { x, z };
        label.value = q.title;
        pins.value = "";
        folio.close();
        draw();
      };
    }
    const filter = get<HTMLSelectElement>("noteFilter");
    const groups = new Set(notes.map((n) => catalogue[n.id][0]));
    filter.replaceChildren(
      new Option("All entries", ""),
      ...(maps.length ? [new Option("Treasure maps", "treasure")] : []),
      ...(ruins.length ? [new Option("Visited ruins", "ruins")] : []),
      ...[...groups].map((name) => new Option(name, name)),
    );
    filter.hidden = groups.size < 2 && !ruins.length && !maps.length;
    filter.onchange = () => {
      let selected: Entry | undefined;
      for (const [i, n] of [...notes].reverse().entries()) {
        const match = !filter.value || catalogue[n.id][0] === filter.value;
        (subjects.children[i] as HTMLElement).hidden = !match;
        if (match && !selected) selected = n;
      }
      subjects.scrollTop = 0;
      for (const row of subjects.querySelectorAll<HTMLElement>(
        "[data-district]",
      ))
        row.hidden = !!filter.value && filter.value !== "ruins";
      for (const row of subjects.querySelectorAll<HTMLElement>("[data-chart]"))
        row.hidden = !!filter.value && filter.value !== "treasure";
      if (
        filter.value === "treasure" ||
        (!selected && !ruins.length && maps.length)
      )
        chart(0);
      else if (!selected && ruins.length) district(0);
      else read(selected);
    };
    for (const entry of [...notes].reverse()) {
      const [category, title] = catalogue[entry.id];
      const row = document.createElement("button"),
        tag = document.createElement("span");
      row.dataset.entry = entry.id;
      row.onclick = () => read(entry);
      tag.textContent = category;
      row.append(tag, title);
      subjects.append(row);
    }
    ruins.forEach((q, i) => {
      const row = document.createElement("button"),
        tag = document.createElement("span");
      tag.textContent = q.district;
      row.dataset.district = q.key;
      row.append(tag, q.title);
      row.onclick = () => district(i);
      subjects.append(row);
    });
    maps.forEach((m, i) => {
      const row = document.createElement("button"),
        tag = document.createElement("span");
      row.dataset.chart = m.id;
      tag.textContent = m.done ? "Recovered" : "Lost journal";
      row.append(tag, m.name);
      row.onclick = () => chart(i);
      subjects.append(row);
    });
    if (!notes.length && maps.length) chart(0);
    else if (!notes.length && ruins.length) district(0);
    else read(notes.at(-1));
    subjects.scrollTo(0, 0);
    folio.scrollTop = 0;
  };
  get("closeMap").onclick = () => book.close();
  book.onclose = () => {
    reset();
    log.save();
  };
  get("center").onclick = center;
  get("plus").onclick = () => {
    zoom = Math.min(16, zoom * 2);
    draw();
  };
  get("minus").onclick = () => {
    zoom = Math.max(0.125, zoom / 2);
    draw();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    down = { x: e.clientX, z: e.clientY };
    origin = { x, z };
  };
  canvas.onpointermove = (e) => {
    if (down) {
      x = origin.x - (e.clientX - down.x) / zoom;
      z = origin.z - (e.clientY - down.z) / zoom;
      draw();
    }
  };
  canvas.onpointerup = (e) => {
    if (down && Math.hypot(down.x - e.clientX, down.z - e.clientY) < 6) {
      spot = {
        x: x + (e.offsetX - canvas.clientWidth / 2) / zoom,
        z: z + (e.offsetY - canvas.clientHeight / 2) / zoom,
      };
      pins.value = "";
      draw();
    }
    down = undefined;
  };
  canvas.onpointercancel = () => (down = undefined);
  get("pin").onclick = () => {
    data.pins.push({
      ...spot,
      name: label.value.trim() || "Marker " + (data.pins.length + 1),
    });
    label.value = "";
    list();
    pins.value = String(data.pins.length - 1);
    log.save();
    draw();
  };
  pins.onchange = () => {
    if (pins.value) {
      spot = data.pins[Number(pins.value)];
      x = spot.x;
      z = spot.z;
      draw();
    }
  };
  get("remove").onclick = () => {
    if (pins.value) {
      data.pins.splice(Number(pins.value), 1);
      log.save();
      list();
      draw();
    }
  };
  addEventListener("resize", () => {
    if (book.open) draw();
  });
  return book;
}
