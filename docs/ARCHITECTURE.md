[Español](ARQUITECTURA.md) · **English**

# Drinks menu architecture

How the menu is built, how data flows, and why each decision was made.

## 1. Overview

It is a **full-stack Next.js** application with no external database: all content (sections, products, prices, settings, users, reviews) lives in **one JSON file** and the photos in a folder. That way it installs on the bar's PC with a double-click and is backed up by copying a folder.

```mermaid
flowchart TB
    subgraph Browser
        P[Public menu<br/>app/page.tsx]
        A[Private panel<br/>app/admin]
    end
    subgraph Server["Next.js server"]
        PX[proxy.ts<br/>blocks the panel from the internet]
        API[app/api/*<br/>validated with lib/validate]
        AU[lib/auth<br/>scrypt + HMAC cookie]
        ST[lib/store<br/>reads, migrates and writes]
    end
    J[(datos-carta/carta.json)]
    I[(datos-carta/imagenes)]
    S[public/semillas<br/>built-in photos]
    WA[WhatsApp]

    P --> PX --> API
    A --> PX
    API --> AU
    API --> ST
    ST --> J
    ST --> I
    S -.copied on first run.-> I
    P -->|order already written| WA
```

## 2. Layers and folders

| Folder / file | Responsibility |
|---|---|
| `src/app/page.tsx` | Public page: reads the data on the server and delivers the menu already assembled. |
| `src/components/Menu.tsx` | The bar shelf, section tabs, and each product's card (price per bottle or per shot). |
| `src/components/Cart.tsx` + `lib/order.ts` | Cart, totals per currency, and the order text for WhatsApp. |
| `src/components/PlateBuilder.tsx`, `FoodBuilder.tsx` | "Build your platter" and "build your pizza / burger": ingredients on the sides, summary and total. |
| `src/components/Offers.tsx`, `Reviews.tsx` | Offers strip with end dates, and customer reviews. |
| `src/app/admin/*` | Panel: products, sections, photo library, settings, team, table QR codes and tunnel. |
| `src/app/api/*` | REST API for the panel and for reviews. |
| `src/lib/store.ts` | The single gateway to the data: reading, migrations from older versions, "seed batches" and atomic writes. |
| `src/lib/auth.ts` | Users (owner and staff), scrypt passwords and the signed session cookie. |
| `src/lib/validate.ts` | Checks and cleans everything that reaches the API before it is saved. |
| `src/lib/removeBackground.ts` | Removes the plain background from uploaded photos, in the owner's browser. |
| `src/proxy.ts` | If the request arrives through the Cloudflare tunnel, only the menu, photos and reviews get through. |
| `escritorio/` | Desktop app (Electron) that starts the server and opens the window. |

## 3. Data model (`carta.json`)

Each product belongs to a section by name (`bottle.category`), and the **section's type** decides how it is drawn: bottle shelf, cocktails with photos, dishes, offers, or the pizza / burger / platter builder.

| Key | Contents |
|---|---|
| `settings` | Name, logo, opening hours, currencies, social links, WhatsApp contacts, cookies, reviews. |
| `sections` | Sections and their type: `bottle`, `cocktail`, `dish`, `offer`, `build`, `pizza`, `burger`. |
| `bottles` | Each product: prices per currency, price per shot, photo, description, ingredients, glass, availability. |
| `library` | Reusable photos to assign to new products. |
| `users` | Panel accounts with their role (`owner` or `worker`) and hashed password. |
| `reviews` | Customer reviews, pending or published. |
| `batches` | Seed batches already applied (see section 5). |
| `secret` | Random key used to sign sessions; created automatically and never leaves the server. |

## 4. Order flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant M as Menu / Builders
    participant K as Cart
    participant W as WhatsApp

    C->>M: Opens a card and picks a quantity (or builds a pizza)
    M->>K: Adds the line (bottle, shot or built dish)
    C->>K: Opens the cart and picks who to order from
    K->>K: buildOrderText(): items, quantities and total per currency
    K->>W: Opens wa.me with the order already written
    W-->>C: Only "Send" is left to tap
```

The order never goes through the server: no customer data is stored.

## 5. Seed batches and migrations

`store.ts` ships built-in content in **numbered batches** (rums, cocktails with photos, pizzas and burgers, the full menu, bottle photos…). When the file is read, each missing batch is applied **only once** and recorded in `batches`. Rules:

- Anything the owner changed is never overwritten (a price or photo set by hand is kept).
- Improved photos use versioned names (`-v2`, `-v3`…) so existing installations update themselves.

## 6. Security

- **Origin:** through the tunnel, only `/`, the photos (`GET /api/imagenes/*`) and submitting reviews (`POST /api/resenas`) are public; everything else returns 404.
- **Session:** `carta_sesion` cookie signed with HMAC using `secret`; expires after 30 days.
- **Passwords:** salted scrypt and constant-time comparison.
- **Input:** `lib/validate.ts` limits the sizes, types and values of everything that is saved.

## 7. Desktop

`escritorio/preparar.js` builds the app in *standalone* mode and `electron-builder` produces the installer or the portable version. `main.js` starts the server with the user's data folder and opens the window.

## 8. Design decisions

- **JSON instead of a database:** a bar has hundreds of products, not millions; a file can be installed, backed up and moved without technical knowledge. Writes are atomic (temporary file + rename) so the data is not corrupted if the power goes out.
- **Orders through WhatsApp:** it is the channel the bar and its customers already use; no payment gateway or sign-up is needed.
- **Photos processed in the browser:** removing the background on the owner's PC avoids depending on paid external services.
