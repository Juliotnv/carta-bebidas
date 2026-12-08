/**
 * Prepara la foto de una botella en el navegador:
 *  1. la reduce a un tamaño razonable,
 *  2. quita el fondo liso (blanco, gris, etc.) para que la botella quede
 *     "flotando" sobre el fondo de la carta,
 *  3. recorta los bordes vacíos para que todas las botellas se apoyen igual.
 */

const MAX_SIDE = 1200;

export async function decodeImage(file: File): Promise<HTMLCanvasElement> {
  let source: CanvasImageSource & { width: number; height: number };
  let cleanup = () => {};
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    cleanup = () => URL.revokeObjectURL(url);
    source = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("No se pudo leer la foto."));
      img.src = url;
    });
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  cleanup();
  return canvas;
}

export type Processed = {
  canvas: HTMLCanvasElement;
  /** "ok" | "nothing" (no se quitó nada) | "empty" (se quitó todo) | "already" (ya era transparente) */
  status: "ok" | "nothing" | "empty" | "already" | "kept";
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function crop(canvas: HTMLCanvasElement, data: Uint8ClampedArray): HTMLCanvasElement {
  const { width: w, height: h } = canvas;
  let minX = w,
    minY = h,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return canvas;
  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")!.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Devuelve una copia del lienzo con el fondo transparente. */
export function removeBackground(base: HTMLCanvasElement, tolerance: number): Processed {
  const w = base.width;
  const h = base.height;
  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const ctx = work.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(base, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;

  // ¿Ya viene recortada (bordes transparentes)?
  let see = 0;
  let total = 0;
  const border: number[] = [];
  const pushBorder = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    total++;
    if (d[i + 3] < 20) see++;
    border.push(i);
  };
  for (let x = 0; x < w; x++) {
    pushBorder(x, 0);
    pushBorder(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    pushBorder(0, y);
    pushBorder(w - 1, y);
  }
  if (see / total > 0.6) {
    return { canvas: crop(work, d), status: "already" };
  }

  // Color de fondo = mediana de los píxeles del borde
  const bgR = median(border.map((i) => d[i]));
  const bgG = median(border.map((i) => d[i + 1]));
  const bgB = median(border.map((i) => d[i + 2]));
  const tolSq = tolerance * tolerance;

  const near = (i: number) => {
    const dr = d[i] - bgR;
    const dg = d[i + 1] - bgG;
    const db = d[i + 2] - bgB;
    return dr * dr + dg * dg + db * db <= tolSq;
  };

  // Relleno desde los bordes: solo se borra el fondo conectado con el exterior
  const state = new Uint8Array(w * h); // 0 sin ver, 1 fondo, 2 botella
  const stack = new Int32Array(w * h);
  let sp = 0;
  const visit = (p: number) => {
    if (state[p]) return;
    if (near(p * 4)) {
      state[p] = 1;
      stack[sp++] = p;
    } else {
      state[p] = 2;
    }
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  while (sp > 0) {
    const p = stack[--sp];
    const x = p % w;
    const y = (p / w) | 0;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (y > 0) visit(p - w);
    if (y < h - 1) visit(p + w);
  }

  // Borde suave: se come 1 px y se difumina para que no quede un halo blanco
  const alpha = new Float32Array(w * h);
  let kept = 0;
  for (let p = 0; p < w * h; p++) {
    if (state[p] !== 1) {
      alpha[p] = 255;
      kept++;
    }
  }
  const eroded = new Float32Array(alpha);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (
        alpha[p] > 0 &&
        (alpha[p - 1] === 0 || alpha[p + 1] === 0 || alpha[p - w] === 0 || alpha[p + w] === 0)
      ) {
        eroded[p] = 0;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          sum += eroded[yy * w + xx];
          n++;
        }
      }
      d[(y * w + x) * 4 + 3] = sum / n;
    }
  }
  ctx.putImageData(image, 0, 0);

  const ratio = kept / (w * h);
  if (ratio < 0.01) return { canvas: base, status: "empty" };
  if (ratio > 0.97) return { canvas: crop(work, d), status: "nothing" };
  return { canvas: crop(work, d), status: "ok" };
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("No se pudo preparar la foto."));
      },
      "image/webp",
      0.92,
    );
  });
}
