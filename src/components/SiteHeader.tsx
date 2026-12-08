"use client";

import type { Settings } from "@/lib/types";
import { useT } from "./I18n";
import { LangPicker } from "./LangPicker";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({ settings, hasReviews }: { settings: Settings; hasReviews: boolean }) {
  const t = useT();
  const name = settings.businessName || t.defaultName;
  const showHours = settings.hours.enabled && settings.hours.days.some((d) => !d.closed);
  return (
    <header className="site-head">
      <a href="#inicio" className="site-brand" aria-label={t.goHome(name)}>
        {settings.logo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={`/api/imagenes/${settings.logo}`} alt="" className="site-logo" data-brand={settings.logo.startsWith("seed-logo") ? "" : undefined} />
        ) : null}
        <span className="site-name">{name}</span>
      </a>
      <div className="site-head-right">
      <nav className="site-nav" aria-label={t.navMain}>
        <a href="#carta">{t.navMenu}</a>
        {showHours ? <a href="#horario">{t.navHours}</a> : null}
        {hasReviews ? <a href="#resenas">{t.navReviews}</a> : null}
        {settings.social.length > 0 || settings.address ? <a href="#contacto">{t.navContact}</a> : null}
      </nav>
      <LangPicker />
      <ThemeToggle />
      </div>
    </header>
  );
}
