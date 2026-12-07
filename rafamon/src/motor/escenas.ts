// Pila de escenas. Solo la escena de arriba recibe actualizaciones;
// se dibujan todas desde la última escena "opaca" hacia arriba (las capas como diálogos son transparentes).
import { rect, ANCHO, ALTO } from './pantalla';
import paletas from '../datos/paletas.json';

export abstract class Escena {
  /** Si es true, las escenas de abajo no se dibujan. */
  opaca = true;
  actualizar(_dt: number): void {}
  dibujar(): void {}
  alEntrar(): void {}
}

class Director {
  pila: Escena[] = [];
  fundido = 0; // 0..4 (niveles discretos, como las transiciones de la GBC)

  get actual() { return this.pila[this.pila.length - 1]; }

  apilar(e: Escena) { this.pila.push(e); e.alEntrar(); }
  quitar(e?: Escena) {
    if (e) { const i = this.pila.lastIndexOf(e); if (i >= 0) this.pila.splice(i, 1); }
    else this.pila.pop();
  }
  reemplazarTodo(e: Escena) { this.pila = []; this.apilar(e); }

  actualizar(dt: number) { this.actual?.actualizar(dt); }

  dibujar() {
    let desde = this.pila.length - 1;
    while (desde > 0 && !this.pila[desde].opaca) desde--;
    for (let i = Math.max(0, desde); i < this.pila.length; i++) this.pila[i].dibujar();
    if (this.fundido > 0) {
      const ctx = (document.getElementById('pantalla') as HTMLCanvasElement).getContext('2d')!;
      ctx.globalAlpha = this.fundido / 4;
      rect(0, 0, ANCHO, ALTO, paletas.transicion);
      ctx.globalAlpha = 1;
    }
  }

  /** Fundido a negro en 4 pasos, ejecuta `medio`, y regresa. */
  async transicion(medio: () => void | Promise<void>) {
    for (let i = 1; i <= 4; i++) { this.fundido = i; await esperar(0.06); }
    await medio();
    for (let i = 3; i >= 0; i--) { this.fundido = i; await esperar(0.06); }
  }
}

export const director = new Director();

// Temporizadores basados en el reloj del juego (se pausan si la pestaña no está activa).
let reloj = 0;
const esperas: { hasta: number; fn: () => void }[] = [];
export function avanzarReloj(dt: number) {
  reloj += dt;
  for (let i = esperas.length - 1; i >= 0; i--) if (esperas[i].hasta <= reloj) { const e = esperas.splice(i, 1)[0]; e.fn(); }
}
export function esperar(seg: number) {
  return new Promise<void>((r) => esperas.push({ hasta: reloj + seg, fn: r }));
}
export function relojJuego() { return reloj; }
