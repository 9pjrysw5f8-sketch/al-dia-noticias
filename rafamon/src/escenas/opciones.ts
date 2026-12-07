// Opciones: volumen, velocidad del texto y escala de pantalla. Se guardan en el navegador.
import { elegir } from '../motor/ui';
import { audio } from '../motor/audio';
import { fijarEscala } from '../motor/pantalla';
import { opcionesTexto } from '../motor/ui';

const VEL_TEXTO = [{ n: 'LENTO', v: 30 }, { n: 'NORMAL', v: 60 }, { n: 'RÁPIDO', v: 0 }];
export const opciones = { musica: 8, efectos: 8, texto: 1, escala: 0 };

export function cargarOpciones() {
  try { Object.assign(opciones, JSON.parse(localStorage.getItem('rafamon_opciones') || '{}')); } catch { /* nada */ }
  aplicar();
}
function aplicar() {
  audio.volMusica = opciones.musica / 10;
  audio.volEfectos = opciones.efectos / 10;
  audio.aplicarVolumenes();
  opcionesTexto.velocidad = VEL_TEXTO[opciones.texto].v;
  fijarEscala(opciones.escala);
  localStorage.setItem('rafamon_opciones', JSON.stringify(opciones));
}

export async function menuOpciones() {
  let i = 0;
  while (true) {
    const ops = [
      `MÚSICA   ${opciones.musica}`,
      `EFECTOS  ${opciones.efectos}`,
      `TEXTO ${VEL_TEXTO[opciones.texto].n}`,
      `PANTALLA ${opciones.escala ? 'x' + opciones.escala : 'AUTO'}`,
      'LISTO',
    ];
    i = await elegir(ops, { x: 0, y: 0, ancho: 160, inicial: i, pregunta: 'A: cambiar. B: salir.' });
    if (i < 0 || i === 4) return;
    if (i === 0) opciones.musica = (opciones.musica + 1) % 11;
    if (i === 1) opciones.efectos = (opciones.efectos + 1) % 11;
    if (i === 2) opciones.texto = (opciones.texto + 1) % VEL_TEXTO.length;
    if (i === 3) opciones.escala = (opciones.escala + 1) % 7;
    aplicar();
  }
}
