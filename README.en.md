<div align="center">

[Español](README.md) · **English**

# 🥃 Digital drinks menu for bars and restaurants

**A bar-themed web menu with a WhatsApp order cart, "build your own pizza / burger / platter", and an admin panel where the owner changes prices and photos instantly. Works on phones, on a PC, and as a desktop app.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-desktop-47848F?logo=electron&logoColor=white)
![Cloudflare Tunnel](https://img.shields.io/badge/Cloudflare-Tunnel-F38020?logo=cloudflare&logoColor=white)

</div>

---

## What is it?

A digital menu that replaces the paper one. The customer scans the table's QR code, browses the drinks on a **bar shelf** with cut-out photos, checks prices in several currencies, builds an order and sends it by **WhatsApp** to whichever staff member is available. The owner manages everything from a **private panel**, without touching code.

> The interface and the owner's guides are in Spanish, because the app is built for bars in Spanish-speaking countries.

## Features

| For the customer | For the owner (`/admin` panel) |
|---|---|
| Drinks shelf with real cut-out photos and a bar-top reflection | Products, prices (CUP, USD, EUR) and availability, updated instantly |
| A detail card for each product, priced per bottle or per shot | Sections (bottles, cocktails, dishes, offers, "build your own…") |
| Cocktails with glass, ingredients and photo | Photo upload with **automatic background removal** in the browser |
| **Build your own platter, pizza and burger**, ingredient by ingredient | Reusable photo library |
| Offers with an end date and a discount | Team: owner and staff accounts |
| Cart and a **WhatsApp** order that is already written | Who receives orders and when they are available |
| Reviews, light/dark mode and search | QR codes for the tables and one-click publishing to the internet |

## Tech stack

- **Next.js 16 (App Router)** + **React 19** + **TypeScript**.
- **Tailwind CSS 4** plus custom CSS for the bar look.
- **JSON file storage** with atomic writes (no database to install) and an images folder.
- **Custom authentication:** scrypt password hashes and an HMAC-signed session cookie.
- **Electron** for the Windows desktop version.
- **Cloudflare Tunnel** to publish the menu online without opening ports.

## Architecture at a glance

```mermaid
flowchart LR
    C[Customer<br/>phone via QR] --> PX{proxy.ts}
    D[Owner / staff<br/>local network or desktop] --> PX
    PX -->|public| CARTA[Menu /<br/>Menu, Cart, Builders]
    PX -->|local network only| ADMIN[Panel /admin]
    CARTA --> API[API /api/*]
    ADMIN --> API
    API --> STORE[lib/store.ts<br/>atomic read and write]
    STORE --> JSON[(datos-carta/carta.json)]
    STORE --> IMG[(datos-carta/imagenes)]
    CARTA -->|order| WA[WhatsApp]
```

The full explanation (layers, data, seed batches, security and desktop) is in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## How to run it

### Option 1 · Windows, double-click

1. Install **Node.js 20 or later** from [nodejs.org](https://nodejs.org) (LTS button).
2. Download the repository with **Code → Download ZIP** and unzip it.
3. Double-click **`INSTALAR.bat`** (install), then **`INICIAR.bat`** (start).
4. Open <http://localhost:3000>. The panel is at <http://localhost:3000/admin> (the first time, you create the owner account).

The full owner's guide is in **[LEEME.md](LEEME.md)** and online publishing is covered in **[PUBLICAR-EN-INTERNET.md](PUBLICAR-EN-INTERNET.md)** (both in Spanish).

### Option 2 · Developers

```bash
git clone https://github.com/Juliotnv/carta-bebidas.git
cd carta-bebidas
npm install
npm run dev
```

On first run, `datos-carta/` is created with a sample menu (drinks, cocktails with photos, pizzas, burgers and platters). To use a different data folder: `CARTA_DATA_DIR=path`.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server. |
| `npm run build` then `npm start` | Optimized production build. |
| `npm run typecheck` | Type checking. |
| `PROBAR-ESCRITORIO.bat` / `CREAR-INSTALADOR-EXE.bat` | Try or package the desktop app. |

## Project structure

```
src/
├── app/
│   ├── page.tsx          # The public menu
│   ├── admin/            # Panel: products, sections, library, settings, team, QR, tunnel
│   └── api/              # auth, bottles, secciones, modelos, imagenes, pedidos, resenas, qr, settings, users
├── components/           # Menu (shelf and cards), Cart, FoodBuilder, PlateBuilder, Offers, Reviews…
├── lib/                  # store (data), auth, validate, money, order (WhatsApp), ingredient art
└── proxy.ts              # What can be reached from the internet
public/semillas/          # Built-in photos (credits in CREDITOS-FOTOS.md)
escritorio/               # Electron desktop app
*.bat                     # Install, start and package on Windows
```

## Security

The panel and private API are only reachable on the local network; from the internet only the menu, photos and reviews are available. Passwords use scrypt, sessions are signed, and everything that reaches the API is validated. Details in **[SECURITY.md](SECURITY.md)**.

## Credits

The built-in photos come from Wikimedia Commons and Open Food Facts under free licenses; authors and licenses are listed in **[CREDITOS-FOTOS.md](CREDITOS-FOTOS.md)**.

## Author

Built by **[@Juliotnv](https://github.com/Juliotnv)**. Personal project; all rights reserved (except third-party photos, under their own licenses).
