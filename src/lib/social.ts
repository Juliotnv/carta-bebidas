import type { SocialNetwork } from "./types";

export const NETWORKS: {
  key: SocialNetwork;
  label: string;
  placeholder: string;
  hint: string;
}[] = [
  { key: "instagram", label: "Instagram", placeholder: "@tulocal  o  https://instagram.com/tulocal", hint: "Tu usuario con @ o el enlace." },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/tulocal", hint: "El enlace de tu página." },
  { key: "whatsapp", label: "WhatsApp", placeholder: "+53 5 123 4567", hint: "Tu número con código de país." },
  { key: "tiktok", label: "TikTok", placeholder: "@tulocal  o  https://tiktok.com/@tulocal", hint: "Tu usuario con @ o el enlace." },
  { key: "telegram", label: "Telegram", placeholder: "@tulocal  o  https://t.me/tulocal", hint: "Tu usuario con @ o el enlace." },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@tulocal", hint: "El enlace de tu canal." },
  { key: "x", label: "X (Twitter)", placeholder: "@tulocal  o  https://x.com/tulocal", hint: "Tu usuario con @ o el enlace." },
  { key: "tripadvisor", label: "TripAdvisor", placeholder: "https://tripadvisor.com/…", hint: "El enlace de tu local." },
  { key: "web", label: "Página web", placeholder: "https://tulocal.com", hint: "El enlace de tu página." },
  { key: "otro", label: "Otro enlace", placeholder: "https://…", hint: "Cualquier enlace que empiece con https://" },
];

export const networkLabel = (key: SocialNetwork) =>
  NETWORKS.find((n) => n.key === key)?.label ?? "Enlace";

const HANDLE_BASE: Partial<Record<SocialNetwork, string>> = {
  instagram: "https://instagram.com/",
  tiktok: "https://tiktok.com/@",
  telegram: "https://t.me/",
  x: "https://x.com/",
};

/**
 * Convierte lo que escribe el dueño (usuario, número o enlace) en un enlace
 * seguro. Devuelve null si no se entiende. Solo se permiten http/https.
 */
export function normalizeSocial(network: SocialNetwork, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (network === "whatsapp") {
    if (/^https?:\/\//i.test(value)) return safeUrl(value);
    const digits = value.replace(/[^\d]/g, "");
    return digits.length >= 8 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
  }

  const base = HANDLE_BASE[network];
  if (base && /^@?[A-Za-z0-9._]{2,40}$/.test(value)) {
    return base + value.replace(/^@/, "");
  }
  return safeUrl(/^https?:\/\//i.test(value) ? value : `https://${value}`);
}

function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString().slice(0, 300);
  } catch {
    return null;
  }
}
