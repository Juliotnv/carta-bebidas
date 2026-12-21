import type { Metadata } from "next";
import { cookies } from "next/headers";
import { BarBackground } from "@/components/BarBackground";
import { I18nProvider } from "@/components/I18n";
import { NotFoundBody } from "@/components/NotFoundBody";
import { LANG_COOKIE, pickLang } from "@/lib/i18n";
import { getPublicData } from "@/lib/store";

// Título de la pestaña; en otro idioma lo cambia I18nProvider al abrir
export const metadata: Metadata = { title: "Esta página no está en la carta", robots: { index: false } };

/** Página para cualquier dirección que no existe, aquí y en la copia de la nube (404.html). */
export default async function NotFound() {
  const { settings } = getPublicData();
  const lang = pickLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <I18nProvider lang={lang} title={settings.businessName} notFound>
      <BarBackground />
      <NotFoundBody name={settings.businessName} logo={settings.logo} />
    </I18nProvider>
  );
}
