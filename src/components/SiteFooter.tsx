import type { Settings } from "@/lib/types";
import { networkLabel } from "@/lib/social";
import { dayLabel, fmtTime } from "@/lib/hours";
import { CookieSettingsButton } from "./CookieBanner";
// La versión que se muestra es la del instalador, para no tener que cambiarla a mano
import desktop from "../../escritorio/package.json";

export function SiteFooter({ settings }: { settings: Settings }) {
  const name = settings.businessName || "Carta de bebidas";
  const showHours = settings.hours.enabled && settings.hours.days.some((d) => !d.closed);
  const hasContact = settings.social.length > 0 || !!settings.address;

  return (
    <footer className="site-foot" id="contacto">
      <div className="site-foot-grid">
        <div>
          <p className="site-foot-title site-foot-brand">{name}</p>
          {settings.subtitle ? <p className="site-foot-text">{settings.subtitle}</p> : null}
          {settings.address ? <p className="site-foot-text">{settings.address}</p> : null}
        </div>

        {showHours ? (
          <div>
            <p className="site-foot-title">Horario</p>
            <table className="site-foot-hours">
              <tbody>
                {settings.hours.days.map((d, i) => (
                  <tr key={i}>
                    <th scope="row">{dayLabel(i)}</th>
                    <td>{d.closed ? "Cerrado" : `${fmtTime(d.open)} – ${fmtTime(d.close)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {hasContact && settings.social.length > 0 ? (
          <div>
            <p className="site-foot-title">Síguenos</p>
            <ul className="site-social" aria-label="Redes sociales">
              {settings.social.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {networkLabel(s.network)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="site-foot-bar">
        <p>
          © {new Date().getFullYear()} {name}
        </p>
        <p>
          {settings.cookies.enabled ? (
            <>
              <CookieSettingsButton /> ·{" "}
            </>
          ) : null}
          <a href="/admin" className="site-link">
            Acceso del personal
          </a>
        </p>
        <p className="site-ver" style={{ opacity: 0.5, fontSize: 12 }}>Versión {desktop.version} · diciembre 2026</p>
      </div>
    </footer>
  );
}
