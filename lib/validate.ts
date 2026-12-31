import { DESIGNS, METALS, type Catalog, type Look, type Product } from "./types";

type Obj = Record<string, unknown>;
export class InvalidError extends Error {}

const fail = (message: string): never => {
  throw new InvalidError(message);
};
const obj = (v: unknown, what: string): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : fail(`${what} is missing.`));
const list = (v: unknown, what: string, max: number): unknown[] =>
  Array.isArray(v) && v.length <= max ? v : fail(`${what} can have at most ${max} items.`);
const text = (v: unknown, what: string, max: number, required = false): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) fail(`${what} is needed.`);
  if (s.length > max) fail(`${what} is too long (${max} characters at most).`);
  return s;
};
const price = (v: unknown, what: string): number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1_000_000 ? Math.round(v) : fail(`${what} needs a valid price.`);
const hex = (v: unknown, what: string): string => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fail(`${what} needs a valid colour.`));
/** Only pictures from this site or an https address. */
const image = (v: unknown): string => {
  const s = text(v, "Picture address", 500);
  return !s || /^\/(photos|renders|api\/uploads)\/[\w.-]+$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s) ? s : fail("One picture address is not valid.");
};
const images = (v: unknown, what: string, max: number) => list(v, what, max).map(image).filter(Boolean);

function look(v: unknown, name: string): Look | null {
  if (!v) return null;
  const o = obj(v, "3D design");
  const design = DESIGNS.find((d) => d === o.design) ?? fail(`${name}: choose a 3D design.`);
  const metal = METALS.find((m) => m === o.metal) ?? fail(`${name}: choose a metal.`);
  return { design, metal, primary: hex(o.primary, name), secondary: hex(o.secondary, name), mixed: !!o.mixed };
}

function product(v: unknown, categories: string[]): Product {
  const o = obj(v, "Earring");
  const name = text(o.name, "Earring name", 80, true);
  const id = text(o.id, "Earring address", 80, true);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(`${name}: the web address can only use small letters, numbers and dashes.`);
  const options = list(o.options, `${name} options`, 12).map((x) => {
    const p = obj(x, "Option");
    const n = text(p.name, `${name}: option name`, 40, true);
    return { name: n, price: price(p.price, `${name}, ${n}`), image: image(p.image) };
  });
  if (new Set(options.map((p) => p.name)).size !== options.length) fail(`${name}: two options have the same name.`);
  return {
    id, name, options,
    price: price(o.price, name),
    categories: list(o.categories, `${name} categories`, 20).filter((c): c is string => categories.includes(c as string)),
    description: text(o.description, `${name}: description`, 1000),
    image: image(o.image),
    photos: images(o.photos, `${name} photos`, 12),
    tag: text(o.tag, `${name}: label`, 30),
    bestSeller: !!o.bestSeller,
    soldOut: !!o.soldOut,
    look: look(o.look, name),
  };
}

/** Rebuilds the catalogue from scratch, so unknown or unsafe fields never reach the shop. */
export function parseCatalog(v: unknown): Catalog {
  const o = obj(v, "Shop");
  const categories = [...new Set(list(o.categories, "Categories", 30).map((c) => text(c, "Category name", 40, true)))];
  const products = list(o.products, "Earrings", 1000).map((p) => product(p, categories));
  const twice = products.find((p, i) => products.findIndex((q) => q.id === p.id) !== i);
  if (twice) fail(`${twice.name}: another earring already uses the web address "${twice.id}".`);
  const site = obj(o.site, "Shop details");
  const whatsapp = text(site.whatsapp, "WhatsApp number", 20, true).replace(/\D/g, "");
  if (whatsapp.length < 10 || whatsapp.length > 15) fail("Enter the WhatsApp number with its country code, like 91 98765 43210.");
  const instagram = text(site.instagram, "Instagram name", 31, true).replace(/^@/, "");
  if (!/^[\w.]+$/.test(instagram)) fail("The Instagram name can only use letters, numbers, dots and underscores.");
  return {
    categories, products,
    site: {
      logo: image(site.logo),
      announcement: text(site.announcement, "Top messages", 600),
      heroTitle: text(site.heroTitle, "Main heading", 80, true),
      heroText: text(site.heroText, "Main text", 240),
      storyTitle: text(site.storyTitle, "Story heading", 80),
      storyText: text(site.storyText, "Story", 2000),
      storyPhoto: image(site.storyPhoto),
      customDesign: image(site.customDesign),
      customOutfit: image(site.customOutfit),
      customResult: image(site.customResult),
      whatsapp, instagram,
    },
    gallery: list(o.gallery, "Gallery", 24).map((g) => {
      const x = obj(g, "Gallery photo");
      return { image: image(x.image), caption: text(x.caption, "Caption", 80) };
    }).filter((g) => g.image),
    messages: list(o.messages, "Written reviews", 40).map((m) => {
      const x = obj(m, "Review");
      return { name: text(x.name, "Reviewer name", 60, true), text: text(x.text, "Review", 500, true) };
    }),
    reviews: images(o.reviews, "Reviews", 40),
    updatedAt: text(o.updatedAt, "Version", 40),
  };
}
