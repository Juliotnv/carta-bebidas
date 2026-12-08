"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Bottle, Currency, PublicData, SectionKind } from "@/lib/types";
import { commonCurrencies, formatMoney, priceList } from "@/lib/money";
import { buildOrderText, lineLabel, makeLine, isMakerKey, isPlateKey, makerKindOf, MAX_QTY, totalIn, whatsappLink, type CartLine } from "@/lib/order";
import { BottlePicture } from "./BottlePicture";
import { MakerMini, PlateMini } from "./PlateMini";

const KEY = "carta_carrito";
const KEY_DATA = "carta_datos_pedido";

type Item = { id: string; qty: number };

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

function readItems(): Item[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is Item => !!x && typeof x.id === "string" && Number.isInteger(x.qty) && x.qty > 0)
      .map((x) => ({ id: x.id, qty: Math.min(MAX_QTY, x.qty) }));
  } catch {
    return [];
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

  useEffect(() => {
    const t = setTimeout(() => {
      setItems(readItems());
      setLoaded(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* sin almacenamiento: el carrito vive solo mientras la página esté abierta */
    }
  }, [items, loaded]);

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
  return (
    <button type="button" className="cart-fab" onClick={onClick} aria-label={`Abrir el carrito, ${count} ${count === 1 ? "producto" : "productos"}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4h2.4l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.8a1.5 1.5 0 0 0 1.45-1.1L20 8H6.2" />
        <circle cx="9.5" cy="19" r="1.4" />
        <circle cx="16.5" cy="19" r="1.4" />
      </svg>
      <span>Carrito</span>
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
  return (
    <div className="cart-step" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Quitar una unidad">
        −
      </button>
      <input
        inputMode="numeric"
        aria-label="Cantidad"
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
          onChange(Number.isFinite(n) ? Math.max(1, Math.min(MAX_QTY, n)) : 1);
        }}
      />
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= MAX_QTY} aria-label="Agregar una unidad">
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
        missing.name && missing.address
          ? "Escribe tu nombre y tu dirección completa para poder llevarte el pedido."
          : missing.name
            ? "Escribe tu nombre para que sepan a quién entregarle el pedido."
            : "Escribe tu dirección completa para poder llevarte el pedido.",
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
      <div ref={box} className="cart-panel" role="dialog" aria-modal="true" aria-label="Tu carrito">
        <header className="cart-head">
          <h2>{step === "cart" ? "Tu carrito" : step === "data" ? "Tus datos" : "Enviar el pedido"}</h2>
          <button type="button" className="cart-x" data-close onClick={onClose} aria-label="Cerrar el carrito">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="cart-body">
          {lines.length === 0 ? (
            <div className="cart-empty">
              <p>Tu carrito está vacío.</p>
              <p className="cart-sub">Toca una botella y elige «Agregar al carrito».</p>
              <button type="button" className="cart-btn" onClick={onClose}>
                Ver la carta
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
                        <p className="cart-name">{lineLabel(l.bottle, l.shot)}</p>
                        <p className="cart-sub">
                          {currency && unit != null
                            ? `${formatMoney(unit, currency)} c/u`
                            : priceList(l).map((p) => formatMoney(p.cents, p.currency)).join(" · ")}
                        </p>
                        <div className="cart-controls">
                          <Stepper value={l.qty} onChange={(n) => setQty(l.key, n)} label={`Cantidad de ${lineLabel(l.bottle, l.shot)}`} />
                          <button type="button" className="cart-link" onClick={() => remove(l.key)}>
                            Quitar
                          </button>
                        </div>
                      </div>
                      {currency && unit != null ? <p className="cart-line-total">{formatMoney(unit * l.qty, currency)}</p> : null}
                    </li>
                  );
                })}
              </ul>

              {common.length > 1 ? (
                <div className="cart-cur" role="radiogroup" aria-label="Moneda del total">
                  {common.map((c) => (
                    <button key={c} type="button" role="radio" aria-checked={c === currency} className={c === currency ? "is-on" : ""} onClick={() => setPicked(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              ) : null}
              {currency ? (
                <p className="cart-total">
                  <span>Total</span>
                  <strong>{formatMoney(total, currency)}</strong>
                </p>
              ) : (
                <p className="cart-sub">Estos productos no comparten moneda: el total se confirma por WhatsApp.</p>
              )}
            </>
          ) : step === "data" ? (
            <form id="cart-form" onSubmit={goContact} noValidate className="cart-form">
              <label className={`cart-field${bad.name ? " is-bad" : ""}${bad.name && shake ? " is-shake" : ""}`}>
                <span>Tu nombre (obligatorio)</span>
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
                <span>Dirección de entrega (obligatoria)</span>
                <textarea
                  ref={addressRef}
                  value={address}
                  rows={3}
                  maxLength={240}
                  placeholder="Calle, número, entre calles, municipio…"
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
                <span>Nota para el pedido (opcional)</span>
                <input value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: llamar al llegar" />
              </label>
              {error && (bad.name || bad.address) ? (
                <p id="cart-err" className="cart-error" role="alert">
                  {error}
                </p>
              ) : null}
            </form>
          ) : (
            <div className="cart-contact">
              <p className="cart-sub">Elige con quién quieres hacer el pedido. Se abrirá su WhatsApp con tu pedido ya escrito.</p>
              {orders.contacts.length === 0 ? (
                <p className="cart-error" role="status">
                  Ahora mismo no hay nadie disponible para atender pedidos. Vuelve a intentarlo más tarde; tu carrito se queda guardado.
                </p>
              ) : (
                <ul className="cart-people">
                  {orders.contacts.map((c) => (
                    <li key={c.id}>
                      <a href={whatsappLink(c.phone, text)} target="_blank" rel="noopener noreferrer" className="cart-person" onClick={() => setSent(true)}>
                        <span className="cart-person-dot" aria-hidden="true" />
                        <span>
                          <strong>{c.name}</strong>
                          <small>Disponible · Escribir por WhatsApp</small>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <details className="cart-preview">
                <summary>Ver el mensaje que se enviará</summary>
                <pre>{text}</pre>
              </details>
              {sent ? (
                <div className="cart-sent" role="status">
                  <p>¿Ya enviaste tu pedido por WhatsApp?</p>
                  <button
                    type="button"
                    className="cart-btn cart-btn-ghost"
                    onClick={() => {
                      clear();
                      onClose();
                    }}
                  >
                    Sí, vaciar el carrito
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
                  Vaciar carrito
                </button>
                <button type="button" className="cart-btn" onClick={() => setStep("data")}>
                  Hacer pedido
                </button>
              </>
            ) : step === "data" ? (
              <>
                <button type="button" className="cart-link" onClick={() => setStep("cart")}>
                  ← Volver al carrito
                </button>
                <button type="submit" form="cart-form" className="cart-btn">
                  Continuar
                </button>
              </>
            ) : (
              <button type="button" className="cart-link" onClick={() => setStep("data")}>
                ← Cambiar mis datos
              </button>
            )}
          </footer>
        ) : null}
      </div>
    </div>
  );
}
