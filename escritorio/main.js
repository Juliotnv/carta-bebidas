/**
 * Aplicación de escritorio (Windows)
 * ----------------------------------
 * Arranca el servidor de la carta en segundo plano y lo muestra en una
 * ventana propia, como cualquier programa instalado. El personal entra con
 * su usuario y contraseña; la carta para clientes se muestra en pantalla
 * completa o se ve desde los celulares conectados al mismo WiFi.
 */
const { app, BrowserWindow, Menu, shell, dialog, clipboard, ipcMain } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const dns = require("node:dns");
const https = require("node:https");
const { fork, spawn } = require("node:child_process");

// 4127: La Patrona usa el 4123 y Sport Bar Morón el 4126; si comparten puerto, una abre la ventana de la otra
const PORT = Number(process.env.CARTA_PORT || 4127);
const BASE = `http://127.0.0.1:${PORT}`;
const isDev = !app.isPackaged;

let mainWindow = null;
let serverProcess = null;

// Una sola copia de la aplicación a la vez
if (!app.requestSingleInstanceLock()) {
  app.quit();
}
app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

/** Carpeta donde vive el servidor de Next.js ya compilado. */
function serverDir() {
  return isDev
    ? path.join(__dirname, "app", ".next", "standalone")
    : path.join(process.resourcesPath, "app", ".next", "standalone");
}

/**
 * Carpeta de los datos (botellas, usuarios, fotos). Va en la carpeta personal
 * de Windows: no se pierde al actualizar y no pide permisos de administrador.
 * Ejemplo: C:\Users\TuNombre\AppData\Roaming\Carta Hotel Ciego Bar\datos
 */
function dataDir() {
  const dir = path.join(app.getPath("userData"), "datos");
  if (!fs.existsSync(path.join(dir, "carta.json"))) copyOldData(dir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Hasta la 1.5.12 este programa se llamaba «Carta de bebidas», igual que el de Sport Bar Morón, y
 * los dos usaban la misma carpeta. La primera vez se copian aquí los datos viejos si son de esta
 * carta; los de Sport Bar no se tocan. La carpeta vieja queda como estaba (sirve de respaldo).
 */
function copyOldData(dir) {
  const old = path.join(app.getPath("appData"), "Carta de bebidas", "datos");
  let store;
  try {
    store = JSON.parse(fs.readFileSync(path.join(old, "carta.json"), "utf8"));
  } catch {
    return; // no hay datos viejos: empieza con la carta de fábrica
  }
  if (store.batches?.includes("sport")) return;
  fs.cpSync(old, dir, { recursive: true });
  // Una clave de Cloudflare copiada podría subir esta carta encima del dominio de otro local
  delete store.cloud;
  fs.writeFileSync(path.join(dir, "carta.json"), JSON.stringify(store, null, 2));
}

function waitForServer(port, timeoutMs = 40000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) reject(new Error("El servidor no respondió a tiempo."));
        else setTimeout(attempt, 350);
      });
    };
    attempt();
  });
}

function startServer() {
  const dir = serverDir();
  const entry = path.join(dir, "server.js");
  if (!fs.existsSync(entry)) {
    throw new Error(`No se encontró el servidor de la carta en:\n${entry}`);
  }
  serverProcess = fork(entry, [], {
    cwd: dir,
    stdio: ["ignore", "pipe", "pipe", "ipc"],
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(PORT),
      // 0.0.0.0 permite ver la carta desde los celulares por WiFi
      HOSTNAME: "0.0.0.0",
      CARTA_DATA_DIR: dataDir(),
    },
  });
  serverProcess.stdout?.on("data", (d) => console.log("[servidor]", String(d).trim()));
  serverProcess.stderr?.on("data", (d) => console.error("[servidor]", String(d).trim()));
}

/** Direcciones por las que los celulares del local pueden ver la carta. */
function direccionesLocales() {
  const lista = [];
  for (const redes of Object.values(os.networkInterfaces())) {
    for (const red of redes || []) {
      if (red.family === "IPv4" && !red.internal) lista.push(`http://${red.address}:${PORT}`);
    }
  }
  return lista;
}

function mostrarDireccionesCelular() {
  const direcciones = direccionesLocales();
  if (direcciones.length === 0) {
    dialog.showMessageBox({
      type: "info",
      title: "Carta en los celulares",
      message: "No hay una red conectada",
      detail: "Conecta esta computadora al WiFi del local y vuelve a intentarlo.",
      buttons: ["Cerrar"],
    });
    return;
  }
  const eleccion = dialog.showMessageBoxSync({
    type: "info",
    title: "Carta en los celulares",
    message: "Tus clientes pueden ver la carta con esta dirección",
    detail:
      direcciones.join("\n") +
      "\n\n· Deben estar conectados al mismo WiFi que esta computadora.\n" +
      "· La carta solo funciona mientras esta aplicación esté abierta.\n" +
      "· La primera vez, Windows puede preguntar si permites el acceso a la red: elige «Permitir».",
    buttons: ["Copiar dirección", "Cerrar"],
    defaultId: 0,
    cancelId: 1,
  });
  if (eleccion === 0) clipboard.writeText(direcciones[0]);
}


