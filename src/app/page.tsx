import type { Metadata } from "next";
import { BarBackground } from "@/components/BarBackground";
import { CartProvider } from "@/components/Cart";
import { CookieBanner } from "@/components/CookieBanner";
import { Carta } from "@/components/Carta";
import { Reviews } from "@/components/Reviews";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicData } from "@/lib/store";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const { settings } = getPublicData();
  const title = settings.businessName ? `${settings.businessName} · Carta de bebidas` : "Carta de bebidas";
  return {
    title,
    description: `${title}: whiskies, rones, cócteles y más, con sus precios.`,
    openGraph: { title, type: "website" },
  };
}

export default function Home() {
  const { settings, sections, bottles, reviews } = getPublicData();
  return (
    <>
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
        <SiteFooter settings={settings} />
      </div>
      </CartProvider>
      {settings.cookies.enabled ? <CookieBanner text={settings.cookies.text} /> : null}
    </>
  );
}
