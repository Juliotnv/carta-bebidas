"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Bottle, PublicData, Section, SectionKind } from "@/lib/types";
import { bottleScale, daysLeft, formatMl, isCocktail, shortDate, slug } from "@/lib/format";
import { discountPercent, formatMoney, oldPriceList, priceList, shotList } from "@/lib/money";
import { lineKey } from "@/lib/order";
import { formatLabel, glassLabel, ownerText, sectionLabel } from "@/lib/i18n";
import { ingredientName, productDescription, productName } from "@/lib/i18nCatalog";
import { useI18n } from "./I18n";
import { Stepper, useCart } from "./Cart";
import { BottlePicture } from "./BottlePicture";
import { DishArt } from "./FoodArt";
import { PlateBuilder } from "./PlateBuilder";
import { FoodBuilder } from "./FoodBuilder";
import { MakerMini, PlateMini } from "./PlateMini";

/** Secciones que se arman a gusto del cliente: van en su propia fila, arriba. */
const BUILD_KINDS: SectionKind[] = ["build", "pizza", "burger"];

function Ornament({ children }: { children: React.ReactNode }) {
  return (
    <span className="bar-orn">
      <span className="bar-orn-diamond" aria-hidden="true" />
      <span className="bar-orn-row">
        <span className="bar-orn-line" aria-hidden="true" />
        <span className="bar-orn-text">{children}</span>
        <span className="bar-orn-line" aria-hidden="true" />
      </span>
      <span className="bar-orn-diamond" aria-hidden="true" />
    </span>
  );
}

