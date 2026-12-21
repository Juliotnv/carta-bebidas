"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANG, dict, LANG_COOKIE, pickLang, type Dict, type Lang } from "@/lib/i18n";

type I18nApi = { lang: Lang; t: Dict; setLang: (lang: Lang) => void };

const I18nContext = createContext<I18nApi>({ lang: DEFAULT_LANG, t: dict(DEFAULT_LANG), setLang: () => undefined });

export const useI18n = () => useContext(I18nContext);
export const useT = () => useContext(I18nContext).t;

/**
 * Idioma de la carta pública. El servidor ya pinta la página en el idioma guardado (cookie) y,
 * al cambiarlo, todo se traduce al momento en el teléfono sin recargar.
 */
export function I18nProvider({
  lang: initial,
  title,
  notFound = false,
  children,
}: {
  lang: Lang;
  title: string;
  /** En la página 404 la pestaña dice que no se encontró */
  notFound?: boolean;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initial);

  // La copia de la nube es una página fija en español: el idioma guardado se aplica al abrirla
  useEffect(() => {
    const saved = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([a-z]{2})(?:;|$)`))?.[1];
    if (!saved || saved === initial) return;
    const t = setTimeout(() => setLangState(pickLang(saved)), 0);
    return () => clearTimeout(t);
  }, [initial]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const t = dict(lang);
    document.title = notFound ? `${t.nfTitle} · ${title || t.defaultName}` : t.metaTitle(title);
  }, [lang, title, notFound]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    // Un año; la lee el servidor para pintar la carta ya traducida la próxima vez
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }, []);

  const api = useMemo(() => ({ lang, t: dict(lang), setLang }), [lang, setLang]);
  return <I18nContext.Provider value={api}>{children}</I18nContext.Provider>;
}