/* =====================================================================
   TÚNEL DE CLOUDFLARE (prueba)
   Saca la carta a internet con una dirección temporal https://….trycloudflare.com
   sin abrir puertos ni configurar el router. Es gratis y no necesita cuenta.
   El programa "cloudflared" se descarga la primera vez desde el sitio oficial
   de Cloudflare en GitHub. La dirección cambia cada vez que se enciende.
   ===================================================================== */
let tunnelProcess = null;
let tunnel = { estado: "apagado", url: "", mensaje: "", aviso: "" }; // apagado | descargando | iniciando | activo | error

function setTunnel(patch) {
  tunnel = { ...tunnel, ...patch };
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send("tunel:cambio", tunnel);
}

function cloudflaredFile() {
  const nombres = {
    "win32-x64": "cloudflared-windows-amd64.exe",
    "win32-ia32": "cloudflared-windows-386.exe",
    "linux-x64": "cloudflared-linux-amd64",
    "linux-arm64": "cloudflared-linux-arm64",
  };
  return nombres[`${process.platform}-${process.arch}`] || null;
}

function download(url, destino, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 6) return reject(new Error("Demasiadas redirecciones."));
    const req = https.get(url, { headers: { "User-Agent": "carta-bebidas" } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, url);
        if (next.protocol !== "https:") return reject(new Error("Redirección no segura."));
        return resolve(download(next.toString(), destino, redirects + 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`La descarga falló (código ${res.statusCode}).`));
      }
      const tmp = `${destino}.descarga`;
      const out = fs.createWriteStream(tmp);
      res.pipe(out);
      out.on("finish", () =>
        out.close(() => {
          try {
            fs.renameSync(tmp, destino);
            if (process.platform !== "win32") fs.chmodSync(destino, 0o755);
            resolve();
          } catch (e) {
            reject(e);
          }
        }),
      );
      out.on("error", reject);
      res.on("error", reject);
    });
    req.on("error", reject);
    req.setTimeout(30000, () => req.destroy(new Error("La descarga tardó demasiado.")));
  });
}

async function ensureCloudflared() {
  const nombre = cloudflaredFile();
  if (!nombre) throw new Error("Este sistema no está soportado para el túnel automático.");
  const dir = path.join(app.getPath("userData"), "herramientas");
  fs.mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, process.platform === "win32" ? "cloudflared.exe" : "cloudflared");
  if (!fs.existsSync(destino)) {
    setTunnel({ estado: "descargando", url: "", mensaje: "Descargando cloudflared (una sola vez, unos 60 MB)…" });
    await download(`https://github.com/cloudflare/cloudflared/releases/latest/download/${nombre}`, destino);
  }
  return destino;
}

