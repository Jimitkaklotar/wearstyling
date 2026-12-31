/** Every fixed line of text on the shop. The manager's "Page text" screen is built from this list. */
type Field = { label: string; text: string; max?: number; long?: boolean; optional?: boolean };
const f = (label: string, text: string, extra: Partial<Field> = {}): Field => ({ label, text, ...extra });

export const TEXT_GROUPS = {
  "Name and menu": {
    shopName: f("Shop name", "wearstyling", { max: 24 }),
    tagline: f("Line under the name", "Style your way", { max: 40, optional: true }),
    menuBest: f("Menu: best sellers", "Bestsellers", { max: 24 }),
    menuCustom: f("Menu: customise", "Customise", { max: 24 }),
    menuCollections: f("Menu: collections", "Collections", { max: 24 }),
    menuShop: f("Menu: all earrings", "All earrings", { max: 24 }),
    menuSocial: f("Menu: gallery", "Our world", { max: 24 }),
    menuAbout: f("Menu: story", "Our story", { max: 24 }),
  },
  "Top of the page": {
    heroButton: f("Button", "Shop Now", { max: 30 }),
  },
  "Explore collections": {
    collectionsTitle: f("Heading", "Explore collections"),
    collectionsText: f("Text", "Pick a mood and meet your next favourite pair.", { optional: true }),
    collectionsLink: f("Link under each picture", "Browse the edit", { max: 30 }),
  },
  "Latest creations": {
    shopTitle: f("Heading", "Latest creations"),
    shopText: f("Text", "Handmade in small batches, picked with a whole lot of love.", { optional: true }),
    shopAll: f("Button that shows everything", "All the good stuff", { max: 30 }),
  },
  "How to customise": {
    customTitle: f("Heading", "How to customise your earrings"),
    customText: f("Text", "Send us your style and outfit, and we will make earrings to match.", { optional: true }),
    customStep1: f("Step 1", "Choose any design", { max: 40 }),
    customStep2: f("Step 2", "Send your outfit photo", { max: 40 }),
    customStep3: f("Step 3", "Get your dream earring", { max: 40 }),
    customNote: f("Line under the pictures", "Your order will be confirmed via WhatsApp or Instagram DM, whichever you prefer!", { optional: true }),
    customButton: f("Button", "Customise on WhatsApp", { max: 40 }),
    customMessage: f("Message it starts on WhatsApp", "Hi Wearstyling! I'd like to customise a pair of earrings to match my outfit.", { long: true }),
  },
  "Best sellers": {
    bestTitle: f("Heading", "Best sellers"),
    bestText: f("Text", "The pairs getting all the love.", { optional: true }),
    bestButton: f("Button", "Explore every pair", { max: 40 }),
  },
  "Four promises": {
    promise1: f("Promise 1", "Handmade quality", { max: 40 }),
    promise1Text: f("Promise 1, small text", "Finished by hand", { optional: true }),
    promise2: f("Promise 2", "Made with care", { max: 40 }),
    promise2Text: f("Promise 2, small text", "Little details, lots of love", { optional: true }),
    promise3: f("Promise 3", "Small-batch finds", { max: 40 }),
    promise3Text: f("Promise 3, small text", "Picked for your own kind of style", { optional: true }),
    promise4: f("Promise 4", "Easy to order", { max: 40 }),
    promise4Text: f("Promise 4, small text", "Talk with us on WhatsApp or Instagram", { optional: true }),
  },
  "Customer reviews": {
    reviewsTitle: f("Heading", "Customer reviews"),
    reviewsText: f("Text", "Messages from people wearing Wearstyling.", { optional: true }),
    reviewsEmpty: f("Card shown before the first review", "Wearing a Wearstyling pair? Your message could be the first one here.", { long: true }),
    reviewsButton: f("Button", "Share your review", { max: 40 }),
    reviewsMessage: f("Message it starts on WhatsApp", "Hi Wearstyling! Here is my review:", { long: true }),
  },
  "Social gallery": {
    socialTitle: f("Heading", "Our social gallery"),
    socialText: f("Text after your Instagram name", "to be part of our little corner of the internet.", { optional: true }),
  },
  "Our story": {
    aboutNote: f("Handwritten note on the photo", "made with ♡", { max: 30, optional: true }),
    aboutButton: f("Button", "Find a pair to love", { max: 40 }),
  },
  "Bottom of the page": {
    footerLine: f("Line beside the logo", "Little things, lovely feelings. ♡", { optional: true }),
    footerNote: f("Small line at the end", "Handmade with love. Orders confirmed on WhatsApp.", { optional: true }),
    whatsappButton: f("Floating WhatsApp button", "WhatsApp us", { max: 24 }),
  },
  "Google and share links": {
    seoTitle: f("Page title", "Wearstyling | Handmade earrings, made to match", { max: 70 }),
    seoText: f("Description", "Handmade, lightweight earrings, customised to match your outfit. Order on WhatsApp or Instagram.", { long: true, max: 200 }),
  },
} satisfies Record<string, Record<string, Field>>;

type Groups = typeof TEXT_GROUPS;
export type TextKey = { [G in keyof Groups]: keyof Groups[G] }[keyof Groups] & string;
export type Texts = Record<TextKey, string>;
export const TEXT_FIELDS = Object.assign({}, ...Object.values(TEXT_GROUPS)) as Record<TextKey, Field>;
export const defaultTexts = Object.fromEntries(Object.entries(TEXT_FIELDS).map(([k, v]) => [k, v.text])) as Texts;

/** Parts of the home page that can be switched off. */
export const SECTIONS = {
  collections: "Explore collections", shop: "Latest creations", customize: "How to customise", best: "Best sellers",
  promises: "Four promises", reviews: "Customer reviews", social: "Social gallery", about: "Our story",
  product3d: "3D on earring pages",
} as const;
export type SectionKey = keyof typeof SECTIONS;
