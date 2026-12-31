import Link from "next/link";
import { BestSellers, Collection } from "@/components/shop/Collection";
import { Collections } from "@/components/shop/Collections";
import { Hero } from "@/components/shop/Hero";
import { WhatsAppIcon } from "@/components/shop/icons";
import { Reviews } from "@/components/shop/Reviews";
import { sampleMessages } from "@/lib/seed";
import { getCatalog } from "@/lib/store";

export default async function Home() {
  const { site, categories, gallery, reviews, messages } = await getCatalog();
  // Marked samples: while developing, or where SHOW_SAMPLE_REVIEWS=1 for a client preview. Gone once a real review is added.
  const sample = (process.env.NODE_ENV === "development" || process.env.SHOW_SAMPLE_REVIEWS === "1") && !messages.length && !reviews.length;
  const shown = sample ? sampleMessages : messages;
  const review = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi Wearstyling! Here is my review: ")}`;
  const custom = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi Wearstyling! I'd like to customise a pair of earrings to match my outfit.")}`;
  const steps = [
    ["Choose any design", site.customDesign || "/renders/custom-design.webp"],
    ["Send your outfit photo", site.customOutfit || "/renders/outfit.svg"],
    ["Get your dream earring", site.customResult || "/renders/custom-match.webp"],
  ];
  return (
    <>
      <Hero title={site.heroTitle} text={site.heroText} />
      <Collections categories={categories} />
      <Collection categories={categories} />

      <section id="customize" className="custom"><div className="container">
        <div className="head reveal"><h2>How to customise your earrings</h2><p>Send us your style and outfit, and we will make earrings to match.</p></div>
        <div className="sum">
          {steps.map(([name, src], i) => (
            <div key={name} className="sum-step card-rise">
              <h3>{name}</h3>
              <span className="pic" data-render={src.startsWith("/renders/")}><img src={src} alt="" loading="lazy" /></span>
              {i < 2 && <b aria-hidden="true">{i ? "=" : "+"}</b>}
            </div>
          ))}
        </div>
        <div className="custom-end reveal">
          <p>Your order will be confirmed via WhatsApp or Instagram DM, whichever you prefer!</p>
          <a className="btn dark" href={custom} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Customise on WhatsApp</a>
        </div>
      </div></section>

      <BestSellers />

      <section className="promises" aria-label="The Wearstyling difference"><ul className="container">
        <li><i aria-hidden="true">✦</i><strong>Handmade quality</strong><span>Finished by hand</span></li>
        <li><i aria-hidden="true">✳</i><strong>Made with care</strong><span>Little details, lots of love</span></li>
        <li><i aria-hidden="true">♡</i><strong>Small-batch finds</strong><span>Picked for your own kind of style</span></li>
        <li><i aria-hidden="true">↗</i><strong>Easy to order</strong><span>Talk with us on WhatsApp or Instagram</span></li>
      </ul></section>

      <section id="reviews" className="section reviews"><div className="container">
        <div className="head reveal"><h2>Customer reviews</h2><p>Messages from people wearing Wearstyling.</p></div>
        {shown.length + reviews.length > 0 ? (
          <Reviews messages={shown} screenshots={reviews} sample={sample} />
        ) : (
          <div className="first-review reveal"><i aria-hidden="true">♡</i><p>Wearing a Wearstyling pair? Your message could be the first one here.</p></div>
        )}
        <p className="after"><a className="btn" href={review} target="_blank" rel="noopener noreferrer">Share your review</a></p>
      </div></section>

      {gallery.length > 0 && (
        <section id="social" className="section"><div className="container">
          <div className="head reveal"><h2>Our social gallery</h2><p>Tag <a href={`https://www.instagram.com/${site.instagram}/`} target="_blank" rel="noopener noreferrer">@{site.instagram}</a> to be part of our little corner of the internet.</p></div>
          <div className="social">
            {gallery.map((g, i) => (
              <a key={g.image + i} href="#shop" className="card-rise">
                <span className="pic" data-render={g.image.startsWith("/renders/")}><img src={g.image} alt={g.caption || "Wearstyling earrings"} loading="lazy" /></span>
                {g.caption && <span className="caption">{g.caption}</span>}
              </a>
            ))}
          </div>
        </div></section>
      )}

      <section id="about" className="about"><div className="container">
        <div className="about-photo reveal">
          <span className="scribble" aria-hidden="true">made with ♡</span>
          <img src={site.storyPhoto || "/photos/rooperi-1.jpg"} alt="A Wearstyling pair being worn" loading="lazy" />
        </div>
        <div className="reveal">
          <h2>{site.storyTitle}</h2>
          {site.storyText.split(/\n+/).filter(Boolean).map((t) => <p key={t}>{t}</p>)}
          <Link className="btn ghost" href="/#shop">Find a pair to love</Link>
        </div>
      </div></section>
    </>
  );
}
