// Carga de imágenes (con colores ajustados a la profundidad de color de la GBC) y archivos.
import type { Imagen } from './pantalla';

const base = import.meta.env.BASE_URL + 'assets/';
/** En la versión de un solo archivo (rafamon.html) todos los assets vienen empacados aquí. */
const empacados = (window as unknown as { __RAFAMON_ARCHIVOS?: Record<string, string> }).__RAFAMON_ARCHIVOS;
const imagenes = new Map<string, Imagen>();
const faltantes: string[] = [];

export function rutaAsset(rel: string) {
  return base + rel;
}

/** Ajusta cada canal a 5 bits (15 bits de color, como la GBC). Quita semitransparencias. */
function ajustarGBC(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!;
  const d = g.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    p[i] = (p[i] & 0xf8) | (p[i] >> 5);
    p[i + 1] = (p[i + 1] & 0xf8) | (p[i + 1] >> 5);
    p[i + 2] = (p[i + 2] & 0xf8) | (p[i + 2] >> 5);
    p[i + 3] = p[i + 3] < 128 ? 0 : 255;
  }
  g.putImageData(d, 0, 0);
}

function placeholderFaltante(): Imagen {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f800f8'; g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#000'; g.fillRect(0, 0, 8, 8); g.fillRect(8, 8, 8, 8);
  return c;
}

export async function cargarImagen(rel: string): Promise<Imagen> {
  const previa = imagenes.get(rel);
  if (previa) return previa;
  const img = new Image();
  img.src = empacados?.[rel] ?? rutaAsset(rel);
  let resultado: Imagen;
  try {
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, 0, 0);
    ajustarGBC(c);
    resultado = c;
  } catch {
    console.warn('[Rafamón] Falta la imagen', rel);
    faltantes.push(rel);
    resultado = placeholderFaltante();
  }
  imagenes.set(rel, resultado);
  return resultado;
}

/** Devuelve una imagen ya cargada (o el cuadro de "falta imagen"). */
export function imagen(rel: string): Imagen {
  return imagenes.get(rel) ?? placeholderFaltante();
}

export async function cargarJSON<T = unknown>(rel: string): Promise<T> {
  if (empacados) {
    if (!(rel in empacados)) throw new Error(`No se pudo cargar ${rel}`);
    return JSON.parse(empacados[rel]) as T;
  }
  const r = await fetch(rutaAsset(rel));
  if (!r.ok) throw new Error(`No se pudo cargar ${rel} (${r.status})`);
  return r.json();
}

export async function cargarAudio(rel: string, ctx: AudioContext): Promise<AudioBuffer | null> {
  try {
    if (empacados) {
      const d = empacados[rel];
      if (!d) return null;
      const bin = atob(d.split(',')[1]);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      return await ctx.decodeAudioData(buf.buffer);
    }
    const r = await fetch(rutaAsset(rel));
    if (!r.ok) return null;
    const tipo = r.headers.get('content-type') || '';
    if (tipo.includes('text/html')) return null;
    return await ctx.decodeAudioData(await r.arrayBuffer());
  } catch {
    return null;
  }
}

export function imagenesFaltantes() {
  return faltantes.slice();
}
