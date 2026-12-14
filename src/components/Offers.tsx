"use client";

import { useState } from "react";
import type { PublicData } from "@/lib/types";
import { daysLeft, shortDate, todayIn } from "@/lib/format";
import { discountPercent, formatMoney, oldPriceList, priceList } from "@/lib/money";
import { Detail } from "./Menu";
import { productDescription, productName } from "@/lib/i18nCatalog";
import { useI18n } from "./I18n";

/** Franja de ofertas, resaltada arriba de la carta. Las ofertas vencidas desaparecen solas. */
export function Offers({ settings, sections, bottles }: Pick<PublicData, "settings" | "sections" | "bottles">) {
  const { lang, t } = useI18n();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const names = new Set(sections.filter((x) => x.kind === "offer").map((x) => x.name));
  const today = todayIn(settings.hours.timezone);
  const offers = bottles.filter(
    (b) => names.has(b.category) && b.available && priceList(b).length > 0 && (!b.until || daysLeft(b.until, today) >= 0),
  );
  if (offers.length === 0) return null;
  const index = offers.findIndex((o) => o.id === pickedId);
  const picked = index >= 0 ? offers[index] : null;

  return (
    <section className="ofertas" id="ofertas" aria-labelledby="ofertas-titulo">
      <div className="ofertas-head">
        <h2 id="ofertas-titulo">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5c.6 3.2-1.6 4.6-3 6.4-1.3 1.7-1.8 3.6-.9 5.5.8 1.7 2.6 2.6 4.4 2.4-1-1.3-.9-3 .3-4.4 1-1.2 1.8-2.3 1.6-4.2 2.6 1.8 4.2 4.3 4.2 7.1a6.6 6.6 0 0 1-13.2 0c0-3.4 2.2-5.4 3.6-7.4C10.3 6 11.7 4.7 12 2.5Z" />
          </svg>
          {t.offers}
        </h2>
        <span className="ofertas-count">{t.offerCount(offers.length)}</span>
      </div>

      <ul className="oferta-row">
        {offers.map((o) => {
          const prices = priceList(o);
          const old = oldPriceList(o);
          const pct = discountPercent(o);
          const left = o.until ? daysLeft(o.until, today) : null;
          return (
            <li key={o.id} className="oferta-item">
              <button type="button" className="oferta-card" onClick={() => setPickedId(o.id)} aria-label={t.offerAria(productName(o.name, lang))}>
                {o.image ? (
                  <span className="oferta-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/imagenes/${o.image}`} alt="" loading="lazy" draggable={false} />
                  </span>
                ) : null}
                <span className="oferta-badge">{pct > 0 ? `${t.offer} −${pct}%` : t.offer}</span>
                <span className="oferta-body">
                  <span className="oferta-name">{productName(o.name, lang)}</span>
                  {o.description ? <span className="oferta-desc">{productDescription(o.description, lang)}</span> : null}
                  <span className="oferta-prices">
                    <span className="oferta-now">{formatMoney(prices[0].cents, prices[0].currency, lang)}</span>
                    {old.length > 0 ? <s className="oferta-old">{formatMoney(old[0].cents, old[0].currency, lang)}</s> : null}
                  </span>
                  <span className="oferta-foot">
                    {o.until ? (
                      <span className={`oferta-until${left !== null && left <= 1 ? " is-hot" : ""}`}>
                        {left === 0 ? t.lastDay : left === 1 ? t.endsTomorrow : t.until(shortDate(o.until, lang))}
                      </span>
                    ) : (
                      <span className="oferta-until">{t.limited}</span>
                    )}
                    <span className="oferta-cta">{t.seeAndOrder}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {picked ? (
        <Detail
          bottle={picked}
          kind="offer"
          today={today}
          index={index}
          total={offers.length}
          onClose={() => setPickedId(null)}
          onStep={(dir) => setPickedId(offers[(index + dir + offers.length) % offers.length].id)}
        />
      ) : null}
    </section>
  );
}
