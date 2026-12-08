**Español** · [English](ARCHITECTURE.md)

# Arquitectura de la carta de bebidas

Cómo está construida la carta, cómo fluyen los datos y por qué se tomó cada decisión.

## 1. Vista general

Es una aplicación **Next.js full-stack** sin base de datos externa: todo el contenido (secciones, productos, precios, ajustes, usuarios, reseñas) vive en **un archivo JSON** y las fotos en una carpeta. Así se instala en la PC del bar con un doble clic y se respalda copiando una carpeta.

```mermaid
flowchart TB
    subgraph Navegador
        P[Carta pública<br/>app/page.tsx]
        A[Panel privado<br/>app/admin]
    end
    subgraph Servidor["Servidor Next.js"]
        PX[proxy.ts<br/>bloquea el panel desde internet]
        API[app/api/*<br/>validación con lib/validate]
        AU[lib/auth<br/>scrypt + cookie HMAC]
        ST[lib/store<br/>lee, migra y escribe]
    end
    J[(datos-carta/carta.json)]
    I[(datos-carta/imagenes)]
    S[public/semillas<br/>fotos de fábrica]
    WA[WhatsApp]

    P --> PX --> API
    A --> PX
    API --> AU
    API --> ST
    ST --> J
    ST --> I
    S -.se copian la primera vez.-> I
    P -->|pedido ya escrito| WA
```

## 2. Capas y carpetas

| Carpeta / archivo | Responsabilidad |
|---|---|
| `src/app/page.tsx` | Página pública: lee los datos en el servidor y entrega la carta ya armada. |
| `src/components/Menu.tsx` | Repisa del bar, pestañas de secciones, ficha de cada producto (precio por botella o por trago). |
| `src/components/Cart.tsx` + `lib/order.ts` | Carrito, totales por moneda y texto del pedido para WhatsApp. |
| `src/components/PlateBuilder.tsx`, `FoodBuilder.tsx` | "Arma tu picada" y "arma tu pizza / hamburguesa": ingredientes a los lados, resumen y total. |
| `src/components/Offers.tsx`, `Reviews.tsx` | Franja de ofertas con fecha de fin y reseñas de clientes. |
| `src/app/admin/*` | Panel: productos, secciones, biblioteca de fotos, ajustes, equipo, QR de mesas y túnel. |
| `src/app/api/*` | API REST para el panel y para las reseñas. |
| `src/lib/store.ts` | Única puerta a los datos: lectura, migraciones de versiones anteriores, "lotes de fábrica" y escritura atómica. |
| `src/lib/auth.ts` | Usuarios (dueño y trabajadores), contraseñas con scrypt y cookie de sesión firmada. |
| `src/lib/validate.ts` | Revisa y limpia todo lo que llega a la API antes de guardarlo. |
| `src/lib/removeBackground.ts` | Quita el fondo liso de las fotos subidas, en el navegador del dueño. |
| `src/proxy.ts` | Si la visita llega por el túnel de Cloudflare, solo deja pasar la carta, las fotos y las reseñas. |
| `escritorio/` | App de escritorio (Electron) que arranca el servidor y abre la ventana. |

## 3. Modelo de datos (`carta.json`)

Cada producto pertenece a una sección por su nombre (`bottle.category`), y el **tipo de la sección** decide cómo se dibuja: repisa de botellas, cócteles con foto, platos, ofertas o constructor de pizza / hamburguesa / picada.

| Clave | Contenido |
|---|---|
| `settings` | Nombre, logo, horarios, monedas, redes sociales, contactos de WhatsApp, cookies, reseñas. |
| `sections` | Secciones con su tipo: `bottle`, `cocktail`, `dish`, `offer`, `build`, `pizza`, `burger`. |
| `bottles` | Cada producto: precios por moneda, precio por trago, foto, descripción, ingredientes, vaso, disponibilidad. |
| `library` | Fotos reutilizables para asignar a productos nuevos. |
| `users` | Cuentas del panel con su rol (`owner` o `worker`) y contraseña cifrada. |
| `reviews` | Reseñas de clientes pendientes o publicadas. |
| `batches` | Lotes de fábrica ya aplicados (ver punto 5). |
| `secret` | Clave aleatoria para firmar las sesiones; se crea sola y nunca sale del servidor. |

## 4. Flujo de un pedido

```mermaid
sequenceDiagram
    actor C as Cliente
    participant M as Menu / Builders
    participant K as Cart
    participant W as WhatsApp

    C->>M: Abre una ficha y elige cantidad (o arma su pizza)
    M->>K: Agrega la línea (botella, trago o plato armado)
    C->>K: Abre el carrito y elige con quién pedir
    K->>K: buildOrderText(): lista, cantidades y total por moneda
    K->>W: Abre wa.me con el pedido ya escrito
    W-->>C: Solo falta pulsar "Enviar"
```

El pedido no pasa por el servidor: no se guardan datos del cliente.

## 5. Lotes de fábrica y migraciones

`store.ts` incluye contenido de fábrica en **lotes numerados** (rones, cócteles con foto, pizzas y hamburguesas, carta completa, fotos de botellas…). Al leer el archivo, cada lote que falta se aplica **una sola vez** y se anota en `batches`. Reglas:

- Nunca se pisa lo que el dueño cambió (un precio o una foto puestos a mano se respetan).
- Las fotos mejoradas usan nombres versionados (`-v2`, `-v3`…) y las instalaciones existentes se actualizan solas.

## 6. Seguridad

- **Origen:** por el túnel solo es público `/`, las fotos (`GET /api/imagenes/*`) y enviar reseñas (`POST /api/resenas`); todo lo demás responde 404.
- **Sesión:** cookie `carta_sesion` firmada con HMAC usando `secret`; caduca a los 30 días.
- **Contraseñas:** scrypt con sal y comparación de tiempo constante.
- **Entrada:** `lib/validate.ts` limita tamaños, tipos y valores de todo lo que se guarda.

## 7. Escritorio

`escritorio/preparar.js` compila la app en modo *standalone* y `electron-builder` genera el instalador o la versión portable. `main.js` arranca el servidor con la carpeta de datos del usuario y abre la ventana.

## 8. Decisiones de diseño

- **JSON en vez de base de datos:** un bar tiene cientos de productos, no millones; un archivo se instala, se respalda y se mueve sin conocimientos técnicos. La escritura es atómica (archivo temporal + renombrar) para no corromper los datos si se corta la luz.
- **Pedidos por WhatsApp:** es el canal que ya usan el bar y sus clientes; no hace falta pasarela de pago ni registro.
- **Fotos procesadas en el navegador:** quitar el fondo en la PC del dueño evita depender de servicios externos de pago.
