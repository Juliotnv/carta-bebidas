# Seguridad · Security

[Español](#español) · [English](#english)

## Español

### Medidas incluidas

- **Panel privado:** si la visita llega por el túnel de Cloudflare, `src/proxy.ts` solo deja ver la carta, las fotos y enviar reseñas. El panel `/admin` y su API responden 404 desde internet.
- **Contraseñas cifradas** con scrypt y sal; la comparación es de tiempo constante.
- **Freno contra adivinar contraseñas:** 5 fallos con el mismo usuario desde una conexión, o 20 con ese usuario desde cualquiera, obligan a esperar 1 minuto; cada bloqueo nuevo dura el doble, hasta 1 hora.
- **Contraseñas nuevas de al menos 8 caracteres** (las de antes siguen valiendo; conviene cambiarlas).
- **Otra página web no puede mandar cambios al panel** en nombre de quien tiene la sesión abierta (se mira la cabecera Origin), y la carta no se puede meter dentro de otra página (cabeceras de seguridad, también en la copia de Cloudflare).
- **Sin base de datos SQL:** los datos están en un archivo JSON, así que no hay consultas donde inyectar nada. Lo que escribe un cliente se muestra siempre como texto.
- **Sesiones firmadas** con HMAC y una clave secreta que se genera sola en cada instalación; caducan a los 30 días.
- **Roles:** dueño y trabajadores.
- **Validación** de todos los datos que llegan a la API (`src/lib/validate.ts`).
- **Pedidos sin datos personales:** el pedido se arma en el teléfono del cliente y se envía por WhatsApp; el servidor no guarda nada del cliente.
- Los datos del negocio (`datos-carta/`, con usuarios y la clave secreta), los archivos `.env` y los instaladores **no se suben al repositorio** (`.gitignore`).

### Recomendaciones de uso

- Usa una contraseña de dueño larga (mejor 12 caracteres o más) y no la compartas con los trabajadores: crea una cuenta para cada uno.
- Publica en internet solo con Cloudflare Tunnel, como explica `PUBLICAR-EN-INTERNET.md`.
- Respalda la carpeta `datos-carta/` cada semana.

### Reportar un problema de seguridad

Si encuentras una vulnerabilidad, **no abras un issue público**. Usa **Security → Report a vulnerability** en este repositorio.

## English

### Built-in measures

- **Private panel:** when a request arrives through the Cloudflare tunnel, `src/proxy.ts` only allows the menu, the photos and submitting reviews. The `/admin` panel and its API return 404 from the internet.
- **Hashed passwords** with salted scrypt and constant-time comparison.
- **Brute-force brake:** 5 failures for one user from one connection, or 20 for that user from anywhere, force a 1-minute wait, doubling with each new lockout up to 1 hour.
- **New passwords need at least 8 characters** (existing ones keep working; changing them is recommended).
- **Cross-site requests are refused** (Origin check) and the pages cannot be framed (security headers, also on the Cloudflare copy).
- **No SQL database:** data lives in a JSON file, so there are no queries to inject into. Customer input is always rendered as text.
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
