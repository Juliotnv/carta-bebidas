"use client";

import { useId } from "react";

/**
 * Botella genérica que se dibuja cuando una botella todavía no tiene foto.
 * No lleva marcas: solo una silueta con etiqueta neutra.
 */
const TONES = [
  { glass: "#3a2209", liquid: "#c9821f", liquid2: "#7a430c", cap: "#d9b25f" }, // ámbar
  { glass: "#10301a", liquid: "#2f7a3c", liquid2: "#123d1c", cap: "#d9b25f" }, // verde
  { glass: "#3b0f12", liquid: "#a3262b", liquid2: "#4d0d10", cap: "#c9a24f" }, // rojo
  { glass: "#0c2f33", liquid: "#2c8a8f", liquid2: "#0d3f43", cap: "#d9b25f" }, // turquesa
  { glass: "#2a1a0a", liquid: "#8a5a2b", liquid2: "#3d2410", cap: "#b8924a" }, // caoba
];

function GlassArt({ tone, className }: { tone: number; className?: string }) {
  const t = TONES[tone % TONES.length];
  return (
    <svg viewBox="0 0 100 262" className={className} role="img" aria-label="Cóctel" preserveAspectRatio="xMidYMax meet">
      <path d="M22 120 L78 120 L70 236 Q69 244 60 244 L40 244 Q31 244 30 236 Z" fill="#ffffff" fillOpacity="0.12" stroke="#f6e1a4" strokeOpacity="0.55" strokeWidth="1.6" />
      <path d="M25 146 L75 146 L70 236 Q69 244 60 244 L40 244 Q31 244 30 236 Z" fill={t.liquid} fillOpacity="0.85" />
      <rect x="40" y="170" width="14" height="14" rx="2" fill="#ffffff" fillOpacity="0.35" transform="rotate(12 47 177)" />
      <rect x="52" y="196" width="14" height="14" rx="2" fill="#ffffff" fillOpacity="0.3" transform="rotate(-10 59 203)" />
      <path d="M60 150 L74 78" stroke="#dcae5a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="124" r="11" fill="none" stroke="#8fbf4a" strokeWidth="3" />
      <path d="M26 126 L34 122" stroke="#8fbf4a" strokeWidth="2" />
      <path d="M32 136 C32 160 36 200 38 232" fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function BottleArt({
  tone,
  className,
  cocktail = false,
}: {
  tone: number;
  className?: string;
  cocktail?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const t = TONES[tone % TONES.length];
  if (cocktail) return <GlassArt tone={tone} className={className} />;
  const body =
    "M40 30 L60 30 L60 78 C60 98 82 104 82 132 L82 238 Q82 252 68 252 L32 252 Q18 252 18 238 L18 132 C18 104 40 98 40 78 Z";
  return (
    <svg
      viewBox="0 0 100 262"
      className={className}
      role="img"
      aria-label="Botella"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <linearGradient id={`${id}-liq`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={t.liquid2} />
          <stop offset="0.45" stopColor={t.liquid} />
          <stop offset="1" stopColor={t.liquid2} />
        </linearGradient>
        <linearGradient id={`${id}-cap`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={t.cap} stopOpacity="0.7" />
          <stop offset="0.4" stopColor="#f3dfa2" />
          <stop offset="1" stopColor={t.cap} stopOpacity="0.8" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={body} />
        </clipPath>
      </defs>
      <rect x="38" y="8" width="24" height="24" rx="3" fill={`url(#${id}-cap)`} />
      <path d={body} fill={t.glass} />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="10" y="92" width="80" height="170" fill={`url(#${id}-liq)`} />
      </g>
      <rect x="24" y="148" width="52" height="68" rx="3" fill="#f1e2bd" />
      <rect x="24" y="148" width="52" height="68" rx="3" fill="none" stroke="#b89445" strokeWidth="1.2" />
      <circle cx="50" cy="168" r="8" fill="none" stroke="#8f6a24" strokeWidth="1.4" />
      <rect x="32" y="184" width="36" height="3" rx="1.5" fill="#8f6a24" />
      <rect x="37" y="192" width="26" height="2.5" rx="1.2" fill="#b89445" />
      <rect x="40" y="200" width="20" height="2.5" rx="1.2" fill="#b89445" />
      <path
        d="M24 136 C24 112 42 106 42 80 L42 40"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.28"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
