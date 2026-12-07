// Pantalla virtual de 160x144 (resolución de la Game Boy Color), escalada en enteros.
export const ANCHO = 160;
export const ALTO = 144;

export const canvas = document.getElementById('pantalla') as HTMLCanvasElement;
export const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

let escalaFija = 0; // 0 = automática

export function fijarEscala(e: number) {
  escalaFija = e;
  ajustar();
}

export function ajustar() {
  const max = Math.max(1, Math.floor(Math.min(window.innerWidth / ANCHO, window.innerHeight / ALTO)));
  const e = escalaFija > 0 ? Math.min(escalaFija, max) : max;
  canvas.style.width = ANCHO * e + 'px';
  canvas.style.height = ALTO * e + 'px';
}
window.addEventListener('resize', ajustar);

export function limpiar(color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ANCHO, ALTO);
}

export function rect(x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function borde(x: number, y: number, w: number, h: number, color: string) {
  rect(x, y, w, 1, color);
  rect(x, y + h - 1, w, 1, color);
  rect(x, y, 1, h, color);
  rect(x + w - 1, y, 1, h, color);
}

export type Imagen = HTMLCanvasElement;

/** Dibuja un cuadro (frame) de una hoja de sprites. */
export function sprite(img: Imagen, sx: number, sy: number, w: number, h: number, x: number, y: number) {
  ctx.drawImage(img, sx, sy, w, h, Math.round(x), Math.round(y), w, h);
}
