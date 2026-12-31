import Link from "next/link";
import { BestSellers, Collection } from "@/components/shop/Collection";
import { Collections } from "@/components/shop/Collections";
import { Hero } from "@/components/shop/Hero";
import { WhatsAppIcon } from "@/components/shop/icons";
import { Reviews } from "@/components/shop/Reviews";
import { sampleMessages } from "@/lib/seed";
import type { SectionKey } from "@/lib/texts";
import { getCatalog } from "@/lib/store";

export default async function Home() {
  const { site, categories, gallery, reviews, messages, hero, texts: t, hidden } = await getCatalog();
  // Marked samples: while developing, or where SHOW_SAMPLE_REVIEWS=1 for a client preview. Gone once a real review is added.
  const sample = (process.env.NODE_ENV === "development" || process.env.SHOW_SAMPLE_REVIEWS === "1") && !messages.length && !reviews.length;
  const shown = sample ? sampleMessages : messages;
  const review = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`${t.reviewsMessage} `)}`;
  const custom = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t.customMessage)}`;
  const steps = [
    [t.customStep1, site.customDesign || "/renders/custom-design.webp"],
    [t.customStep2, site.customOutfit || "/renders/outfit.svg"],
    [t.customStep3, site.customResult || "/renders/custom-match.webp"],
  ];
  const on = (section: SectionKey) => !hidden.includes(section);
  return (
    <>
      <Hero title={site.heroTitle} text={site.heroText} button={t.heroButton} left={hero.left} right={hero.right} />
      {on("collections") && <Collections categories={categories} />}
      {on("shop") && <Collection categories={categories} />}

      {on("customize") && <section id="customize" className="custom"><div className="container">
        <div className="head reveal"><h2>{t.customTitle}</h2>{t.customText && <p>{t.customText}</p>}</div>
        <div className="sum">
          {steps.map(([name, src], i) => (
            <div key={i} className="sum-step card-rise">
              <h3>{name}</h3>
              <span className="pic" data-render={src.startsWith("/renders/")}><img src={src} alt="" loading="lazy" /></span>
              {i < 2 && <b aria-hidden="true">{i ? "=" : "+"}</b>}
            </div>
          ))}
        </div>
        <div className="custom-end reveal">
          {t.customNote && <p>{t.customNote}</p>}
          <a className="btn dark" href={custom} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {t.customButton}</a>
        </div>
      </div></section>}

      {on("best") && <BestSellers />}

      {on("promises") && <section className="promises" aria-label="Why shop with us"><ul className="container">
        <li><i aria-hidden="true">✦</i><strong>{t.promise1}</strong><span>{t.promise1Text}</span></li>
        <li><i aria-hidden="true">✳</i><strong>{t.promise2}</strong><span>{t.promise2Text}</span></li>
        <li><i aria-hidden="true">♡</i><strong>{t.promise3}</strong><span>{t.promise3Text}</span></li>
        <li><i aria-hidden="true">↗</i><strong>{t.promise4}</strong><span>{t.promise4Text}</span></li>
      </ul></section>}

      {on("reviews") && <section id="reviews" className="section reviews"><div className="container">
        <div className="head reveal"><h2>{t.reviewsTitle}</h2>{t.reviewsText && <p>{t.reviewsText}</p>}</div>
        {shown.length + reviews.length > 0 ? (
          <Reviews messages={shown} screenshots={reviews} sample={sample} />
        ) : (
          <div className="first-review reveal"><i aria-hidden="true">♡</i><p>{t.reviewsEmpty}</p></div>
        )}
        <p className="after"><a className="btn" href={review} target="_blank" rel="noopener noreferrer">{t.reviewsButton}</a></p>
      </div></section>}

      {on("social") && gallery.length > 0 && (
        <section id="social" className="section"><div className="container">
          <div className="head reveal"><h2>{t.socialTitle}</h2><p>Tag <a href={`https://www.instagram.com/${site.instagram}/`} target="_blank" rel="noopener noreferrer">@{site.instagram}</a> {t.socialText}</p></div>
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

      {on("about") && <section id="about" className="about"><div className="container">
        <div className="about-photo reveal">
          {t.aboutNote && <span className="scribble">{t.aboutNote}</span>}
          <img src={site.storyPhoto || "/photos/rooperi-1.jpg"} alt="A Wearstyling pair being worn" loading="lazy" />
        </div>
        <div className="reveal">
          <h2>{site.storyTitle}</h2>
          {site.storyText.split(/\n+/).filter(Boolean).map((t) => <p key={t}>{t}</p>)}
          <Link className="btn ghost" href="/#shop">{t.aboutButton}</Link>
        </div>
      </div></section>}
    </>
  );
}