function Row({
  bottles,
  kindOf,
  onPick,
}: {
  bottles: Bottle[];
  kindOf: (bottle: Bottle) => SectionKind;
  onPick: (bottle: Bottle) => void;
}) {
  const { lang, t } = useI18n();
  const scroller = useRef<HTMLUListElement>(null);
  const dragged = useRef(false);
  const [edge, setEdge] = useState({ left: false, right: false });
  const [dragging, setDragging] = useState(false);

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdge({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useLayoutEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, bottles]);

  // Las fotos anchas (botella con su caja) piden un hueco más ancho en la repisa, para no verse chiquitas
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const fit = (im: HTMLImageElement) => {
      if (!im.naturalWidth) return;
      im.closest<HTMLElement>(".bar-item")?.style.setProperty("--ar", (im.naturalWidth / im.naturalHeight).toFixed(3));
      measure();
    };
    const off: (() => void)[] = [];
    for (const im of Array.from(el.querySelectorAll<HTMLImageElement>(".bar-shot img"))) {
      if (im.complete) fit(im);
      else {
        const on = () => fit(im);
        im.addEventListener("load", on, { once: true });
        off.push(() => im.removeEventListener("load", on));
      }
    }
    return () => off.forEach((f) => f());
  }, [measure, bottles]);

  function go(dir: -1 | 1) {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(240, el.clientWidth * 0.78),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  // Arrastrar con el mouse (en el teléfono ya se desliza con el dedo)
  function onPointerDown(event: React.PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = scroller.current;
    if (!el) return;
    const startX = event.clientX;
    const startLeft = el.scrollLeft;
    dragged.current = false;

    const move = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6 && !dragged.current) {
        dragged.current = true;
        setDragging(true);
      }
      if (dragged.current) el.scrollLeft = startLeft - dx;
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
      // El "click" llega justo después; lo ignoramos si fue un arrastre.
      setTimeout(() => {
        dragged.current = false;
      }, 0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div className="bar-stage-wrap">
      <div className="bar-counter" aria-hidden="true" />

      <button
        type="button"
        className="bar-arrow bar-arrow-left"
        onClick={() => go(-1)}
        disabled={!edge.left}
        aria-label={t.prevBottles}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5 8 12l7 7" />
        </svg>
      </button>
      <button
        type="button"
        className="bar-arrow bar-arrow-right"
        onClick={() => go(1)}
        disabled={!edge.right}
        aria-label={t.moreBottles}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 5 7 7-7 7" />
        </svg>
      </button>

      <ul
        ref={scroller}
        className={`bar-row${dragging ? " is-dragging" : ""}`}
        onScroll={measure}
        onPointerDown={onPointerDown}
        onClickCapture={(e) => {
          if (dragged.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        {bottles.map((bottle) => {
          const prices = priceList(bottle);
          return (
          <li key={bottle.id} className="bar-item" style={{ ["--k" as string]: bottleScale(bottle.volumeMl) }}>
            <button
              type="button"
              className={`bar-bottle${bottle.available ? "" : " is-out"}`}
              onClick={() => onPick(bottle)}
              aria-label={`${productName(bottle.name, lang)}${isCocktail(bottle) ? "" : ", " + (bottle.format ? formatLabel(bottle.format, lang) + ", " : "") + formatMl(bottle.volumeMl, lang)}. ${t.seePrice}`}
            >
              <span className="bar-shot">
                <BottlePicture bottle={bottle} kind={kindOf(bottle)} />
              </span>
              <span className="bar-mirror" aria-hidden="true">
                <BottlePicture bottle={bottle} kind={kindOf(bottle)} />
              </span>
              <span className="bar-label">
                <span className="bar-name">{productName(bottle.name, lang)}</span>
                {prices.length > 0 ? (
                  <Ornament>
                    <span className="bar-orn-price">{formatMoney(prices[0].cents, prices[0].currency, lang)}</span>
                  </Ornament>
                ) : null}
                <span className="bar-meta">
                  {isCocktail(bottle) ? (
                    glassLabel(bottle.glass, lang) || t.cocktail
                  ) : (
                    <>
                      {bottle.format ? <span className="bar-format">{formatLabel(bottle.format, lang)} · </span> : null}
                      {formatMl(bottle.volumeMl, lang)}
                    </>
                  )}
                  {prices.length > 1 ? ` · ${prices.slice(1).map((p) => formatMoney(p.cents, p.currency, lang)).join(" · ")}` : ""}
                </span>
                {!bottle.available ? <span className="bar-out">{t.soldOut}</span> : null}
              </span>
            </button>
          </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Detail({
  bottle,
  kind = "bottle",
  today = "",
  index,
  total,
  onClose,
  onStep,
}: {
  bottle: Bottle;
  kind?: SectionKind;
  today?: string;
  index: number;
  total: number;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
}) {
  const { lang, t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const bottlePrices = priceList(bottle);
  const isDish = kind === "dish";
  const isOffer = kind === "offer";
  const photoCard = isDish || isOffer || (kind === "cocktail" && !!bottle.image);
  const oldPrices = isOffer ? oldPriceList(bottle) : [];
  const pct = isOffer ? discountPercent(bottle) : 0;
  const left = isOffer && bottle.until && today ? daysLeft(bottle.until, today) : null;
  const shotPrices = isCocktail(bottle) ? [] : shotList(bottle);
  const hasShots = shotPrices.length > 0 && bottlePrices.length > 0;
  const cart = useCart();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [asShot, setAsShot] = useState(false);
  const shotMode = asShot && hasShots;
  const prices = shotMode ? shotPrices : bottlePrices;
  const cartKey = lineKey(bottle.id, shotMode);
  const inCart = cart.qtyOf(cartKey);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("bar-locked");
    box.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    return () => {
      document.documentElement.classList.remove("bar-locked");
      previous?.focus?.();
    };
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    } else if (event.key === "ArrowLeft" && !(event.target instanceof HTMLInputElement)) {
      onStep(-1);
    } else if (event.key === "ArrowRight" && !(event.target instanceof HTMLInputElement)) {
      onStep(1);
    } else if (event.key === "Tab") {
      const items = box.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input");
      if (!items || items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return createPortal(
    <div
      className="bar-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        ref={box}
        className={`bar-card${photoCard ? " is-photo" : ""}${isOffer ? " is-offer" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={t.priceOf(productName(bottle.name, lang))}
      >
        <button type="button" className="bar-close" data-close onClick={onClose} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="bar-card-scroll">
        {photoCard ? (
          bottle.image || isDish ? (
            <div className="bar-card-photo">
              {bottle.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={`/api/imagenes/${bottle.image}`} alt={productName(bottle.name, lang)} draggable={false} />
              ) : (
                <DishArt bottle={bottle} kind={kind} />
              )}
              {isOffer ? <span className="oferta-badge">{t.offer}{pct > 0 ? ` −${pct}%` : ""}</span> : null}
            </div>
          ) : null
        ) : (
          <div className="bar-card-art" style={{ ["--k" as string]: Math.min(1.1, bottleScale(bottle.volumeMl)) }}>
            <BottlePicture bottle={bottle} kind={kind} />
          </div>
        )}

        <div className="bar-card-info">
          <p className="bar-card-kicker">
            {sectionLabel(bottle.category, lang)}
            {total > 1 ? ` · ${t.ofN(index + 1, total)}` : ""}
          </p>
          <h2 className="bar-card-name">{productName(bottle.name, lang)}</h2>
          <p className="bar-card-size">
            {isOffer
              ? bottle.until
                ? left === 0
                  ? t.lastDay
                  : t.validUntil(shortDate(bottle.until, lang))
                : t.specialOffer
              : isDish
                ? formatLabel(bottle.format, lang) || t.dish
                : isCocktail(bottle)
                  ? bottle.glass
                    ? t.servedIn(glassLabel(bottle.glass, lang))
                    : t.cocktail
                  : `${bottle.format ? `${formatLabel(bottle.format, lang)} · ` : ""}${formatMl(bottle.volumeMl, lang)}`}
          </p>
          {bottle.description ? <p className="bar-card-desc">{productDescription(bottle.description, lang)}</p> : null}
          {isCocktail(bottle) && !isOffer && bottle.ingredients ? (
            <ul className="bar-ingredients" aria-label={t.ingredients}>
              {bottle.ingredients.split("\n").map((line, i) => (
                <li key={i}>{ingredientName(line, lang)}</li>
              ))}
            </ul>
          ) : null}

          <div className="bar-price-wrap">
            <span className="bar-orn-line" />
            <span className="bar-orn-diamond" />
            <span className="bar-orn-line" />
          </div>
          {hasShots ? (
            <div className="bar-mode" role="group" aria-label={t.howToOrder}>
              {[
                { shot: false, label: isCocktail(bottle) ? t.whole : t.bottle, p: bottlePrices[0] },
                { shot: true, label: t.shot, p: shotPrices[0] },
              ].map((o) => (
                <button
                  key={String(o.shot)}
                  type="button"
                  className="bar-mode-opt"
                  aria-pressed={shotMode === o.shot}
                  onClick={() => {
                    setAsShot(o.shot);
                    setNote("");
                  }}
                >
                  <span>{o.label}</span>
                  <small>{formatMoney(o.p.cents, o.p.currency, lang)}</small>
                </button>
              ))}
            </div>
          ) : null}
          {/* Precio y compra: en el móvil quedan fijos abajo de la ficha, siempre a la vista */}
          <div className="bar-cta">
          {prices.length > 0 ? (
            <>
              <p className={`bar-price${bottle.available ? "" : " is-out"}`}>
                <span className="bar-price-num">{formatMoney(prices[0].cents, prices[0].currency, lang).replace(/ [A-Z]{3}$/, "")}</span>
                <span className="bar-price-unit">{prices[0].currency}</span>
              </p>
              {oldPrices.length > 0 ? (
                <p className="bar-price-old">
                  {t.before} <s>{oldPrices.map((p) => formatMoney(p.cents, p.currency, lang)).join("  ·  ")}</s>
                </p>
              ) : null}
              {prices.length > 1 ? (
                <p className="bar-price-alt">
                  {prices.slice(1).map((p) => formatMoney(p.cents, p.currency, lang)).join("  ·  ")}
                </p>
              ) : null}
            </>
          ) : null}
          {!bottle.available ? <p className="bar-card-out">{t.unavailable}</p> : null}

          {cart.enabled && bottle.available && prices.length > 0 ? (
            <div className="bar-buy">
              <Stepper value={qty} onChange={(n) => { setQty(Math.max(1, Math.min(99, n))); setNote(""); }} label={t.quantity} />
              <button
                type="button"
                className="bar-add"
                onClick={() => {
                  const added = cart.add(cartKey, qty);
                  setNote(
                    added === 0
                      ? t.maxReached
                      : added < qty
                        ? t.addedSome(added)
                        : t.addedToCart,
                  );
                }}
              >
                {shotMode ? t.addShotToCart : t.addToCart}
              </button>
            </div>
          ) : null}
          {note || inCart > 0 ? (
            <p className="bar-buy-note" role="status">
              {note || t.inCart(inCart)}{" "}
              <button
                type="button"
                className="bar-buy-link"
                onClick={() => {
                  onClose();
                  cart.open();
                }}
              >
                {t.seeCart}
              </button>
            </p>
          ) : null}
          </div>

          {total > 1 ? (
            <div className="bar-card-nav">
              <button type="button" onClick={() => onStep(-1)} aria-label={t.previous}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5 8 12l7 7" />
                </svg>
              </button>
              <button type="button" onClick={() => onStep(1)} aria-label={t.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </button>
            </div>
          ) : null}
        </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DishGrid({ dishes, onPick }: { dishes: Bottle[]; onPick: (b: Bottle) => void }) {
  const { lang, t } = useI18n();
  return (
    <ul className="dish-grid">
      {dishes.map((d) => {
        const prices = priceList(d);
        return (
          <li key={d.id}>
            <button type="button" className={`dish-card${d.available ? "" : " is-out"}`} onClick={() => onPick(d)} aria-label={`${productName(d.name, lang)}. ${t.seePrice}`}>
              <span className="dish-photo">
                {d.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={`/api/imagenes/${d.image}`} alt="" loading="lazy" draggable={false} />
                ) : (
                  <DishArt bottle={d} />
                )}
                {!d.available ? <span className="dish-out">{t.soldOut}</span> : null}
              </span>
              <span className="dish-body">
                <span className="dish-name">{productName(d.name, lang)}</span>
                {d.format || d.glass ? <span className="dish-portion">{d.format ? formatLabel(d.format, lang) : glassLabel(d.glass, lang)}</span> : null}
                {d.description ? <span className="dish-desc">{productDescription(d.description, lang)}</span> : null}
                {prices.length > 0 ? (
                  <span className="dish-price">
                    {formatMoney(prices[0].cents, prices[0].currency, lang)}
                    {prices.length > 1 ? <small>{prices.slice(1).map((p) => formatMoney(p.cents, p.currency, lang)).join(" · ")}</small> : null}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Menu({
  settings,
  sections,
  bottles,
  query = "",
}: Pick<PublicData, "settings" | "sections" | "bottles"> & { query?: string }) {
  const { lang, t } = useI18n();
  // Las ofertas van en su propia franja destacada; aquí solo se muestran las demás secciones que tienen algo
  const kindOf = (b: Bottle): SectionKind => sections.find((x) => x.name === b.category)?.kind ?? "bottle";
  const offerNames = new Set(sections.filter((x) => x.kind === "offer").map((x) => x.name));
  const regular = bottles.filter((b) => !offerNames.has(b.category));
  const shown: Section[] = sections.filter((x) => x.kind !== "offer" && regular.some((b) => b.category === x.name));
  const [cat, setCat] = useState(shown[0]?.name ?? "");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const builders = shown.filter((x) => BUILD_KINDS.includes(x.kind));
  const others = shown.filter((x) => !BUILD_KINDS.includes(x.kind));

  const active = shown.some((x) => x.name === cat) ? cat : (shown[0]?.name ?? "");
  const activeSection = shown.find((x) => x.name === active);
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const list = searching
    ? regular.filter((b) => !["build", "pizza", "burger"].includes(kindOf(b))).filter((b) =>
        [b.name, b.description, b.category, b.ingredients, b.glass, b.format, sectionLabel(b.category, lang), glassLabel(b.glass, lang), formatLabel(b.format, lang), productName(b.name, lang), productDescription(b.description, lang), ...b.ingredients.split("\n").map((l) => ingredientName(l, lang))].some((x) => x.toLowerCase().includes(q)),
      )
    : regular.filter((b) => b.category === active);
  const pickedIndex = list.findIndex((b) => b.id === pickedId);
  const picked = pickedIndex >= 0 ? list[pickedIndex] : null;
  const cocktails = !!activeSection && activeSection.kind !== "bottle";
  // Solo los platos de la picadera van en tarjetas; los cócteles (con o sin foto) van en la repisa junto a las botellas.
  const asPhoto = (b: Bottle) => kindOf(b) === "dish";
  const dishes = list.filter(asPhoto);
  const shelf = list.filter((b) => !asPhoto(b));

  // Enlaces directos: /#rones abre esa sección
  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      const found = shown.find((x) => slug(x.name) === h);
      if (found) {
        setCat(found.name);
        setPickedId(null);
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections]);

  function open(name: string) {
    setCat(name);
    setPickedId(null);
    setListOpen(false);
    history.replaceState(null, "", `#${slug(name)}`);
  }

  function step(dir: -1 | 1) {
    if (list.length === 0) return;
    const next = (pickedIndex + dir + list.length) % list.length;
    setPickedId(list[next].id);
  }

  return (
    <section className="bar-page" id="carta" aria-labelledby="carta-titulo">
      <div className="bar-frame">
        <div className="bar-frame-mark" aria-hidden="true" />
        <div className="bar-head">
          <div className="bar-plaque">
            <h2 id="carta-titulo">
              {searching ? t.results : active ? (cocktails ? sectionLabel(active, lang) : t.selectionOf(sectionLabel(active, lang))) : t.defaultName}
            </h2>
          </div>
          <span className="bar-head-diamond" aria-hidden="true" />
          {settings.subtitle || ["dish", "build", "pizza", "burger"].includes(activeSection?.kind ?? "") ? (
            <p className="bar-sub">
              <span className="bar-sub-line" aria-hidden="true" />
              <span>
                {searching
                  ? ownerText(settings.subtitle, lang)
                  : activeSection?.kind === "dish"
                    ? t.toShare
                    : activeSection?.kind === "build"
                      ? t.buildPlateSub
                      : activeSection?.kind === "pizza"
                        ? t.buildPizzaSub
                        : activeSection?.kind === "burger"
                          ? t.buildBurgerSub
                          : ownerText(settings.subtitle, lang)}
              </span>
              <span className="bar-sub-line" aria-hidden="true" />
            </p>
          ) : null}

          {builders.length > 0 && shown.length > 1 && !searching ? (
            <nav className="bar-build-row" aria-label={t.buildNav}>
              {builders.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={x.name === active}
                  className={`bar-build-card${x.name === active ? " is-active" : ""}`}
                  onClick={() => open(x.name)}
                >
                  <span className="bar-build-art">
                    {x.kind === "build" ? <PlateMini /> : <MakerMini kind={x.kind === "pizza" ? "pizza" : "burger"} />}
                  </span>
                  <span className="bar-build-name">{sectionLabel(x.name, lang)}</span>
                </button>
              ))}
            </nav>
          ) : null}

          {others.length > 1 && !searching ? (
            <div className={`bar-sections${listOpen ? " is-open" : ""}`}>
              <button
                type="button"
                className="bar-sections-toggle"
                aria-expanded={listOpen}
                aria-controls="bar-sections-list"
                onClick={() => setListOpen((v) => !v)}
              >
                <span className="bar-sections-label">{t.drinksAndMore}</span>
                <span className="bar-sections-current">
                  {others.some((x) => x.name === active) ? sectionLabel(active, lang) : t.nSections(others.length)}
                </span>
                <svg className="bar-sections-chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              <div id="bar-sections-list" className="bar-tabs" role="tablist" aria-label={t.sectionsLabel} hidden={!listOpen}>
                {others.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    role="tab"
                    aria-selected={x.name === active}
                    className={x.name === active ? "is-active" : ""}
                    onClick={() => open(x.name)}
                  >
                    {sectionLabel(x.name, lang)}
                  </button>
                ))}
              </div>
            </div>
          ) : others.length === 1 && builders.length > 0 && !searching ? (
            <div className="bar-tabs">
              <button type="button" className={others[0].name === active ? "is-active" : ""} onClick={() => open(others[0].name)}>
                {sectionLabel(others[0].name, lang)}
              </button>
            </div>
          ) : null}
        </div>

        {list.length === 0 ? (
          <div className="bar-empty">
            <p>{searching ? t.notFound(query.trim()) : t.preparing}</p>
          </div>
        ) : (
          activeSection?.kind === "build" && !searching ? (
            <div key={`b-${active}`} className="bar-row-in">
              <PlateBuilder items={list} />
            </div>
          ) : (activeSection?.kind === "pizza" || activeSection?.kind === "burger") && !searching ? (
            <div key={`m-${active}`} className="bar-row-in">
              <FoodBuilder items={list} kind={activeSection.kind} />
            </div>
          ) : (
          <div key={searching ? `q-${q}` : active} className="bar-row-in">
            {shelf.length > 0 ? <Row bottles={shelf} kindOf={kindOf} onPick={(b) => setPickedId(b.id)} /> : null}
            {dishes.length > 0 ? <DishGrid dishes={dishes} onPick={(b) => setPickedId(b.id)} /> : null}
          </div>
          )
        )}
      </div>

      {picked ? (
        <Detail
          bottle={picked}
          kind={kindOf(picked)}
          index={pickedIndex}
          total={list.length}
          onClose={() => setPickedId(null)}
          onStep={step}
        />
      ) : null}
    </section>
  );
}
