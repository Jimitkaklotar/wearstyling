"use client";
import { seed } from "@/lib/seed";
import type { Catalog } from "@/lib/types";

const drawing = (src: string) => src.startsWith("/renders/");

/** What still needs the shop's own photos and words. */
export function Start({ shop, open, onDeleteDrawings }: { shop: Catalog; onDeleteDrawings: () => void; open: (tab: "Earrings" | "Photos and reviews" | "Shop details") => void }) {
  const noPhoto = shop.products.filter((p) => !p.image || drawing(p.image));
  const noPrice = shop.products.filter((p) => !p.price);
  const reviews = shop.messages.length + shop.reviews.length;
  const drawings = shop.gallery.filter((g) => drawing(g.image)).length;
  const jobs = [
    { done: shop.products.length > 0 && !noPhoto.length, text: noPhoto.length ? `${noPhoto.length} of ${shop.products.length} earrings still use a drawing. Add real photos, or delete the ones you don't sell: ${noPhoto.map((p) => p.name).join(", ")}.` : shop.products.length ? "Every earring has a real photo." : "Add your first earring.", tab: "Earrings" as const, wipe: noPhoto.length > 0 },
    { done: !noPrice.length, text: noPrice.length ? `${noPrice.length} ${noPrice.length === 1 ? "earring has" : "earrings have"} no price yet, so the shop shows "Ask for price": ${noPrice.map((p) => p.name).join(", ")}.` : "Every earring has a price.", tab: "Earrings" as const },
    { done: reviews >= 4, text: reviews >= 4 ? `${reviews} customer reviews are showing.` : `${reviews} real customer reviews so far. Add at least 4, so they move in a loop.`, tab: "Photos and reviews" as const },
    { done: shop.gallery.length > 0 && !drawings, text: drawings ? `${drawings} pictures in the social gallery are drawings. Replace them with real photos.` : shop.gallery.length ? "The social gallery uses real photos." : "Add photos to the social gallery.", tab: "Photos and reviews" as const },
    { done: !!(shop.site.customDesign && shop.site.customOutfit && shop.site.customResult), text: shop.site.customDesign && shop.site.customOutfit && shop.site.customResult ? "How to customise uses your own photos." : "Add your own three photos for How to customise: a design, an outfit, and the matching pair.", tab: "Photos and reviews" as const },
    { done: shop.site.storyText !== seed.site.storyText, text: shop.site.storyText !== seed.site.storyText ? "Our story is in your own words." : "Our story is still example text. Write your own.", tab: "Shop details" as const },
  ];
  const left = jobs.filter((j) => !j.done).length;
  return (
    <>
      <p className="lead">{left ? `${left} ${left === 1 ? "thing" : "things"} left before the shop shows only real content.` : "Everything on the shop is your own content."}</p>
      <ul className="m-jobs">{jobs.map((j) => (
        <li key={j.text} data-done={j.done}><i aria-hidden="true">{j.done ? "✓" : ""}</i><p>{j.done && <span className="sr">Done: </span>}{j.text}</p>{!j.done && <span className="m-row-btns">{"wipe" in j && j.wipe && <button type="button" className="text-btn danger" onClick={() => confirm(`Delete these ${noPhoto.length} earrings? They leave the shop when you save.`) && onDeleteDrawings()}>Delete them</button>}<button type="button" className="m-btn" onClick={() => open(j.tab)}>Open</button></span>}</li>
      ))}</ul>
    </>
  );
}
