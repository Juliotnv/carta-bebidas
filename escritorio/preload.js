const { contextBridge, ipcRenderer } = require("electron");

// Solo lo imprescindible para el botón del túnel en Ajustes
contextBridge.exposeInMainWorld("cartaTunel", {
  estado: () => ipcRenderer.invoke("tunel:estado"),
  iniciar: () => ipcRenderer.invoke("tunel:iniciar"),
  detener: () => ipcRenderer.invoke("tunel:detener"),
  copiar: (texto) => ipcRenderer.invoke("tunel:copiar", String(texto)),
  alCambiar: (fn) => {
    const handler = (_e, estado) => fn(estado);
    ipcRenderer.on("tunel:cambio", handler);
    return () => ipcRenderer.removeListener("tunel:cambio", handler);
  },
});
