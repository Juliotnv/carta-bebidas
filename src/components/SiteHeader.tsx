import type { Settings } from "@/lib/types";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({ settings, hasReviews }: { settings: Settings; hasReviews: boolean }) {
  const name = settings.businessName || "Carta de bebidas";
  const showHours = settings.hours.enabled && settings.hours.days.some((d) => !d.closed);
  return (
    <header className="site-head">
      <a href="#inicio" className="site-brand" aria-label={`${name}, ir al inicio`}>
        {settings.logo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={`/api/imagenes/${settings.logo}`} alt="" className="site-logo" data-brand={settings.logo.startsWith("seed-logo") ? "" : undefined} />
        ) : null}
        <span className="site-name">{name}</span>
      </a>
      <div className="site-head-right">
      <nav className="site-nav" aria-label="Principal">
        <a href="#carta">Carta</a>
        {showHours ? <a href="#horario">Horario</a> : null}
        {hasReviews ? <a href="#resenas">Reseñas</a> : null}
        {settings.social.length > 0 || settings.address ? <a href="#contacto">Contacto</a> : null}
      </nav>
      <ThemeToggle />
      </div>
    </header>
  );
}
