/// <reference types="vite/client" />
import "./controls.css";

// Keep UI preferences local to the screen. Never include them in world saves.
export function touchPreferences() {
  const find = (id: string) => document.getElementById(id)!;
  const prefs = find("preferences"),
    dialog = document.createElement("dialog");
  prefs.insertAdjacentHTML(
    "afterend",
    `<details id="handling"><summary>Touch &amp; visibility</summary>
 <label>Look speed<input id="lookSpeed" type="range" min="40" max="160" step="5"></label>
 <label>Aim speed<input id="aimSpeed" type="range" min="30" max="140" step="5"></label>
 <label>Button opacity<input id="buttonOpacity" type="range" min="50" max="100" step="5"></label>
 <label>High contrast warnings<input type="checkbox" id="contrast"></label>
 <label>Longer fishing window (+1.5s)<input type="checkbox" id="slowReel"></label>
 <label>Environment volume<input id="worldVolume" type="range" min="0" max="100" step="5"></label>
 <label>Action &amp; alert volume<input id="cueVolume" type="range" min="0" max="100" step="5"></label>
 <button id="arrangePad">Move controls</button></details>`,
  );
  dialog.id = "padEditor";
  document.body.append(dialog);
  const ids = [
    "stick",
    "jump",
    "strike",
    "guard",
    "evade",
    "focus",
    "pace",
    "quick",
    "dive",
    "rise",
  ];
  const jsonKey = "wild.layout.2";
  type Offset = { x: number; y: number; cx?: number; cy?: number };
  type Layout = Record<string, Offset>;
  const options = {
    lookSpeed: 100,
    aimSpeed: 80,
    buttonOpacity: 100,
    contrast: false,
    slowReel: false,
    worldVolume: 100,
    cueVolume: 100,
    layouts: {} as Record<string, Layout>,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(jsonKey) || "{}");
    if (raw.layouts && typeof raw.layouts === "object")
      options.layouts = raw.layouts;
    for (const key of ["lookSpeed", "aimSpeed", "buttonOpacity"] as const)
      if (Number.isFinite(raw[key])) options[key] = raw[key];
    options.contrast = raw.contrast === true;
    options.slowReel = raw.slowReel === true;
    for (const k of ["worldVolume", "cueVolume"] as const)
      if (Number.isFinite(raw[k]))
        options[k] = Math.max(0, Math.min(100, raw[k]));
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(jsonKey, JSON.stringify(options));
    } catch {
      find("warning").textContent = "Layout only saved for this session";
    }
  };
  for (const key of ["worldVolume", "cueVolume", "slowReel"] as const) {
    const input = find(key) as HTMLInputElement;
    if (key === "slowReel") input.checked = options.slowReel;
    else input.value = String(options[key]);
    input.oninput = () => {
      if (key === "slowReel") options.slowReel = input.checked;
      else options[key] = Number(input.value);
      save();
    };
  }
  for (const key of [
    "lookSpeed",
    "aimSpeed",
    "buttonOpacity",
    "contrast",
  ] as const) {
    const input = find(key) as HTMLInputElement;
    if (key === "contrast") input.checked = options.contrast;
    else input.value = String(options[key]);
    const update = () => {
      if (key === "contrast")
        document.body.classList.toggle(
          "highContrast",
          (options.contrast = input.checked),
        );
      else options[key] = Number(input.value);
      document.body.style.setProperty(
        "--button-alpha",
        String(options.buttonOpacity / 100),
      );
    };
    update();
    input.oninput = () => {
      update();
      save();
    };
  }
  const key = () =>
    [
      innerWidth,
      innerHeight,
      ...["left", "large", "raised"].map(
        (s) => +document.body.classList.contains("ctl-" + s),
      ),
    ].join(".");
  function layoutForScreen() {
    const id = key();
    if (options.layouts[id]) return options.layouts[id];
    // Mobile Safari changes innerHeight when its bars slide. Use the
    // nearest saved height for this width, orientation and control mode.
    const [width, , ...mode] = id.split(".");
    let gap = 121,
      match: Layout | undefined;
    for (const [k, v] of Object.entries(options.layouts)) {
      const [w, h, ...flags] = k.split(".");
      const delta = Math.abs(Number(h) - innerHeight);
      if (
        w === width &&
        Number(h) > innerWidth === innerHeight > innerWidth &&
        flags.join(".") === mode.join(".") &&
        delta < gap
      ) {
        match = v;
        gap = delta;
      }
    }
    return match;
  }
  function apply() {
    const layout = layoutForScreen();
    for (const id of ids) {
      const q = layout?.[id],
        el = find(id);
      if (el)
        el.style.translate =
          q && Number.isFinite(q.x) && Number.isFinite(q.y)
            ? q.x + "px " + q.y + "px"
            : "";
      if (
        el &&
        q &&
        Number.isFinite(q.cx) &&
        Number.isFinite(q.cy) &&
        Number.isFinite(q.x) &&
        Number.isFinite(q.y)
      ) {
        // The compact Safari toolbar breakpoint also resizes the hit area.
        // Anchor its centre rather than reusing the old top-left corner.
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        const delta = (v: number, size: number, span: number) =>
          Math.min(span - size - 4, Math.max(4, span * v - size / 2));
        el.style.translate =
          q.x +
          delta(q.cx!, rect.width, innerWidth) -
          rect.left +
          "px " +
          (q.y + delta(q.cy!, rect.height, innerHeight) - rect.top) +
          "px";
      }
    }
  }
  let editing = false;
  function edit() {
    editing = true;
    const pause = find("pauseMenu");
    pause.style.visibility = "hidden";
    dialog.innerHTML =
      '<div class="padTools"><span id="padTip">Drag buttons</span><button id="padReset">Reset</button><button id="padCancel">Cancel</button><button id="padSave">Save</button></div>';
    if (!dialog.open) dialog.showModal();
    const layout: Layout = structuredClone(layoutForScreen() ?? {});
    const tools = dialog.firstElementChild as HTMLElement;
    const guarded = ["pause", "atlas", "bag", "interact", "cycle"].map(find);
    const style = getComputedStyle(dialog);
    const left = parseFloat(style.borderLeftWidth) + 3,
      top = parseFloat(style.borderTopWidth) + 3,
      right = innerWidth - parseFloat(style.borderRightWidth) - 3,
      bottom = innerHeight - parseFloat(style.borderBottomWidth) - 3;
    const pieces: HTMLElement[] = [];
    for (const id of ids) {
      const el = find(id),
        b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const handle = document.createElement("button");
      dialog.append(handle);
      pieces.push(handle);
      handle.className = "dragPad";
      handle.dataset.for = id;
      handle.textContent =
        (
          {
            stick: "Move",
            jump: "Jump",
            strike: "Hit",
            focus: "Lock",
            pace: "Pace",
            quick: "Gear",
          } as Record<string, string>
        )[id] ?? id;
      Object.assign(handle.style, {
        left: b.left + "px",
        top: b.top + "px",
        width: b.width + "px",
        height: b.height + "px",
      });
      handle.onpointerdown = (e) => {
        const start = handle.getBoundingClientRect(),
          old = layout[id] ?? { x: 0, y: 0 };
        handle.setPointerCapture(e.pointerId);
        const put = (x: number, y: number) => {
          handle.style.left = x + "px";
          handle.style.top = y + "px";
        };
        handle.onpointermove = (m) =>
          put(
            Math.max(
              left,
              Math.min(right - b.width, start.left + m.clientX - e.clientX),
            ),
            Math.max(
              top,
              Math.min(bottom - b.height, start.top + m.clientY - e.clientY),
            ),
          );
        handle.onlostpointercapture = () => {
          handle.onpointermove = null;
          const rect = handle.getBoundingClientRect();
          if (
            [tools, ...pieces, ...guarded].some((other) => {
              if (other === handle) return false;
              const ob = other.getBoundingClientRect();
              return (
                ob.width &&
                ob.left < rect.right &&
                ob.right > rect.left &&
                ob.top < rect.bottom &&
                ob.bottom > rect.top
              );
            })
          ) {
            put(start.left, start.top);
            find("padTip").textContent = "Leave space";
            return;
          }
          layout[id] = {
            cx: (rect.left + rect.width / 2) / innerWidth,
            cy: (rect.top + rect.height / 2) / innerHeight,
            x: old.x + rect.left - start.left,
            y: old.y + rect.top - start.top,
          };
          find("padTip").textContent = "Drag buttons";
        };
      };
    }
    find("padCancel").onclick = () => dialog.close();
    find("padReset").onclick = () => {
      options.layouts[key()] = {};
      save();
      apply();
      edit();
    };
    find("padSave").onclick = () => {
      options.layouts[key()] = layout;
      save();
      dialog.close();
    };
  }
  dialog.onclose = () => {
    editing = false;
    find("pauseMenu").style.visibility = "";
    apply();
  };
  find("arrangePad").onclick = edit;
  window.addEventListener("resize", () => {
    if (editing) dialog.close();
    apply();
  });
  new MutationObserver(apply).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  apply();
  return (aim: boolean) => (aim ? options.aimSpeed : options.lookSpeed) * 0.01;
}
