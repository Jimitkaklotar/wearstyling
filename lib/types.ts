import type { SectionKey, Texts } from "./texts";

export const DESIGNS = ["jhumka", "bloom", "daisy", "leaf", "pearl", "halo", "confetti"] as const;
export type Design = (typeof DESIGNS)[number];
export const DESIGN_NAMES: Record<Design, string> = {
  jhumka: "Mirror jhumka",
  bloom: "Bloom",
  daisy: "Daisy hoop",
  leaf: "Painted leaf",
  pearl: "Pearl drop",
  halo: "Halo",
  confetti: "Confetti drop",
};

export const METALS = ["gold", "silver", "rose"] as const;
export type Metal = (typeof METALS)[number];
export const METAL_NAMES: Record<Metal, string> = { gold: "Gold", silver: "Silver", rose: "Rose gold" };

/** Everything the 3D model needs to draw a pair. */
export type Look = {
  design: Design;
  primary: string;
  secondary: string;
  metal: Metal;
  /** Swap the two colours on the second earring. */
  mixed?: boolean;
};

export const BEADS = { pearl: "Pearls", stone: "Stones, silver", goldstone: "Stones, gold", gold: "Gold beads", wire: "Gold wire", silverwire: "Silver wire" } as const;
/** What was traced over the photo. Numbers go x, y, x, y… and one unit is the height of the cut-out picture. */
export type Parts = {
  mirrors: number[][];
  /** Bells and other parts that are round all the way. */
  rounds: number[][];
  beads: { kind: keyof typeof BEADS; size: number; line: number[] }[];
};

/** A 3D pair made from a photo of the real earring. */
export type Model = {
  /** The earring cut out of its photo. */
  image: string;
  /** The photo shows both earrings. */
  pair: boolean;
  /** How thick the flat parts are. */
  depth: number;
  parts?: Parts;
};

export type Option = { name: string; price: number; image: string; model?: Model | null };

export type Product = {
  id: string;
  name: string;
  price: number;
  /** The price before a discount; shown crossed out when it is above `price`. */
  was?: number;
  categories: string[];
  description: string;
  image: string;
  photos: string[];
  tag: string;
  bestSeller: boolean;
  soldOut: boolean;
  options: Option[];
  look: Look | null;
  /** Used instead of `look` when set. */
  model?: Model | null;
};

export type Catalog = {
  categories: string[];
  products: Product[];
  site: {
    logo: string;
    /** One message per line; the shop shows them in turn. */
    announcement: string;
    heroTitle: string;
    heroText: string;
    storyTitle: string;
    storyText: string;
    storyPhoto: string;
    customDesign: string;
    customOutfit: string;
    customResult: string;
    whatsapp: string;
    instagram: string;
  };
  gallery: { image: string; caption: string }[];
  /** Reviews typed in as text. */
  messages: { name: string; text: string }[];
  /** Reviews as screenshots. */
  reviews: string[];
  /** The two 3D pairs at the top of the home page. */
  hero: { left: Look; right: Look };
  /** Every fixed line of text; see lib/texts.ts. */
  texts: Texts;
  /** Home page sections that are switched off. */
  hidden: SectionKey[];
  updatedAt: string;
};

/** A price of 0 means the shop has not set one yet. */
/** Whole-number discount, or 0 when there is none to show. */
export const discount = (p: Pick<Product, "price" | "was">) => (p.price > 0 && (p.was ?? 0) > p.price ? Math.max(1, Math.floor((1 - p.price / p.was!) * 100)) : 0);
export const formatPrice = (n: number) => (n > 0 ? `₹${n.toLocaleString("en-IN")}` : "Ask for price");
