"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Bottle } from "@/lib/types";
import { formatMoney, priceList } from "@/lib/money";
import { makeLine, makerKey, MAX_MAKER, type MakerKind } from "@/lib/order";
import {
  BURGER_DEFS,
  cheeseSvg,
  LAYER_SPEC,
  layerKind,
  layerSvg,
  PIZZA_BASE_SVG,
  PIZZA_DEFS,
  scatterTopping,
  toppingKind,
  toppingSvg,
  type Layer,
} from "@/lib/builderArt";
import { useCart } from "./Cart";
import { formatLabel } from "@/lib/i18n";
import { productName } from "@/lib/i18nCatalog";
import { useI18n } from "./I18n";
import { IngredientArtFor } from "./IngredientThumb";

type Pick = { uid: number; id: string };

/** Máximo de veces que va el mismo ingrediente en la pizza (normal + 2 extras). */
const MAX_SAME = 3;
/** Máximo de extras (repeticiones) en total; los ingredientes nuevos siempre entran una vez. */
const MAX_EXTRAS = 8;

const svg = (html: string, className: string, style?: React.CSSProperties) => (
  <span className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />
);

export function FoodBuilder({ items, kind }: { items: Bottle[]; kind: MakerKind }) {
  const cart = useCart();
  // `tx` son los textos en el idioma elegido (la `t` de más abajo es el tipo de ingrediente)
  const { lang, t: tx } = useI18n();
  const nameOf = (b: Bottle) => productName(b.name, lang);
  const bases = items.filter((b) => b.role === "base");
  const extras = items.filter((b) => b.role !== "base");
  const [baseId, setBaseId] = useState(() => (bases[Math.min(1, bases.length - 1)] ?? bases[0])?.id ?? "");
  const [picks, setPicks] = useState<Pick[]>([]);
  const [caption, setCaption] = useState("");
  const [delta, setDelta] = useState<{ n: number; text: string } | null>(null);
  const [added, setAdded] = useState(false);
  const [bounce, setBounce] = useState<{ n: number; id: string } | null>(null);
  const [emptyAsk, setEmptyAsk] = useState(false);
  const uid = useRef(1);
  const timers = useRef<number[]>([]);
  // Desde dónde sale volando cada ingrediente: el centro de su botón, medido respecto a la pizza o la hamburguesa
  const targetRef = useRef<HTMLDivElement>(null);
  const origins = useRef(new Map<number, { x: number; y: number; w: number; h: number; k: number }>());

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const base = bases.find((b) => b.id === baseId) ?? bases[0];
  const byId = (id: string) => items.find((x) => x.id === id);
  const count = (id: string) => picks.filter((p) => p.id === id).length;
  const key = base ? makerKey(kind, base.id, picks.map((p) => p.id)) : "";
  const line = key ? makeLine(items, key, 1) : null;
  const totals = line ? priceList(line) : [];

  function flashDelta(it: Bottle, sign: 1 | -1) {
    const p = priceList(it)[0];
    if (!p) return;
    setDelta({ n: Date.now(), text: `${sign > 0 ? "+" : "−"}${formatMoney(p.cents, p.currency, lang)}` });
  }

  function add(it: Bottle, from?: HTMLElement) {
    if (!it.available) return;
    const n = count(it.id);
    // Cada ingrediente entra siempre al menos una vez; el tope solo frena los extras
    const extras = picks.length - new Set(picks.map((p) => p.id)).size;
    const full = n > 0 && (extras >= MAX_EXTRAS || picks.length >= MAX_MAKER);
    if (full || (kind === "pizza" && n >= MAX_SAME)) {
      setCaption(full ? tx.tooLoaded(kind, nameOf(it)) : tx.alreadyTriple(nameOf(it)));
      if (kind === "pizza") {
        // Las piezas caen, rebotan en la pizza y se van: se ve que no caben
        const b = { n: Date.now(), id: it.id };
        setBounce(b);
        later(() => setBounce((x) => (x?.n === b.n ? null : x)), 1100);
      }
      return;
    }
    const u = uid.current++;
    const art = from?.querySelector<HTMLElement>(".mk-token-art") ?? from;
    const target = targetRef.current;
    if (art && target) {
      const a = art.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      const k = target.offsetWidth ? t.width / target.offsetWidth : 1; // la pizza está escalada según el tamaño
      origins.current.set(u, { x: a.left + a.width / 2 - t.left, y: a.top + a.height / 2 - t.top, w: t.width, h: t.height, k: k || 1 });
    }
    setPicks((list) => [...list, { uid: u, id: it.id }]);
    setAdded(false);
    setEmptyAsk(false);
    setCaption(n === 0 ? tx.xAdded(nameOf(it)) : n === 1 ? tx.extraOf(nameOf(it)) : n === 2 ? tx.tripleOf(nameOf(it)) : `${n + 1} × ${nameOf(it)}`);
    flashDelta(it, 1);
  }

  function removeOne(id: string, u?: number) {
    const it = byId(id);
    setPicks((list) => {
      const i = u !== undefined ? list.findIndex((p) => p.uid === u) : list.map((p) => p.id).lastIndexOf(id);
      return i < 0 ? list : [...list.slice(0, i), ...list.slice(i + 1)];
    });
    setAdded(false);
    if (it) {
      setCaption(tx.xRemoved(nameOf(it)));
      flashDelta(it, -1);
    }
  }

  function addToOrder(force = false) {
    if (!line) return;
    // Sin ningún ingrediente: se avisa antes, por si el cliente se olvidó de elegir
    if (picks.length === 0 && !force) {
      setEmptyAsk(true);
      return;
    }
    setEmptyAsk(false);
    cart.add(key, 1);
    setAdded(true);
    setCaption(tx.makerAdded(kind));
    later(() => {
      setPicks([]);
      setAdded(false);
    }, 1400);
  }

  /* ---------- Escenario: pizza ---------- */
  const baseIndex = Math.max(0, bases.findIndex((b) => b.id === base?.id));
  const scale = bases.length > 1 ? 0.8 + (0.2 * baseIndex) / (bases.length - 1) : 1;

  const pizzaLayers = useMemo(() => {
    if (kind !== "pizza") return null;
    const seen = new Map<string, number>();
    const cheese: { uid: number; layer: number; it: Bottle }[] = [];
    const toppings: { uid: number; layer: number; it: Bottle }[] = [];
    for (const p of picks) {
      const it = items.find((x) => x.id === p.id);
      if (!it) continue;
      const layer = seen.get(p.id) ?? 0;
      seen.set(p.id, layer + 1);
      if (toppingKind(it.name) === "queso") cheese.push({ uid: p.uid, layer, it });
      else toppings.push({ uid: p.uid, layer, it });
    }
    return { cheese, toppings };
  }, [kind, picks, items]);

  /* ---------- Escenario: hamburguesa ---------- */
  const stack = useMemo(() => {
    if (kind !== "burger") return null;
    const layers: { key: string; kind: Layer; seed: number; fresh?: boolean; uid?: number }[] = [
      { key: "pan-abajo", kind: "panAbajo", seed: 1 },
      { key: `base-${base?.id ?? ""}`, kind: base && layerKind(base.name) === "pollo" ? "pollo" : "carne", seed: 2 },
      ...picks.map((p) => {
        const it = items.find((x) => x.id === p.id);
        return { key: `c-${p.uid}`, kind: it ? layerKind(it.name) : ("generic" as Layer), seed: p.uid + 3, fresh: true, uid: p.uid };
      }),
    ];
    const UNIT = 0.35; // % del escenario por unidad de dibujo (el pan mide 200 → 70 %)
    let y = 0;
    const placed = layers.map((l) => {
      const spec = LAYER_SPEC[l.kind];
      const at = Math.max(0, y - (spec.sink ?? 0));
      y = at + spec.h - spec.overlap;
      return { ...l, at };
    });
    const top = y;
    const total = (top + LAYER_SPEC.panArriba.h) * UNIT;
    const s = Math.min(1, 84 / total);
    return { placed, top, unit: UNIT * s, width: 70 * s };
  }, [kind, picks, items, base]);

  if (!base) {
    return <p className="mk-empty">{tx.missingBase(kind)}</p>;
  }

  const basePrice = priceList(base)[0];
  // Como en la picada: hasta 10 ingredientes a los lados de la pizza o la hamburguesa, el resto debajo
  const half = Math.ceil(Math.min(extras.length, 10) / 2);
  const left = extras.slice(0, half);
  const right = extras.slice(half, 10);
  const more = extras.slice(10);
  const summary = [...new Set(picks.map((p) => p.id))]
    .map((id) => {
      const n = count(id);
      return `${n > 1 ? `${n} × ` : ""}${productName(byId(id)?.name ?? "", lang)}`;
    })
    .join(" · ");

  const cell = (it: Bottle) => {
    const n = count(it.id);
    const p = priceList(it)[0];
    return (
      <span key={it.id} className="mk-cell">
        {n > 0 ? (
          <button type="button" className="mk-minus" onClick={() => removeOne(it.id)} aria-label={tx.removePortionOf(nameOf(it))} title={tx.removePortion}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 12h12" />
            </svg>
          </button>
        ) : null}
        <button
          type="button"
          className={`mk-token${n ? " is-on" : ""}${it.available ? "" : " is-out"}`}
          disabled={!it.available}
          onClick={(e) => add(it, e.currentTarget)}
          aria-label={`${tx.addX(nameOf(it))}${p ? `, ${formatMoney(p.cents, p.currency, lang)}` : ""}${n ? `. ${tx.youHave(n)}` : ""}`}
        >
          <span className="mk-token-art">
            <IngredientArtFor item={it} kind={kind} />
            {n > 0 ? (
              <span key={n} className="mk-badge">
                {n}
              </span>
            ) : null}
          </span>
          <span className="mk-token-name">{nameOf(it)}</span>
          <span className="mk-token-price">{!it.available ? tx.soldOut : p ? `+${formatMoney(p.cents, p.currency, lang)}` : ""}</span>
        </button>
      </span>
    );
  };

  return (
    <div className={`mk mk--${kind}`}>
      <span className="pb-defs" dangerouslySetInnerHTML={{ __html: kind === "pizza" ? PIZZA_DEFS : BURGER_DEFS }} />

      {bases.length > 1 ? (
        <div className="mk-sizes" role="radiogroup" aria-label={tx.sizeGroup(kind)}>
          {bases.map((b) => {
            const p = priceList(b)[0];
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b.id === base.id}
                disabled={!b.available}
                className="mk-size"
                onClick={() => {
                  setBaseId(b.id);
                  setAdded(false);
                  setCaption(tx.sizeCaption(kind, b.format ? formatLabel(b.format, lang) : nameOf(b)));
                }}
              >
                <span>{b.format ? formatLabel(b.format, lang) : nameOf(b)}</span>
                {p ? <small>{formatMoney(p.cents, p.currency, lang)}</small> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mk-row">
      <div className="pb-side mk-side">{left.map(cell)}</div>
      <div className="mk-stage">
        {kind === "pizza" && pizzaLayers ? (
          <div className="mk-pizza" ref={targetRef} style={{ transform: `scale(${scale})` }}>
            {svg(PIZZA_BASE_SVG, "mk-fill")}
            {pizzaLayers.cheese.map((c) => (
              <span key={`q-${c.uid}`} className="mk-fill mk-cheese" style={{ zIndex: 1 }} dangerouslySetInnerHTML={{ __html: cheeseSvg(c.layer) }} />
            ))}
            {pizzaLayers.toppings.map(({ uid: u, layer, it }) => {
              const t = toppingKind(it.name);
              const o = origins.current.get(u);
              // Sobre la pizza siempre van piezas dibujadas; la foto del ingrediente se ve en su botón
              return scatterTopping(t, layer, u).map((s, i) => {
                const style = {
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: `${s.size}%`,
                  ["--rot" as string]: `${s.rot}deg`,
                  ["--d" as string]: o ? `${(i * 28) % 320}ms` : `${(i * 37) % 420}ms`,
                  // Las piezas salen del botón del ingrediente y vuelan hasta su sitio
                  ...(o
                    ? {
                        ["--fx" as string]: `${((o.x - (s.x / 100) * o.w) / o.k).toFixed(1)}px`,
                        ["--fy" as string]: `${((o.y - (s.y / 100) * o.h) / o.k).toFixed(1)}px`,
                      }
                    : {}),
                  zIndex: 2,
                };
                // Tocar un ingrediente sobre la pizza lo quita (esa capa); con teclado se usa el «−» o las etiquetas
                return (
                  <span
                    key={`${u}-${i}`}
                    className={`mk-top is-tap${o ? " is-fly" : ""}`}
                    style={style}
                    title={tx.removeX(nameOf(it))}
                    onClick={() => removeOne(it.id, u)}
                    dangerouslySetInnerHTML={{ __html: toppingSvg(t, s.seed) }}
                  />
                );
              });
            })}
            {bounce
              ? (() => {
                  const it = byId(bounce.id);
                  if (!it) return null;
                  const t = toppingKind(it.name);
                  return scatterTopping(t, 5, bounce.n % 997)
                    .slice(0, 6)
                    .map((s, i) => (
                      <span
                        key={`b-${bounce.n}-${i}`}
                        className="mk-top is-bounce"
                        aria-hidden="true"
                        style={{
                          left: `${s.x}%`,
                          top: `${s.y}%`,
                          width: `${s.size}%`,
                          ["--rot" as string]: `${s.rot}deg`,
                          ["--d" as string]: `${i * 60}ms`,
                          ["--dx" as string]: `${(s.x - 50) * 1.6}px`,
                          zIndex: 5,
                        }}
                        dangerouslySetInnerHTML={{ __html: toppingSvg(t, s.seed) }}
                      />
                    ));
                })()
              : null}
          </div>
        ) : null}

        {kind === "burger" && stack ? (
          <div className="mk-burger" ref={targetRef}>
            <span className="mk-plate-shadow" style={{ width: `${stack.width * 1.1}%` }} />
            {stack.placed.map((l, i) => {
              const bottom = 6 + l.at * stack.unit;
              const height = LAYER_SPEC[l.kind].h * stack.unit;
              const o = l.uid !== undefined ? origins.current.get(l.uid) : undefined;
              return (
              <span
                key={l.key}
                className={`mk-layer${l.fresh ? ` is-tap ${o ? "is-fly" : "is-fresh"}` : ""}`}
                title={l.uid !== undefined ? tx.tapToRemove : undefined}
                onClick={
                  l.uid !== undefined
                    ? () => {
                        const p = picks.find((x) => x.uid === l.uid);
                        if (p) removeOne(p.id, p.uid);
                      }
                    : undefined
                }
                style={{
                  bottom: `${bottom}%`,
                  height: `${height}%`,
                  width: `${stack.width * (l.kind === "lechuga" || l.kind === "queso" ? 1.04 : 1)}%`,
                  zIndex: i + 1,
                  // La capa sale del botón del ingrediente y vuela hasta su sitio en la hamburguesa
                  ...(o
                    ? {
                        ["--fx" as string]: `${(o.x - o.w / 2).toFixed(1)}px`,
                        ["--fy" as string]: `${(o.y - o.h * (1 - (bottom + height / 2) / 100)).toFixed(1)}px`,
                      }
                    : {}),
                }}
                dangerouslySetInnerHTML={{ __html: layerSvg(l.kind, l.seed) }}
              />
              );
            })}
            <span
              key={`top-${picks.length}`}
              className={`mk-layer mk-bun-top${picks.length ? " is-hop" : ""}`}
              style={{
                bottom: `${6 + stack.top * stack.unit}%`,
                height: `${LAYER_SPEC.panArriba.h * stack.unit}%`,
                width: `${stack.width}%`,
                zIndex: 60,
              }}
              dangerouslySetInnerHTML={{ __html: layerSvg("panArriba", 1) }}
            />
          </div>
        ) : null}
      </div>
      <div className="pb-side mk-side">{right.map(cell)}</div>
      </div>
      {more.length > 0 ? <div className="pb-more mk-more">{more.map(cell)}</div> : null}

      <p className="mk-caption" aria-live="polite">
        {caption || (picks.length === 0 ? tx.tapIngredient : " ")}
      </p>

      <div className="pb-summary mk-summary" aria-live="polite">
        {picks.length === 0 ? (
          <p className="pb-empty">{tx.makerEmpty(kind)}</p>
        ) : (
          <p className="pb-list">{summary}</p>
        )}
        <p className="pb-count">
          {tx.makerTitle(kind, base.format ? formatLabel(base.format, lang) : nameOf(base))}
          {basePrice ? ` · ${tx.basePrice(formatMoney(basePrice.cents, basePrice.currency, lang))}` : ""}
        </p>
        <p className="pb-total mk-total">
          {totals.length ? (
            <>
              <span>{tx.total}</span> <strong>{totals.map((x) => formatMoney(x.cents, x.currency, lang)).join(" · ")}</strong>
            </>
          ) : (
            <span>{tx.noCommonCurrency}</span>
          )}
          {delta ? (
            <span key={delta.n} className="mk-delta" aria-hidden="true">
              {delta.text}
            </span>
          ) : null}
        </p>

        {emptyAsk && cart.enabled ? (
          <div className="mk-ask" role="alert">
            <p className="mk-ask-title">{tx.emptyAskTitle(kind)}</p>
            <p className="mk-ask-text">{tx.emptyAskText(kind)}</p>
            <div className="pb-actions">
              <button
                type="button"
                className="pb-btn is-main"
                autoFocus
                onClick={(e) => {
                  setEmptyAsk(false);
                  const first = e.currentTarget.closest(".mk")?.querySelector<HTMLButtonElement>(".mk-token:not(:disabled)");
                  first?.scrollIntoView({ behavior: "smooth", block: "center" });
                  first?.focus({ preventScroll: true });
                }}
              >
                {tx.chooseIngredients}
              </button>
              <button type="button" className="pb-btn" onClick={() => addToOrder(true)}>
                {tx.orderAsIs}
              </button>
            </div>
          </div>
        ) : (
          <div className="pb-actions">
            {cart.enabled && line ? (
              <button type="button" className={`pb-btn is-main${added ? " is-done" : ""}`} onClick={() => addToOrder()} disabled={added}>
                {added ? tx.addedCheck : tx.addToCart}
              </button>
            ) : null}
            {picks.length > 0 ? (
              <>
                <button type="button" className="pb-btn" onClick={() => removeOne(picks[picks.length - 1].id, picks[picks.length - 1].uid)}>
                  {tx.removeLastOne}
                </button>
                <button
                  type="button"
                  className="pb-btn"
                  onClick={() => {
                    setPicks([]);
                    setAdded(false);
                    setDelta(null);
                    setCaption(tx.plainMaker(kind));
                  }}
                >
                  {tx.emptyIt}
                </button>
              </>
            ) : null}
          </div>
        )}

        {added && cart.enabled ? (
          <p className="pb-note" role="status">
            {tx.makerAdded(kind)}{" "}
            <button type="button" className="pb-link" onClick={cart.open}>
              {tx.seeCart}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}
