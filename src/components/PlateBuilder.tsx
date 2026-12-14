"use client";

import { useEffect, useRef, useState } from "react";
import type { Bottle } from "@/lib/types";
import { formatMoney, priceList } from "@/lib/money";
import { makeLine, MAX_PLATE, plateKey } from "@/lib/order";
import { BOARD_SVG, ingredientKind, layoutPortion, piecesPerPortion, ZONES } from "@/lib/ingredientArt";
import { useCart } from "./Cart";
import { formatLabel } from "@/lib/i18n";
import { productName } from "@/lib/i18nCatalog";
import { useI18n } from "./I18n";
import { IngredientBowl, IngredientDefs, IngredientPiece } from "./IngredientArt";

/** Una porción servida en la tabla: un toque = una porción (4 tostones, 4 lascas de queso…). */
type Portion = { uid: number; id: string; zone: number; nth: number; landed: boolean };

export function PlateBuilder({ items }: { items: Bottle[] }) {
  const cart = useCart();
  const { lang, t } = useI18n();
  const [portions, setPortionsState] = useState<Portion[]>([]);
  const list = useRef<Portion[]>([]);
  const [note, setNote] = useState("");
  // El aviso de «agregada al pedido» lleva el enlace para ver el pedido
  const [noteAdded, setNoteAdded] = useState(false);
  const uid = useRef(1);
  const boardRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function setPortions(next: Portion[]) {
    list.current = next;
    setPortionsState(next);
  }

  const landed = portions.filter((p) => p.landed);
  const countOf = (id: string) => portions.filter((p) => p.id === id).length;

  function say(text: string, added = false) {
    setNote(text);
    setNoteAdded(added);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(""), 2600);
  }

  function spotsOf(p: Portion, it: Bottle) {
    const kind = ingredientKind(it.name);
    return layoutPortion(kind, piecesPerPortion(kind, it.format), p.zone, p.nth, p.uid, false);
  }

  function addItem(item: Bottle, from: HTMLElement) {
    if (!item.available) return;
    const now = list.current;
    if (now.length >= MAX_PLATE) {
      say(t.plateFull(MAX_PLATE));
      return;
    }
    const same = now.filter((p) => p.id === item.id);
    let zone = same[0]?.zone;
    if (zone === undefined) {
      const used = new Set(now.map((p) => p.zone));
      zone = ZONES.findIndex((_, i) => !used.has(i));
      if (zone < 0) zone = now.length % ZONES.length;
    }
    const portion: Portion = { uid: uid.current++, id: item.id, zone, nth: same.length, landed: false };
    setPortions([...now, portion]);
    const land = () => setPortions(list.current.map((p) => (p.uid === portion.uid ? { ...p, landed: true } : p)));

    const board = boardRef.current;
    const food = from.querySelector<HTMLElement>(".pb-ram-food");
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!board || !food || reduce || typeof food.animate !== "function") {
      land();
      return;
    }
    // La porción sale del cuenco y vuela hasta su sitio en la tabla
    const spots = spotsOf(portion, item);
    const tx = spots.reduce((s, p) => s + p.x, 0) / spots.length;
    const ty = spots.reduce((s, p) => s + p.y, 0) / spots.length;
    const a = food.getBoundingClientRect();
    const b = board.getBoundingClientRect();
    const dx = b.left + (tx / 100) * b.width - a.left - a.width / 2;
    const dy = b.top + (ty / 100) * b.height - a.top - a.height / 2;
    const k = (b.width * (spots[0].size / 100) * 2.1) / a.width;
    const ghost = food.cloneNode(true) as HTMLElement;
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${a.left}px`,
      top: `${a.top}px`,
      width: `${a.width}px`,
      height: `${a.height}px`,
      margin: "0",
      zIndex: "400",
      pointerEvents: "none",
    });
    document.body.appendChild(ghost);
    const anim = ghost.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1, offset: 0 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 60}px) scale(${1 + (k - 1) * 0.5 + 0.18})`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0.15, offset: 1 },
      ],
      { duration: 560, easing: "cubic-bezier(.3,.7,.35,1)", fill: "forwards" },
    );
    const done = () => {
      ghost.remove();
      land();
    };
    anim.onfinish = done;
    anim.oncancel = done;
  }

  function removePortion(u: number) {
    setPortions(list.current.filter((p) => p.uid !== u));
  }

  /** Quita la última porción servida de un ingrediente (el «−» de su cuenco). */
  function removeOneOf(it: Bottle) {
    const now = list.current;
    const i = now.map((p) => p.id).lastIndexOf(it.id);
    if (i < 0) return;
    setPortions([...now.slice(0, i), ...now.slice(i + 1)]);
    say(t.portionLess(productName(it.name, lang)));
  }

  const ids = landed.map((p) => p.id);
  const key = ids.length ? plateKey(ids) : "";
  const line = key ? makeLine(items, key, 1) : null;
  const prices = line ? priceList(line) : [];
  const half = Math.ceil(Math.min(items.length, 10) / 2);
  const left = items.slice(0, half);
  const right = items.slice(half, 10);
  const more = items.slice(10);

  const token = (it: Bottle) => {
    const n = countOf(it.id);
    const price = priceList(it)[0];
    return (
      <span key={it.id} className="pb-cell">
      {n > 0 ? (
        <button type="button" className="mk-minus pb-minus" onClick={() => removeOneOf(it)} aria-label={t.removePortionOf(productName(it.name, lang))} title={t.removePortion}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 12h12" />
          </svg>
        </button>
      ) : null}
      <button
        type="button"
        className={`pb-token${it.available ? "" : " is-out"}${n > 0 ? " is-on" : ""}`}
        disabled={!it.available}
        onClick={(e) => addItem(it, e.currentTarget)}
        aria-label={`${t.addX(productName(it.name, lang))}${it.format ? ` (${formatLabel(it.format, lang)})` : ""}${price ? `, ${formatMoney(price.cents, price.currency, lang)}` : ""}${n ? `. ${t.onBoard(n)}` : ""}`}
      >
        <span className="pb-ram">
          <IngredientBowl item={it} />
          {n > 0 ? <span className="pb-badge">{n}</span> : null}
        </span>
        <span className="pb-token-name">{productName(it.name, lang)}</span>
        <span className="pb-token-price">{!it.available ? t.soldOut : price ? formatMoney(price.cents, price.currency, lang) : ""}</span>
      </button>
      </span>
    );
  };

  return (
    <div className="pb">
      <IngredientDefs />
      <div className="pb-stage">
        <div className="pb-side">{left.map(token)}</div>
        <div className="pb-center">
          <div className="pb-board" ref={boardRef}>
            <span className="pb-board-art" dangerouslySetInnerHTML={{ __html: BOARD_SVG }} />
            {landed.map((p) => {
              const it = items.find((x) => x.id === p.id);
              if (!it) return null;
              return spotsOf(p, it).map((s, i) => (
                <button
                  key={`${p.uid}-${i}`}
                  type="button"
                  tabIndex={i === 0 ? 0 : -1}
                  aria-hidden={i === 0 ? undefined : true}
                  className="pb-piece"
                  style={{
                    left: `${s.x}%`,
                    top: `${s.y}%`,
                    width: `${s.size}%`,
                    ["--rot" as string]: `${s.rot}deg`,
                    ["--d" as string]: `${i * 55}ms`,
                  }}
                  onClick={() => removePortion(p.uid)}
                  aria-label={t.removePortionOf(productName(it.name, lang))}
                >
                  {/* En la tabla siempre van piezas dibujadas: una foto del plato no sirve como pieza suelta */}
                  <IngredientPiece item={{ name: it.name, image: null }} seed={s.seed} className="pb-piece-art" />
                </button>
              ));
            })}
            {portions.length === 0 ? (
              <p className="pb-hint">
                {t.boardHint1}
                <br />
                {t.boardHint2}
              </p>
            ) : null}
          </div>
        </div>
        <div className="pb-side">{right.map(token)}</div>
      </div>
      {more.length > 0 ? <div className="pb-more">{more.map(token)}</div> : null}

      <div className="pb-summary" aria-live="polite">
        {landed.length === 0 ? (
          <p className="pb-empty">{t.plateEmpty}</p>
        ) : (
          <>
            <p className="pb-list">
              {Object.entries(ids.reduce<Record<string, number>>((acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }), {}))
                .map(([id, n]) => {
                  const it = items.find((x) => x.id === id);
                  return `${n > 1 ? `${n} × ` : ""}${productName(it?.name ?? "", lang)}`;
                })
                .join(" · ")}
            </p>
            <p className="pb-count">
              {t.portionsOf(landed.length, MAX_PLATE)}
            </p>
            <p className="pb-total">
              {prices.length ? (
                <>
                  <span>{t.total}</span> <strong>{prices.map((x) => formatMoney(x.cents, x.currency, lang)).join(" · ")}</strong>
                </>
              ) : (
                <span>{t.noCommonCurrency}</span>
              )}
            </p>
            <div className="pb-actions">
              {cart.enabled && line ? (
                <button
                  type="button"
                  className="pb-btn is-main"
                  onClick={() => {
                    cart.add(key, 1);
                    setPortions([]);
                    say(t.plateAdded, true);
                  }}
                >
                  {t.addToOrder}
                </button>
              ) : null}
              <button type="button" className="pb-btn" onClick={() => setPortions(list.current.slice(0, -1))}>
                {t.removeLastPortion}
              </button>
              <button type="button" className="pb-btn" onClick={() => setPortions([])}>
                {t.emptyBoard}
              </button>
            </div>
          </>
        )}
        {note ? (
          <p className="pb-note" role="status">
            {note}{" "}
            {cart.enabled && noteAdded ? (
              <button type="button" className="pb-link" onClick={cart.open}>
                {t.seeMyOrder}
              </button>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
