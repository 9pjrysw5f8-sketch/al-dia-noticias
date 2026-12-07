// Misiones que da el NPC de cada mapa (definidas en npcs.json y misiones.json).
import { npcs, misiones, items, personajes } from '../datos';
import { decir } from '../motor/ui';
import { audio } from '../motor/audio';
import { estado, misionCumplida, progresoMision, darItem, ponerBandera, agregarRafamon, guardarPartida } from './estado';
import { elegirInicial } from '../escenas/elegirInicial';

function rellenar(textos: string[] | undefined, id: string) {
  const p = progresoMision(id);
  return (textos ?? []).map((t) => t.replace('{progreso}', String(p.progreso)).replace('{meta}', String(p.meta)));
}

async function ofrecer(id: string) {
  const m = misiones[id];
  await decir(rellenar(m.dialogos.ofrecer, id));
  estado.misiones[id] = 'activa';
  if (m.objetivo.tipo === 'elegir_inicial') {
    const elegido = await elegirInicial(m.objetivo.opciones ?? []);
    agregarRafamon(elegido);
    audio.musica('rafamon_nuevo');
    await decir(`¡RAFA escogió a ${personajes[elegido].nombre}!`);
    audio.musica('campus');
  }
}

async function completar(id: string) {
  const m = misiones[id];
  await decir(rellenar(m.dialogos.completar, id));
  estado.misiones[id] = 'hecha';
  const r = m.recompensa ?? {};
  for (const [it, n] of Object.entries(r.items ?? {})) {
    const dados = darItem(it, n);
    audio.efecto('item');
    if (dados > 0) await decir(`RAFA recibió ${dados} ${items[it].nombre}.`);
    else await decir(`Te iban a dar ${items[it].nombre}, pero ya no te caben.`);
  }
  for (const b of r.desbloquear ?? []) ponerBandera(b);
  guardarPartida();
}

export async function hablarConNpcMisiones(npcId: string) {
  const npc = npcs[npcId];
  const lista = npc.misiones ?? [];
  for (let vuelta = 0; vuelta < lista.length + 1; vuelta++) {
    const id = lista.find((m) => estado.misiones[m] !== 'hecha');
    if (!id) { await decir(npc.dialogos.sinMisiones ?? ['...']); return; }
    if (!estado.misiones[id]) { await ofrecer(id); }
    if (misionCumplida(id)) { await completar(id); continue; }
    await decir(rellenar(misiones[id].dialogos.enCurso ?? ['...'], id));
    return;
  }
}
