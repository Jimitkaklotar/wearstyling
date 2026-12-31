import Link from "next/link";
import type { ReactNode } from "react";
import { Bag } from "@/components/shop/Bag";
import { Header } from "@/components/shop/Header";
import { InstagramIcon, WhatsAppIcon } from "@/components/shop/icons";
import { Motion } from "@/components/shop/Motion";
import { MotionSwitch } from "@/components/shop/MotionSwitch";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { getCatalog } from "@/lib/store";

export const dynamic = "force-dynamic";

const showNumber = (n: string) => (n.startsWith("91") && n.length === 12 ? `+91 ${n.slice(2, 7)} ${n.slice(7)}` : `+${n}`);

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const { products, site } = await getCatalog();
  const chat = `https://wa.me/${site.whatsapp}`;
  return (
    <ShopProvider catalog={{ products, site }}>
      <Header />
      <main>{children}</main>
      <footer className="footer"><div className="container">
        <div className="footer-top">
          <Link href="/" className="footer-brand">
            {site.logo && <img src={site.logo} alt="" />}
            <span className="wordmark"><b>wearstyling</b><span>Style your way</span></span>
          </Link>
          <p>Little things, lovely feelings. <span aria-hidden="true">♡</span></p>
        </div>
        <div className="footer-links">
          <nav aria-label="Categories"><h3>Categories</h3><Link href="/#collections">Collections</Link><Link href="/#shop">All earrings</Link><Link href="/#best-loved">Best sellers</Link></nav>
          <nav aria-label="Useful links"><h3>Useful links</h3><Link href="/#about">Our story</Link><Link href="/#social">Gallery</Link><Link href="/#customize">Customise</Link></nav>
          <div><h3>Contact us</h3>
            <a href={chat} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp {showNumber(site.whatsapp)}</a>
            <a href={`https://ig.me/m/${site.instagram}`} target="_blank" rel="noopener noreferrer"><InstagramIcon /> Instagram DM</a>
          </div>
        </div>
        <div className="footer-end">
          <span>© {new Date().getFullYear()} Wearstyling</span>
          <span>Handmade with love. Orders confirmed on WhatsApp.</span>
          <MotionSwitch place="footer" />
          <a href="#top">Back to the top ↑</a>
        </div>
      </div></footer>
      <a className="whatsapp" href={chat} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>WhatsApp us</span></a>
      <Bag />
      <MotionSwitch place="float" />
      <Motion />
    </ShopProvider>
  );
}
