"use client";

import { useRef, useState } from "react";
import { CURRENCIES } from "@/lib/money";
import type { Bottle, Currency, Model, Section } from "@/lib/types";
import { ImageField, type Photo } from "./ImageField";

const PRESETS: { key: string; label: string; ml: number | null; format: string }[] = [
  { key: "250", label: "250 ml", ml: 250, format: "" },
  { key: "350", label: "350 ml", ml: 350, format: "" },
  { key: "375", label: "375 ml", ml: 375, format: "" },
  { key: "500", label: "500 ml", ml: 500, format: "" },
  { key: "700", label: "700 ml", ml: 700, format: "" },
  { key: "750", label: "750 ml", ml: 750, format: "" },
  { key: "1000", label: "1 litro", ml: 1000, format: "" },
  { key: "balancin", label: "Balancín", ml: null, format: "Balancín" },
  { key: "otro", label: "Otro", ml: null, format: "" },
];

function sizeKeyFor(ml: number, format: string): string {
  if (format.toLowerCase() === "balancín") return "balancin";
  if (format) return "otro";
  return PRESETS.some((p) => p.ml === ml) ? String(ml) : "otro";
}

const cleanModelName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");
/** Para buscar sin importar tildes ni mayúsculas */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Cuántas botellas de la selección se ven antes de pulsar «Ver todas» */
const LIB_FIRST = 10;

function priceText(cents: number): string {
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest ? `${whole}.${String(rest).padStart(2, "0")}` : String(whole);
}

