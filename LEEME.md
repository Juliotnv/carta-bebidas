# Carta de bebidas

Carta digital para tu bar. Los **clientes** solo ven la carta: botellas en fila sobre
un fondo de bar, se desliza de lado y al tocar una botella se ve su precio.
El **dueño** y los **trabajadores** entran con usuario y contraseña para agregar
y cambiar botellas.

## Instalar en Windows (recomendado): el instalador .exe

Doble clic en `Carta-Hotel-Ciego-Bar-Instalador-1.6.2.exe` y sigue los pasos. Crea un
icono **Carta Hotel Ciego Bar** en el Escritorio. No hace falta instalar nada más.

- Windows puede avisar «Windows protegió su PC» porque el instalador no está firmado:
  toca *Más información* → *Ejecutar de todas formas*.
- La primera vez Windows pregunta si permite el acceso a la red: elige **Permitir**
  (así los celulares del local pueden ver la carta).
- Para generar el instalador otra vez (por ejemplo, después de cambiar algo) usa
  `CREAR-INSTALADOR-EXE.bat` en una PC con Windows y Node.js.

## Cómo se usa

1. **Primera vez**: la app pide crear la **cuenta del dueño** (nombre, usuario, contraseña).
2. **Dueño → pestaña Equipo**: crea una cuenta por cada trabajador.
3. **Agregar una botella**: pestaña *Botellas* → *+ Agregar botella* → arriba eliges una foto de
   **tu selección de botellas** y se llena el nombre, el tamaño y la foto. Solo falta el precio.
   - Tamaños: 250, 375, 500, 700, 750 ml, 1 litro, **Balancín** (escribes sus ml) u **Otro**.
   - ¿Una botella que no está en la selección? Sube su foto en el mismo formulario: se le quita
     el fondo sola y puedes guardarla en la selección para la próxima vez.
