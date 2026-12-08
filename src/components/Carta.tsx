"use client";

import { useEffect, useState } from "react";
import type { PublicData } from "@/lib/types";
import { dayLabel, fmtTime, statusNow } from "@/lib/hours";
import { ownerText } from "@/lib/i18n";
import { useI18n } from "./I18n";
import { Menu } from "./Menu";
import { Offers } from "./Offers";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return now;
}

function HoursBlock({ hours }: { hours: PublicData["settings"]["hours"] }) {
  const { lang, t } = useI18n();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const status = now ? statusNow(hours, now, lang) : null;

  return (
    <div className="hero-hours" id="horario">
      <div className="hero-status">
        <span className={`hero-dot${status ? (status.open ? " is-open" : " is-closed") : ""}`} aria-hidden="true" />
        <span role="status" className="hero-status-text">
          {status ? status.text : t.hours}
        </span>
        <button
          type="button"
          className="hero-link"
          aria-expanded={open}
          aria-controls="horario-semana"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? t.hideHours : t.seeHours}
        </button>
      </div>
      {open ? (
        <table className="hero-week" id="horario-semana">
          <caption className="sr-only">{t.weekHours}</caption>
          <tbody>
            {hours.days.map((d, i) => (
              <tr key={i} className={status?.today === i ? "is-today" : ""}>
                <th scope="row">{dayLabel(i, lang)}</th>
                <td>{d.closed ? t.closed : `${fmtTime(d.open, lang)} – ${fmtTime(d.close, lang)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}

export function Carta({ settings, sections, bottles }: Pick<PublicData, "settings" | "sections" | "bottles">) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState("");
  const name = settings.businessName || t.defaultName;
  const offerNames = new Set(sections.filter((x) => x.kind === "offer").map((x) => x.name));
  // Los ingredientes de «Arma tu…» no cuentan como productos de la carta
  const builderNames = new Set(sections.filter((x) => x.kind === "build" || x.kind === "pizza" || x.kind === "burger").map((x) => x.name));
  const count = bottles.filter((b) => !offerNames.has(b.category) && !builderNames.has(b.category)).length;
  const showHours = settings.hours.enabled && settings.hours.days.some((d) => !d.closed);

  return (
    <>
      <section className="hero" aria-label={name}>
        <div className="hero-cover" aria-hidden="true">
          {settings.cover ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={`/api/imagenes/${settings.cover}`} alt="" />
          ) : null}
        </div>
        <div className="hero-card">
          <div className="hero-id">
            <div className="hero-logo">
              {settings.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={`/api/imagenes/${settings.logo}`} alt={t.logoOf(name)} data-brand={settings.logo.startsWith("seed-logo") ? "" : undefined} />
              ) : (
                <span aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="hero-text">
              <h1>{name}</h1>
              <p className="hero-meta">
                {t.products(count)}
              </p>
              {settings.address ? (
                <p className="hero-address">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z" />
                    <circle cx="12" cy="10" r="2.4" />
                  </svg>
                  {settings.address}
                </p>
              ) : null}
            </div>
          </div>

          {showHours ? <HoursBlock hours={settings.hours} /> : null}

          {settings.highlights.length > 0 ? (
            <ul className="hero-notes">
              {settings.highlights.map((h) => (
                <li key={h}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 12.5 4 4 8-9" />
                  </svg>
                  {ownerText(h, lang)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="hero-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <label htmlFor="buscar" className="sr-only">
            {t.searchLabel}
          </label>
          <input
            id="buscar"
            type="search"
            value={query}
            maxLength={60}
            placeholder={t.searchPlaceholder}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </div>
      </section>
      {query.trim() ? null : <Offers settings={settings} sections={sections} bottles={bottles} />}
      <Menu settings={settings} sections={sections} bottles={bottles} query={query} />
    </>
  );
}
