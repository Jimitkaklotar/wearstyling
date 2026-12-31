"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Announcement } from "./Announcement";
import { BagIcon, HeartIcon } from "./icons";
import { useShop } from "./ShopProvider";
import { ThemeButton } from "./ThemeButton";

const LINKS = [
  ["/#best-loved", "menuBest", "best"], ["/#customize", "menuCustom", "customize"], ["/#collections", "menuCollections", "collections"],
  ["/#shop", "menuShop", "shop"], ["/#social", "menuSocial", "social"], ["/#about", "menuAbout", "about"],
] as const;

function Logo() {
  const { site } = useShop();
  const [ok, setOk] = useState(true);
  return (
    <Link href="/" className="logo" aria-label="Wearstyling home">
      {site.logo && ok && <img src={site.logo} alt="" onError={() => setOk(false)} />}
    </Link>
  );
}
function Wordmark() {
  const { texts } = useShop();
  return <Link href="/" className="wordmark" aria-label={`${texts.shopName} home`}><b>{texts.shopName}</b>{texts.tagline && <span>{texts.tagline}</span>}</Link>;
}
function Tools() {
  const { count, saved, setBagOpen } = useShop();
  return (
    <div className="tools">
      <ThemeButton />
      <Link href="/saved" className="icon-btn" aria-label={`Saved earrings, ${saved.length}`}><HeartIcon on={saved.length > 0} /></Link>
      <button type="button" className="bag-btn" onClick={() => setBagOpen(true)} aria-label={`Open bag, ${count} ${count === 1 ? "pair" : "pairs"}`}><BagIcon /><span>Bag</span><b>{count}</b></button>
    </div>
  );
}

export function Header() {
  const { site, texts, hidden, query, setQuery, setFilter } = useShop();
  const path = usePathname();
  const router = useRouter();
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const check = () => setSmall(scrollY > 300);
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (path === "/") document.getElementById("shop")?.scrollIntoView();
    else router.push("/#shop");
  };
  return (
    <>
      <Announcement messages={site.announcement.split("\n").map((m) => m.trim()).filter(Boolean)} />
      <header className="header">
        <div className="container header-top"><Logo /><Wordmark /><Tools /></div>
        <form className="search container" role="search" onSubmit={search}>
          <input type="search" placeholder="Search earrings" aria-label="Search earrings" value={query} onChange={(e) => { setQuery(e.target.value); setFilter("All"); }} />
          <button type="submit">Search</button>
        </form>
        <nav className="nav" aria-label="Main">
          {LINKS.filter(([, , section]) => !hidden.includes(section)).map(([href, label]) => <Link key={href} href={href}>{texts[label]}</Link>)}
        </nav>
      </header>
      {/* The small header that follows the visitor down the page */}
      <div className="mini" data-on={small} inert={!small}>
        <div className="container"><Logo /><Wordmark /><Tools /></div>
      </div>
    </>
  );
}
