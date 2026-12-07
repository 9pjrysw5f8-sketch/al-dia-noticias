// Menú de START en el mundo: Rafamones, mochila, misiones, guardar, opciones, salir.
import { elegir, decir, preguntarSiNo, marco, UI } from '../motor/ui';
import { dibujarTexto, envolver } from '../motor/texto';
import { sprite } from '../motor/pantalla';
import { imagen, cargarImagen } from '../motor/recursos';
import { audio } from '../motor/audio';
import { director } from '../motor/escenas';
import { personajes, habilidades, items, misiones, juego, mapas } from '../datos';
import { estado, alternarEquipo, guardarPartida, cantidad, progresoMision, dificultadActual } from '../juego/estado';
import { menuOpciones } from './opciones';
import type { Mundo } from './mundo';

function textoEn(txt: string, x: number, y: number, ancho: number, max: number, paso = 10) {
  envolver(txt, ancho).slice(0, max).forEach((l, k) => dibujarTexto(l, x, y + k * paso, UI.negro));
}

async function pantallaRafamones() {
  if (!estado.rafamones.length) { await decir('Todavía no tienes RAFAMONES. Ve con el COORDI.'); return; }
  await Promise.all(estado.rafamones.map((r) => cargarImagen(`personajes/${r}/retrato.png`)));
  let i = 0;
  while (true) {
    const ops = estado.rafamones.map((r) => (estado.equipo.includes(r) ? '★' : ' ') + personajes[r].nombre.slice(0, 13));
    i = await elegir(ops, {
      x: 0, y: 0, ancho: 160, alto: 72, visibles: 4, inicial: i,
      fondo: (k) => {
        const r = estado.rafamones[k];
        const h = habilidades[personajes[r].habilidad];
        marco(0, 72, 160, 72);
        sprite(imagen(`personajes/${r}/retrato.png`), 8, 8, 40, 40, 112, 80);
        dibujarTexto(h.nombre, 8, 80, UI.negro);
        textoEn(h.descripcion, 8, 92, 12, 5);
      },
    });
    if (i < 0) return;
    const r = estado.rafamones[i];
    if (!alternarEquipo(r)) {
      audio.efecto('bloqueo');
      await decir(`Tu equipo ya tiene ${juego.equipoMaximo} RAFAMONES (★). Quita uno antes de meter otro.`);
    }
  }
}

async function pantallaMochila() {
  const ids = Object.keys(estado.items).filter((k) => cantidad(k) > 0);
  if (!ids.length) { await decir('La mochila está vacía. Busca CARTERAS por el mapa.'); return; }
  await cargarImagen(`items/${items.mollete.icono}.png`);
  await elegir(ids.map((k) => `${items[k].nombreCorto} x${cantidad(k)}`), {
    x: 0, y: 0, ancho: 160, alto: 48,
    fondo: (k) => {
      marco(0, 48, 160, 96);
      const it = items[ids[k]];
      if (it.icono) sprite(imagen(`items/${it.icono}.png`), 0, 0, 16, 16, 136, 56);
      textoEn(it.descripcion, 8, 56, 16, 7);
    },
  });
}

async function pantallaMisiones() {
  const ids = Object.keys(estado.misiones);
  if (!ids.length) { await decir('No tienes misiones todavía. Habla con la gente.'); return; }
  await elegir(ids.map((id) => (estado.misiones[id] === 'hecha' ? '★' : ' ') + misiones[id].titulo.toUpperCase().slice(0, 16)), {
    x: 0, y: 0, ancho: 160, alto: 72, visibles: 4,
    fondo: (k) => {
      const id = ids[k];
      marco(0, 72, 160, 72);
      const p = progresoMision(id);
      textoEn(misiones[id].descripcion, 8, 80, 18, 4);
      dibujarTexto(estado.misiones[id] === 'hecha' ? 'HECHA' : `${p.progreso}/${p.meta}`, 8, 128, UI.oscuro);
    },
  });
}

export async function menuPausa(mundo: Mundo) {
  let i = 0;
  while (true) {
    i = await elegir(['RAFAMONES', 'MOCHILA', 'MISIONES', 'GUARDAR', 'OPCIONES', 'SALIR'], {
      x: 64, y: 0, ancho: 96, inicial: i,
      fondo: () => {
        marco(0, 112, 64, 32);
        dibujarTexto(mapas[estado.mapa].nombre.slice(0, 6), 6, 116, UI.negro);
        dibujarTexto(dificultadActual().nombreCorto.slice(0, 6), 6, 128, UI.oscuro);
      },
    });
    if (i < 0) return;
    if (i === 0) await pantallaRafamones();
    if (i === 1) await pantallaMochila();
    if (i === 2) await pantallaMisiones();
    if (i === 3 && (await preguntarSiNo('¿Guardar la partida?'))) { guardarPartida(); audio.efecto('item'); await decir('Partida guardada.'); }
    if (i === 4) await menuOpciones();
    if (i === 5 && (await preguntarSiNo('¿Volver al título? Lo no guardado se pierde.'))) {
      const { Titulo } = await import('./titulo');
      await director.transicion(() => director.reemplazarTodo(new Titulo()));
      return;
    }
  }
  void mundo;
}
