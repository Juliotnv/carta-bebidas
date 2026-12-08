# Publicar la carta en internet gratis

Revisado el 6 de diciembre de 2026 con la información pública de DigitalPlat FreeDomain y de free-for-dev. Los planes gratis cambian a menudo, así que revisa cada sitio antes de registrarte.

## Lo importante primero: dónde guarda la carta sus datos

La carta guarda todo en la carpeta `datos-carta`: los productos y precios en `carta.json` y las fotos en `imagenes`. Por eso necesita una computadora o servidor con disco propio que no se borre.

| Opción | ¿Sirve para esta carta? | Por qué |
|---|---|---|
| Vercel, Netlify, Cloudflare Pages | No | Su disco es de solo lectura y no puede guardar precios ni fotos. Habría que reescribir la app para usar una base de datos. |
| Render (plan gratis) | Solo para una demo | Funciona, pero se duerme tras 15 minutos sin visitas, tarda en despertar y **borra los cambios** cada vez que se reinicia. |
| Koyeb (plan gratis) | Solo para una demo | Igual que Render: el disco no es permanente. |
| Oracle Cloud o Google Cloud (máquina gratis) | Sí, pero difícil | Son servidores de verdad, pero piden **tarjeta de crédito** para verificar la cuenta y hay que saber manejar Linux. |
| **Tu propia PC con Cloudflare Tunnel** | **Sí (recomendada)** | Es gratis y los datos se quedan en tu PC. Se ve desde cualquier lugar con HTTPS. La única condición es que la PC esté encendida. |

## FreeDomain (DigitalPlat): qué da y sus límites

- Las terminaciones disponibles son `.us.kg`, `.dpdns.org`, `.qzz.io`, `.xx.kg` y `.qd.je`. Por ejemplo, `hotelciego.us.kg`.
- **Solo 1 dominio gratis por cuenta.** Dentro de él puedes crear todos los subdominios que quieras, como `carta.hotelciego.us.kg`.
- **No tiene editor de DNS propio.** Solo te deja poner los "nameservers" de otro servicio, por ejemplo Cloudflare, que es gratis. Los registros se manejan allí.
- **Hay que renovarlo.** La fecha de vencimiento y la ventana para renovar aparecen en su panel; ponte un recordatorio. Si vence, la carta deja de verse con ese nombre.
- **No incluye hosting.** Es solo el nombre.
- Prohíben el abuso (spam, phishing). Una carta de bar no tiene problema.
- Panel: https://dash.domain.digitalplat.org/

## Camino recomendado: tu PC + Cloudflare Tunnel + FreeDomain

### Paso 1. Prueba rápida sin cuenta y sin dominio (5 minutos)

1. Abre la carta como siempre con `INICIAR.bat`, para que funcione en `http://localhost:3000`.
2. Abre PowerShell e instala el programa de Cloudflare:

   ```powershell
   winget install --id Cloudflare.cloudflared
   ```

3. Cierra y vuelve a abrir PowerShell. Luego ejecuta:

   ```powershell
   cloudflared tunnel --url http://localhost:3000
   ```

4. Aparecerá una dirección como `https://palabras-al-azar.trycloudflare.com`. Ábrela en el celular con los datos móviles, no con el WiFi. Esa es tu carta en internet.
5. Para apagarla, cierra esa ventana.

Esta dirección cambia cada vez que la abres. Sirve para probar, no para imprimir en el QR.

### Paso 2. Registrar el dominio gratis

1. Entra a https://dash.domain.digitalplat.org/ y crea tu cuenta.
2. Registra tu nombre, por ejemplo `hotelciego.us.kg`. Recuerda que solo te dan uno, así que elígelo bien.

### Paso 3. Pasar el dominio a Cloudflare (gratis)

1. Crea una cuenta gratis en https://dash.cloudflare.com/.
2. Pulsa **Add a domain**, escribe tu dominio y elige el plan **Free**.
3. Cloudflare te dará **2 nameservers**, parecidos a `ana.ns.cloudflare.com` y `bob.ns.cloudflare.com`.
4. Vuelve al panel de DigitalPlat, abre tu dominio y pega esos 2 nameservers.
5. Espera a que Cloudflare diga **Active**. Puede tardar desde minutos hasta 24 horas.

### Paso 4. Crear el túnel fijo

En PowerShell, en la PC de la carta:

```powershell
cloudflared tunnel login
```

Se abre el navegador; elige tu dominio y autoriza. Luego:

```powershell
cloudflared tunnel create carta
```

```powershell
cloudflared tunnel route dns carta carta.hotelciego.us.kg
```

Cambia `carta.hotelciego.us.kg` por tu dominio. Después crea el archivo `C:\Users\TU_USUARIO\.cloudflared\config.yml` con esto:

```yaml
tunnel: carta
credentials-file: C:\Users\TU_USUARIO\.cloudflared\<el-numero-que-te-dio>.json
ingress:
  - hostname: carta.hotelciego.us.kg
    service: http://localhost:3000
  - service: http_status:404
```

Y arráncalo:

```powershell
cloudflared tunnel run carta
```

Ya puedes abrir `https://carta.hotelciego.us.kg` desde cualquier lugar. Pon esa dirección en **Ajustes → Código QR**.

### Paso 5. Que arranque solo al encender la PC (opcional)

Ejecuta PowerShell como administrador:

```powershell
cloudflared service install
```

Pon también `INICIAR.bat` en el inicio de Windows: pulsa Win+R, escribe `shell:startup` y pega allí un acceso directo.

## Seguridad: muy importante

- Con esto, **el panel `/admin` también queda en internet**. Usa una contraseña larga para la cuenta del dueño, que no uses en ningún otro sitio.
- Haz respaldos de la carpeta `datos-carta` (ver la sección **Respaldo** del LEEME).
- Si apagas la PC o se va la corriente, la carta deja de verse hasta que vuelva a encenderse.

## Si quieres que funcione sin tu PC encendida

Hay 2 caminos:

- **Una máquina gratis en Oracle Cloud o Google Cloud.** Piden tarjeta para verificar, aunque no cobren. La carta se instala allí con los mismos pasos que en Linux.
- **Cambiar la app para guardar en una base de datos en la nube** (por ejemplo Turso o Neon, que tienen plan gratis) y las fotos en un almacenamiento como Cloudflare R2. Así podría vivir en Vercel o Render gratis. Es un cambio grande en el código.

Nota: algunos de estos servicios no aceptan registros o pagos desde ciertos países. Si alguno te bloquea, el Paso 1 es el que menos requisitos tiene, porque no pide cuenta.
