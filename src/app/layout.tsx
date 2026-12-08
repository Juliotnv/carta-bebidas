import type { Metadata, Viewport } from "next";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/nunito/500.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Carta de bebidas",
  description: "Nuestra selección de bebidas y sus precios.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(location.pathname.indexOf('/admin')===0){document.documentElement.setAttribute('data-theme','dark');return}var l=document.cookie.match(/(?:^|; )carta_idioma=([a-z]{2})(?:;|$)/);if(l)document.documentElement.lang=l[1];var t=localStorage.getItem('carta_tema');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');if(t==='light'){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','#f4eee5')}}catch(e){}})()",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
