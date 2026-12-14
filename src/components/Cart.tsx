"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Bottle, Currency, PublicData, SectionKind } from "@/lib/types";
import { commonCurrencies, formatMoney, priceList } from "@/lib/money";
import { buildOrderText, lineLabel, makeLine, isMakerKey, isPlateKey, makerKindOf, MAX_QTY, totalIn, whatsappLink, type CartLine } from "@/lib/order";
import { BottlePicture } from "./BottlePicture";
import { MakerMini, PlateMini } from "./PlateMini";
import { useI18n, useT } from "./I18n";

const KEY = "carta_carrito";
const KEY_DATA = "carta_datos_pedido";
/** El carrito guardado se vacía solo si pasan 12 horas sin tocarlo (la próxima noche se empieza de cero). */
const CART_TTL = 12 * 60 * 60 * 1000;

type Item = { id: string; qty: number };
type Saved = { items: Item[]; at: number };

type CartApi = {
  enabled: boolean;
  count: number;
  qtyOf: (id: string) => number;
  /** Devuelve cuántas unidades se agregaron de verdad (el tope es 99 por producto). */
  add: (id: string, qty: number) => number;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: () => void;
};

const CartContext = createContext<CartApi>({
  enabled: false,
  count: 0,
  qtyOf: () => 0,
  add: () => 0,
  setQty: () => undefined,
  remove: () => undefined,
  clear: () => undefined,
  open: () => undefined,
});

export const useCart = () => useContext(CartContext);

function cleanItems(list: unknown): Item[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((x): x is Item => !!x && typeof x.id === "string" && Number.isInteger(x.qty) && x.qty > 0)
    .map((x) => ({ id: x.id, qty: Math.min(MAX_QTY, x.qty) }));
}

/**
 * Lee el carrito guardado. Se guarda como `{ items, at }`, donde `at` es la última vez que se tocó;
 * si pasaron más de 12 horas, se descarta. Los carritos de antes (una lista sin fecha) cuentan desde ahora.
 */
function readSaved(): Saved {
  const now = Date.now();
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(parsed)) return { items: cleanItems(parsed), at: now };
    if (parsed && typeof parsed === "object") {
      const { items, at } = parsed as { items?: unknown; at?: unknown };
      const when = typeof at === "number" && Number.isFinite(at) && at <= now ? at : now;
      if (now - when > CART_TTL) return { items: [], at: now };
      return { items: cleanItems(items), at: when };
    }
  } catch {
    /* dato roto: se empieza de cero */
  }
  return { items: [], at: now };
}

