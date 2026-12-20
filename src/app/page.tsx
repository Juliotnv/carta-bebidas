import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { BarBackground } from "@/components/BarBackground";
import { CartProvider } from "@/components/Cart";
import { CookieBanner } from "@/components/CookieBanner";
import { Carta } from "@/components/Carta";
import { I18nProvider } from "@/components/I18n";
import { Reviews } from "@/components/Reviews";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { dict, LANG_COOKIE, pickLang, type Lang } from "@/lib/i18n";
import { getPublicData } from "@/lib/store";
// La versión que se muestra es la del instalador, para no tener que cambiarla a mano
import desktop from "../../escritorio/package.json";

export const dynamic = "force-dynamic";

/** Idioma elegido con la banderita (se guarda en una cookie); sin elegir, español. */
async function currentLang(): Promise<Lang> {
  return pickLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = getPublicData();
  const t = dict(await currentLang());
  const title = t.metaTitle(settings.businessName);
  return {
    title,
    description: t.metaDescription(title),
    openGraph: { title, type: "website" },
  };
}

export default async function Home() {
  const { settings, sections, bottles, reviews } = getPublicData();
  const lang = await currentLang();
  return (
    <I18nProvider lang={lang} title={settings.businessName}>
      <BarBackground />
      <CartProvider
        bottles={bottles}
        orders={settings.orders}
        business={settings.businessName}
        kinds={Object.fromEntries(sections.map((x) => [x.name, x.kind]))}
      >
      <div className="site" id="inicio">
        <SiteHeader settings={settings} hasReviews={settings.reviews.mode !== "off" || reviews.length > 0} />
        <main>
          <Carta settings={settings} sections={sections} bottles={bottles} />
          <Reviews reviews={reviews} mode={settings.reviews.mode} />
        </main>
        {/* En la copia de la nube no hay panel: sin botón del personal */}
        <SiteFooter settings={settings} version={desktop.version} staff={(await headers()).get("x-carta-nube") !== "1"} />
      </div>
      </CartProvider>
      {settings.cookies.enabled ? <CookieBanner text={settings.cookies.text} /> : null}
    </I18nProvider>
  );
}
