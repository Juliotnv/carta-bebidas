<div align="center">

**Español** · [English](README.en.md)

# 🥃 Carta de bebidas digital para bares y restaurantes

**Carta web con estética de bar, carrito de pedidos por WhatsApp, "arma tu pizza / hamburguesa / picada" y panel para que el dueño cambie precios y fotos al momento. Funciona en el celular, en la PC y como app de escritorio.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-escritorio-47848F?logo=electron&logoColor=white)
![Cloudflare Tunnel](https://img.shields.io/badge/Cloudflare-Tunnel-F38020?logo=cloudflare&logoColor=white)

</div>

---

## ¿Qué es?

Una carta digital que reemplaza la carta de papel: el cliente escanea el QR de la mesa, ve las bebidas en una **repisa de bar** con fotos recortadas, consulta precios en varias monedas, arma su pedido y lo envía por **WhatsApp** a la persona del local que esté disponible. El dueño lo administra todo desde un **panel privado**, sin tocar código.

## Funciones

| Para el cliente | Para el dueño (panel `/admin`) |
|---|---|
| Repisa de bebidas con fotos reales recortadas y reflejo en la barra | Productos, precios (CUP, USD, EUR) y disponibilidad al momento |
| Ficha de cada producto con precio por botella o por trago | Secciones (botellas, cócteles, platos, ofertas, "arma tu…") |
| Cócteles con vaso, ingredientes y foto | Subida de fotos con **quitado de fondo automático** en el navegador |
| **Arma tu picada, pizza y hamburguesa** ingrediente por ingrediente | Biblioteca de fotos reutilizables |
| Ofertas con fecha de fin y descuento | Equipo: cuentas de dueño y trabajadores |
| Carrito y pedido por **WhatsApp** ya escrito | Personas que reciben pedidos y su disponibilidad |
| Reseñas, modo claro/oscuro y buscador | Código QR para las mesas y publicación en internet con un botón |

## Tecnologías

- **Next.js 16 (App Router)** + **React 19** + **TypeScript**.
- **Tailwind CSS 4** y CSS propio para la estética de bar.
- **Almacenamiento en archivo JSON** con escritura atómica (sin base de datos que instalar) y carpeta de imágenes.
- **Autenticación propia:** contraseñas con scrypt y cookie de sesión firmada con HMAC.
- **Electron** para la versión de escritorio de Windows.
- **Cloudflare Tunnel** para publicar la carta en internet sin abrir puertos.

## Arquitectura en un vistazo

```mermaid
flowchart LR
    C[Cliente<br/>celular por QR] --> PX{proxy.ts}
    D[Dueño / personal<br/>red local o escritorio] --> PX
    PX -->|público| CARTA[Carta /<br/>Menu, Cart, Builders]
    PX -->|solo red local| ADMIN[Panel /admin]
    CARTA --> API[API /api/*]
    ADMIN --> API
    API --> STORE[lib/store.ts<br/>lectura y escritura atómica]
    STORE --> JSON[(datos-carta/carta.json)]
    STORE --> IMG[(datos-carta/imagenes)]
    CARTA -->|pedido| WA[WhatsApp]
```

La explicación completa (capas, datos, lotes de fábrica, seguridad y escritorio) está en **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Cómo verla funcionando

### Opción 1 · Windows, con doble clic

1. Instala **Node.js 20 o superior** desde [nodejs.org](https://nodejs.org) (botón LTS).
2. Descarga el repositorio con **Code → Download ZIP** y descomprímelo.
3. Doble clic en **`INSTALAR.bat`** y después en **`INICIAR.bat`**.
4. Abre <http://localhost:3000>. El panel está en <http://localhost:3000/admin> (la primera vez creas la cuenta del dueño).

La guía completa para el dueño está en **[LEEME.md](LEEME.md)** y la publicación en internet en **[PUBLICAR-EN-INTERNET.md](PUBLICAR-EN-INTERNET.md)**.

### Opción 2 · Desarrolladores

```bash
git clone https://github.com/Juliotnv/carta-bebidas.git
cd carta-bebidas
npm install
npm run dev
```

La primera vez se crea `datos-carta/` con la carta de ejemplo (bebidas, cócteles con foto, pizzas, hamburguesas y picadas). Para usar otra carpeta de datos: `CARTA_DATA_DIR=ruta`.

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` y `npm start` | Versión optimizada. |
| `npm run typecheck` | Comprobación de tipos. |
| `PROBAR-ESCRITORIO.bat` / `CREAR-INSTALADOR-EXE.bat` | Probar o empaquetar la app de escritorio. |

## Estructura del proyecto

```
src/
├── app/
│   ├── page.tsx          # La carta pública
│   ├── admin/            # Panel: productos, secciones, biblioteca, ajustes, equipo, QR, túnel
│   └── api/              # auth, bottles, secciones, modelos, imagenes, pedidos, resenas, qr, settings, users
├── components/           # Menu (repisa y fichas), Cart, FoodBuilder, PlateBuilder, Offers, Reviews…
├── lib/                  # store (datos), auth, validate, money, order (WhatsApp), arte de ingredientes
└── proxy.ts              # Qué se puede ver desde internet
public/semillas/          # Fotos de fábrica (créditos en CREDITOS-FOTOS.md)
escritorio/               # App de escritorio con Electron
*.bat                     # Instalar, iniciar y empaquetar en Windows
```

## Seguridad

Panel y API privados solo en la red local; desde internet solo la carta, las fotos y las reseñas. Contraseñas con scrypt, sesiones firmadas y validación de todo lo que llega a la API. Detalles en **[SECURITY.md](SECURITY.md)**.

## Créditos

Las fotos de fábrica vienen de Wikimedia Commons y Open Food Facts con licencias libres; autores y licencias en **[CREDITOS-FOTOS.md](CREDITOS-FOTOS.md)**.

## Autor

Desarrollado por **[@Juliotnv](https://github.com/Juliotnv)**. Proyecto personal; todos los derechos reservados (salvo las fotos de terceros, con su licencia).