function writeSaved(saved: Saved) {
  try {
    if (saved.items.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* sin almacenamiento: el carrito vive solo mientras la página esté abierta */
  }
}

export function CartProvider({
  bottles,
  orders,
  business,
  kinds = {},
  children,
}: {
  bottles: Bottle[];
  orders: PublicData["settings"]["orders"];
  business: string;
  /** Tipo de cada sección por su nombre, para dibujar cada producto con su forma. */
  kinds?: Record<string, SectionKind>;
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const enabled = orders.enabled;

  // Cuándo se tocó el carrito por última vez y qué se guardó, para no renovar la fecha con solo abrir la página
  const touched = useRef(0);
  const savedJson = useRef("");

  useEffect(() => {
    const t = setTimeout(() => {
      const saved = readSaved();
      touched.current = saved.at;
      savedJson.current = JSON.stringify(saved.items);
      writeSaved(saved);
      setItems(saved.items);
      setLoaded(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const json = JSON.stringify(items);
    if (json === savedJson.current) return;
    savedJson.current = json;
    touched.current = Date.now();
    writeSaved({ items, at: touched.current });
  }, [items, loaded]);

  // Con la página abierta (o al volver a ella), el carrito también se vacía al cumplir las 12 horas
  useEffect(() => {
    if (!loaded) return;
    const check = () => {
      if (Date.now() - touched.current > CART_TTL) setItems((list) => (list.length ? [] : list));
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    const every = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearInterval(every);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [loaded]);

  // Solo cuentan los productos que siguen en la carta y están disponibles
  const lines: CartLine[] = useMemo(
    () =>
      items.flatMap((it) => {
        const line = makeLine(bottles, it.id, it.qty);
        return line ? [line] : [];
      }),
    [items, bottles],
  );
  const count = lines.reduce((n, l) => n + l.qty, 0);

  const qtyOf = useCallback((id: string) => items.find((i) => i.id === id)?.qty ?? 0, [items]);

  const add = useCallback(
    (id: string, qty: number) => {
      const current = items.find((i) => i.id === id)?.qty ?? 0;
      const next = Math.min(MAX_QTY, current + Math.max(1, qty));
      setItems((list) =>
        list.some((i) => i.id === id) ? list.map((i) => (i.id === id ? { ...i, qty: next } : i)) : [...list, { id, qty: next }],
      );
      return next - current;
    },
    [items],
  );
  const setQty = useCallback(
    (id: string, qty: number) =>
      setItems((list) => list.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i))),
    [],
  );
  const remove = useCallback((id: string) => setItems((list) => list.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);
  const open = useCallback(() => setIsOpen(true), []);

  const api: CartApi = { enabled, count, qtyOf, add, setQty, remove, clear, open };

  return (
    <CartContext.Provider value={api}>
      {children}
      {enabled ? (
        <>
          <CartFab count={count} onClick={open} />
          {isOpen ? (
            <CartDrawer
              lines={lines}
              orders={orders}
              business={business}
              kinds={kinds}
              onClose={() => setIsOpen(false)}
              setQty={setQty}
              remove={remove}
              clear={clear}
            />
          ) : null}
        </>
      ) : null}
    </CartContext.Provider>
  );
}

function CartFab({ count, onClick }: { count: number; onClick: () => void }) {
  const t = useT();
  return (
    <button type="button" className="cart-fab" onClick={onClick} aria-label={t.openCart(count)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4h2.4l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.8a1.5 1.5 0 0 0 1.45-1.1L20 8H6.2" />
        <circle cx="9.5" cy="19" r="1.4" />
        <circle cx="16.5" cy="19" r="1.4" />
      </svg>
      <span>{t.cart}</span>
      {count > 0 ? <span className="cart-fab-badge">{count}</span> : null}
    </button>
  );
}

function Stepper({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
}) {
  const t = useT();
  return (
    <div className="cart-step" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t.removeUnit}>
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={t.quantity}
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isFinite(n) ? Math.max(1, Math.min(MAX_QTY, n)) : 1);
        }}
      />
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= MAX_QTY} aria-label={t.addUnit}>
        +
      </button>
    </div>
  );
}
export { Stepper };

type Step = "cart" | "data" | "contact";

function CartDrawer({
  lines,
  orders,
  business,
  kinds,
  onClose,
  setQty,
  remove,
  clear,
}: {
  lines: CartLine[];
  orders: PublicData["settings"]["orders"];
  business: string;
  kinds: Record<string, SectionKind>;
  onClose: () => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
}) {
  const { lang, t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<Step>("cart");
  const common = commonCurrencies(lines);
  const [picked, setPicked] = useState<Currency | null>(null);
  const currency: Currency | null = picked && common.includes(picked) ? picked : (common[0] ?? null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [bad, setBad] = useState<{ name: boolean; address: boolean }>({ name: false, address: false });
  const [shake, setShake] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);
  const [sent, setSent] = useState(false);

  // Recordar nombre y dirección en este dispositivo
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY_DATA) ?? "{}") as { name?: string; address?: string };
        if (typeof saved.name === "string") setName(saved.name);
        if (typeof saved.address === "string") setAddress(saved.address);
      } catch {
        /* sin datos guardados */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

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
    } else if (event.key === "Tab") {
      const items = box.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea, select, a[href]");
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

  const total = currency ? totalIn(lines, currency) : 0;
  const text = buildOrderText({ business, lines, currency, name: name.trim(), address: address.trim(), notes: notes.trim() });

  function goContact(e: React.FormEvent) {
    e.preventDefault();
    const missing = { name: name.trim().length < 2, address: address.trim().length < 5 };
    if (missing.name || missing.address) {
      setBad(missing);
      setError(
        missing.name && missing.address ? t.errNameAddress : missing.name ? t.errName : t.errAddress,
      );
      // Vibración del teléfono (si lo permite) y sacudida de los campos
      try {
        navigator.vibrate?.([90, 60, 90]);
      } catch {
        /* no todos los dispositivos vibran */
      }
      setShake(false);
      window.setTimeout(() => setShake(true), 20);
      window.setTimeout(() => setShake(false), 650);
      (missing.name ? nameRef.current : addressRef.current)?.focus();
      return;
    }
    setBad({ name: false, address: false });
    setError("");
    try {
      localStorage.setItem(KEY_DATA, JSON.stringify({ name: name.trim(), address: address.trim() }));
    } catch {
      /* no pasa nada */
    }
    setStep("contact");
  }

  return (
    <div className="cart-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={onKeyDown}>
      <div ref={box} className="cart-panel" role="dialog" aria-modal="true" aria-label={t.yourCart}>
        <header className="cart-head">
          <h2>{step === "cart" ? t.yourCart : step === "data" ? t.yourData : t.sendOrder}</h2>
          <button type="button" className="cart-x" data-close onClick={onClose} aria-label={t.closeCart}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="cart-body">
          {lines.length === 0 ? (
            <div className="cart-empty">
              <p>{t.cartEmpty}</p>
              <p className="cart-sub">{t.cartEmptyHint}</p>
              <button type="button" className="cart-btn" onClick={onClose}>
                {t.seeMenu}
              </button>
            </div>
          ) : step === "cart" ? (
            <>
              <ul className="cart-lines">
                {lines.map((l) => {
                  const unit = currency ? l.prices[currency] : undefined;
                  return (
                    <li key={l.key} className="cart-line">
                      <div className="cart-thumb">
                        {isPlateKey(l.key) ? <PlateMini /> : isMakerKey(l.key) ? <MakerMini kind={makerKindOf(l.key)} /> : <BottlePicture bottle={l.bottle} kind={kinds[l.bottle.category]} />}
                      </div>
                      <div className="cart-info">
                        <p className="cart-name">{lineLabel(l.bottle, l.shot, lang)}</p>
                        <p className="cart-sub">
                          {currency && unit != null
                            ? `${formatMoney(unit, currency, lang)} ${t.each}`
                            : priceList(l).map((p) => formatMoney(p.cents, p.currency, lang)).join(" · ")}
                        </p>
                        <div className="cart-controls">
                          <Stepper value={l.qty} onChange={(n) => setQty(l.key, n)} label={t.qtyOf(lineLabel(l.bottle, l.shot, lang))} />
                          <button type="button" className="cart-link" onClick={() => remove(l.key)}>
                            {t.remove}
                          </button>
                        </div>
                      </div>
                      {currency && unit != null ? <p className="cart-line-total">{formatMoney(unit * l.qty, currency, lang)}</p> : null}
                    </li>
                  );
                })}
              </ul>

              {common.length > 1 ? (
                <div className="cart-cur" role="radiogroup" aria-label={t.totalCurrency}>
                  {common.map((c) => (
                    <button key={c} type="button" role="radio" aria-checked={c === currency} className={c === currency ? "is-on" : ""} onClick={() => setPicked(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              ) : null}
              {currency ? (
                <p className="cart-total">
                  <span>{t.total}</span>
                  <strong>{formatMoney(total, currency, lang)}</strong>
                </p>
              ) : (
                <p className="cart-sub">{t.noCommonCurrencyCart}</p>
              )}
            </>
          ) : step === "data" ? (
            <form id="cart-form" onSubmit={goContact} noValidate className="cart-form">
              <label className={`cart-field${bad.name ? " is-bad" : ""}${bad.name && shake ? " is-shake" : ""}`}>
                <span>{t.nameLabel}</span>
                <input
                  ref={nameRef}
                  value={name}
                  maxLength={60}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (bad.name) setBad((b) => ({ ...b, name: false }));
                  }}
                  aria-invalid={bad.name ? true : undefined}
                  aria-describedby={bad.name ? "cart-err" : undefined}
                  autoComplete="name"
                />
              </label>
              <label className={`cart-field${bad.address ? " is-bad" : ""}${bad.address && shake ? " is-shake" : ""}`}>
                <span>{t.addressLabel}</span>
                <textarea
                  ref={addressRef}
                  value={address}
                  rows={3}
                  maxLength={240}
                  placeholder={t.addressPlaceholder}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (bad.address) setBad((b) => ({ ...b, address: false }));
                  }}
                  aria-invalid={bad.address ? true : undefined}
                  aria-describedby={bad.address ? "cart-err" : undefined}
                  autoComplete="street-address"
                />
              </label>
              <label className="cart-field">
                <span>{t.noteLabel}</span>
                <input value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder={t.notePlaceholder} />
              </label>
              {error && (bad.name || bad.address) ? (
                <p id="cart-err" className="cart-error" role="alert">
                  {error}
                </p>
              ) : null}
            </form>
          ) : (
            <div className="cart-contact">
              <p className="cart-sub">{t.chooseContact}</p>
              {orders.contacts.length === 0 ? (
                <p className="cart-error" role="status">
                  {t.nobody}
                </p>
              ) : (
                <ul className="cart-people">
                  {orders.contacts.map((c) => (
                    <li key={c.id}>
                      <a href={whatsappLink(c.phone, text)} target="_blank" rel="noopener noreferrer" className="cart-person" onClick={() => setSent(true)}>
                        <span className="cart-person-dot" aria-hidden="true" />
                        <span>
                          <strong>{c.name}</strong>
                          <small>{t.availableWhatsapp}</small>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <details className="cart-preview">
                <summary>{t.previewMessage}</summary>
                <pre>{text}</pre>
              </details>
              {sent ? (
                <div className="cart-sent" role="status">
                  <p>{t.sentQuestion}</p>
                  <button
                    type="button"
                    className="cart-btn cart-btn-ghost"
                    onClick={() => {
                      clear();
                      onClose();
                    }}
                  >
                    {t.yesEmptyCart}
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {lines.length > 0 ? (
          <footer className="cart-foot">
            {step === "cart" ? (
              <>
                <button type="button" className="cart-link" onClick={clear}>
                  {t.emptyCart}
                </button>
                <button type="button" className="cart-btn" onClick={() => setStep("data")}>
                  {t.placeOrder}
                </button>
              </>
            ) : step === "data" ? (
              <>
                <button type="button" className="cart-link" onClick={() => setStep("cart")}>
                  {t.backToCart}
                </button>
                <button type="submit" form="cart-form" className="cart-btn">
                  {t.continue}
                </button>
              </>
            ) : (
              <button type="button" className="cart-link" onClick={() => setStep("data")}>
                {t.changeData}
              </button>
            )}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