async function startTunnel() {
  if (tunnelProcess || tunnel.estado === "descargando" || tunnel.estado === "iniciando") return tunnel;
  try {
    const exe = await ensureCloudflared();
    setTunnel({ estado: "iniciando", url: "", mensaje: "Abriendo el túnel…" });
    const child = spawn(exe, ["tunnel", "--url", BASE, "--no-autoupdate"], { windowsHide: true });
    tunnelProcess = child;
    let found = false;
    let registered = false;
    let foundUrl = "";
    let checking = false;
    // La dirección sale en el registro antes de estar lista: esperamos a que el túnel
    // esté conectado y a que el nombre se pueda resolver por internet.
    const maybeReady = async () => {
      if (!found || !registered || checking) return;
      checking = true;
      const host = new URL(foundUrl).hostname;
      setTunnel({ estado: "iniciando", url: "", mensaje: "Preparando la dirección (puede tardar hasta un minuto)…", aviso: "" });
      const publico = new dns.promises.Resolver();
      publico.setServers(["1.1.1.1", "8.8.8.8"]);
      const resolves = async (fn) => {
        try {
          await fn();
          return true;
        } catch {
          return false;
        }
      };
      let okPublic = false;
      for (let i = 0; i < 30 && tunnelProcess === child; i++) {
        okPublic = await resolves(() => publico.resolve4(host));
        if (okPublic) break;
        await new Promise((r) => setTimeout(r, 3000));
      }
      if (tunnelProcess !== child) return;
      const okLocal = await resolves(() => dns.promises.lookup(host));
      setTunnel({
        estado: "activo",
        url: foundUrl,
        mensaje: "",
        aviso: !okPublic
          ? "La dirección todavía no aparece en internet. Espera un minuto y pruébala; si sigue sin abrir, apaga y vuelve a encender el túnel."
          : !okLocal
            ? "Esta computadora todavía no resuelve la dirección (es el DNS de tu red). Pruébala desde los datos del celular, o cambia el DNS de Windows a 1.1.1.1 y ejecuta «ipconfig /flushdns»."
            : "",
      });
    };
    const onData = (chunk) => {
      const text = chunk.toString();
      const m = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/.exec(text);
      if (m && !found) {
        found = true;
        foundUrl = m[0];
      }
      if (/Registered tunnel connection/i.test(text)) registered = true;
      void maybeReady();
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.on("error", (e) => {
      tunnelProcess = null;
      setTunnel({ estado: "error", url: "", mensaje: `No se pudo iniciar: ${e.message}` });
    });
    child.on("exit", (code) => {
      if (tunnelProcess === child) tunnelProcess = null;
      if (tunnel.estado !== "apagado") {
        setTunnel({
          estado: found ? "apagado" : "error",
          url: "",
          mensaje: found ? "" : `El túnel se cerró (código ${code}). Revisa tu internet e inténtalo otra vez.`,
        });
      }
    });
    setTimeout(() => {
      if (tunnelProcess === child && !found) {
        setTunnel({ estado: "error", url: "", mensaje: "El túnel no respondió. Revisa tu internet e inténtalo otra vez." });
        stopTunnel(false);
      }
    }, 45000);
  } catch (e) {
    setTunnel({ estado: "error", url: "", mensaje: e.message });
  }
  return tunnel;
}

function stopTunnel(notify = true) {
  const child = tunnelProcess;
  tunnelProcess = null;
  if (child && !child.killed) child.kill();
  if (notify) setTunnel({ estado: "apagado", url: "", mensaje: "" });
}

// Solo la ventana de la propia carta puede usar estas órdenes
const fromApp = (e) => (e.senderFrame?.url || "").startsWith(BASE);
ipcMain.handle("tunel:estado", (e) => (fromApp(e) ? tunnel : null));
ipcMain.handle("tunel:iniciar", (e) => (fromApp(e) ? startTunnel() : null));
ipcMain.handle("tunel:detener", (e) => {
  if (fromApp(e)) stopTunnel();
  return tunnel;
});
ipcMain.handle("tunel:copiar", (e, texto) => {
  if (fromApp(e) && /^https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com$/.test(texto)) clipboard.writeText(texto);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 640,
    show: false,
    backgroundColor: "#000000",
    autoHideMenuBar: true,
    title: "Carta Hotel Ciego Bar",
    icon: path.join(__dirname, "icono.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(`${BASE}/admin`);

  // Los enlaces externos se abren en el navegador del sistema
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Archivo",
        submenu: [
          { label: "Recargar", accelerator: "CmdOrCtrl+R", click: () => mainWindow?.reload() },
          { type: "separator" },
          { role: "quit", label: "Salir" },
        ],
      },
      {
        label: "Carta",
        submenu: [
          {
            label: "Abrir la carta en el navegador",
            accelerator: "F11",
            click: () => shell.openExternal(`${BASE}/`),
          },
          { type: "separator" },
          { label: "Dirección para los celulares de los clientes…", click: mostrarDireccionesCelular },
          {
            label: "Túnel de Cloudflare (prueba)…",
            click: () => {
              if (mainWindow) mainWindow.loadURL(`${BASE}/admin#tunel`);
            },
          },
        ],
      },
      {
        label: "Ver",
        submenu: [
          { role: "zoomIn", label: "Acercar" },
          { role: "zoomOut", label: "Alejar" },
          { role: "resetZoom", label: "Tamaño normal" },
        ],
      },
      {
        label: "Ayuda",
        submenu: [
          { label: "Abrir la carpeta de mis datos", click: () => shell.openPath(dataDir()) },
          {
            label: "Acerca de",
            click: () =>
              dialog.showMessageBox({
                type: "info",
                title: "Carta Hotel Ciego Bar",
                message: "Carta Hotel Ciego Bar",
                detail:
                  "Tus botellas, usuarios y fotos están en:\n" +
                  dataDir() +
                  "\n\nCopia esa carpeta a una USB para tener un respaldo.",
                buttons: ["Cerrar"],
              }),
          },
        ],
      },
    ]),
  );
}

app.whenReady().then(async () => {
  buildMenu();
  try {
    startServer();
    await waitForServer(PORT);
    createWindow();
  } catch (error) {
    dialog.showErrorBox(
      "No se pudo iniciar la carta",
      `${error.message}\n\nCierra la aplicación por completo y vuelve a abrirla.`,
    );
    app.quit();
  }
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

function stopServer() {
  stopTunnel(false);
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
    serverProcess = null;
  }
}
app.on("window-all-closed", () => {
  stopServer();
  app.quit();
});
app.on("before-quit", stopServer);
process.on("exit", stopServer);
