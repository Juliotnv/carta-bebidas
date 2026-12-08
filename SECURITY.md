# Seguridad

## Medidas incluidas

- **Panel privado:** si la visita llega por el túnel de Cloudflare, `src/proxy.ts` solo deja ver la carta, las fotos y enviar reseñas. El panel `/admin` y su API responden 404 desde internet.
- **Contraseñas cifradas** con scrypt y sal; la comparación es de tiempo constante.
- **Sesiones firmadas** con HMAC y una clave secreta que se genera sola en cada instalación; caducan a los 30 días.
- **Roles:** dueño y trabajadores.
- **Validación** de todos los datos que llegan a la API (`src/lib/validate.ts`).
- **Pedidos sin datos personales:** el pedido se arma en el teléfono del cliente y se envía por WhatsApp; el servidor no guarda nada del cliente.
- Los datos del negocio (`datos-carta/`, con usuarios y la clave secreta), los archivos `.env` y los instaladores **no se suben al repositorio** (`.gitignore`).

## Recomendaciones de uso

- Usa una contraseña de dueño de al menos 8 caracteres y no la compartas con los trabajadores: crea una cuenta para cada uno.
- Publica en internet solo con Cloudflare Tunnel, como explica `PUBLICAR-EN-INTERNET.md`.
- Respalda la carpeta `datos-carta/` cada semana.

## Reportar un problema de seguridad

Si encuentras una vulnerabilidad, **no abras un issue público**. Escribe al autor desde su perfil de GitHub o usa **Security → Report a vulnerability** en este repositorio.
