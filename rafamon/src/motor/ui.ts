// Componentes de interfaz: marco de diálogo (9 piezas de 8x8), caja de texto y menús.
import { ctx, ANCHO } from './pantalla';
import { imagen } from './recursos';
import { dibujarTexto, envolver, largo } from './texto';
import { Escena, director } from './escenas';
import { control } from './entrada';
import { audio } from './audio';
import paletas from '../datos/paletas.json';

export const UI = { blanco: paletas.ui[0], claro: paletas.ui[1], oscuro: paletas.ui[2], negro: paletas.ui[3] };
export const opcionesTexto = { velocidad: 60 }; // caracteres por segundo (0 = instantáneo)

export function marco(x: number, y: number, w: number, h: number) {
  const img = imagen('ui/marco_dialogo.png');
  const pieza = (sx: number, sy: number, dx: number, dy: number, dw = 8, dh = 8) =>
    ctx.drawImage(img, sx, sy, 8, 8, Math.round(dx), Math.round(dy), dw, dh);
  for (let j = 8; j < h - 8; j += 8) for (let i = 8; i < w - 8; i += 8) pieza(8, 8, x + i, y + j, Math.min(8, w - 8 - i), Math.min(8, h - 8 - j));
  for (let i = 8; i < w - 8; i += 8) { pieza(8, 0, x + i, y, Math.min(8, w - 8 - i)); pieza(8, 16, x + i, y + h - 8, Math.min(8, w - 8 - i)); }
  for (let j = 8; j < h - 8; j += 8) { pieza(0, 8, x, y + j, 8, Math.min(8, h - 8 - j)); pieza(16, 8, x + w - 8, y + j, 8, Math.min(8, h - 8 - j)); }
  pieza(0, 0, x, y); pieza(16, 0, x + w - 8, y); pieza(0, 16, x, y + h - 8); pieza(16, 16, x + w - 8, y + h - 8);
}

// ------------------------------------------------------------------ Diálogo
export class Dialogo extends Escena {
  opaca = false;
  paginas: string[][] = [];
  pagina = 0;
  mostrados = 0;
  parpadeo = 0;
  constructor(textos: string[], private fin: () => void, public automatico = 0) {
    super();
    for (const t of textos) {
      const lineas = envolver(t, 18);
      for (let i = 0; i < lineas.length; i += 2) this.paginas.push(lineas.slice(i, i + 2));
    }
    if (!this.paginas.length) this.paginas.push(['']);
  }
  get totalPagina() { return this.paginas[this.pagina].reduce((a, l) => a + largo(l), 0); }
  actualizar(dt: number) {
    this.parpadeo += dt;
    const completo = this.mostrados >= this.totalPagina;
    if (!completo) {
      this.mostrados = opcionesTexto.velocidad <= 0 ? this.totalPagina : this.mostrados + dt * opcionesTexto.velocidad;
      if (control.pulsado('a') || control.pulsado('b')) this.mostrados = this.totalPagina;
      return;
    }
    if (this.automatico > 0) { this.automatico -= dt; if (this.automatico > 0) return; }
    if (this.automatico < 0 || control.pulsado('a') || control.pulsado('b')) {
      if (this.automatico === 0) audio.efecto('cursor');
      this.pagina++;
      this.mostrados = 0;
      if (this.pagina >= this.paginas.length) { director.quitar(this); this.fin(); }
    }
  }
  dibujar() {
    marco(0, 96, ANCHO, 48);
    let resto = Math.floor(this.mostrados);
    this.paginas[Math.min(this.pagina, this.paginas.length - 1)].forEach((l, i) => {
      const vis = [...l].slice(0, Math.max(0, resto)).join('');
      resto -= largo(l);
      dibujarTexto(vis, 8, 104 + i * 16, UI.negro);
    });
    if (this.mostrados >= this.totalPagina && this.automatico === 0 && Math.floor(this.parpadeo * 2) % 2 === 0)
      dibujarTexto('▼', 144, 130, UI.negro);
  }
}

export function decir(...textos: (string | string[])[]): Promise<void> {
  return new Promise((r) => director.apilar(new Dialogo(textos.flat(), r)));
}

/** Muestra el texto y continúa solo tras `seg` segundos (sin esperar botón). */
export function anunciar(texto: string, seg = 0.8): Promise<void> {
  return new Promise((r) => director.apilar(new Dialogo([texto], r, seg)));
}

