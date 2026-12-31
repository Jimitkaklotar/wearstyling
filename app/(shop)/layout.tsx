import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bag } from "@/components/shop/Bag";
import { Header } from "@/components/shop/Header";
import { InstagramIcon, WhatsAppIcon } from "@/components/shop/icons";
import { Motion } from "@/components/shop/Motion";
import { MotionSwitch } from "@/components/shop/MotionSwitch";
import { ShopProvider } from "@/components/shop/ShopProvider";
import type { SectionKey } from "@/lib/texts";
import { getCatalog } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { texts: t } = await getCatalog();
  return { title: { absolute: t.seoTitle, template: "%s | Wearstyling" }, description: t.seoText };
}

const showNumber = (n: string) => (n.startsWith("91") && n.length === 12 ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : `+${n}`);

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const { products, site, texts: t, hidden } = await getCatalog();
  const on = (section: SectionKey) => !hidden.includes(section);
  const chat = `https://wa.me/${site.whatsapp}`;
  return (
    <ShopProvider catalog={{ products, site, texts: t, hidden }}>
      <Header />
      <main>{children}</main>
      <footer className="footer"><div className="container">
        <div className="footer-top">
          <Link href="/" className="footer-brand">
            {site.logo && <img src={site.logo} alt="" />}
            <span className="wordmark"><b>{t.shopName}</b>{t.tagline && <span>{t.tagline}</span>}</span>
          </Link>
          {t.footerLine && <p>{t.footerLine}</p>}
        </div>
        <div className="footer-links">
          <nav aria-label="Categories"><h3>Categories</h3>{on("collections") && <Link href="/#collections">{t.menuCollections}</Link>}{on("shop") && <Link href="/#shop">{t.menuShop}</Link>}{on("best") && <Link href="/#best-loved">{t.menuBest}</Link>}</nav>
          <nav aria-label="Useful links"><h3>Useful links</h3>{on("about") && <Link href="/#about">{t.menuAbout}</Link>}{on("social") && <Link href="/#social">{t.menuSocial}</Link>}{on("customize") && <Link href="/#customize">{t.menuCustom}</Link>}</nav>
          <div><h3>Contact us</h3>
            <a href={chat} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp {showNumber(site.whatsapp)}</a>
            <a href={`https://ig.me/m/${site.instagram}`} target="_blank" rel="noopener noreferrer"><InstagramIcon /> Instagram DM</a>
          </div>
        </div>
        <div className="footer-end">
          <span>© {new Date().getFullYear()} {t.shopName}</span>
          {t.footerNote && <span>{t.footerNote}</span>}
          <MotionSwitch place="footer" />
          <a href="#top">Back to the top ↑</a>
        </div>
      </div></footer>
      <a className="whatsapp" href={chat} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>{t.whatsappButton}</span></a>
      <Bag />
      <MotionSwitch place="float" />
      <Motion />
    </ShopProvider>
  );
}
