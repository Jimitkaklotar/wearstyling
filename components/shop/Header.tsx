"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, MoonIcon, SunIcon } from "./icons";
import { useShop } from "./ShopProvider";

const LINKS = [["/#shop", "Earrings"], ["/#studio", "Design your pair"], ["/#story", "Our story"]] as const;

function flipTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("wearstyling-theme", next);
  } catch {
    /* the choice lasts until the page closes */
  }
}

export function Header() {
  const { site, count, saved, setBagOpen } = useShop();
  const [open, setOpen] = useState(false);
  const [logoOk, setLogoOk] = useState(true);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);
  return (
    <>
      {site.announcement && <p className="announce">{site.announcement}</p>}
      <header className="header container">
        <Link href="/" className="brand" aria-label="Wearstyling home">
          {site.logo && logoOk && <img src={site.logo} alt="" width={46} height={46} onError={() => setLogoOk(false)} />}
          <span>wearstyling</span>
        </Link>
        <nav className="nav" data-open={open} aria-label="Main">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
        </nav>
        <div className="tools">
          <button type="button" className="icon-btn" onClick={flipTheme} aria-label="Switch between light and dark"><SunIcon /><MoonIcon /></button>
          <Link href="/saved" className="icon-btn" aria-label={`Saved earrings, ${saved.length}`}><HeartIcon on={saved.length > 0} /></Link>
          <button type="button" className="icon-btn" onClick={() => setBagOpen(true)} aria-label={`Open bag, ${count} ${count === 1 ? "pair" : "pairs"}`}>
            <BagIcon />{count > 0 && <b>{count}</b>}
          </button>
          <button type="button" className="icon-btn menu-btn" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <CloseIcon /> : <MenuIcon />}</button>
        </div>
      </header>
    </>
  );
}
