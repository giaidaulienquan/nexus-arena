import { createClient } from "@supabase/supabase-js";
import { initial, check, type Entry, type Site } from "./engine";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_KEY;
export const db =
  url?.startsWith("https://") && key
    ? createClient(url, key, {
        auth: {
          storage: sessionStorage,
          storageKey: "arena-" + new URL(url).host,
        },
      })
    : null;
export const local = import.meta.env.DEV && !db;
type Data = { site: Site; rev: number; entries: Entry[] };
async function rpc(fn: string, args: Record<string, unknown> = {}) {
  if (!db) throw Error("Chưa kết nối Supabase.");
  const { data, error } = await db.rpc("arena_" + fn, args);
  if (error) throw Error(error.message);
  return data;
}
function disk<T>(fn: (v: Data) => T, save = false): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!local) return reject(Error("Chưa kết nối Supabase."));
    const request = indexedDB.open("nexus-dev", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("app");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const conn = request.result,
        tx = conn.transaction("app", save ? "readwrite" : "readonly"),
        table = tx.objectStore("app"),
        query = table.get(1);
      let result: T;
      query.onsuccess = () => {
        try {
          const v: Data = query.result || {
            site: structuredClone(initial),
            rev: 0,
            entries: [],
          };
          result = fn(v);
          if (save) table.put(v, 1);
        } catch (err) {
          tx.abort();
          reject(err);
        }
      };
      tx.oncomplete = () => {
        conn.close();
        resolve(result);
      };
      tx.onabort = () => {
        conn.close();
        reject(tx.error);
      };
    };
  });
}
export async function read(
  known = -1,
): Promise<{ site: Site | null; rev: number }> {
  if (!db)
    return local
      ? disk((d) => ({ site: d.rev === known ? null : d.site, rev: d.rev }))
      : { site: initial, rev: 0 };
  const v = await rpc("read", { known });
  if (!v.site && known < 0) v.site = initial;
  return v;
}
export const inbox = (): Promise<Entry[]> =>
  local ? disk((d) => d.entries) : rpc("admin");
export async function save(
  site: Site,
  rev: number,
  code = "",
  decision = "",
): Promise<number> {
  if (!local)
    return rpc("save", { payload: site, expected: rev, code, decision });
  return disk((d) => {
    if (rev !== d.rev) throw Error("Dữ liệu đã thay đổi. Tải lại trang.");
    d.site = site;
    if (code) d.entries.find((t) => t.id === code)!.status = decision;
    return ++d.rev;
  }, true);
}
export async function join(e: Entry): Promise<string> {
  if (!local) return rpc("join", { form: { ...e, consent: true } });
  return disk((d) => {
    check(
      d.site.seasons.find((s) => s.id === e.season)!,
      e,
      d.entries,
    );
    e.publicId = crypto.randomUUID();
    e.id = crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
    d.entries.unshift(e);
    return e.id;
  }, true);
}
export function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
export async function photo(file: File | undefined, width = 240) {
  if (!file?.size) return "";
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8000000)
    throw Error("Chọn ảnh PNG, JPG hoặc WebP dưới 8 MB.");
  const img = await createImageBitmap(file),
    c = document.createElement("canvas"),
    k = Math.min(1, width / Math.max(img.width, img.height));
  c.width = Math.max(1, img.width * k);
  c.height = Math.max(1, img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/webp", 0.82);
}
