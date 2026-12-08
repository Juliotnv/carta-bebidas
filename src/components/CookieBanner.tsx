"use client";

import { useEffect, useState } from "react";
import { ownerText } from "@/lib/i18n";
import { useI18n, useT } from "./I18n";

const KEY = "carta_cookies";
const EVENT = "carta-cookies-abrir";

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function write(v: string) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* sin almacenamiento: el aviso volverá a salir */
  }
}

export function CookieSettingsButton() {
  const t = useT();
  return (
    <button type="button" className="site-link" onClick={() => window.dispatchEvent(new Event(EVENT))}>
      {t.cookiePrefs}
    </button>
  );
}

export function CookieBanner({ text }: { text: string }) {
  const { lang, t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const first = setTimeout(() => {
      if (!read()) setOpen(true);
    }, 0);
    const reopen = () => setOpen(true);
    window.addEventListener(EVENT, reopen);
    return () => {
      clearTimeout(first);
      window.removeEventListener(EVENT, reopen);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.cookies = open ? "open" : "";
    return () => {
      document.documentElement.dataset.cookies = "";
    };
  }, [open]);

  if (!open) return null;
  const choose = (v: "accepted" | "rejected") => {
    write(v);
    setOpen(false);
  };
  return (
    <div className="cookie-banner" role="region" aria-label={t.cookieNotice}>
      <p>{ownerText(text, lang)}</p>
      <div className="cookie-actions">
        <button type="button" className="cookie-btn" onClick={() => choose("rejected")}>
          {t.cookieNecessary}
        </button>
        <button type="button" className="cookie-btn cookie-btn-main" onClick={() => choose("accepted")}>
          {t.cookieAccept}
        </button>
      </div>
    </div>
  );
}
