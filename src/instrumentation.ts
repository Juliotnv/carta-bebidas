/** Al encender el servidor: tarea de fondo que mantiene al día la carta en la nube (lib/nube.ts). */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startCloud } = await import("./lib/nube");
    startCloud();
  }
}
