// Fuente pixel de 8x8 cargada desde ui/fuente.png (glifos oscuros sobre transparente).
import fuenteDatos from '../datos/fuente.json';
import { ctx } from './pantalla';
import { imagen } from './recursos';

const tintes = new Map<string, HTMLCanvasElement>();
const indice = new Map<string, number>();
[...fuenteDatos.caracteres].forEach((c, i) => indice.set(c, i));

function hojaTenida(color: string) {
  let c = tintes.get(color);
  if (c) return c;
  const base = imagen(fuenteDatos.archivo);
  c = document.createElement('canvas');
  c.width = base.width; c.height = base.height;
  const g = c.getContext('2d')!;
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  tintes.set(color, c);
  return c;
}

export function dibujarTexto(txt: string, x: number, y: number, color: string) {
  const hoja = hojaTenida(color);
  let cx = Math.round(x);
  const W = fuenteDatos.ancho, H = fuenteDatos.alto, cols = fuenteDatos.columnas;
  for (const ch of txt) {
    let i = indice.get(ch);
    if (i === undefined) i = indice.get('?')!;
    if (ch !== ' ') ctx.drawImage(hoja, (i % cols) * W, Math.floor(i / cols) * H, W, H, cx, Math.round(y), W, H);
    cx += W;
  }
}

export function dibujarTextoCentrado(txt: string, cx: number, y: number, color: string) {
  dibujarTexto(txt, Math.round(cx - (largo(txt) * 8) / 2), y, color);
}

export function largo(txt: string) {
  return [...txt].length;
}

/** Parte un texto en líneas de como máximo `ancho` caracteres. */
export function envolver(txt: string, ancho: number): string[] {
  const lineas: string[] = [];
  for (const parrafo of txt.split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(' ')) {
      if (!palabra) continue;
      if (!linea) linea = palabra;
      else if (largo(linea) + 1 + largo(palabra) <= ancho) linea += ' ' + palabra;
      else { lineas.push(linea); linea = palabra; }
      while (largo(linea) > ancho) { lineas.push([...linea].slice(0, ancho).join('')); linea = [...linea].slice(ancho).join(''); }
    }
    lineas.push(linea);
  }
  return lineas;
}
