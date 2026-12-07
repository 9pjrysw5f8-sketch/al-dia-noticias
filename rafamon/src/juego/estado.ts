// Estado de la partida y guardado en el navegador (localStorage), en 3 ranuras.
import { juego, dificultades, items, misiones, personajes, mapas } from '../datos';

export type EstadoPartida = {
  version: 1;
  ranura: number;
  dificultad: string;
  mapa: string;
  x: number;
  y: number;
  direccion: number;
  rafamones: string[];
  equipo: string[];
  items: Record<string, number>;
  carteras: string[];
  vencidos: string[];
  misiones: Record<string, 'activa' | 'hecha'>;
  banderas: string[];
  tiempo: number;
};

export let estado: EstadoPartida = nuevaPartida(1, dificultades.porDefecto);

export function nuevaPartida(ranura: number, dificultad: string): EstadoPartida {
  return {
    version: 1, ranura, dificultad, mapa: juego.mapaInicial, x: -1, y: -1, direccion: 0,
    rafamones: [], equipo: [], items: {}, carteras: [], vencidos: [], misiones: {}, banderas: [], tiempo: 0,
  };
}

export function usarEstado(e: EstadoPartida) { estado = e; }

const clave = (r: number) => `rafamon_ranura_${r}`;

export function guardarPartida() {
  localStorage.setItem(clave(estado.ranura), JSON.stringify(estado));
}

export function leerRanura(r: number): EstadoPartida | null {
  try {
    const t = localStorage.getItem(clave(r));
    return t ? (JSON.parse(t) as EstadoPartida) : null;
  } catch { return null; }
}

export function borrarRanura(r: number) { localStorage.removeItem(clave(r)); }

export function resumenRanura(r: number): string {
  const e = leerRanura(r);
  if (!e) return `${r}: VACÍA`;
  const min = Math.floor(e.tiempo / 60);
  return `${r}: ${e.rafamones.length} RAFAM. ${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

export function dificultadActual() {
  return dificultades.niveles[estado.dificultad] ?? dificultades.niveles[dificultades.porDefecto];
}

// ----------------------------------------------------------- rafamones
export function agregarRafamon(id: string) {
  if (!estado.rafamones.includes(id)) estado.rafamones.push(id);
  if (estado.equipo.length < juego.equipoMaximo && !estado.equipo.includes(id)) estado.equipo.push(id);
}

export function alternarEquipo(id: string): boolean {
  const i = estado.equipo.indexOf(id);
  if (i >= 0) { estado.equipo.splice(i, 1); return true; }
  if (estado.equipo.length >= juego.equipoMaximo) return false;
  estado.equipo.push(id);
  return true;
}

// ----------------------------------------------------------- items
export function cantidad(item: string) { return estado.items[item] ?? 0; }
export function maximo(item: string) { return items[item]?.maximo ?? 99; }
export function darItem(item: string, n = 1): number {
  const antes = cantidad(item);
  estado.items[item] = Math.min(maximo(item), antes + n);
  return estado.items[item] - antes;
}
export function quitarItem(item: string, n = 1) {
  estado.items[item] = Math.max(0, cantidad(item) - n);
}

// ----------------------------------------------------------- misiones
export function tieneBandera(b: string) { return estado.banderas.includes(b); }
export function ponerBandera(b: string) { if (!tieneBandera(b)) estado.banderas.push(b); }

/** Rafamones de un mapa según mapas.json (el jefe va al final). */
export function rafamonesDeMapa(mapa: string): string[] {
  const m = mapas[mapa];
  return m ? [...(m.rafamones ?? []), ...(m.jefe ? [m.jefe] : [])] : [];
}
/** Carteras colocadas en un mapa (lo llena la escena de mundo al cargar el mapa). */
export const carterasPorMapa: Record<string, string[]> = {};

/** Rivales que todavía hay que vencer en un mapa (el inicial que escogiste ya es tuyo y no cuenta). */
export function pendientesDeMapa(mapa: string, sinJefe = false): string[] {
  const jefe = mapas[mapa]?.jefe;
  return rafamonesDeMapa(mapa).filter((r) => !estado.rafamones.includes(r) && !(sinJefe && r === jefe));
}

/** Si la pelea está bloqueada, devuelve cuántos faltan antes; si no, null. */
export function bloqueoDePelea(id: string): { faltan: string[] } | null {
  const mapa = Object.keys(mapas).find((k) => rafamonesDeMapa(k).includes(id));
  if (!mapa) return null;
  const m = mapas[mapa];
  if (m.jefe === id) {
    const faltan = pendientesDeMapa(mapa, true);
    return faltan.length ? { faltan } : null;
  }
  if (m.orden === 'en_orden') {
    const lista = (m.rafamones ?? []).filter((r) => !(estado.rafamones.includes(r) && !estado.vencidos.includes(r)));
    const antes = lista.slice(0, lista.indexOf(id)).filter((r) => !estado.vencidos.includes(r));
    return antes.length ? { faltan: antes } : null;
  }
  return null;
}

export function progresoMision(id: string): { progreso: number; meta: number } {
  const o = misiones[id].objetivo;
  switch (o.tipo) {
    case 'elegir_inicial':
      return { progreso: estado.rafamones.length > 0 ? 1 : 0, meta: 1 };
    case 'vencer': {
      const enMapa = o.ids ?? (o.mapa ? rafamonesDeMapa(o.mapa) : Object.keys(personajes));
      return { progreso: estado.vencidos.filter((v) => enMapa.includes(v)).length, meta: o.cantidad ?? enMapa.length };
    }
    case 'vencer_todos': {
      const enMapa = rafamonesDeMapa(o.mapa ?? '').filter((r) => !esInicialElegidoODescartado(r));
      return { progreso: estado.vencidos.filter((v) => enMapa.includes(v)).length, meta: enMapa.length };
    }
    case 'recoger_carteras': {
      const enMapa = carterasPorMapa[o.mapa ?? ''] ?? [];
      return { progreso: estado.carteras.filter((c) => enMapa.includes(c)).length, meta: o.cantidad ?? enMapa.length };
    }
  }
  return { progreso: 0, meta: 1 };
}

/** El inicial que escogiste ya es tuyo: no cuenta como rival pendiente. */
function esInicialElegidoODescartado(id: string) {
  return estado.rafamones.includes(id) && !estado.vencidos.includes(id);
}

export function misionCumplida(id: string) {
  const p = progresoMision(id);
  return p.progreso >= p.meta;
}
