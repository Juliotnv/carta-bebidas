"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- enlaces normales: en la copia de la nube la carta es otra página fija */

import { useT } from "./I18n";

export function NotFoundBody({ name, logo }: { name: string; logo: string | null }) {
  const t = useT();
  const title = name || t.defaultName;
  return (
    <main className="nf">
      <div className="nf-box">
        <a href="/" className="nf-brand" aria-label={t.goHome(title)}>
          {logo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={`/api/imagenes/${logo}`} alt="" className="site-logo" data-brand={logo.startsWith("seed-logo") ? "" : undefined} />
          ) : null}
          <span className="nf-name">{title}</span>
        </a>
        <h1>{t.nfTitle}</h1>
        <p>{t.nfText}</p>
        <a href="/" className="bar-add nf-back">
          {t.nfBack}
        </a>
      </div>
    </main>
  );
}
