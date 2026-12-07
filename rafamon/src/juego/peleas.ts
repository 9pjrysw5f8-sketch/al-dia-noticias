// Inicia la pelea contra un Rafamón del mapa y aplica el resultado.
import { personajes, habilidades, mapas } from '../datos';
import { decir } from '../motor/ui';
import { audio } from '../motor/audio';
import { director } from '../motor/escenas';
import { estado, agregarRafamon, guardarPartida, bloqueoDePelea } from './estado';
import { Batalla } from '../escenas/batalla';
import type { Mundo } from '../escenas/mundo';

export async function pelearContra(id: string, mundo: Mundo) {
  const p = personajes[id];
  if (estado.rafamones.length === 0) {
    await decir(`${p.nombre}: ¿Y tu RAFAMÓN? Ve primero con el COORDI, no peleo con cualquiera.`);
    return;
  }
  const bloqueo = bloqueoDePelea(id);
  if (bloqueo) {
    const faltan = bloqueo.faltan.map((r) => personajes[r].nombre).join(', ');
    await decir((p.dialogos?.bloqueado ?? [`${p.nombre}: Primero vence a: {lista}.`]).map((t) =>
      t.replace('{faltan}', String(bloqueo.faltan.length)).replace('{lista}', faltan)));
    return;
  }
  if (p.pendiente || !p.pelea) {
    await decir(`${p.nombre} todavía no tiene su pelea lista. (Llega en la siguiente versión.)`);
    return;
  }
  await decir(p.dialogos?.antes ?? [`¡${p.nombre} te reta!`]);
  const { batalla, resultado: r } = await Batalla.iniciar(id);
  const resultado = await r;
  await director.transicion(() => director.quitar(batalla));
  audio.musica(mapas[estado.mapa].musica, true);
  if (resultado === 'victoria') {
    if (!estado.vencidos.includes(id)) estado.vencidos.push(id);
    await decir(p.dialogos?.vencido ?? ['...']);
    agregarRafamon(id);
    audio.musica('rafamon_nuevo');
    const h = habilidades[p.habilidad];
    await decir(p.dialogos?.unirse ?? [`¡${p.nombre} se unió a tus RAFAMONES!`], `Aprendiste la habilidad secreta ${h.nombre}: ${h.descripcion}`);
    if (!estado.equipo.includes(id)) await decir('Tu equipo ya tiene 3. Puedes cambiarlo en START > RAFAMONES.');
    audio.musica(mapas[estado.mapa].musica, true);
  } else if (resultado === 'derrota') {
    await decir('RAFA se desmayó... Despiertas un poco después, con ganas de revancha.');
  }
  guardarPartida();
  void mundo;
}
