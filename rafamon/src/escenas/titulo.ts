// Pantalla de título, ranuras de guardado, selector de dificultad e intro.
import { Escena, director } from '../motor/escenas';
import { limpiar, sprite, rect } from '../motor/pantalla';
import { imagen } from '../motor/recursos';
import { dibujarTexto, dibujarTextoCentrado, envolver } from '../motor/texto';
import { control } from '../motor/entrada';
import { audio } from '../motor/audio';
import { elegir, decir, preguntarSiNo, marco, UI } from '../motor/ui';
import { juego, dificultades } from '../datos';
import { nuevaPartida, leerRanura, resumenRanura, usarEstado, guardarPartida } from '../juego/estado';
import { menuOpciones } from './opciones';
import { Mundo } from './mundo';

function logo(t: number) {
  // Logo con letras dobles (escala x2 en pixeles enteros) y sombra
  const txt = 'RAFAMÓN';
  const x0 = 80 - txt.length * 8;
  const ctx = (document.getElementById('pantalla') as HTMLCanvasElement).getContext('2d')!;
  [...txt].forEach((ch, i) => {
    const y = 18 + Math.round(Math.sin(t * 3 + i * 0.6) * 2);
    for (const [dx, dy, col] of [[2, 2, UI.oscuro], [0, 0, '#f83800']] as [number, number, string][]) {
      ctx.save();
      ctx.translate(x0 + i * 16 + dx, y + dy);
      ctx.scale(2, 2);
      dibujarTexto(ch, 0, 0, col);
      ctx.restore();
    }
  });
}

export class Titulo extends Escena {
  t = 0;
  ocupado = false;
  alEntrar() { audio.musica('titulo'); }
  actualizar(dt: number) {
    this.t += dt;
    if (this.ocupado) return;
    if (control.pulsado('start') || control.pulsado('a')) {
      audio.efecto('confirmar');
      this.ocupado = true;
      this.menu().finally(() => (this.ocupado = false));
    }
  }
  dibujar() {
    limpiar(UI.blanco);
    rect(0, 0, 160, 8, UI.negro);
    rect(0, 136, 160, 8, UI.negro);
    logo(this.t);
    dibujarTextoCentrado(juego.subtitulo, 80, 46, UI.negro);
    sprite(imagen('jugador/mundo.png'), (1 + (Math.floor(this.t * 3) % 2)) * 16, 0, 16, 16, 72, 66);
    if (!this.ocupado && Math.floor(this.t * 1.5) % 2 === 0) dibujarTextoCentrado('PRESIONA START', 80, 104, UI.oscuro);
    if (!audio.activo) dibujarTextoCentrado('CLIC PARA ACTIVAR SONIDO', 80, 124, UI.claro);
  }

  async menu() {
    while (true) {
      const i = await elegir(['NUEVA PARTIDA', 'CONTINUAR', 'VERSUS', 'OPCIONES'], { x: 16, y: 72, ancho: 128 });
      if (i < 0) return;
      if (i === 0 && (await this.nueva())) return;
      if (i === 1 && (await this.continuar())) return;
      if (i === 2) await decir('El modo VERSUS para 2 jugadores llega en la siguiente versión.');
      if (i === 3) await menuOpciones();
    }
  }

  async elegirRanura(soloOcupadas: boolean): Promise<number> {
    const ops = [1, 2, 3].map(resumenRanura);
    const i = await elegir(ops, {
      x: 0, y: 32, ancho: 160, pregunta: soloOcupadas ? '¿Qué partida quieres continuar?' : '¿En qué ranura guardas tu partida?',
      deshabilitadas: soloOcupadas ? [1, 2, 3].map((r) => !leerRanura(r)) : undefined,
    });
    return i < 0 ? -1 : i + 1;
  }

  async nueva(): Promise<boolean> {
    const r = await this.elegirRanura(false);
    if (r < 0) return false;
    if (leerRanura(r) && !(await preguntarSiNo('Esa ranura ya tiene partida. ¿Borrarla?'))) return false;
    const orden = dificultades.orden;
    const d = await elegir(orden.map((k) => dificultades.niveles[k].nombreCorto), {
      x: 0, y: 0, ancho: 160, inicial: orden.indexOf(dificultades.porDefecto),
      fondo: (k) => {
        limpiar(UI.blanco);
        const n = dificultades.niveles[orden[k]];
        marco(0, 80, 160, 64);
        envolver(`${n.nombre}. ${n.descripcion}`, 18).slice(0, 5).forEach((l, j) => dibujarTexto(l, 8, 88 + j * 10, UI.negro));
      },
    });
    if (d < 0) return false;
    const e = nuevaPartida(r, orden[d]);
    usarEstado(e);
    await director.transicion(() => director.apilar(new Intro()));
    await decir(juego.intro);
    await this.entrarAlMundo();
    return true;
  }

  async continuar(): Promise<boolean> {
    if (![1, 2, 3].some((r) => leerRanura(r))) { await decir('No hay partidas guardadas.'); return false; }
    const r = await this.elegirRanura(true);
    if (r < 0) return false;
    usarEstado(leerRanura(r)!);
    await this.entrarAlMundo();
    return true;
  }

  async entrarAlMundo() {
    const m = await Mundo.crear();
    guardarPartida();
    await director.transicion(() => director.reemplazarTodo(m));
  }
}

class Intro extends Escena {
  t = 0;
  alEntrar() { audio.musica('campus'); }
  actualizar(dt: number) { this.t += dt; }
  dibujar() {
    limpiar(UI.blanco);
    sprite(imagen('jugador/mundo.png'), 0, 0, 16, 16, 72, 40);
  }
}
