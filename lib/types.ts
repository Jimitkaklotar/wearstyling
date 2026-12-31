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

export type Option = { name: string; price: number; image: string };

export type Product = {
  id: string;
  name: string;
  price: number;
  categories: string[];
  description: string;
  image: string;
  photos: string[];
  tag: string;
  bestSeller: boolean;
  soldOut: boolean;
  options: Option[];
  look: Look | null;
};

export type Colour = { name: string; hex: string };

export type Catalog = {
  categories: string[];
  products: Product[];
  studio: { price: number; colours: Colour[] };
  site: {
    logo: string;
    announcement: string;
    heroTitle: string;
    heroText: string;
    storyTitle: string;
    storyText: string;
    storyPhoto: string;
    whatsapp: string;
    instagram: string;
  };
  gallery: { image: string; caption: string }[];
  reviews: string[];
  updatedAt: string;
};

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;
