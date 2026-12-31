import Link from "next/link";
import { Collection } from "@/components/shop/Collection";
import { HeroStory } from "@/components/shop/HeroStory";
import { Moods } from "@/components/shop/Moods";
import { Ribbon } from "@/components/shop/Ribbon";
import { Studio } from "@/components/shop/Studio";
import { getCatalog } from "@/lib/store";
import { formatPrice } from "@/lib/types";

export default async function Home() {
  const { site, categories, products, studio, gallery, reviews } = await getCatalog();
  // The first earring with a real photo gets the large feature
  const star = products.find((p) => p.image && !p.image.startsWith("/renders/") && !p.soldOut);
  const review = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi Wearstyling! Here is my review: ")}`;
  return (
    <>
      <HeroStory title={site.heroTitle} text={site.heroText} />
      <Ribbon />
      <Moods categories={categories} />
      {star && (
        <section className="feature container" data-scroll>
          <div className="feature-pic"><img src={star.image} alt={`${star.name}, worn`} loading="lazy" /></div>
          <div className="feature-copy reveal">
            <h2>The world can stay grey. Your earrings shouldn&apos;t.</h2>
            <p>{star.name}, {formatPrice(star.price)}. {star.description}</p>
            <Link className="btn dark" href={`/earrings/${star.id}`}>See this pair</Link>
          </div>
        </section>
      )}
      <Collection categories={categories} />
      <Studio studio={studio} />
      <section className="steps"><div className="container">
        <h2 className="reveal">From your wardrobe to your ears</h2>
        <ol>
          <li className="reveal"><h3>Choose a design</h3><p>Start from a pair in the shop, or build one in the studio.</p></li>
          <li className="reveal"><h3>Send your outfit</h3><p>Share a photo on WhatsApp or Instagram and we&apos;ll match the colours.</p></li>
          <li className="reveal"><h3>Wear your pair</h3><p>We confirm the details in the chat, then make it by hand.</p></li>
        </ol>
</div></section>

      {reviews.length > 0 && (
        <section className="reviews"><div className="container">
          <h2 className="reveal">Straight from our messages</h2>
          <div className="strip" tabIndex={0} role="region" aria-label="Customer reviews">
            {reviews.map((src, i) => <img key={src} src={src} alt={`Customer review ${i + 1}`} loading="lazy" />)}
          </div>
          <a className="text-btn" href={review} target="_blank" rel="noopener noreferrer">Share your review</a>
</div></section>
      )}

      <section id="story" className="about"><div className="container">
        <div className="about-pics">
          <span className="arch about-pic" data-scroll><img src={site.storyPhoto || "/renders/meadow.webp"} alt={site.storyPhoto ? "Wearstyling" : ""} loading="lazy" data-render={!site.storyPhoto} /></span>
          <span className="arch about-small" aria-hidden="true"><img src="/renders/confetti.webp" alt="" loading="lazy" data-render="true" /></span>
        </div>
        <div className="reveal">
          <h2>{site.storyTitle}</h2>
          {site.storyText.split(/\n+/).filter(Boolean).map((t) => <p key={t}>{t}</p>)}
        </div>
</div></section>

      {gallery.length > 0 && (
        <section className="wall"><div className="container">
          <h2 className="reveal">Worn by you</h2>
          <div className="wall-grid">
            {gallery.map((g, i) => <figure key={g.image + i} className="reveal"><img src={g.image} alt={g.caption || "Wearstyling earrings"} loading="lazy" />{g.caption && <figcaption>{g.caption}</figcaption>}</figure>)}
          </div>
          <p>Tag <a href={`https://www.instagram.com/${site.instagram}/`} target="_blank" rel="noopener noreferrer">@{site.instagram}</a> to join the wall.</p>
</div></section>
      )}
    </>
  );
}
