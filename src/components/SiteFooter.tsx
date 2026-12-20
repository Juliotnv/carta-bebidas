"use client";

import type { Settings } from "@/lib/types";
import { networkLabel } from "@/lib/social";
import { dayLabel, fmtTime } from "@/lib/hours";
import { networkName, ownerText } from "@/lib/i18n";
import { CookieSettingsButton } from "./CookieBanner";
import { useI18n } from "./I18n";

export function SiteFooter({ settings, version, staff = true }: { settings: Settings; version: string; staff?: boolean }) {
  const { lang, t } = useI18n();
  const name = settings.businessName || t.defaultName;
  const showHours = settings.hours.enabled && settings.hours.days.some((d) => !d.closed);
  const hasContact = settings.social.length > 0 || !!settings.address;

  return (
    <footer className="site-foot" id="contacto">
      <div className="site-foot-grid">
        <div>
          <p className="site-foot-title site-foot-brand">{name}</p>
          {settings.subtitle ? <p className="site-foot-text">{ownerText(settings.subtitle, lang)}</p> : null}
          {settings.address ? <p className="site-foot-text">{settings.address}</p> : null}
        </div>

        {showHours ? (
          <div>
            <p className="site-foot-title">{t.hours}</p>
            <table className="site-foot-hours">
              <tbody>
                {settings.hours.days.map((d, i) => (
                  <tr key={i}>
                    <th scope="row">{dayLabel(i, lang)}</th>
                    <td>{d.closed ? t.closed : `${fmtTime(d.open, lang)} – ${fmtTime(d.close, lang)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {hasContact && settings.social.length > 0 ? (
          <div>
            <p className="site-foot-title">{t.follow}</p>
            <ul className="site-social" aria-label={t.social}>
              {settings.social.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {networkName(s.network, networkLabel(s.network), lang)}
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
              <CookieSettingsButton />
              {staff ? " · " : null}
            </>
          ) : null}
          {staff ? (
            <a href="/admin" className="site-link">
              {t.staff}
            </a>
          ) : null}
        </p>
        <p className="site-ver" style={{ opacity: 0.5, fontSize: 12 }}>{t.version(version)}</p>
      </div>
    </footer>
  );
}