export function BottleForm({
  bottle,
  library,
  initialModel,
  sections,
  defaultCategory,
  onClose,
  onSaved,
}: {
  bottle: Bottle | null;
  library: Model[];
  initialModel: Model | null;
  sections: Section[];
  defaultCategory: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(bottle?.name ?? (initialModel ? cleanModelName(initialModel.name) : ""));
  const [category, setCategory] = useState(bottle?.category ?? defaultCategory);
  const startMl = bottle?.volumeMl ?? initialModel?.volumeMl ?? 750;
  const [sizeKey, setSizeKey] = useState(sizeKeyFor(startMl, bottle?.format ?? ""));
  const [ml, setMl] = useState(String(startMl));
  const [customFormat, setCustomFormat] = useState(
    bottle && sizeKeyFor(bottle.volumeMl, bottle.format) === "otro" ? bottle.format : "",
  );
  const [currentImage, setCurrentImage] = useState<string | null>(
    bottle?.image ?? initialModel?.image ?? null,
  );
  const [pickNonce, setPickNonce] = useState(0);
  // Al editar, la selección empieza cerrada para que el nombre y el precio queden arriba
  const [libOpen, setLibOpen] = useState(!bottle);
  const [libQuery, setLibQuery] = useState("");
  const [libAll, setLibAll] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [prices, setPrices] = useState<Record<Currency, string>>({
    CUP: bottle?.prices.CUP != null ? priceText(bottle.prices.CUP) : "",
    USD: bottle?.prices.USD != null ? priceText(bottle.prices.USD) : "",
    EUR: bottle?.prices.EUR != null ? priceText(bottle.prices.EUR) : "",
  });
  const [shots, setShots] = useState(bottle?.shots ?? false);
  const [shotPrices, setShotPrices] = useState<Record<Currency, string>>({
    CUP: bottle?.shotPrices?.CUP != null ? priceText(bottle.shotPrices.CUP) : "",
    USD: bottle?.shotPrices?.USD != null ? priceText(bottle.shotPrices.USD) : "",
    EUR: bottle?.shotPrices?.EUR != null ? priceText(bottle.shotPrices.EUR) : "",
  });
  const [oldPrices, setOldPrices] = useState<Record<Currency, string>>({
    CUP: bottle?.oldPrices?.CUP != null ? priceText(bottle.oldPrices.CUP) : "",
    USD: bottle?.oldPrices?.USD != null ? priceText(bottle.oldPrices.USD) : "",
    EUR: bottle?.oldPrices?.EUR != null ? priceText(bottle.oldPrices.EUR) : "",
  });
  const [until, setUntil] = useState(bottle?.until ?? "");
  const [portion, setPortion] = useState(bottle?.format ?? "");
  const [ingredients, setIngredients] = useState(bottle?.ingredients ?? "");
  const [glass, setGlass] = useState(bottle?.glass ?? "");
  const [description, setDescription] = useState(bottle?.description ?? "");
  const [available, setAvailable] = useState(bottle?.available ?? true);
  const [isBase, setIsBase] = useState(bottle?.role === "base");
  const [photo, setPhoto] = useState<Photo>({ kind: "keep" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const uploaded = useRef<string | null>(null);
  const mlInput = useRef<HTMLInputElement>(null);

  const kind = sections.find((x) => x.name === category)?.kind ?? "bottle";
  const cocktail = kind !== "bottle"; // sin ml: cóctel, plato u oferta
  const isMaker = kind === "pizza" || kind === "burger";
  const isBuild = kind === "build" || isMaker;
  const isDish = kind === "dish" || isBuild;
  const isOffer = kind === "offer";
  const noun = kind === "cocktail" ? "cóctel" : isBuild ? "ingrediente" : isDish ? "plato" : isOffer ? "oferta" : "botella";
  const mlNumber = cocktail ? 0 : Math.round(Number(ml));
  const local: Record<string, string> = {};
  if (!name.trim()) local.name = cocktail ? `Escribe el nombre del ${noun}.` : "Escribe el nombre de la botella.";
  if (!category.trim()) local.category = "Elige la sección donde va.";
  if (!cocktail && (!ml || !Number.isFinite(mlNumber) || mlNumber < 10 || mlNumber > 20000)) {
    local.volumeMl = "Indica los ml de la botella, entre 10 y 20.000.";
  }
  const filled = CURRENCIES.filter((c) => prices[c.key].trim() !== "");
  if (filled.length === 0) local.price = "Pon el precio en al menos una moneda (CUP, USD o EUR).";
  for (const c of filled) {
    const n = Number(prices[c.key].replace(",", "."));
    if (!Number.isFinite(n) || n < 0) local[`price-${c.key}`] = `El precio en ${c.key} no es válido.`;
  }

  const shotsOn = shots && !cocktail;
  const shotFilled = CURRENCIES.filter((c) => shotPrices[c.key].trim() !== "");
  if (shotsOn) {
    if (shotFilled.length === 0) local.shot = "Pon el precio del trago en al menos una moneda.";
    for (const c of shotFilled) {
      const n = Number(shotPrices[c.key].replace(",", "."));
      if (!Number.isFinite(n) || n < 0) local[`shot-${c.key}`] = `El precio del trago en ${c.key} no es válido.`;
    }
  }

  const lq = plain(libQuery.trim());
  const libMatches = lq ? library.filter((m) => plain(m.name).includes(lq)) : library;
  // Sin buscar: la foto elegida primero, y solo las primeras hasta pulsar «Ver todas»
  const libShown =
    lq || libAll
      ? libMatches
      : [...library.filter((m) => m.image === currentImage), ...library.filter((m) => m.image !== currentImage)].slice(0, LIB_FIRST);

  const errorFor = (field: string) =>
    (touched[field] || touched.__submit ? local[field] : undefined) ?? serverErrors[field];
  const touch = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  function pickModel(model: Model) {
    setName(cleanModelName(model.name));
    setCurrentImage(model.image);
    setPhoto({ kind: "keep" });
    setPickNonce((n) => n + 1);
    if (model.volumeMl) {
      setMl(String(model.volumeMl));
      setSizeKey(sizeKeyFor(model.volumeMl, ""));
    }
    setServerErrors({});
  }

  function pickSize(key: string) {
    setSizeKey(key);
    const preset = PRESETS.find((p) => p.key === key)!;
    if (preset.ml) {
      setMl(String(preset.ml));
    } else {
      setMl("");
      setTimeout(() => mlInput.current?.focus(), 0);
    }
  }

  function onMlChange(value: string) {
    setMl(value);
    setServerErrors((e) => ({ ...e, volumeMl: "" }));
    const preset = PRESETS.find((p) => p.key === sizeKey);
    if (preset?.ml && Number(value) !== preset.ml) setSizeKey("otro");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setTouched({ __submit: true });
    setFormError("");
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      let image = currentImage;
      if (photo.kind === "none") image = null;
      if (photo.kind === "new") {
        if (!uploaded.current) {
          const data = new FormData();
          data.append("archivo", photo.blob, "botella.webp");
          const up = await fetch("/api/imagenes", { method: "POST", body: data });
          const body = await up.json().catch(() => ({}));
          if (!up.ok) {
            setFormError(body.error ?? "No se pudo subir la foto. Inténtalo otra vez.");
            return;
          }
          uploaded.current = body.nombre as string;
        }
        image = uploaded.current;
      }

      const format = cocktail
        ? isDish ? portion.trim() : ""
        : sizeKey === "balancin" ? "Balancín" : sizeKey === "otro" ? customFormat.trim() : "";

      const res = await fetch(bottle ? `/api/bottles/${bottle.id}` : "/api/bottles", {
        method: bottle ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          volumeMl: mlNumber,
          format,
          prices: Object.fromEntries(filled.map((c) => [c.key, prices[c.key].replace(",", ".")])),
          oldPrices: isOffer ? Object.fromEntries(CURRENCIES.filter((c) => oldPrices[c.key].trim() !== "").map((c) => [c.key, oldPrices[c.key].replace(",", ".")])) : {},
          until: isOffer ? until : "",
          shots: shotsOn,
          shotPrices: shotsOn ? Object.fromEntries(shotFilled.map((c) => [c.key, shotPrices[c.key].replace(",", ".")])) : {},
          image,
          description,
          ingredients: kind === "cocktail" || isDish ? ingredients : "",
          glass: kind === "cocktail" ? glass.trim() : "",
          available,
          role: isMaker && isBase ? "base" : undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 422) {
        setServerErrors(body.errors ?? {});
        return;
      }
      if (!res.ok) {
        setFormError(body.error ?? "No se pudo guardar. Inténtalo otra vez.");
        return;
      }
      if (!cocktail && photo.kind === "new" && saveToLibrary && image) {
        // Guardar la foto nueva en la selección para la próxima vez (si falla, no es grave)
        await fetch("/api/modelos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, volumeMl: mlNumber, image }),
        }).catch(() => undefined);
      }
      onSaved(bottle ? "Cambios guardados." : isOffer ? "Oferta publicada." : isBuild ? "Ingrediente agregado." : isDish ? "Plato agregado a la carta." : cocktail ? "Cóctel agregado a la carta." : "Botella agregada a la carta.");
    } catch {
      setFormError("No hay conexión con el servidor. Revisa que la carta siga encendida.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
        <h2 className="text-lg text-[var(--gold-hi)]">
          {bottle ? `Editar ${noun}` : `Agregar ${noun}`}
        </h2>
        <button type="button" className="adm-icon" onClick={onClose} aria-label="Cerrar sin guardar">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {!cocktail && library.length > 0 ? (
          <div>
            {libOpen ? (
              <>
                <label className="adm-label" htmlFor="f-lib">
                  Elige de tu selección de botellas ({library.length})
                </label>
                <div className="lib-search">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m20 20-4.2-4.2M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
                  </svg>
                  <input
                    id="f-lib"
                    type="search"
                    className="adm-input"
                    value={libQuery}
                    placeholder="Busca por nombre: Chivas, Havana…"
                    autoComplete="off"
                    onChange={(e) => setLibQuery(e.target.value)}
                  />
                </div>
                {libShown.length > 0 ? (
                  <ul className="lib-grid" aria-label="Botellas de tu selección">
                    {libShown.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          className="adm-pick"
                          aria-pressed={currentImage === m.image}
                          onClick={() => pickModel(m)}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/imagenes/${m.image}`} alt="" draggable={false} loading="lazy" />
                          <span>{m.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="adm-hint" role="status">
                    Ninguna botella de tu selección se llama «{libQuery.trim()}». Prueba con otra palabra o sube una foto
                    nueva más abajo.
                  </p>
                )}
                <div className="lib-foot">
                  <p className="adm-hint" role={lq ? "status" : undefined}>
                    {lq
                      ? `${libMatches.length} de ${library.length}`
                      : libAll
                        ? "O sube una foto nueva más abajo."
                        : `Se ven ${libShown.length} de ${library.length}. Busca o ábrelas todas.`}
                  </p>
                  {!lq && library.length > LIB_FIRST ? (
                    <button type="button" className="adm-btn adm-btn-sm" onClick={() => setLibAll((v) => !v)}>
                      {libAll ? "Ver menos" : `Ver las ${library.length}`}
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => setLibOpen(true)}>
                Cambiar por una botella de mi selección ({library.length})
              </button>
            )}
          </div>
        ) : null}

        <div>
          <label htmlFor="f-name" className="adm-label">
            Nombre
          </label>
          <input
            id="f-name"
            className="adm-input"
            value={name}
            maxLength={80}
            placeholder="Ej.: Chivas Regal 12"
            onChange={(e) => setName(e.target.value)}
            onBlur={() => touch("name")}
            aria-invalid={errorFor("name") ? true : undefined}
            aria-describedby={errorFor("name") ? "f-name-err" : undefined}
            data-autofocus
          />
          {errorFor("name") ? (
            <p id="f-name-err" className="adm-error">
              {errorFor("name")}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="f-cat" className="adm-label">
            Sección
          </label>
          <select
            id="f-cat"
            className="adm-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            onBlur={() => touch("category")}
            aria-invalid={errorFor("category") ? true : undefined}
          >
            {sections.map((x) => (
              <option key={x.id} value={x.name}>
                {x.name}
              </option>
            ))}
          </select>
          {errorFor("category") ? (
            <p className="adm-error">{errorFor("category")}</p>
          ) : (
            <p className="adm-hint">Las secciones nuevas se crean en la pestaña «Secciones».</p>
          )}
        </div>

        {!cocktail ? (
        <fieldset className="min-w-0 border-0 p-0">
          <legend className="adm-label">Tamaño de la botella</legend>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                className="adm-chip"
                aria-pressed={sizeKey === p.key}
                onClick={() => pickSize(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="f-ml" className="adm-label">
                Cantidad en ml
              </label>
              <input
                id="f-ml"
                ref={mlInput}
                className="adm-input"
                inputMode="numeric"
                value={ml}
                placeholder="Ej.: 1750"
                onChange={(e) => onMlChange(e.target.value.replace(/[^\d]/g, ""))}
                onBlur={() => touch("volumeMl")}
                aria-invalid={errorFor("volumeMl") ? true : undefined}
              />
            </div>
            {sizeKey === "otro" ? (
              <div>
                <label htmlFor="f-format" className="adm-label">
                  Nombre del formato (opcional)
                </label>
                <input
                  id="f-format"
                  className="adm-input"
                  value={customFormat}
                  maxLength={30}
                  placeholder="Ej.: Garrafa"
                  onChange={(e) => setCustomFormat(e.target.value)}
                />
              </div>
            ) : null}
          </div>
          {errorFor("volumeMl") ? (
            <p className="adm-error">{errorFor("volumeMl")}</p>
          ) : sizeKey === "balancin" ? (
            <p className="adm-hint">Escribe cuántos ml tiene tu balancín. En la carta se verá como «Balancín · … ml».</p>
          ) : null}
        </fieldset>
        ) : (
          <>
            {isMaker ? (
              <fieldset className="min-w-0 border-0 p-0">
                <legend className="adm-label">¿Qué es?</legend>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="adm-chip" aria-pressed={isBase} onClick={() => setIsBase(true)}>
                    {kind === "pizza" ? "Base: un tamaño de pizza" : "Base: un tipo de hamburguesa"}
                  </button>
                  <button type="button" className="adm-chip" aria-pressed={!isBase} onClick={() => setIsBase(false)}>
                    Ingrediente
                  </button>
                </div>
                <p className="adm-hint">
                  {isBase
                    ? kind === "pizza"
                      ? "La masa con salsa. El cliente elige un tamaño y le suma ingredientes. En «Porción» pon lo que se ve en el botón: Pequeña, 30 cm…"
                      : "El pan con la carne. El cliente elige uno y le suma ingredientes por capas."
                    : "Se suma al precio de la base cada vez que el cliente lo agrega."}
                </p>
              </fieldset>
            ) : null}
            {isDish ? (
              <div>
                <label htmlFor="f-portion" className="adm-label">
                  {isMaker && isBase ? "Nombre corto en el botón (opcional)" : "Porción (opcional)"}
                </label>
                <input
                  id="f-portion"
                  className="adm-input"
                  value={portion}
                  maxLength={30}
                  placeholder="Ej.: Para 2 personas, 250 g"
                  onChange={(e) => setPortion(e.target.value)}
                />
              </div>
            ) : null}
            {kind === "cocktail" || (isDish && !isBuild) ? (
              <div>
                <label htmlFor="f-ing" className="adm-label">
                  {isDish ? "Lleva (uno por línea, opcional)" : "Ingredientes (uno por línea)"}
                </label>
                <textarea
                  id="f-ing"
                  className="adm-input"
                  rows={isDish ? 4 : 5}
                  value={ingredients}
                  placeholder={isDish ? "Chicharrones\nYuca frita\nMariquitas" : "Ron blanco\nHierbabuena\nLima\nAzúcar\nSoda"}
                  onChange={(e) => setIngredients(e.target.value)}
                />
              </div>
            ) : null}
            {kind === "cocktail" ? (
              <div>
                <label htmlFor="f-glass" className="adm-label">
                  Vaso o copa (opcional)
                </label>
                <input
                  id="f-glass"
                  className="adm-input"
                  value={glass}
                  maxLength={40}
                  placeholder="Ej.: Vaso alto, Copa de cóctel"
                  onChange={(e) => setGlass(e.target.value)}
                />
              </div>
            ) : null}
          </>
        )}

        <fieldset className="min-w-0 border-0 p-0">
          <legend className="adm-label">{isOffer ? "Precio de la oferta (pon el de las monedas que quieras)" : "Precio (pon el de las monedas que quieras)"}</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CURRENCIES.map((c) => (
              <div key={c.key}>
                <label htmlFor={`f-price-${c.key}`} className="mb-1 block text-xs text-[var(--muted)]">
                  {c.label}
                </label>
                <input
                  id={`f-price-${c.key}`}
                  className="adm-input"
                  inputMode="decimal"
                  value={prices[c.key]}
                  placeholder={c.key === "CUP" ? "Ej.: 4500" : "Ej.: 15"}
                  onChange={(e) => setPrices((p) => ({ ...p, [c.key]: e.target.value.replace(/[^\d.,]/g, "") }))}
                  onBlur={() => touch("price")}
                  aria-invalid={errorFor(`price-${c.key}`) || errorFor("price") ? true : undefined}
                />
                {errorFor(`price-${c.key}`) ? <p className="adm-error">{errorFor(`price-${c.key}`)}</p> : null}
              </div>
            ))}
          </div>
          {errorFor("price") ? <p className="adm-error">{errorFor("price")}</p> : null}
        </fieldset>

        {isOffer ? (
          <fieldset className="min-w-0 space-y-3 rounded-xl border border-[var(--line)] p-3">
            <legend className="adm-label px-1">Antes costaba (opcional, sale tachado)</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {CURRENCIES.map((c) => (
                <div key={c.key}>
                  <label htmlFor={`f-old-${c.key}`} className="mb-1 block text-xs text-[var(--muted)]">
                    Antes en {c.label}
                  </label>
                  <input
                    id={`f-old-${c.key}`}
                    className="adm-input"
                    inputMode="decimal"
                    value={oldPrices[c.key]}
                    onChange={(e) => setOldPrices((p) => ({ ...p, [c.key]: e.target.value.replace(/[^\d.,]/g, "") }))}
                  />
                  {errorFor(`old-${c.key}`) ? <p className="adm-error">{errorFor(`old-${c.key}`)}</p> : null}
                </div>
              ))}
            </div>
            <div>
              <label htmlFor="f-until" className="adm-label">
                Válida hasta (opcional)
              </label>
              <input id="f-until" type="date" className="adm-input" value={until} onChange={(e) => setUntil(e.target.value)} />
              <p className="adm-hint">Después de ese día la oferta desaparece sola de la carta. Si lo dejas vacío, se queda hasta que la quites.</p>
              {errorFor("until") ? <p className="adm-error">{errorFor("until")}</p> : null}
            </div>
          </fieldset>
        ) : null}

        {!cocktail ? (
          <fieldset className="min-w-0 space-y-3 rounded-xl border border-[var(--line)] p-3">
            <legend className="adm-label px-1">Venta por tragos</legend>
            <div className="flex min-h-[44px] items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={shots}
                aria-labelledby="f-shots-sw"
                className="adm-switch"
                onClick={() => setShots((v) => !v)}
              />
              <span id="f-shots-sw">Permitir venta por tragos</span>
            </div>
            {shots ? (
              <>
                <p className="adm-hint m-0">Pon lo que cuesta un trago. El cliente podrá pedir la botella entera o tragos sueltos.</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {CURRENCIES.map((c) => (
                    <div key={c.key}>
                      <label htmlFor={`f-shot-${c.key}`} className="mb-1 block text-xs text-[var(--muted)]">
                        Trago en {c.label}
                      </label>
                      <input
                        id={`f-shot-${c.key}`}
                        className="adm-input"
                        inputMode="decimal"
                        value={shotPrices[c.key]}
                        placeholder={c.key === "CUP" ? "Ej.: 300" : "Ej.: 2"}
                        onChange={(e) => setShotPrices((p) => ({ ...p, [c.key]: e.target.value.replace(/[^\d.,]/g, "") }))}
                        onBlur={() => touch("shot")}
                        aria-invalid={errorFor(`shot-${c.key}`) || errorFor("shot") ? true : undefined}
                      />
                      {errorFor(`shot-${c.key}`) ? <p className="adm-error">{errorFor(`shot-${c.key}`)}</p> : null}
                    </div>
                  ))}
                </div>
                {errorFor("shot") ? <p className="adm-error">{errorFor("shot")}</p> : null}
              </>
            ) : (
              <p className="adm-hint m-0">Desactivado: esta botella se vende solo entera, por unidad.</p>
            )}
          </fieldset>
        ) : null}

        <ImageField
          key={`${pickNonce}-${cocktail}`}
          existing={currentImage}
          onChange={setPhoto}
          label={isOffer ? "Foto de la oferta (opcional)" : isBuild ? "Foto del ingrediente (con fondo transparente se ve mejor)" : isDish ? "Foto del plato" : cocktail ? "Foto del cóctel (opcional)" : "Foto de la botella"}
          removeBgDefault={!cocktail}
          wide={isDish || isOffer}
          hint={isDish || isOffer ? "Una foto bien iluminada, mejor horizontal. Se muestra completa, con su fondo." : undefined}
          emptyText={isBuild ? "Sin foto: se muestra un dibujo del ingrediente" : isOffer ? "Sin foto: se muestra solo el texto" : isDish ? "Sin foto: se muestra un plato dibujado" : cocktail ? "Sin foto: se dibuja una copa" : "Sin foto: se dibuja una botella genérica"}
        />
        {!cocktail && photo.kind === "new" ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={saveToLibrary}
              aria-labelledby="f-save-lib"
              className="adm-switch"
              onClick={() => setSaveToLibrary((v) => !v)}
            />
            <span id="f-save-lib" className="text-sm">
              Guardar esta foto en mi selección
            </span>
          </div>
        ) : null}

        <div>
          <label htmlFor="f-desc" className="adm-label">
            Descripción (opcional)
          </label>
          <textarea
            id="f-desc"
            className="adm-input"
            rows={2}
            maxLength={200}
            value={description}
            placeholder="Una frase corta (opcional)"
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={available}
            aria-labelledby="f-av"
            className="adm-switch"
            onClick={() => setAvailable((v) => !v)}
          />
          <span id="f-av">{available ? "Disponible: sale en la carta" : "No disponible: no sale en la carta"}</span>
        </div>
      </div>

      <div className="border-t border-[var(--line)] px-5 py-4">
        {formError ? (
          <p role="alert" className="adm-error mb-3">
            {formError}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button type="submit" className="adm-btn adm-btn-gold flex-1" disabled={busy}>
            {busy ? "Guardando…" : bottle ? "Guardar cambios" : "Agregar a la carta"}
          </button>
          <button type="button" className="adm-btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