4. **Selección de botellas**: aquí se guardan las fotos. Vienen 5 de ejemplo (Buchanan's, Chivas, Glenlivet).
   Agrega las que tengas con *+ Agregar a la selección*.
5. **Mostrar la carta a los clientes**: menú *Carta → Mostrar la carta a los clientes* (pantalla completa),
   y *Carta → Dirección para los celulares* para que la vean desde su teléfono con el WiFi del local.

### Quién puede qué

| | Dueño | Trabajador |
|---|---|---|
| Agregar, editar, mover y marcar agotada una botella | ✔ | ✔ |
| Agregar fotos a la selección | ✔ | ✔ |
| Eliminar botellas y fotos de la selección | ✔ | — |
| Datos de la carta (nombre del local, moneda) | ✔ | — |
| Crear / eliminar cuentas, cambiar la contraseña de un trabajador | ✔ | — |
| Cambiar su propia contraseña | ✔ | ✔ |

## Respaldo

Todo (botellas, cuentas, fotos) se guarda en la carpeta de datos. Con el instalador está en
`C:\Users\TuUsuario\AppData\Roaming\Carta Hotel Ciego Bar\datos` (menú *Ayuda → Abrir la carpeta de mis datos*).
Copia esa carpeta a una USB para tener un respaldo.

## Botones y textos más claros (versión 1.6.3)

- **Un solo nombre para el carrito:** los armadores decían «Agregar al pedido» y las botellas «Agregar al carrito». Ahora todo dice «Agregar al carrito» y «Ver carrito».
- **Ofertas:** la que no tiene fecha ya no dice «Por tiempo limitado» (no era verdad: se queda hasta que la quites), y el botón dice «Ver oferta».
- Los avisos al armar dicen «Agregaste cebolla» en vez de «Cebolla agregado», y el «+450 CUP» ya no tapa los nombres.
- Los botones de los armadores usan la misma letra que los demás, y en el teléfono caben en una línea en los 6 idiomas.
- Si una pizza o hamburguesa se queda sin base, el cliente ve «Ahora mismo no hay pizzas disponibles.» y la explicación sale en el panel.
- **Panel en el teléfono:** las cuatro pestañas caben sin mover la barra y los botones pequeños son más altos.
- **Ajustes → Pedidos por WhatsApp:** «Disponible hoy» ahora es «Disponible» (no se apaga solo cada día), y si nadie está disponible sale un aviso en rojo.

Seguridad:

- **Contraseñas:** tras 5 fallos seguidos hay que esperar 1 minuto, y cada bloqueo dura el doble que el anterior (hasta 1 hora). Fingir otra dirección ya no sirve para seguir probando.
- Las contraseñas nuevas llevan al menos 8 caracteres. Las de antes siguen valiendo.
- Otra página web no puede mandar cambios al panel, y la carta no se puede meter dentro de otra página (también en la copia de Cloudflare).
- La lista completa está en `SECURITY.md`.

## Armar en el teléfono (versión 1.6.2)

- En «Arma tu hamburguesa», «Arma tu pizza» y «Arma tu picada», los ingredientes van en 4 columnas alrededor del
  dibujo, y el total y «Agregar al pedido» quedan fijos abajo, junto al botón «Carrito». Antes había que bajar para verlos.
- En la computadora no cambia nada.

## Panel más cómodo y página 404 (versión 1.6.1)

- **Sin barras dobles:** con ratón, el menú de secciones de la pestaña Carta cabe entero en la pantalla y
  ya no tiene su propia barra. Las barras del panel son finas, sin flechas y del color del panel.
- **Elegir de la selección de botellas:** en vez de una tira larga que se movía de lado, ahora hay un
  buscador (sin importar tildes) y una rejilla con las 10 primeras; «Ver las 156» las abre todas. Al editar
  una botella empieza cerrada («Cambiar por una botella de mi selección») para que el nombre y el precio queden arriba.
- **Página 404 propia:** si alguien entra a una dirección que no existe ve el logo, «Esta página no está en
  la carta» y un botón «Ver la carta», en los 6 idiomas y en claro u oscuro. La copia de la nube también
  la usa: al instalar la 1.6.1, la PC vuelve a subir la carta sola con esta página.

## Nombre propio, puerto 4127 y carta en la nube (versión 1.6.0)

- **Programa propio:** desde la 1.6.0 se instala como **Carta Hotel Ciego Bar** (instalador
  `Carta-Hotel-Ciego-Bar-Instalador-1.6.0.exe`). Antes se llamaba «Carta de bebidas», igual que el
  de Sport Bar Morón: en una PC con los dos, uno reemplazaba al otro y compartían datos.
- **Datos:** la primera vez copia los datos de `Carta de bebidas\datos` si son de Hotel Ciego Bar (los
  de Sport Bar no se tocan). La carpeta vieja queda como respaldo. Cuando veas que todo está bien,
  puedes desinstalar el «Carta de bebidas» viejo, **pero solo en una PC sin Sport Bar**.
- **Puerto 4127:** La Patrona usa el 4123 y Sport Bar el 4126; así los tres pueden estar abiertos a la vez.
  Desde los celulares, la carta queda en `http://<IP de la PC>:4127`.
- **Carta en la nube (Ajustes → Carta en la nube):** una copia fija de la carta en Cloudflare con tu
  dominio (hotelciegobar.com). Se ve siempre, aunque la PC esté apagada. Cuando cambias algo, la PC
  la vuelve a subir sola en menos de un minuto si tiene internet; también está «Publicar ahora».
  Las reseñas que dejan allí llegan a la PC cada 5 minutos. El panel del personal sigue solo en la PC.
- Se conecta una sola vez con una clave de Cloudflare (API token); los pasos están en el mismo recuadro.
  La clave queda en `carta.json` dentro de la carpeta de datos: cuida esa carpeta como una contraseña.
- **Una PC a la vez:** la carta que queda en internet es la de la última PC que la subió. Al conectar
  la PC del local, toca «Desconectar» en la otra.
- En Cloudflare usa nombres propios (`hotelciegobar`, `hotelciegobar-resenas`) y no deja publicar
  en un dominio que ya muestra otra carta, para no tapar la de Sport Bar ni la de La Patrona.
- Solo funciona desde la app de escritorio (la versión final), no desde el modo desarrollo.

## Sin instalador (modo navegador)

`INSTALAR.bat` y luego `INICIAR.bat`: la carta se abre en `http://localhost:3000` y el panel del
personal en `http://localhost:3000/admin`. Los datos quedan en la carpeta `datos-carta`.

## Para desarrolladores

Next.js 16 + React 19 + Tailwind 4 + Electron. Sin base de datos: un archivo JSON.

```
npm install
npm run dev          # http://localhost:3000   (datos en ./datos-carta)
npm run build && npm start
cd escritorio && npm install && npm run dist    # instalador (necesita BUILD_DESKTOP=1 al compilar)
```

Variables: `CARTA_DATA_DIR` (carpeta de datos), `PORT`, `HOSTNAME`, `CARTA_PORT` (puerto de la app de escritorio).


## Novedades: carta como página web

- **La carta es una página web** (cabecera con el logo, la carta, reseñas y pie con tus redes). La app de escritorio es solo para el personal: en el menú *Carta → Abrir la carta en el navegador* (F11) se ve la página.
- **Panel → Ajustes** (antes «Equipo»): logo del local, nombre, moneda, **redes sociales** del pie, aviso de **cookies**, **reseñas** (con revisión, al momento o desactivadas, y moderación) y el equipo.
- **Panel → Secciones** (solo el dueño): crea las que quieras (Rones, Vodkas, Ginebras, Tequilas…). Una sección puede ser *Botellas por tamaño* o *Cócteles* (ingredientes y tipo de vaso, sin ml). Una sección vacía no se ve en la página hasta que tenga algo.
- Enlaces directos a una sección: `tupagina/#rones`, `tupagina/#cocteles`.
- Las cookies: hoy la página solo usa lo imprescindible; el aviso queda listo para cuando se añadan estadísticas o la carta online.
- **Portada:** banner de fondo (Ajustes → Portada), tarjeta con tu logo, nombre, hasta 3 frases con ✓ y un buscador que filtra por nombre, sección o ingrediente.
- **Letras y colores suaves:** títulos en Fraunces (serif redondeada), textos en Nunito, sin mayúsculas forzadas y con un dorado champán más cálido sobre fondo marrón oscuro.
- **Túnel de prueba (Cloudflare):** Ajustes → «Publicar en internet», o menú Carta → «Túnel de Cloudflare (prueba)…». Da una dirección temporal https://…trycloudflare.com (cambia cada vez). Por el túnel solo se ve la carta, las fotos y las reseñas; el panel del personal queda bloqueado desde internet. La primera vez descarga cloudflared (~60 MB) desde GitHub oficial.
- **Diseño de la página:** cabecera con menú (Carta, Horario, Reseñas, Contacto), tarjeta con nombre, dirección y estado Abierto/Cerrado en vivo, reseñas en un botón desplegable y pie con horario y redes. Dirección y horario se editan en Ajustes (el horario viene apagado hasta que lo actives).
- **Marca Hotel Ciego Bar:** el logo HB y el nombre vienen de fábrica (cabecera, tarjeta, panel, acceso, icono del programa y de la pestaña) y aparece como marca de agua dorada y difuminada en el fondo de las botellas. Se puede cambiar en Ajustes → Logo.
- **Pedidos por WhatsApp:** en cada botella o cóctel el cliente elige cantidad (máx. 99 por producto) y lo agrega a su carrito (se recuerda en su dispositivo). Al hacer el pedido pone su dirección (obligatoria) y elige a quién escribir: solo salen las personas marcadas «Disponible» en Ajustes → Pedidos por WhatsApp. Se abre su WhatsApp con el pedido escrito. Los precios pueden ir en CUP, USD y EUR.

## Rones de fábrica
La carta trae 8 rones de Havana Club, Santiago de Cuba e Iconica (precios en USD) en la sección Rones y en la biblioteca de fotos. Se agregan una sola vez, también en instalaciones que ya tenían datos. Iconica y Ritual Cubano: se asumió 700 ml; edítalo si es otro formato.

## Tamaños
Tamaños rápidos al agregar una botella: 250, 350, 375, 500, 700, 750 ml y 1 L (o cualquier cantidad). En la carta cada botella se dibuja más baja o más alta según sus ml, y la diferencia se nota entre 350, 500, 700 y 1 L. Si un ron viene en varios tamaños, agrégalo una vez por tamaño (como la Reserva de 700 ml y de 1 L).

## Pedido: datos obligatorios
El nombre y la dirección son obligatorios para continuar. Si faltan, los campos se sacuden, se marcan en rojo y el teléfono vibra (si el dispositivo lo permite).

## Ajustes con menú lateral
Ajustes ahora tiene un menú a la izquierda (en el teléfono se pliega): Datos del local, Dirección y horario, Pedidos por WhatsApp, Redes sociales, Cookies, Reseñas, Publicar en internet, Equipo y Mi contraseña. Se ve una sección a la vez; "Guardar ajustes" guarda todo.

## Venta por tragos
Cada botella (no los cócteles) tiene la opción "Permitir venta por tragos": al activarla pones el precio del trago (CUP/USD/EUR) y en la carta el cliente elige Botella o Trago y lo agrega al carrito; en el pedido sale como "Trago de ...". Desactivada: solo se vende entera.

## Lote 2 de bebidas
Se agregan una sola vez: Entre Ríos (sección Vinos), Johnnie Walker Blue Label (Whiskies), La Guantanamera Silver Dry / Carta Blanca / Añejo Superior y Santa Cruz del Norte (Rones) y Olmeca Silver / Reposado (sección Tequilas). Los tamaños de Blue Label y Entre Ríos son supuestos (750 ml).

## Revisión de fotos
Se revisaron las 16 botellas de rones, vino, whisky y tequilas al detalle (bordes, halos, bases y pedazos de otras botellas). Quienes ya tenían fotos anteriores las reciben actualizadas al abrir la app.

## Modo claro / oscuro
- Oscuro (por defecto): negro con letras blancas. Claro: seda crema con letras negras. El botón de sol/luna de la cabecera cambia de modo y recuerda la elección en cada aparato.
- Tipografía del bar: Cinzel (estilo «Hotel Ciego · Lobby Bar»).

## Código QR (Ajustes → Código QR)
- Dos códigos: «En internet» (dirección fija que escribes, o la del túnel si está encendido) y «WiFi del local» (la dirección de esta computadora en la red).
- Se pueden copiar, descargar como imagen o imprimir en una tarjeta.

## Picadera y Ofertas
- Secciones nuevas (pestaña Secciones): «Platos con foto (picadera)» y «Ofertas destacadas». Ya vienen creadas «Picadera» y «Ofertas».
- Picadera: cada plato lleva foto, porción, descripción y precio. Sin foto se muestra un plato dibujado.
- Ofertas: franja destacada arriba de la carta (borde animado, «OFERTA −x%», precio tachado y fecha límite). Las ofertas vencidas desaparecen solas.

## Versión 1.3 (nov 2026)
- Cócteles con foto (Martini Seco, Clover Club, Gin con Ginger Ale, Gin Tonic Rosado, Margarita) se ven como tarjetas con la foto completa.
- Botellas nuevas: Frangelico, Disaronno, Chambord (sección Licores) y Crown Royal (Whiskies). Entran SIN precio: ponlos en el panel.
- La versión aparece al final de la carta ("Versión 1.3"). Si no la ves, estás usando un programa viejo.

## Versión 1.4: Arma tu picada
Sección nueva "Arma tu picada": el cliente ve un plato vacío con los ingredientes a los lados; al tocar cada uno vuela al plato. Ve el total y lo agrega al pedido (WhatsApp).
Panel → Secciones → tipo "Arma tu picada (ingredientes)". Cada ingrediente lleva nombre, precio y, si quieres, foto (mejor con fondo transparente); sin foto se dibuja. Los 8 ingredientes de ejemplo se borran con «Borrar los ejemplos».


## Crear el portable en partes de 20 MB (versión 1.4.1)

1. Haz doble clic en `CREAR-PORTABLE-EN-PARTES.bat` (necesita internet la primera vez).
2. Al terminar se abre `escritorio\instalador\partes\` con `Portable-00.parte`, `Portable-01.parte`, ..., `UNIR-PORTABLE.bat` y `SHA256.txt`.
3. Para recuperar el `.exe`, deja todos esos archivos en la misma carpeta y ejecuta `UNIR-PORTABLE.bat`. Al final muestra una huella SHA256 que debe coincidir con la de `SHA256.txt`.

## Versión 1.4.2: picada más realista
- La picada se sirve en una **tabla redonda de madera** (veta, canal para jugos, sombra sobre la mesa).
- Cada ingrediente está en su **cuenco de barro** a los lados. Un toque sirve **una porción completa**: «4 unidades» o «4 lascas» caen 4 piezas; «1 porción» cae lo normal para ese ingrediente (p. ej. 6 aceitunas, 5 chicharrones).
- Cada ingrediente ocupa su propio sitio en la tabla; si pides dos porciones se amontonan juntas. Ninguna pieza sale idéntica a otra.
- Tocar cualquier pieza quita esa porción. Máximo 14 porciones.
- Con foto propia del ingrediente (PNG con fondo transparente) se usa la foto en vez del dibujo.

## Arma tu pizza y Arma tu hamburguesa
- Dos secciones nuevas (vienen creadas con ejemplos que se borran con «Borrar los ejemplos»).
- **Pizza** (vista desde arriba): el cliente elige el tamaño (Pequeña / Mediana / Grande) y toca ingredientes. El queso se derrite desde el centro; el pepperoni, champiñones, aceitunas… caen repartidos por toda la pizza. Tocar otra vez = extra (máx. triple). Junto al total salta «+precio».
- **Hamburguesa** (vista de lado): el cliente elige el tipo (Clásica, De pollo…) y cada ingrediente cae como una capa nueva; el pan de arriba salta y vuelve a cerrar. El orden de las capas es el orden en que las toca.
- En el panel: Secciones → tipo «Arma tu pizza» o «Arma tu hamburguesa». En cada producto eliges **Base** (un tamaño o tipo, con su precio) o **Ingrediente** (se suma al precio).
- Si subes una foto al ingrediente (por ejemplo, una foto con el móvil de tu propia comida) se ve en su botón redondo o en su cuenco. Sobre la tabla, la pizza y la hamburguesa siempre caen las piezas dibujadas, para que la animación se vea bien con cualquier foto.
- **Límites**: cada ingrediente entra siempre al menos una vez (aunque la pizza ya lleve muchos). Los extras (repetir un ingrediente) tienen tope: 8 en total y, en la pizza, triple como máximo. Si ya no cabe, las piezas caen, rebotan en la pizza y salen despedidas.
- **Quitar ingredientes**: cada ingrediente elegido muestra un «−» que quita uno; debajo aparece «Lleva · toca para quitar» con una etiqueta por ingrediente (×) y el botón «Quitar todo». También se puede tocar el ingrediente sobre la pizza o la capa en la hamburguesa. En la picada: «−» en cada cuenco, tocar la pieza en la tabla, «Quitar la última» y «Vaciar la tabla».
- En el pedido de WhatsApp sale, por ejemplo: «Pizza Mediana armada: 2 Pepperoni, Mozzarella».

## Versión 1.5.0: probar y crear la app de escritorio
- **PROBAR-ESCRITORIO.bat**: compila la carta y la abre en su propia ventana, como quedará instalada, sin crear el instalador. Cierra la ventana para terminar.
- **CREAR-INSTALADOR-EXE.bat**: genera `escritorio\instalador\Carta-de-bebidas-Instalador-1.5.0.exe`. Ese archivo se copia a cualquier PC con Windows y se instala con doble clic.
- La primera vez cualquiera de los dos tarda de 5 a 15 minutos y necesita internet (unos 200 MB de herramientas). Si no tienes Node.js, ejecuta antes COMPROBAR-NODE.bat.
- En pizza y hamburguesa, cada ingrediente sale volando desde su botón hasta su sitio (antes caía desde arriba).
- En el móvil, la barra del total queda por encima del botón «Carrito» y ya no tapa «Agregar al pedido».
- El contador de la portada ya no suma los ingredientes de «Arma tu…» como productos.

## Botellas arregladas y blanco y negro
- Crown Royal, Disaronno, Frangelico y Chambord tienen fotos nuevas, completas y sin fondo. Las cartas ya instaladas las reciben solas al abrir. Las fuentes están en CREDITOS-FOTOS.md.
- En modo oscuro (el de fábrica) ya no quedan restos dorados: nombres, precios, brillos y el panel de administración van en blanco, negro y grises.
- Los precios se siguen cambiando como siempre en el panel, en la ficha de cada producto.

## Carta más corta
- «Arma tu picada», «Arma tu pizza» y «Arma tu hamburguesa» van arriba, en una fila de tarjetas con dibujo.
- Las secciones de bebidas (Whiskies, Rones, Cócteles…) van plegadas en el botón «Bebidas y más», que muestra la sección abierta. Tócalo para ver todas; al elegir una se vuelve a plegar. Los enlaces directos (/#rones) siguen funcionando.
- Si el cliente pide una pizza o hamburguesa sin ningún ingrediente, la carta le avisa antes de agregarla. El cliente puede «Elegir ingredientes» o «Pedirla así» si la quiere sencilla.

## Carta completa de bebidas (lote 8)
- Se agregan unos 100 productos con precio en CUP, tomados de una carta de referencia:
  - whiskies, rones, vodkas, tequilas, licores y cremas;
  - champagne, vinos, cervezas, refrescos y agua;
  - 31 cócteles con su vaso e ingredientes;
  - la sección Cigarros.
- Lo que ya estaba no se duplica. Solo recibe el precio si no tenía precio en CUP o si era un ejemplo; los precios que puso el dueño no se tocan.
- Los precios por trago (Havana Club, Ballantine's, Jägermeister, Ruavieja, vodka, tequila, vino por copa) quedan en «Venta por tragos» de cada producto.
- Los productos nuevos no tienen foto: se dibujan. La foto se pone en el panel, en la ficha de cada producto.
- Todo se puede cambiar o borrar en el panel.

## Fotos reales de los cócteles (lote 9)
- Los 35 cócteles tienen foto real recortada y sin fondo. Las fotos son de Wikimedia Commons, con licencia libre.
- Solo se ponen en los cócteles que no tenían foto, así que no se pisa una foto que haya puesto el dueño.
- Autores y licencias: CREDITOS-FOTOS.md. Las licencias CC BY y CC BY-SA piden mantener esos créditos.
- Para cambiar una foto, ve al panel, abre la ficha del cóctel y sube la tuya.
- Martini, Clover Club, Gin Tonic rosado y Margarita tienen foto nueva (v3). Las anteriores tenían trozos que faltaban; se cambian solas al abrir la carta.

## Fotos reales de las botellas (lotes 10 y 11)
- 26 botellas tienen foto real recortada y sin fondo (Wikimedia Commons y Open Food Facts, con licencia libre).
- Solo se ponen en las botellas que no tenían foto, así que no se pisa una foto que haya puesto el dueño. También quedan en la biblioteca de fotos del panel.
- Autores y licencias: CREDITOS-FOTOS.md.
- Lote 11: una segunda búsqueda agregó The Glenlivet 18 años y Don Ramón (28 botellas con foto en total).
- Estas botellas siguen con el dibujo genérico, porque no hay foto libre y completa. Lo mejor es sacarles una foto en el local y subirla desde el panel:
  - Whiskies: The Glen Silver's, Chivas Regal 18 y 25, Buchanan's 18.
  - Rones: Havana Club 3 Años, Cuban Smoky, Cuban Spiced, Selección de Maestros, 15 Años y Unión; Cubay, Cubay Extra Viejo y Cubay 1870; Santiago de Cuba 20 Años y 500; Santísima Trinidad, Eminente, Pacto Navío, Barceló Imperial.
  - Vodkas: Krova y Cîroc.
  - Tequilas: Tres Sombreros, Don Ramón Punta de Diamante, Tequila Gila.
  - Cerveza Cristal.

## Panel: la carta por secciones (versión 1.5.2)
- En el panel, la pestaña «Carta» ya no es una lista infinita. A la izquierda hay un menú con las secciones en el mismo orden que la carta (Ofertas, Whiskies, Rones…) y el número de productos de cada una. Al elegir una, solo se ven sus productos.
- «Todas las secciones» muestra cada sección cerrada; se abre o se cierra tocando su nombre. También hay «Abrir todas» y «Cerrar todas».
- En el teléfono, el menú es el botón «Sección: …», que se queda arriba mientras bajas por la lista. Los botones de cada producto caben en una sola fila.
- El buscador busca en toda la carta, no solo en la sección abierta.
- El panel recuerda la última sección que abriste.
- **No disponible = oculto:** al apagar el interruptor de un producto, ya no sale en la carta (ni en las ofertas ni en «Arma tu…»). En el panel queda atenuado con la etiqueta «Oculto en la carta». Al volver a encenderlo, reaparece.
- **Modo claro, venta por trago:** al abrir una botella que se vende por trago, la opción elegida («Botella» o «Trago») tenía letras negras sobre fondo negro. Ahora se lee bien.
- El panel usa negro y blanco puros, como la carta en modo oscuro.

## Versión móvil revisada
Se revisaron todas las fichas en un teléfono normal (375 × 812) y en uno pequeño (360 × 640):
- Al abrir un cóctel, la foto ya no se monta encima del nombre, y la X de cerrar no tapa la foto.
- El precio y «Agregar al carrito» quedan fijos abajo de la ficha. Si la ficha es más alta que la pantalla, lo de arriba se desliza y el botón nunca queda cortado. La cantidad y el botón van en una sola fila.
- En teléfonos bajitos la botella y la foto se ven un poco más pequeñas, para que quepa más.
- En la repisa, los nombres largos (por ejemplo «Chivas Regal 12 años 4,5 L (balancín)») ya no se cortan con «…»: usan hasta 3 líneas.
- El difuminado de los lados de la repisa ya no tapa la primera letra de la primera botella.
- Modo claro: la barra de abajo del carrito ahora es clara y «Vaciar carrito» se lee bien.
- En la computadora la ficha sigue igual, en dos columnas.

## Cigarros, ingredientes y whiskies con caja (versión 1.5.3)
- **Ya nada sale con forma de cóctel por error.** Antes, todo lo que no tenía mililitros se dibujaba como una copa. Ahora cada producto sin foto lleva su dibujo:
  - Ingredientes de «Arma tu picada»: el tostón, la yuca, el chicharrón, el queso… igual que al armar la picada. Los de la pizza y la hamburguesa, igual que en sus constructores.
  - Sección «Cigarros»: cigarrillos, tabaco (habano o puro) o vaper, según el nombre. Se ve así en el panel, en la carta y en el carrito.
  - Platos sin foto: el plato con cubiertos de siempre.
- **Lote 12, whiskies con su caja:** The Glen Silver's, Chivas Regal 18 y 25, Red Label, Old Parr 12, Johnnie Walker 18, Double Black y Buchanan's 18 llevan su foto con la caja, sin fondo (se ve bien en modo claro y oscuro). Reemplazan la foto de fábrica anterior; una foto que el dueño haya subido no se toca.
- El «Whisky escocés de la casa» queda oculto en la carta. Para que vuelva a salir, se enciende su interruptor en el panel.
- En la repisa, una foto ancha (botella con su caja) recibe un hueco más ancho, para que la botella salga del mismo alto que las demás.
- El pie de la carta muestra la versión real del instalador. Antes decía «1.5.0» aunque se instalara una versión más nueva.

## Botellas más chicas y whiskies en orden (versión 1.5.4)
- **Todas las botellas se ven un poco más chicas en la repisa.** Las de 700 ml quedan un poco más chicas que las de 750 ml, y las de litro siguen siendo las más altas.
- **Lote 13, más whiskies con su caja:** Johnnie Walker Black Label (la misma foto para la de 750 ml y la de litro), el Chivas Regal 12 de 4,5 L con su balancín, Crown Royal con su bolsa y Jameson. Reemplazan la foto de fábrica anterior; una foto que el dueño haya subido no se toca.
- **La sección Whiskies queda ordenada por tipo y, dentro de cada tipo, por nombre:** primero los escoceses blended, luego los single malt, el irlandés, el americano y el canadiense. Se ordena una sola vez al actualizar; después el orden se puede seguir cambiando a mano con las flechas de cada botella en el panel.

## Más whiskies con su caja (versión 1.5.5)
- **Lote 14:** Ballantine's, Buchanan's Master, Chivas Regal 12 (la de 375 ml y la de 750 ml; el de 4,5 L sigue con su balancín), Johnnie Walker Blue Label y Gold Label Reserve, The Glenlivet 12, 15 y 18, Jameson Black Barrel y Jack Daniel's llevan su foto con la caja, sin fondo. Reemplazan la foto de fábrica anterior; una foto que el dueño haya subido no se toca.

## Buchanan's Deluxe 12 con su caja (versión 1.5.6)
- **Lote 15:** Buchanan's Deluxe 12 lleva su foto con la caja, sin fondo. La captura traía un botón encima de la esquina de la botella; esa esquina se rehízo con el otro lado de la botella (es simétrica).

## Los rones con su foto (versión 1.5.7)
- **Lote 16:** 15 rones que no tenían foto ahora la tienen, sin fondo: Havana Club 3 Años, Cuban Smoky, Cuban Spiced, Selección de Maestros, 15 Años y Unión; Cubay, Cubay Extra Viejo y Cubay 1870; Santiago de Cuba 20 Años y 500; Santísima Trinidad, Eminente, Pacto Navío y Barceló Imperial. Unión, los Cubay de estuche, el Santiago 500 y la Santísima Trinidad van con su caja.
- Las fotos que el dueño haya subido a mano no se tocan.

## Fotos mejores para los rones (versión 1.5.8)
- **Lote 17:** Havana Club Ritual Cubano, Añejo Especial, Especial de litro, Añejo Reserva (la de 700 ml y la de litro llevan la misma foto) y Añejo 7 Años, Santiago de Cuba 12 Años e Icónica cambian su foto de fábrica por una mejor, sin fondo.
- Si el dueño ya les había puesto una foto a mano, esa se queda.

## Botellas nuevas con su foto (versión 1.5.9)
- **Lote 18:** 43 botellas nuevas, cada una con su foto sin fondo, sacadas de la carpeta de fotos que mandó el dueño (no se usaron las fotos con varias botellas juntas ni las de botellas que ya estaban en la carta).
- **Whiskies:** Jack Daniel's Single Barrel Select y Master Distiller, Gentleman Jack, Jim Beam, The Dalmore 18, Glenfiddich 18 Ancient Reserve y Project XX, The Macallan Rare Cask, Mortlach 47, The Glenrothes 18, Royal Salute 21, Johnnie Walker XR 21 y Black Label de 4,5 L con balancín, Ballantine's 21, Dewar's 15, Windsor 17, Something Special, William Lawson's, Black & White, Grant's, J&B Rare, Passport Scotch, Label 5 y Blenders Pride. Entran en su lugar según el tipo y el nombre, sin mover los demás.
- **Rones:** Neisson 1993, Bombo 40, Centenario 7 y 9, Barceló Gran Añejo y Gran Platinum, Havana Club Añejo Blanco, Tributo 2016 y Tributo 2021, Varadero 15 y Cubay Reserva Especial 10 Años.
- **Vodkas:** Absolut Raspberri y Absolut Vanilia. **Ginebras:** Beefeater Pink Strawberry. **Vinos:** Vino Nocturna.
- **Sección nueva «Brandy y coñac»** (después de Licores): Regency Brandy V.S.O.P., Hennessy Paradis y el Hennessy que estaba en Licores.
- **«Refrescos y agua» pasa a llamarse «Refrescos, aguas y energizantes»**, con Red Bull y Fanta Naranja (latas). El «Energizante» de antes se queda.
- Las botellas nuevas entran **sin precio**: se ven en la carta sin el botón de pedir hasta que el dueño les ponga precio en el panel. Si ya existía una con el mismo nombre, no se duplica (solo recibe la foto si no tenía).
- En el móvil, el botón de secciones ya no parte «Bebidas y más» en dos renglones cuando la sección tiene un nombre largo.

## Fotos de refrescos y aguas (lote 19)
- **Lote 19:** los refrescos y las aguas que se venden ya tienen su foto sin fondo: refresco de cola (Coca-Cola), refresco de limón (Santa Lemon & Lime), Tigon, el agua grande y el agua chica (Ciego Montero) y el agua con gas (Cristal).
- El «Energizante» pasa a llamarse **«Tigon»**, que es el que se vende. Conserva su precio.
- **«Agua chica»** (500 ml) es nueva y va al lado del agua grande. Entra **sin precio**: se ve sin el botón de pedir hasta que el dueño le ponga precio en el panel.
- La foto del agua con gas dice 300 ml, pero en la carta sigue de 500 ml; si el pomo es el de 300 ml, se cambia en el panel.
- Si el dueño ya les había puesto una foto a mano, esa se queda.

## Idiomas con banderita y carrito que se vacía solo (versión 1.5.10)
- **Elegir idioma:** en la cabecera de la carta hay una banderita. Al tocarla salen **Español** (bandera de Cuba), **English**, **Français**, **Deutsch**, **Italiano** y **Русский**. Se cambia al momento, sin recargar, y el teléfono lo recuerda para la próxima vez. Sin elegir nada, la carta sale en español.
- Se traducen los botones, avisos, horario, carrito, reseñas, «Arma tu…», los nombres de las secciones de fábrica (Whiskies, Rones, Cervezas…), los vasos de los cócteles y los formatos (Lata, Pequeña, 4 unidades…).
- **No se traducen** las secciones con nombres inventados por el dueño (los nombres, recetas y descripciones de los productos sí, desde la versión 1.5.12). El **mensaje del pedido por WhatsApp va siempre en español**, porque lo lee el bar; el cliente ve el aviso «(en español)».
- El panel de administración sigue en español.
- **Carrito:** lo que el cliente deja en el carrito se guarda en su teléfono, pero si pasan **12 horas sin tocarlo** se vacía solo (al volver a abrir la carta, o aunque la página siga abierta). Cada vez que agrega, quita o cambia algo, las 12 horas empiezan de nuevo. El nombre y la dirección de entrega sí se siguen recordando.

## Fotos de vodkas y cócteles (versión 1.5.11)
- **Lote 20:** fotos sin fondo que mandó el dueño.
- **Vodkas:** Vodka Krova y Belvedere (la nueva reemplaza la de antes). **Cîroc**: la foto de las siete botellas se separó y entran **los seis sabores** detrás del Cîroc: Apple, Red Berry, Mango, Pineapple, Peach y Coconut. Entran con el **mismo precio y tamaño que el Cîroc**; si algún sabor cuesta distinto, se cambia en el panel.
- **Cócteles con foto nueva:** Martini Seco, Clover Club (sin la etiqueta), Gin Tonic, Gin Tonic Rosado, Margarita, Daiquirí, Mary Pickford, Cubanito, Cubata (ya no comparte la foto del Cuba Libre), Ron Collins, Piña Colada, Whisky Sour, Amaretto Sour, Tequila Sunrise, Sex on the Beach, Screwdriver, Bloody Mary, Caipirinha, Caipiroska, Long Island Iced Tea, Laguna Azul y Orgasmo.
- **Micheladas y cheladas:** todas las micheladas llevan la misma foto, y todas las cheladas otra.
- **Gin Tonic:** sale «Gin con Ginger Ale» y en su lugar queda el **Gin Tonic** (con su precio y la foto nueva); ya no hay dos.
- **Salen de la carta** «Margarita Original» y «Pezón Resbaladizo».
- Si el dueño ya les había puesto una foto a mano, esa se queda.

## La carta entera cambia de idioma (versión 1.5.12)
- Al elegir idioma con la banderita, ahora también cambian **los nombres** de los cócteles, platos, ingredientes y bebidas comunes (Laguna Azul → Blue Lagoon, Martini Seco → Dry Martini), **las recetas**, **las descripciones** y **los precios**. Vale para la repisa, la ficha, las ofertas, «Arma tu…», el carrito y el buscador, que encuentra por el nombre en español y por el traducido.
- **Precios:** se escriben con los separadores de cada idioma (2.000 CUP en español, 2,000 CUP en inglés, 2 000 CUP en francés y ruso). En inglés «2.000» se leía como 2 pesos. La moneda es siempre la que puso el dueño: no se convierte.
- **Las marcas no se traducen** (Havana Club, Johnnie Walker…), pero sí lo que las acompaña: «12 años» → «12 Year Old».
- El panel y los datos siguen en español, y el **pedido por WhatsApp también llega en español**, para que el bar lo entienda.
- Las traducciones están en `src/lib/i18nCatalog.ts`. Si el dueño crea un producto o escribe una descripción que no está en esa lista, sale en español hasta que se agregue su fila.

## Arma tu pizza y hamburguesa, como la picada
- Los ingredientes van a los lados de la pizza o la hamburguesa (hasta 10; el resto, debajo).
- Ya no hay barra flotante. Debajo van el resumen, el total y los botones «Agregar al pedido», «Quitar el último» y «Vaciar», igual que en la picada.

Novedad 1.4.1: los cócteles con foto se muestran recortados en la misma repisa que las botellas (ya no hay una sección aparte) y las instalaciones existentes reciben las fotos nuevas automáticamente.
