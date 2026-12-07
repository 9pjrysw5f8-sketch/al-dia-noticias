// Arranque: carga lo básico, valida los datos y corre el bucle del juego a 60 pasos por segundo.
import { ctx, ajustar, limpiar, rect } from './motor/pantalla';
import { UI } from './motor/ui';
import { cargarImagen } from './motor/recursos';
import { actualizarEntrada, alPrimerInput, avisoMando } from './motor/entrada';
import { audio } from './motor/audio';
import { director, avanzarReloj } from './motor/escenas';
import { dibujarTexto, dibujarTextoCentrado, envolver } from './motor/texto';
import { validarDatos, items } from './datos';
import fuente from './datos/fuente.json';
import { Titulo } from './escenas/titulo';
import { cargarOpciones } from './escenas/opciones';
import { debug as debugBatalla, Batalla } from './escenas/batalla';
import * as estadoMod from './juego/estado';

const PASO = 1 / 60;

function pantallaError(errores: string[]) {
  limpiar('#f8f8f8');
  dibujarTexto('ERROR EN LOS DATOS', 8, 4, '#c82828');
  let y = 16;
  for (const e of errores) for (const l of envolver(e, 19)) { if (y < 140) dibujarTexto(l, 4, y, '#101010'); y += 9; }
  console.error('[Rafamón] Errores en los datos:\n' + errores.join('\n'));
}

async function iniciar() {
  ajustar();
  await Promise.all([
    cargarImagen(fuente.archivo), cargarImagen('ui/marco_dialogo.png'), cargarImagen('jugador/mundo.png'),
    cargarImagen('jugador/alma.png'), cargarImagen(`items/${items.cartera.sprite}.png`),
  ]);
  const errores = validarDatos();
  if (errores.length) { pantallaError(errores); return; }
  cargarOpciones();
  alPrimerInput(() => audio.iniciar());
  director.apilar(new Titulo());

  const params = new URLSearchParams(location.search);
  if (params.has('debug')) {
    debugBatalla.invencible = params.has('dios');
    (window as any).rafamon = {
      director, estado: () => estadoMod.estado, mod: estadoMod, audio,
      // Pelea directa para probar: rafamon.pelear('cono')
      // Deja al rival actual con 1 de aguante: rafamon.ganar()
      ganar: () => { const b = director.pila.find((e) => e instanceof Batalla) as Batalla | undefined; if (b) b.aguante = 1; },
      pelear: async (id: string) => { const { batalla, resultado } = await Batalla.iniciar(id); const r = await resultado; director.quitar(batalla); return r; },
    };
  }

  let acumulado = 0, previo = performance.now();
  const bucle = (ahora: number) => {
    acumulado += Math.min(0.25, (ahora - previo) / 1000);
    previo = ahora;
    while (acumulado >= PASO) {
      actualizarEntrada(PASO);
      avanzarReloj(PASO);
      director.actualizar(PASO);
      acumulado -= PASO;
    }
    ctx.imageSmoothingEnabled = false;
    director.dibujar();
    if (avisoMando.t > 0) {
      avisoMando.t -= 1 / 60;
      rect(0, 0, 160, 10, UI.negro);
      dibujarTextoCentrado(avisoMando.texto, 80, 1, UI.blanco);
    }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
}

iniciar().catch((e) => {
  console.error(e);
  pantallaError([String(e?.message ?? e)]);
});
