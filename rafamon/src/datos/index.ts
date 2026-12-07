// Punto único de acceso a los datos del juego + validación con mensajes claros.
import juegoJ from './juego.json';
import personajesJ from './personajes.json';
import patronesJ from './patrones.json';
import habilidadesJ from './habilidades.json';
import dificultadesJ from './dificultades.json';
import itemsJ from './items.json';
import mapasJ from './mapas.json';
import npcsJ from './npcs.json';
import misionesJ from './misiones.json';
import musicaJ from './musica.json';

export type Proyectil = { frame: number; hitbox: [number, number, number, number] };
export type Pelea = {
  aguante: number;
  musica?: string;
  modo?: 'luchar' | 'escuchar';
  accion?: string;
  textoAccion?: string;
  danoAccion?: number;
  patrones: string[];
  frases: string[];
};
export type Personaje = {
  nombre: string;
  descripcion: string;
  habilidad: string;
  inicial?: boolean;
  tipoInicial?: string;
  pendiente?: boolean;
  proyectiles?: Record<string, Proyectil>;
  pelea?: Pelea;
  dialogos?: { antes?: string[]; vencido?: string[]; unirse?: string[] };
  desapareceAlVencer?: boolean;
};
export type Paso = { t: number; primitiva: string; [k: string]: any };
export type Patron = { duracion: number; pasos: Paso[]; caja?: { ancho: number; alto: number } };
export type Habilidad = {
  nombre: string; rafamon: string; descripcion: string; efecto: string;
  parametros?: Record<string, number>; recarga: number; texto?: string; sonido?: string;
};
export type Dificultad = {
  nombre: string; nombreCorto: string; descripcion: string; vidaJugador: number; velocidad: number; densidad: number;
  dano: number; invulnerabilidad: number; hitboxAlma: number; aviso: number; aguanteRival: number;
  ventanaPerfecta: number; velocidadBarra: number; curaMollete: number; molleteEnPelea: boolean;
};
export type Mision = {
  titulo: string; descripcion: string;
  objetivo: { tipo: string; cantidad?: number; mapa?: string; opciones?: string[]; ids?: string[] };
  dialogos: { ofrecer?: string[]; enCurso?: string[]; completar?: string[] };
  recompensa?: { items?: Record<string, number>; desbloquear?: string[] };
};
export type Npc = { nombre: string; sprite: string; mapa?: string; misiones?: string[]; dialogos: Record<string, string[]> };
export type MapaDef = { nombre: string; archivo: string; musica: string; npcMisiones?: string; disponible?: boolean };

export const juego = juegoJ;
export const personajes = personajesJ as unknown as Record<string, Personaje>;
export const patrones = patronesJ as unknown as Record<string, Patron>;
export const habilidades = habilidadesJ as unknown as Record<string, Habilidad>;
export const dificultades = dificultadesJ as unknown as { orden: string[]; porDefecto: string; niveles: Record<string, Dificultad> };
export const items = itemsJ as any;
export const mapas = mapasJ as unknown as Record<string, MapaDef>;
export const npcs = npcsJ as unknown as Record<string, Npc>;
export const misiones = misionesJ as unknown as Record<string, Mision>;
export const musica = musicaJ as any;

export const PRIMITIVAS = ['lluvia', 'radial', 'apuntado', 'rebote', 'carril', 'zona', 'imagen', 'enojo', 'sonido'];
export const EFECTOS = ['ventana_perfecta', 'reducir_dano', 'ralentizar_rival', 'curar', 'camara_lenta', 'pendiente'];

