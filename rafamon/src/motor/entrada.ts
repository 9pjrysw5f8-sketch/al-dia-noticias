// Teclado y mandos. Botones estilo Game Boy: cruceta, A, B, START, SELECT.
export type Boton = 'arriba' | 'abajo' | 'izquierda' | 'derecha' | 'a' | 'b' | 'start' | 'select';
const BOTONES: Boton[] = ['arriba', 'abajo', 'izquierda', 'derecha', 'a', 'b', 'start', 'select'];

// Jugador 1 y jugador 2 (versus). Se pueden cambiar aquí.
export const TECLAS: Record<Boton, string[]>[] = [
  {
    arriba: ['ArrowUp'], abajo: ['ArrowDown'], izquierda: ['ArrowLeft'], derecha: ['ArrowRight'],
    a: ['KeyZ', 'Space'], b: ['KeyX', 'Backspace', 'Escape'], start: ['Enter'], select: ['ShiftRight', 'ShiftLeft'],
  },
  {
    arriba: ['KeyW'], abajo: ['KeyS'], izquierda: ['KeyA'], derecha: ['KeyD'],
    a: ['KeyF'], b: ['KeyG'], start: ['KeyT'], select: ['KeyR'],
  },
];

const teclasAbajo = new Set<string>();
window.addEventListener('keydown', (e) => {
  if (TECLAS.some((t) => Object.values(t).some((l) => l.includes(e.code)))) e.preventDefault();
  teclasAbajo.add(e.code);
});
window.addEventListener('keyup', (e) => teclasAbajo.delete(e.code));
window.addEventListener('blur', () => teclasAbajo.clear());

class Control {
  ahora = new Set<Boton>();
  antes = new Set<Boton>();
  tiempo = new Map<Boton, number>();
  constructor(public jugador: number) {}

  actualizar(dt: number, unificado: boolean) {
    this.antes = this.ahora;
    this.ahora = new Set();
    const mapas = unificado ? TECLAS : [TECLAS[this.jugador]];
    for (const b of BOTONES) if (mapas.some((m) => m[b].some((k) => teclasAbajo.has(k)))) this.ahora.add(b);
    // Mandos: en modo unificado cualquiera controla; en versus, mando 0 = J1, mando 1 = J2.
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    pads.forEach((p, i) => {
      if (!p || (!unificado && i !== this.jugador)) return;
      const bt = (n: number) => !!p.buttons[n]?.pressed;
      const ax = p.axes;
      if (bt(12) || ax[1] < -0.5) this.ahora.add('arriba');
      if (bt(13) || ax[1] > 0.5) this.ahora.add('abajo');
      if (bt(14) || ax[0] < -0.5) this.ahora.add('izquierda');
      if (bt(15) || ax[0] > 0.5) this.ahora.add('derecha');
      if (bt(0)) this.ahora.add('a');
      if (bt(1)) this.ahora.add('b');
      if (bt(9)) this.ahora.add('start');
      if (bt(8)) this.ahora.add('select');
    });
    for (const b of BOTONES) this.tiempo.set(b, this.ahora.has(b) ? (this.tiempo.get(b) ?? 0) + dt : 0);
  }
  presionado(b: Boton) { return this.ahora.has(b); }
  pulsado(b: Boton) { return this.ahora.has(b) && !this.antes.has(b); }
  /** Pulsado o mantenido (repite tras 0.35 s, cada 0.1 s). Para menús. */
  repetido(b: Boton) {
    if (this.pulsado(b)) return true;
    const t = this.tiempo.get(b) ?? 0;
    return t > 0.35 && Math.floor((t - 0.35) / 0.1) !== Math.floor((t - 0.35 - 1 / 60) / 0.1);
  }
  ejeX() { return (this.presionado('derecha') ? 1 : 0) - (this.presionado('izquierda') ? 1 : 0); }
  ejeY() { return (this.presionado('abajo') ? 1 : 0) - (this.presionado('arriba') ? 1 : 0); }
}

/** Control "general": responde a las teclas de cualquier jugador (para historia y menús). */
export const control = new Control(0);
export const controles = [new Control(0), new Control(1)];

export function actualizarEntrada(dt: number) {
  control.actualizar(dt, true);
  controles.forEach((c) => c.actualizar(dt, false));
}

// El navegador solo deja arrancar el audio tras una tecla, clic o toque (los botones del mando no cuentan).
let alInteractuar: (() => void) | null = null;
export function alPrimerInput(fn: () => void) {
  alInteractuar = fn;
}
for (const ev of ['keydown', 'pointerdown', 'touchstart', 'click']) {
  window.addEventListener(ev, () => alInteractuar?.());
}

/** Aviso en pantalla cuando se conecta o desconecta un mando. */
export const avisoMando = { texto: '', t: 0 };
window.addEventListener('gamepadconnected', () => { avisoMando.texto = 'CONTROL CONECTADO'; avisoMando.t = 2.5; });
window.addEventListener('gamepaddisconnected', () => { avisoMando.texto = 'CONTROL DESCONECTADO'; avisoMando.t = 2.5; });
