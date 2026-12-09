"use client";

import { normalizeProject } from "./defaults";
import type { Project } from "./types";

/** One saved brand kit. Kept in IndexedDB so logos and images fit (localStorage caps at ~5 MB). */
export type KitRecord = {
  id: string;
  created: number;
  updated: number;
  /** Where the kit came from: a PDF file name, a website, "Brief", "Sample" or "File". */
  source: string;
  project: Project;
};

const DB = "sicklab-toolkit";
const STORE = "kits";
const LEGACY_DRAFT = "sicklab.toolkit.draft";

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined")
        return reject(new Error("Storage isn’t available in this browser"));
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE))
          req.result.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () =>
        reject(req.error ?? new Error("Storage failed to open"));
      req.onblocked = () => reject(new Error("Storage is busy in another tab"));
    });
    dbp.catch(() => (dbp = null));
  }
  return dbp;
}

function tx<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const t = d.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        t.oncomplete = () => resolve(req.result);
        t.onerror = () =>
          reject(t.error ?? req.error ?? new Error("Storage failed"));
        t.onabort = () => reject(t.error ?? new Error("Storage is full"));
      }),
  );
}

function clean(r: unknown): KitRecord | null {
  if (!r || typeof r !== "object") return null;
  const o = r as Partial<KitRecord>;
  if (typeof o.id !== "string") return null;
  return {
    id: o.id,
    created: Number(o.created) || Date.now(),
    updated: Number(o.updated) || Date.now(),
    source: typeof o.source === "string" ? o.source : "",
    project: normalizeProject(o.project),
  };
}

export async function listKits(): Promise<KitRecord[]> {
  await migrateLegacy();
  const all = await tx<unknown[]>("readonly", (s) => s.getAll());
  return all
    .map(clean)
    .filter((r): r is KitRecord => !!r)
    .sort((a, b) => b.updated - a.updated);
}

export function saveKit(r: KitRecord): Promise<unknown> {
  return tx("readwrite", (s) => s.put(r));
}

export function deleteKit(id: string): Promise<unknown> {
  return tx("readwrite", (s) => s.delete(id));
}

export const newKitId = () =>
  `kit_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** The first version kept a single draft in localStorage: move it into the library once. */
let migration: Promise<void> | null = null;
function migrateLegacy() {
  return (migration ??= moveLegacy());
}
async function moveLegacy() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(LEGACY_DRAFT);
  } catch {
    return;
  }
  if (!raw) return;
  try {
    const now = Date.now();
    await saveKit({
      id: newKitId(),
      created: now,
      updated: now,
      source: "Earlier draft",
      project: normalizeProject(JSON.parse(raw)),
    });
  } catch {
    return;
  }
  try {
    localStorage.removeItem(LEGACY_DRAFT);
  } catch {}
}
