import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Binary, MongoClient } from "mongodb";
import { seed } from "./seed";
import type { Catalog } from "./types";

/*
 * Two places to keep the shop:
 *   MONGODB_URI set   -> MongoDB (needed on Vercel)
 *   MONGODB_URI empty -> the "data" folder in this project (your own computer or a VPS)
 */
// Ignored until the real password is in place of PASSWORD_HERE
const uri = process.env.MONGODB_URI?.includes("PASSWORD_HERE") ? "" : process.env.MONGODB_URI;
const folder = path.join(process.cwd(), "data");
const file = path.join(folder, "catalog.json");

type CatalogDoc = Catalog & { _id: string };
type UploadDoc = { _id: string; type: string; data: Binary };
type LoginDoc = { _id: string; username: string; hash: string };
type Upload = { type: string; data: Buffer };

const cache = globalThis as unknown as { wsMongo?: Promise<MongoClient> };
async function db() {
  cache.wsMongo ??= new MongoClient(uri!, { serverSelectionTimeoutMS: 8000 }).connect().then((client) => {
    console.log("✅ MongoDB connected");
    return client;
  }).catch((error) => {
    cache.wsMongo = undefined; // try again on the next request
    console.error("❌ MongoDB connection error:", error.message);
    throw error;
  });
  return (await cache.wsMongo).db(process.env.MONGODB_DB || "wearstyling_next");
}

/** The manager login kept in the database by "npm run setup", shared by every copy of the site. */
export async function getLogin(): Promise<{ username: string; hash: string } | null> {
  if (!uri) return null;
  const doc = await (await db()).collection<LoginDoc>("settings").findOne({ _id: "login" });
  return doc && typeof doc.username === "string" && typeof doc.hash === "string" ? { username: doc.username, hash: doc.hash } : null;
}

/** Where saving goes. "none" means nothing can be saved, as on Vercel without a database. */
export const storage = (): "database" | "folder" | "none" => (uri ? "database" : process.env.VERCEL ? "none" : "folder");

export class StaleError extends Error {}

/** Fills in details that a shop saved by an older version does not have yet. */
const complete = (catalog: Catalog): Catalog => ({
  ...seed, ...catalog, site: { ...seed.site, ...catalog.site }, hero: { ...seed.hero, ...catalog.hero }, texts: { ...seed.texts, ...catalog.texts },
});

export async function getCatalog(): Promise<Catalog> {
  if (uri) {
    const doc = await (await db()).collection<CatalogDoc>("catalog").findOne({ _id: "shop" });
    if (!doc) return seed;
    const { _id, ...catalog } = doc;
    return complete(catalog);
  }
  try {
    return complete(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return seed;
    throw error;
  }
}

/** Saves only if nobody else saved since `catalog.updatedAt`. */
export async function saveCatalog(catalog: Catalog): Promise<Catalog> {
  const next = { ...catalog, updatedAt: new Date().toISOString() };
  if (uri) {
    const shops = (await db()).collection<CatalogDoc>("catalog");
    if (!catalog.updatedAt) {
      try {
        await shops.insertOne({ _id: "shop", ...next });
      } catch (error) {
        if ((error as { code?: number }).code === 11000) throw new StaleError();
        throw error;
      }
    } else {
      const done = await shops.replaceOne({ _id: "shop", updatedAt: catalog.updatedAt }, next);
      if (!done.matchedCount) throw new StaleError();
    }
    return next;
  }
  if ((await getCatalog()).updatedAt !== catalog.updatedAt) throw new StaleError();
  await mkdir(folder, { recursive: true });
  await writeFile(`${file}.tmp`, JSON.stringify(next, null, 2));
  await rename(`${file}.tmp`, file);
  return next;
}

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function saveUpload(ext: "jpg" | "png" | "webp", data: Buffer) {
  const id = `${randomBytes(12).toString("hex")}.${ext}`;
  if (uri) {
    await (await db()).collection<UploadDoc>("uploads").insertOne({ _id: id, type: TYPES[ext], data: new Binary(data) });
  } else {
    await mkdir(path.join(folder, "uploads"), { recursive: true });
    await writeFile(path.join(folder, "uploads", id), data);
  }
  return `/api/uploads/${id}`;
}

export async function getUpload(id: string): Promise<Upload | null> {
  if (!/^[0-9a-f]{24}\.(jpg|png|webp)$/.test(id)) return null;
  if (uri) {
    const doc = await (await db()).collection<UploadDoc>("uploads").findOne({ _id: id });
    return doc ? { type: doc.type, data: Buffer.from(doc.data.buffer) } : null;
  }
  try {
    return { type: TYPES[id.split(".")[1]], data: await readFile(path.join(folder, "uploads", id)) };
  } catch {
    return null;
  }
}
