/**
 * Screenshot storage. Images are kept as blobs in IndexedDB (localStorage is
 * far too small), and trades only hold { id, name } references to them.
 */
import { uid } from "./ids.js";

const DB_NAME = "trade-journal";
const STORE = "screenshots";
const MAX_SIDE = 2200;

let dbPromise;
function db() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const conn = await db();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction(STORE, mode);
    const result = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(result?.result ?? result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Shrink big screenshots so storage lasts. Falls back to the original file. */
async function compress(file) {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((res) => canvas.toBlob(res, "image/webp", 0.86));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** Store an image file and return the reference to keep on the trade. */
export async function saveShot(file) {
  const blob = await compress(file);
  const record = { id: uid(), name: file.name || "screenshot", type: blob.type || file.type, blob, createdAt: Date.now() };
  await run("readwrite", (store) => store.put(record));
  return { id: record.id, name: record.name };
}

export const getShot = (id) => run("readonly", (store) => store.get(id));
export const allShots = () => run("readonly", (store) => store.getAll());
export const putShotRecord = (record) => run("readwrite", (store) => store.put(record));
export const clearShots = () => {
  for (const url of urlCache.values()) URL.revokeObjectURL(url);
  urlCache.clear();
  return run("readwrite", (store) => store.clear());
};

export async function deleteShots(ids) {
  if (!ids?.length) return;
  for (const id of ids) {
    const url = urlCache.get(id);
    if (url) URL.revokeObjectURL(url);
    urlCache.delete(id);
  }
  await run("readwrite", (store) => ids.forEach((id) => store.delete(id)));
}

// One object URL per screenshot for the lifetime of the page.
const urlCache = new Map();
export async function shotUrl(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const record = await getShot(id);
  if (!record) return null;
  if (!urlCache.has(id)) urlCache.set(id, URL.createObjectURL(record.blob));
  return urlCache.get(id);
}

export const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const dataUrlToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();