// ------------------------------------------------------------------ Menú
export type OpcionesMenu = {
  x?: number; y?: number; ancho?: number; alto?: number;
  columnas?: number;
  cancelable?: boolean;
  inicial?: number;
  deshabilitadas?: boolean[];
  alCambiar?: (i: number) => void;
  /** Dibujo adicional (descripciones, retratos…), se llama antes del menú. */
  fondo?: (i: number) => void;
  /** Texto de pregunta en una caja de diálogo abajo. */
  pregunta?: string;
  /** Máximo de filas visibles (con desplazamiento). */
  visibles?: number;
};

export class Menu extends Escena {
  opaca = false;
  i: number;
  scroll = 0;
  constructor(public opciones: string[], public o: OpcionesMenu, private fin: (i: number) => void) {
    super();
    this.i = o.inicial ?? 0;
  }
  get cols() { return this.o.columnas ?? 1; }
  alEntrar() { this.o.alCambiar?.(this.i); }
  actualizar() {
    const n = this.opciones.length, c = this.cols;
    const antes = this.i;
    if (control.repetido('abajo') && this.i + c < n) this.i += c;
    else if (control.repetido('abajo') && c === 1) this.i = (this.i + 1) % n;
    if (control.repetido('arriba') && this.i - c >= 0) this.i -= c;
    else if (control.repetido('arriba') && c === 1) this.i = (this.i - 1 + n) % n;
    if (c > 1 && control.repetido('derecha') && this.i % c < c - 1 && this.i + 1 < n) this.i++;
    if (c > 1 && control.repetido('izquierda') && this.i % c > 0) this.i--;
    if (antes !== this.i) { audio.efecto('cursor'); this.o.alCambiar?.(this.i); }
    const v = this.o.visibles;
    if (v) { if (this.i < this.scroll) this.scroll = this.i; if (this.i >= this.scroll + v) this.scroll = this.i - v + 1; }
    if (control.pulsado('a')) {
      if (this.o.deshabilitadas?.[this.i]) { audio.efecto('bloqueo'); return; }
      audio.efecto('confirmar');
      director.quitar(this); this.fin(this.i);
    } else if (control.pulsado('b') && this.o.cancelable !== false) {
      audio.efecto('cancelar');
      director.quitar(this); this.fin(-1);
    }
  }
  medidas() {
    const c = this.cols;
    const anchoCol = Math.max(...this.opciones.map(largo)) * 8 + 16;
    const filas = Math.min(this.o.visibles ?? 99, Math.ceil(this.opciones.length / c));
    const w = this.o.ancho ?? Math.min(ANCHO, anchoCol * c + 8);
    const h = this.o.alto ?? filas * 16 + 16;
    const x = this.o.x ?? ANCHO - w;
    const y = this.o.y ?? 0;
    return { x, y, w, h, anchoCol: c > 1 ? Math.floor((w - 16) / c) : anchoCol };
  }
  dibujar() {
    this.o.fondo?.(this.i);
    if (this.o.pregunta) {
      marco(0, 96, ANCHO, 48);
      envolver(this.o.pregunta, 18).slice(0, 2).forEach((l, k) => dibujarTexto(l, 8, 104 + k * 16, UI.negro));
    }
    const { x, y, w, h, anchoCol } = this.medidas();
    marco(x, y, w, h);
    const v = this.o.visibles ?? 99;
    this.opciones.forEach((t, k) => {
      const fila = Math.floor(k / this.cols) - this.scroll;
      if (fila < 0 || fila >= v) return;
      const cx = x + 16 + (k % this.cols) * anchoCol;
      const cy = y + 8 + fila * 16;
      dibujarTexto(t, cx, cy, this.o.deshabilitadas?.[k] ? UI.claro : UI.negro);
      if (k === this.i) dibujarTexto('▶', cx - 8, cy, UI.negro);
    });
    if (this.scroll > 0) dibujarTexto('^', x + w - 12, y + 4, UI.oscuro);
    if (Math.ceil(this.opciones.length / this.cols) > this.scroll + v) dibujarTexto('▼', x + w - 12, y + h - 12, UI.oscuro);
  }
}

export function elegir(opciones: string[], o: OpcionesMenu = {}): Promise<number> {
  return new Promise((r) => director.apilar(new Menu(opciones, o, r)));
}

export async function preguntarSiNo(pregunta: string): Promise<boolean> {
  const r = await elegir(['SÍ', 'NO'], { pregunta, x: 112, y: 48, ancho: 48 });
  return r === 0;
}
