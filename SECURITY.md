# Seguridad · Security

[Español](#español) · [English](#english)

## Español

### Medidas incluidas

- **Panel privado:** si la visita llega por el túnel de Cloudflare, `src/proxy.ts` solo deja ver la carta, las fotos y enviar reseñas. El panel `/admin` y su API responden 404 desde internet.
- **Contraseñas cifradas** con scrypt y sal; la comparación es de tiempo constante.
- **Sesiones firmadas** con HMAC y una clave secreta que se genera sola en cada instalación; caducan a los 30 días.
- **Roles:** dueño y trabajadores.
- **Validación** de todos los datos que llegan a la API (`src/lib/validate.ts`).
- **Pedidos sin datos personales:** el pedido se arma en el teléfono del cliente y se envía por WhatsApp; el servidor no guarda nada del cliente.
- Los datos del negocio (`datos-carta/`, con usuarios y la clave secreta), los archivos `.env` y los instaladores **no se suben al repositorio** (`.gitignore`).

### Recomendaciones de uso

- Usa una contraseña de dueño de al menos 8 caracteres y no la compartas con los trabajadores: crea una cuenta para cada uno.
- Publica en internet solo con Cloudflare Tunnel, como explica `PUBLICAR-EN-INTERNET.md`.
- Respalda la carpeta `datos-carta/` cada semana.

### Reportar un problema de seguridad

Si encuentras una vulnerabilidad, **no abras un issue público**. Usa **Security → Report a vulnerability** en este repositorio.

## English

### Built-in measures

- **Private panel:** when a request arrives through the Cloudflare tunnel, `src/proxy.ts` only allows the menu, the photos and submitting reviews. The `/admin` panel and its API return 404 from the internet.
- **Hashed passwords** with salted scrypt and constant-time comparison.
- **Signed sessions** using HMAC and a secret key generated automatically on each installation; they expire after 30 days.
- **Roles:** owner and staff.
- **Validation** of all data that reaches the API (`src/lib/validate.ts`).
- **Orders without personal data:** the order is built on the customer's phone and sent by WhatsApp; the server stores nothing about the customer.
- Business data (`datos-carta/`, which holds users and the secret key), `.env` files and installers are **never committed** (`.gitignore`).

### Usage recommendations

- Use an owner password of at least 8 characters and don't share it with staff: create one account per person.
- Publish online only through Cloudflare Tunnel, as described in `PUBLICAR-EN-INTERNET.md`.
- Back up the `datos-carta/` folder every week.

### Reporting a security issue

If you find a vulnerability, **do not open a public issue**. Use **Security → Report a vulnerability** in this repository.
