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

/** Marked "Sample". Shown while developing, or on a client preview with SHOW_SAMPLE_REVIEWS=1, until real reviews exist. */
export const sampleMessages: Catalog["messages"] = Array.from({ length: 6 }, (_, i) => ({
  name: `Customer ${i + 1}`,
  text: [
    "Your first customer's message goes here.",
    "A short review looks like this.",
    "A longer review looks like this one, so you can see how two or three sentences sit in the card. The card grows to fit them.",
    "Add real messages in the shop manager, under Photos and reviews.",
    "Ask customers on WhatsApp if you may share their words.",
    "These samples disappear once you add a real review.",
  ][i],
}));

/** Shown until the shop manager saves for the first time. Taken from the live Wearstyling catalogue. */
export const seed: Catalog = {
  categories: ["Florals", "Everyday", "Party"],
  products,
  site: {
    logo: "/photos/logo.png",
    announcement: [
      "Wear your mood, one pretty pair at a time ✨",
      "Handmade with love, made to match you 💜",
      "New outfit? Let your earrings say hello 🌸",
      "Order easily on WhatsApp or Instagram 💬",
    ].join("\n"),
    heroTitle: "Handmade, Lightweight, Stylish & Customisable",
    heroText: "",
    storyTitle: "A little story about us.",
    storyText:
      "Every Wearstyling pair is finished by hand. That is why we can change a colour, swap a bead, or match the exact pink of your dupatta.\n\nTell us what you're wearing and we'll make something to go with it.",
    storyPhoto: "",
    customDesign: "",
    customOutfit: "",
    customResult: "",
    whatsapp: "918799688034",
    instagram: "wearstyling._",
  },
  gallery: [
    { image: "/renders/meadow.webp", caption: "Little Blooms, Big Mood" },
    { image: "/renders/daisy.webp", caption: "Your Everyday Plus One" },
    { image: "/renders/sunset.webp", caption: "Made for the Plot" },
    { image: "/renders/pearl.webp", caption: "Soft Girl Things" },
  ],
  messages: [],
  reviews: [],
  updatedAt: "",
};