/** Revisa referencias entre archivos. Devuelve una lista de problemas legibles. */
export function validarDatos(): string[] {
  const e: string[] = [];
  const efectos = Object.keys(musica.efectos);
  const canciones = Object.keys(musica.canciones);
  for (const [id, p] of Object.entries(personajes)) {
    if (!habilidades[p.habilidad]) e.push(`personajes.json > ${id}: la habilidad "${p.habilidad}" no existe en habilidades.json`);
    if (p.pendiente) continue;
    if (!p.pelea) { e.push(`personajes.json > ${id}: falta "pelea" (o marca "pendiente": true)`); continue; }
    if (p.pelea.musica && !canciones.includes(p.pelea.musica)) e.push(`personajes.json > ${id}: la música "${p.pelea.musica}" no existe en musica.json`);
    if (!p.pelea.patrones?.length) e.push(`personajes.json > ${id}: "pelea.patrones" está vacío`);
    for (const pid of p.pelea.patrones || []) {
      const pat = patrones[pid];
      if (!pat) { e.push(`personajes.json > ${id}: el patrón "${pid}" no existe en patrones.json`); continue; }
      for (const paso of pat.pasos) {
        if (!PRIMITIVAS.includes(paso.primitiva)) e.push(`patrones.json > ${pid}: primitiva desconocida "${paso.primitiva}" (válidas: ${PRIMITIVAS.join(', ')})`);
        const sprites: string[] = paso.sprites || (paso.sprite ? [paso.sprite] : []);
        for (const s of sprites) if (!p.proyectiles?.[s]) e.push(`patrones.json > ${pid}: el sprite "${s}" no está en "proyectiles" de ${id}`);
        if (paso.sonido && !efectos.includes(paso.sonido)) e.push(`patrones.json > ${pid}: el sonido "${paso.sonido}" no existe en musica.json > efectos`);
      }
    }
  }
  for (const [id, h] of Object.entries(habilidades)) {
    if (!EFECTOS.includes(h.efecto)) e.push(`habilidades.json > ${id}: efecto desconocido "${h.efecto}" (válidos: ${EFECTOS.join(', ')})`);
    if (h.sonido && !efectos.includes(h.sonido)) e.push(`habilidades.json > ${id}: el sonido "${h.sonido}" no existe`);
  }
  if (!dificultades.niveles[dificultades.porDefecto]) e.push(`dificultades.json: "porDefecto" no es un nivel válido`);
  for (const d of dificultades.orden) if (!dificultades.niveles[d]) e.push(`dificultades.json: "${d}" está en "orden" pero no en "niveles"`);
  for (const [id, m] of Object.entries(mapas)) {
    if (!canciones.includes(m.musica)) e.push(`mapas.json > ${id}: la música "${m.musica}" no existe`);
    if (m.npcMisiones && !npcs[m.npcMisiones]) e.push(`mapas.json > ${id}: el NPC "${m.npcMisiones}" no existe en npcs.json`);
  }
  for (const [id, n] of Object.entries(npcs)) for (const mi of n.misiones || []) if (!misiones[mi]) e.push(`npcs.json > ${id}: la misión "${mi}" no existe`);
  for (const [id, m] of Object.entries(misiones)) {
    for (const o of m.objetivo.opciones || []) if (!personajes[o]) e.push(`misiones.json > ${id}: el personaje "${o}" no existe`);
    for (const it of Object.keys(m.recompensa?.items || {})) if (!items[it]) e.push(`misiones.json > ${id}: el ítem "${it}" no existe`);
  }
  if (!mapas[juego.mapaInicial]) e.push(`juego.json: "mapaInicial" no existe en mapas.json`);
  // Música: en canciones con bucle, todos los canales deben durar lo mismo (si no, se desfasan).
  const pasos = (t: string) => {
    let x = t; const re = /\[([^[\]]*)\]x(\d+)/; let m: RegExpExecArray | null;
    while ((m = re.exec(x))) x = x.slice(0, m.index) + Array(+m[2]).fill(m[1]).join(' ') + x.slice(m.index + m[0].length);
    return x.split(/\s+/).filter(Boolean).reduce((a, k) => a + (k.includes('*') ? +k.split('*')[1] : 1), 0);
  };
  for (const [n, c] of Object.entries(musica.canciones as Record<string, any>)) {
    if (!c.bucle) continue;
    const largos = ['p1', 'p2', 'onda', 'ruido'].filter((k) => c[k]).map((k) => `${k}=${pasos(c[k].notas)}`);
    if (new Set(largos.map((l) => l.split('=')[1])).size > 1) e.push(`musica.json > ${n}: los canales duran distinto (${largos.join(', ')}); deben durar lo mismo`);
  }
  return e;
}
