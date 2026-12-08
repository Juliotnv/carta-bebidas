"use client";

import { useEffect, useState } from "react";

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
  return (
    <button type="button" className="site-link" onClick={() => window.dispatchEvent(new Event(EVENT))}>
      Preferencias de cookies
    </button>
  );
}

export function CookieBanner({ text }: { text: string }) {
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
    <div className="cookie-banner" role="region" aria-label="Aviso de cookies">
      <p>{text}</p>
      <div className="cookie-actions">
        <button type="button" className="cookie-btn" onClick={() => choose("rejected")}>
          Solo las necesarias
        </button>
        <button type="button" className="cookie-btn cookie-btn-main" onClick={() => choose("accepted")}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
