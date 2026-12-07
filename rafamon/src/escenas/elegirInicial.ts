// Elección del Rafamón inicial (como en Pokémon Crystal).
import { Escena, director } from '../motor/escenas';
import { limpiar, sprite } from '../motor/pantalla';
import { imagen, cargarImagen } from '../motor/recursos';
import { dibujarTexto, dibujarTextoCentrado, envolver } from '../motor/texto';
import { control } from '../motor/entrada';
import { audio } from '../motor/audio';
import { UI, marco, preguntarSiNo } from '../motor/ui';
import { personajes, habilidades } from '../datos';

class EleccionInicial extends Escena {
  i = 0;
  t = 0;
  constructor(public opciones: string[], private fin: (id: string) => void) { super(); }
  actualizar(dt: number) {
    this.t += dt;
    const n = this.opciones.length;
    if (control.repetido('derecha')) { this.i = (this.i + 1) % n; audio.efecto('cursor'); }
    if (control.repetido('izquierda')) { this.i = (this.i - 1 + n) % n; audio.efecto('cursor'); }
    if (control.pulsado('a')) {
      audio.efecto('confirmar');
      const id = this.opciones[this.i];
      preguntarSiNo(`¿Escoges a ${personajes[id].nombre}?`).then((si) => {
        if (si) { director.quitar(this); this.fin(id); }
      });
    }
  }
  dibujar() {
    limpiar(UI.blanco);
    const id = this.opciones[this.i];
    const p = personajes[id];
    const h = habilidades[p.habilidad];
    dibujarTextoCentrado('ESCOGE TU RAFAMÓN', 80, 4, UI.negro);
    sprite(imagen(`personajes/${id}/retrato.png`), 0, 0, 56, 56, 52, 16);
    if (Math.floor(this.t * 2) % 2 === 0) { dibujarTexto('<', 32, 40, UI.negro); dibujarTexto('▶', 120, 40, UI.negro); }
    dibujarTextoCentrado(p.nombre, 80, 74, UI.negro);
    dibujarTextoCentrado(`TIPO: ${p.tipoInicial ?? '?'}`, 80, 84, UI.oscuro);
    marco(0, 96, 160, 48);
    const lineas = envolver(`${h.nombre}: ${h.descripcion}`, 18).slice(0, 3);
    lineas.forEach((l, k) => dibujarTexto(l, 8, 104 + k * 10, UI.negro));
  }
}

export async function elegirInicial(opciones: string[]): Promise<string> {
  await Promise.all(opciones.map((id) => cargarImagen(`personajes/${id}/retrato.png`)));
  return new Promise((r) => director.apilar(new EleccionInicial(opciones, r)));
}
