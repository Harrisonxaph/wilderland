// A cell is four metres. Each survey page holds 16 × 16 cells in 32 bytes.
export const maxCells = 2000000,
  maxPages = 60000;
type Page = { bits: Uint8Array; encoded?: string };
export function survey(initial: string[]) {
  const cells = new Set<string>(),
    pages = new Map<string, Page>(),
    changed = new Set<string>();
  let full = false;
  function add(a: number, b: number) {
    const cell = a + "," + b;
    if (cells.has(cell)) return;

    const id = (a >> 4) + "," + (b >> 4);
    let page = pages.get(id);
    if (cells.size >= maxCells || (!page && pages.size >= maxPages)) {
      full = true;
      return;
    }
    cells.add(cell);
    if (!page) pages.set(id, (page = { bits: new Uint8Array(32) }));
    page.bits[(b & 15) * 2 + ((a & 15) >> 3)] |= 1 << (a & 7);
    page.encoded = undefined;
    changed.add(id);
  }
  for (const cell of initial) {
    const [x, z] = cell.split(",").map(Number);
    add(x, z);
    if (full) throw Error("Oversized map");
  }
  const pack = (id: string) => {
    const page = pages.get(id)!;
    return (page.encoded ??=
      id + ":" + btoa(String.fromCharCode(...page.bits)));
  };
  function* visible(x: number, z: number, rx: number, rz: number) {
    for (let u = Math.floor((x - rx) / 64); u <= Math.floor((x + rx) / 64); u++)
      for (
        let v = Math.floor((z - rz) / 64);
        v <= Math.floor((z + rz) / 64);
        v++
      ) {
        const page = pages.get(u + "," + v);
        if (page) yield* points(u, v, page.bits);
      }
  }
  return {
    get full() {
      return full;
    },
    cells,
    add,
    visible,
    changed,
    pack,
    keys: () => [...pages.keys()],
    packed: () => Array.from(pages.keys(), pack),
  };
}
function* points(u: number, v: number, bytes: Uint8Array) {
  for (let i = 0; i < 32; i++)
    if (bytes[i])
      for (let j = 0; j < 8; j++)
        if (bytes[i] & (1 << j))
          yield [(u * 16 + (i % 2) * 8 + j) * 4, (v * 16 + (i >> 1)) * 4];
}
export function unpack(entries: unknown): string[] {
  if (!Array.isArray(entries) || entries.length > maxPages)
    throw Error("Invalid map");
  const result: string[] = [];
  for (const s of entries) {
    if (
      typeof s !== "string" ||
      !/^(-?\d{1,7}),(-?\d{1,7}):[A-Za-z0-9+/]{43}=$/.test(s)
    )
      throw Error("Invalid page");
    const [key, body] = s.split(":");
    const [x, z] = key.split(",").map(Number);
    const bits = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    for (const [a, b] of points(x, z, bits)) {
      if (result.length >= maxCells) throw Error("Oversized map");
      result.push(a / 4 + "," + b / 4);
    }
  }
  return result;
}

// Secondary, transactional recovery store. The synchronous save stays usable
// if Safari kills a background tab before its IndexedDB transaction commits.
export function archive(seed: number, map: ReturnType<typeof survey>) {
  let db: IDBDatabase | undefined,
    writing = false;
  const key = "world:" + seed;
  try {
    const open = indexedDB.open("wilderland-survey", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("worlds");
    open.onsuccess = () => {
      db = open.result;
      db.onversionchange = () => {
        db?.close();
        db = undefined;
      };
    };
  } catch {
    /* Private browsing may deny the secondary store. */
  }
  function write(state: string) {
    if (!db || writing) return;
    const dirty = [...map.changed];
    try {
      const tx = db.transaction("worlds", "readwrite"),
        store = tx.objectStore("worlds");
      for (const id of dirty) store.put(map.pack(id), key + "/" + id);
      store.put({ state, ids: map.keys() }, key);
      map.changed.clear();
      writing = true;
      tx.oncomplete = () => {
        writing = false;
      };
      tx.onabort = () => {
        writing = false;
        for (const id of dirty) map.changed.add(id);
      };
    } catch {
      writing = false;
    }
  }
  async function read() {
    if (!db) throw Error("Unavailable");
    // Queue all reads in the metadata callback. Otherwise a writer in
    // another tab could replace individual pages between two transactions.
    return new Promise<string>((resolve, reject) => {
      const tx = db!.transaction("worlds"),
        store = tx.objectStore("worlds"),
        fetch = store.get(key),
        pages: string[] = [];
      fetch.onsuccess = () => {
        const meta = fetch.result;
        if (
          typeof meta?.state !== "string" ||
          !Array.isArray(meta.ids) ||
          meta.ids.length > maxPages
        ) {
          tx.abort();
          return;
        }
        for (const id of meta.ids) {
          const r = store.get(key + "/" + id);
          r.onsuccess = () => {
            if (typeof r.result !== "string" || !r.result.startsWith(id + ":"))
              tx.abort();
            else pages.push(r.result);
          };
        }
      };
      tx.oncomplete = () => {
        try {
          resolve(
            JSON.stringify({
              ...JSON.parse(fetch.result.state),
              seen: [],
              pages,
            }),
          );
        } catch (error) {
          reject(error);
        }
      };
      tx.onabort = () => reject(tx.error ?? Error("Checkpoint incomplete"));
    });
  }
  return { write, read };
}
