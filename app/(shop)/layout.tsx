import Link from "next/link";
import type { ReactNode } from "react";
import { Bag } from "@/components/shop/Bag";
import { Header } from "@/components/shop/Header";
import { MotionSwitch } from "@/components/shop/MotionSwitch";
import { Motion } from "@/components/shop/Motion";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { getCatalog } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const { products, site, studio } = await getCatalog();
  const chat = `https://wa.me/${site.whatsapp}`;
  return (
    <ShopProvider catalog={{ products, site, studio }}>
      <Header />
      <main>{children}</main>
      <footer className="footer" data-scroll>
        <div className="container">
        <div className="hooks" aria-hidden="true">
          {["pearl", "sunset", "lilac", "rooperi-jhumka", "confetti", "meadow", "daisy"].map((id) => <img key={id} src={`/renders/${id}.webp`} alt="" loading="lazy" />)}
        </div>
        <h2><span>Got the outfit?</span> <span>Let&apos;s find its earrings.</span></h2>
        <div className="row">
          <a className="btn dark" href={chat} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
          <a className="btn line" href={`https://www.instagram.com/${site.instagram}/`} target="_blank" rel="noopener noreferrer">@{site.instagram}</a>
        </div>
        <div className="footer-end">
          <nav aria-label="Footer">
            <Link href="/#shop">Earrings</Link><Link href="/#studio">Design your pair</Link><Link href="/#story">Our story</Link><Link href="/saved">Saved</Link><MotionSwitch place="footer" />
          </nav>
          <span>© {new Date().getFullYear()} Wearstyling</span>
        </div>
        </div>
        <p className="giant" aria-hidden="true">wearstyling</p>
      </footer>
      <Bag />
      <MotionSwitch place="float" />
      <Motion />
    </ShopProvider>
  );
}
