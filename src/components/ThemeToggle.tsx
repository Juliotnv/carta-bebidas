"use client";

import { useEffect, useState } from "react";
import { useT } from "./I18n";

type Theme = "dark" | "light";
const KEY = "carta_tema";

/** Botón para cambiar entre el modo oscuro (por defecto) y el claro. Recuerda la elección. */
export function ThemeToggle() {
  const t = useT();
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
  }, []);

  function toggle() {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "light" ? "#f4eee5" : "#000000");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* sin almacenamiento: vale solo para esta visita */
    }
  }

  return (
    <button
      type="button"
      className="theme-btn"
      onClick={toggle}
      aria-label={theme === "light" ? t.themeToDark : t.themeToLight}
      title={theme === "light" ? t.themeDark : t.themeLight}
    >
      <svg className="i-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
      <svg className="i-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
      </svg>
    </button>
  );
}
