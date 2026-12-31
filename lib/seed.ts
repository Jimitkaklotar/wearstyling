import type { Catalog, Product } from "./types";

const base = { photos: [], description: "", soldOut: false, options: [], tag: "" };

const products: Product[] = [
  {
    ...base, id: "rooperi-jhumka", name: "Rooperi Jhumka", price: 499, categories: ["Party"], tag: "New", bestSeller: false,
    description: "A flower stud, a square mirror and a bell that swings when you do.",
    image: "/photos/rooperi-1.jpg", photos: [],
    options: [
      { name: "Mital", price: 399, image: "" },
      { name: "Jhumka", price: 899, image: "" },
    ],
    look: { design: "jhumka", primary: "#ec3f82", secondary: "#f6b3cb", metal: "gold" },
  },
  {
    ...base, id: "meadow", name: "Meadow Muse", price: 499, categories: ["Florals"], tag: "A little favourite", bestSeller: true,
    description: "One lilac bloom, one sage. Not quite matching, on purpose.",
    image: "/renders/meadow.webp",
    look: { design: "bloom", primary: "#b48bd6", secondary: "#a9c79a", metal: "gold", mixed: true },
  },
  {
    ...base, id: "daisy", name: "Daisy Daydream", price: 399, categories: ["Everyday"], tag: "Easy does it", bestSeller: true,
    description: "White daisies on a small hoop, for kurtas, denim and everything between.",
    image: "/renders/daisy.webp",
    look: { design: "daisy", primary: "#fffaf2", secondary: "#f2b93b", metal: "gold" },
  },
  {
    ...base, id: "sunset", name: "Sunset Sweetheart", price: 599, categories: ["Party"], tag: "Main character", bestSeller: true,
    description: "Painted leaves in dusk pink and violet, edged with metal.",
    image: "/renders/sunset.webp",
    look: { design: "leaf", primary: "#d9618c", secondary: "#8a63bd", metal: "gold", mixed: true },
  },
  {
    ...base, id: "pearl", name: "Pearl & Petal", price: 549, categories: ["Florals"], tag: "Made to keep", bestSeller: true,
    description: "A lilac petal with one long pearl-look drop beneath it.",
    image: "/renders/pearl.webp",
    look: { design: "pearl", primary: "#b48bd6", secondary: "#fbf3ee", metal: "gold" },
  },
  {
    ...base, id: "lilac", name: "Lilac Little Things", price: 349, categories: ["Everyday"], tag: "Everyday lovely", bestSeller: false,
    description: "A small lilac stone held inside a fine hoop.",
    image: "/renders/lilac.webp",
    look: { design: "halo", primary: "#a77bd0", secondary: "#f1c15b", metal: "gold" },
  },
  {
    ...base, id: "confetti", name: "Confetti Club", price: 649, categories: ["Party"], tag: "Party of one", bestSeller: false,
    description: "Drops, diamonds and dots, in two colours that never sit still.",
    image: "/renders/confetti.webp",
    look: { design: "confetti", primary: "#b48bd6", secondary: "#ef9a8d", metal: "gold", mixed: true },
  },
];

/** Shown until the shop manager saves for the first time. Taken from the live Wearstyling catalogue. */
export const seed: Catalog = {
  categories: ["Florals", "Everyday", "Party"],
  products,
  studio: {
    price: 499,
    colours: [
      { name: "Rani pink", hex: "#e0337a" },
      { name: "Sindoor red", hex: "#c8202f" },
      { name: "Haldi yellow", hex: "#f0ac1f" },
      { name: "Mehndi green", hex: "#6f8b3a" },
      { name: "Peacock", hex: "#0f7f86" },
      { name: "Royal blue", hex: "#2f4fb0" },
      { name: "Lilac", hex: "#b48bd6" },
      { name: "Ivory", hex: "#fbf3e6" },
      { name: "Black", hex: "#2a2430" },
    ],
  },
  site: {
    logo: "/photos/logo.png",
    announcement: "Handmade in small batches. Order on WhatsApp or Instagram.",
    heroTitle: "Wear your colours all the way up.",
    heroText: "Handmade, lightweight earrings, coloured to match the outfit you already love.",
    storyTitle: "Small batches, steady hands.",
    storyText:
      "Every Wearstyling pair is finished by hand. That is why we can change a colour, swap a bead, or match the exact pink of your dupatta.\n\nTell us what you're wearing and we'll make something to go with it.",
    storyPhoto: "",
    whatsapp: "918799688034",
    instagram: "wearstyling._",
  },
  gallery: [],
  reviews: [],
  updatedAt: "",
};
