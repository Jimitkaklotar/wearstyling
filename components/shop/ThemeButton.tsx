"use client";
import { MoonIcon, SunIcon } from "./icons";

export function ThemeButton() {
  const flip = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("wearstyling-theme", next);
    } catch {
      /* the choice lasts until the page closes */
    }
  };
  return <button type="button" className="icon-btn" onClick={flip} aria-label="Switch between light and dark"><SunIcon /><MoonIcon /></button>;
}
