/**
 * Prepara los archivos de la aplicación antes de crear el instalador.
 * Copia el servidor compilado de Next.js dentro de la carpeta `app/`,
 * que es la que Electron empaqueta como recurso.
 *
 * Uso:  node preparar.js   (se ejecuta solo con `npm run dist`)
 */
const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

const raiz = path.join(__dirname, "..");
const destino = path.join(__dirname, "app");
const origen = path.join(raiz, ".next", "standalone");
const destinoServidor = path.join(destino, ".next", "standalone");

const log = (m) => console.log(`  ${m}`);

function copiar(desde, hasta) {
  if (!fs.existsSync(desde)) return false;
  fs.mkdirSync(path.dirname(hasta), { recursive: true });
  fs.cpSync(desde, hasta, { recursive: true });
  return true;
}

console.log("\nPreparando la aplicación de escritorio...\n");

// 1. Borrar la copia anterior para que no se empaquete a sí misma
if (fs.existsSync(destino)) {
  fs.rmSync(destino, { recursive: true, force: true });
  log("Copia anterior eliminada.");
}

// 2. Compilar en modo autónomo si hace falta
if (!fs.existsSync(path.join(origen, "server.js"))) {
  log("Compilando la aplicación (esto tarda un poco)...");
  execSync("npm run build", {
    cwd: raiz,
    stdio: "inherit",
    env: { ...process.env, BUILD_DESKTOP: "1" },
  });
}

if (!fs.existsSync(path.join(origen, "server.js"))) {
  console.error(
    "\nNo se generó el servidor autónomo (.next/standalone/server.js).\n" +
      "Ejecuta en la carpeta principal:  set BUILD_DESKTOP=1 && npm run build\n",
  );
  process.exit(1);
}

// 3. Servidor + archivos estáticos + carpeta pública (incluye las fotos de ejemplo)
copiar(origen, destinoServidor);
// "sharp" trae programas de Linux que Windows no usa (la carta no optimiza imágenes)
for (const sobrante of ["sharp", "@img"]) {
  fs.rmSync(path.join(destinoServidor, "node_modules", sobrante), { recursive: true, force: true });
}
// Los datos de la PC donde se compila (cuentas, clave de Cloudflare) nunca van en el instalador:
// la app usa su propia carpeta de datos (CARTA_DATA_DIR)
fs.rmSync(path.join(destinoServidor, "datos-carta"), { recursive: true, force: true });
log("Servidor de la aplicación copiado.");
if (copiar(path.join(raiz, ".next", "static"), path.join(destinoServidor, ".next", "static"))) {
  log("Estilos y tipografías copiados.");
}
if (copiar(path.join(raiz, "public"), path.join(destinoServidor, "public"))) {
  log("Fotos de ejemplo copiadas.");
}

console.log("\nListo. Ahora se generará el instalador de Windows.\n");
