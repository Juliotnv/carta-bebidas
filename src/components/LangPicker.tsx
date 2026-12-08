"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LANG_NAMES, LANGS, type Lang } from "@/lib/i18n";
import { useI18n } from "./I18n";

/** Estrella de cinco puntas como trazado SVG. */
function star(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = ((-90 + k * 36) * Math.PI) / 180;
    const rr = k % 2 === 0 ? r : r * 0.382;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}
const CUBA_STAR = star(5.9, 10, 3.6);

/**
 * Banderas dibujadas (los emojis de bandera no se ven en Windows). El español lleva la bandera de Cuba,
 * porque es el idioma del bar; el inglés, la del Reino Unido.
 */
export function Flag({ lang, className = "flag" }: { lang: Lang; className?: string }) {
  const id = useId().replace(/:/g, "");
  const common = { className, "aria-hidden": true as const, focusable: "false" as const, preserveAspectRatio: "none" };
  switch (lang) {
    case "es":
      return (
        <svg viewBox="0 0 30 20" {...common}>
          <rect width="30" height="20" fill="#002a8f" />
          <rect y="4" width="30" height="4" fill="#fff" />
          <rect y="12" width="30" height="4" fill="#fff" />
          <path d="M0 0 17.3 10 0 20Z" fill="#cf142b" />
          <path d={CUBA_STAR} fill="#fff" />
        </svg>
      );
    case "en":
      return (
        <svg viewBox="0 0 60 30" {...common}>
          <clipPath id={`${id}s`}>
            <path d="M0 0v30h60V0z" />
          </clipPath>
          <clipPath id={`${id}t`}>
            <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
          </clipPath>
          <g clipPath={`url(#${id}s)`}>
            <path d="M0 0v30h60V0z" fill="#012169" />
            <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
            <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#${id}t)`} stroke="#c8102e" strokeWidth="4" />
            <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
            <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
          </g>
        </svg>
      );
    case "fr":
      return (
        <svg viewBox="0 0 3 2" {...common}>
          <rect width="1" height="2" fill="#0055a4" />
          <rect x="1" width="1" height="2" fill="#fff" />
          <rect x="2" width="1" height="2" fill="#ef4135" />
        </svg>
      );
    case "de":
      return (
        <svg viewBox="0 0 5 3" {...common}>
          <rect width="5" height="1" fill="#000" />
          <rect y="1" width="5" height="1" fill="#dd0000" />
          <rect y="2" width="5" height="1" fill="#ffce00" />
        </svg>
      );
    case "it":
      return (
        <svg viewBox="0 0 3 2" {...common}>
          <rect width="1" height="2" fill="#009246" />
          <rect x="1" width="1" height="2" fill="#fff" />
          <rect x="2" width="1" height="2" fill="#ce2b37" />
        </svg>
      );
    case "ru":
      return (
        <svg viewBox="0 0 9 6" {...common}>
          <rect width="9" height="2" fill="#fff" />
          <rect y="2" width="9" height="2" fill="#0039a6" />
          <rect y="4" width="9" height="2" fill="#d52b1e" />
        </svg>
      );
  }
}

/** Banderita de la cabecera: al tocarla sale la lista de idiomas. */
export function LangPicker() {
  const { lang, t, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    // Al abrir, el foco va al idioma elegido
    wrap.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      button.current?.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const items = Array.from(wrap.current?.querySelectorAll<HTMLButtonElement>(".lang-opt") ?? []);
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  }

  return (
    <div className={`lang${open ? " is-open" : ""}`} ref={wrap} onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className="lang-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t.language}: ${LANG_NAMES[lang]}`}
        title={t.chooseLanguage}
        onClick={() => setOpen((v) => !v)}
      >
        <Flag lang={lang} />
        <span className="lang-code" aria-hidden="true">
          {lang.toUpperCase()}
        </span>
      </button>
      {open ? (
        <div className="lang-menu" id={listId} role="menu" aria-label={t.chooseLanguage}>
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={l === lang}
              lang={l}
              className="lang-opt"
              onClick={() => {
                setLang(l);
                setOpen(false);
                button.current?.focus();
              }}
            >
              <Flag lang={l} />
              <span className="lang-name">{LANG_NAMES[l]}</span>
              {l === lang ? (
                <svg className="lang-check" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
