// Lienzo mínimo para dibujar placeholders pixel a pixel y guardarlos como PNG.
import fs from 'fs';
import path from 'path';
import { PNG } from 'pngjs';
import { fileURLToPath } from 'url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const fuente = JSON.parse(fs.readFileSync(path.join(aqui, 'fuente8x8.json'), 'utf8'));

function parseColor(c) {
  if (c === null || c === 'transparente') return [0, 0, 0, 0];
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
}

export class Lienzo {
  constructor(ancho, alto, fondo = null) {
    this.ancho = ancho;
    this.alto = alto;
    this.png = new PNG({ width: ancho, height: alto });
    this.rect(0, 0, ancho, alto, fondo);
  }
  px(x, y, color) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.ancho || y >= this.alto) return;
    const [r, g, b, a] = parseColor(color);
    const i = (y * this.ancho + x) * 4;
    this.png.data[i] = r; this.png.data[i + 1] = g; this.png.data[i + 2] = b; this.png.data[i + 3] = a;
  }
  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, color);
  }
  borde(x, y, w, h, color) {
    for (let i = 0; i < w; i++) { this.px(x + i, y, color); this.px(x + i, y + h - 1, color); }
    for (let j = 0; j < h; j++) { this.px(x, y + j, color); this.px(x + w - 1, y + j, color); }
  }
  circulo(cx, cy, r, color, relleno = true) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (relleno ? d <= r * r + r * 0.6 : Math.abs(Math.sqrt(d) - r) < 0.6) this.px(cx + x, cy + y, color);
    }
  }
  linea(x0, y0, x1, y1, color) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, color);
  }
  // Dibuja con un "mapa" de texto: cada carácter es un índice en la paleta dada.
  mapa(x, y, filas, paleta) {
    filas.forEach((fila, j) => [...fila].forEach((ch, i) => {
      if (ch in paleta) this.px(x + i, y + j, paleta[ch]);
    }));
  }
  texto(x, y, txt, color) {
    let cx = x;
    for (const ch of txt) {
      const idx = fuente.caracteres.indexOf(ch);
      const g = fuente.glifos[idx < 0 ? 0 : idx];
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (g[j] & (1 << i)) this.px(cx + i, y + j, color);
      cx += 8;
    }
  }
  // Texto en miniatura (3x5) para etiquetas dentro de sprites chicos.
  mini(x, y, txt, color) {
    let cx = x;
    const limpio = txt.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'Ñ');
    for (const ch of limpio) {
      const g = MINI[ch];
      if (g) g.forEach((fila, j) => [...fila].forEach((c, i) => { if (c === '#') this.px(cx + i, y + j, color); }));
      cx += 4;
    }
  }
  pegar(otro, x, y) {
    for (let j = 0; j < otro.alto; j++) for (let i = 0; i < otro.ancho; i++) {
      const k = (j * otro.ancho + i) * 4;
      if (otro.png.data[k + 3] === 0) continue;
      const d = ((y + j) * this.ancho + (x + i)) * 4;
      if (x + i < 0 || y + j < 0 || x + i >= this.ancho || y + j >= this.alto) continue;
      for (let c = 0; c < 4; c++) this.png.data[d + c] = otro.png.data[k + c];
    }
  }
  espejo() {
    const n = new Lienzo(this.ancho, this.alto);
    for (let j = 0; j < this.alto; j++) for (let i = 0; i < this.ancho; i++) {
      const a = (j * this.ancho + i) * 4, b = (j * this.ancho + (this.ancho - 1 - i)) * 4;
      for (let c = 0; c < 4; c++) n.png.data[b + c] = this.png.data[a + c];
    }
    return n;
  }
  guardar(ruta) {
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    fs.writeFileSync(ruta, PNG.sync.write(this.png));
  }
}

export const fuente8x8 = fuente;

const MINI = {
  'A': ['###', '#.#', '###', '#.#', '#.#'], 'B': ['##.', '#.#', '##.', '#.#', '##.'],
  'C': ['###', '#..', '#..', '#..', '###'], 'D': ['##.', '#.#', '#.#', '#.#', '##.'],
  'E': ['###', '#..', '##.', '#..', '###'], 'F': ['###', '#..', '##.', '#..', '#..'],
  'G': ['###', '#..', '#.#', '#.#', '###'], 'H': ['#.#', '#.#', '###', '#.#', '#.#'],
  'I': ['###', '.#.', '.#.', '.#.', '###'], 'J': ['..#', '..#', '..#', '#.#', '###'],
  'K': ['#.#', '#.#', '##.', '#.#', '#.#'], 'L': ['#..', '#..', '#..', '#..', '###'],
  'M': ['#.#', '###', '###', '#.#', '#.#'], 'N': ['##.', '#.#', '#.#', '#.#', '#.#'],
  'Ñ': ['###', '...', '##.', '#.#', '#.#'],
  'O': ['###', '#.#', '#.#', '#.#', '###'], 'P': ['###', '#.#', '###', '#..', '#..'],
  'Q': ['###', '#.#', '#.#', '###', '..#'], 'R': ['##.', '#.#', '##.', '#.#', '#.#'],
  'S': ['###', '#..', '###', '..#', '###'], 'T': ['###', '.#.', '.#.', '.#.', '.#.'],
  'U': ['#.#', '#.#', '#.#', '#.#', '###'], 'V': ['#.#', '#.#', '#.#', '#.#', '.#.'],
  'W': ['#.#', '#.#', '###', '###', '#.#'], 'X': ['#.#', '#.#', '.#.', '#.#', '#.#'],
  'Y': ['#.#', '#.#', '.#.', '.#.', '.#.'], 'Z': ['###', '..#', '.#.', '#..', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'], '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'], '7': ['###', '..#', '..#', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '###'],
  '!': ['.#.', '.#.', '.#.', '...', '.#.'], '?': ['###', '..#', '.##', '...', '.#.'],
  '.': ['...', '...', '...', '...', '.#.'], '-': ['...', '...', '###', '...', '...'],
  ' ': ['...', '...', '...', '...', '...'],
};
