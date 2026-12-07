// Carga de mapas exportados desde Tiled (.tmj, JSON). Tiles de 8x8, movimiento en bloques de 16x16.
import { cargarImagen, cargarJSON } from './recursos';
import type { Imagen } from './pantalla';

export type ObjetoMapa = { tipo: string; nombre: string; bx: number; by: number; props: Record<string, string> };
export type MapaCargado = {
  ancho: number; alto: number;          // en bloques de 16x16
  suelo: Imagen; encima: Imagen;
  bloqueado: boolean[];                 // por bloque
  objetos: ObjetoMapa[];
};

const cache = new Map<string, MapaCargado>();

function decodificar(capa: any, nombreArchivo: string): number[] {
  if (Array.isArray(capa.data)) return capa.data;
  if (capa.compression) throw new Error(`${nombreArchivo}: la capa "${capa.name}" está comprimida (${capa.compression}). En Tiled usa Mapa > Propiedades > "Formato de capa de patrones: CSV".`);
  const bin = atob(capa.data);
  const out: number[] = [];
  for (let i = 0; i < bin.length; i += 4) out.push((bin.charCodeAt(i) | (bin.charCodeAt(i + 1) << 8) | (bin.charCodeAt(i + 2) << 16) | (bin.charCodeAt(i + 3) << 24)) >>> 0);
  return out;
}

export async function cargarMapa(archivo: string): Promise<MapaCargado> {
  const previo = cache.get(archivo);
  if (previo) return previo;
  const tmj: any = await cargarJSON(`mapas/${archivo}`);
  if (tmj.tilewidth !== 8 || tmj.tileheight !== 8) throw new Error(`${archivo}: los tiles deben ser de 8x8 (son ${tmj.tilewidth}x${tmj.tileheight}).`);
  if (tmj.width % 2 || tmj.height % 2) throw new Error(`${archivo}: el ancho y alto del mapa (en tiles) deben ser pares.`);
  const tilesets: { firstgid: number; img: Imagen; cols: number }[] = [];
  for (const ts of tmj.tilesets) {
    if (ts.source) throw new Error(`${archivo}: el tileset "${ts.source}" es externo. Al exportar en Tiled activa "Incrustar tilesets" (Embed tilesets).`);
    const ruta = new URL(ts.image, 'http://x/mapas/').pathname.replace(/^\//, '');
    tilesets.push({ firstgid: ts.firstgid, img: await cargarImagen(ruta), cols: ts.columns });
  }
  tilesets.sort((a, b) => b.firstgid - a.firstgid);
  const W = tmj.width, H = tmj.height;
  const capa = (nombre: string) => tmj.layers.find((l: any) => l.name === nombre && l.type === 'tilelayer');
  const pintar = (nombre: string) => {
    const c = document.createElement('canvas');
    c.width = W * 8; c.height = H * 8;
    const l = capa(nombre);
    if (!l) return c;
    const g = c.getContext('2d')!;
    const datos = decodificar(l, archivo);
    datos.forEach((gidCrudo, i) => {
      const gid = gidCrudo & 0x1fffffff;
      if (!gid) return;
      const ts = tilesets.find((t) => gid >= t.firstgid);
      if (!ts) return;
      const k = gid - ts.firstgid;
      g.drawImage(ts.img, (k % ts.cols) * 8, Math.floor(k / ts.cols) * 8, 8, 8, (i % W) * 8, Math.floor(i / W) * 8, 8, 8);
    });
    return c;
  };
  if (!capa('suelo')) throw new Error(`${archivo}: falta la capa de tiles "suelo".`);
  const anchoB = W / 2, altoB = H / 2;
  const bloqueado = new Array(anchoB * altoB).fill(false);
  const col = capa('colision');
  if (col) decodificar(col, archivo).forEach((gid, i) => {
    if (gid) bloqueado[Math.floor(Math.floor(i / W) / 2) * anchoB + Math.floor((i % W) / 2)] = true;
  });
  const objetos: ObjetoMapa[] = [];
  for (const l of tmj.layers.filter((l: any) => l.type === 'objectgroup')) {
    for (const o of l.objects) {
      const props: Record<string, string> = {};
      for (const p of o.properties || []) props[p.name] = String(p.value);
      const y = o.gid ? o.y - (o.height || 16) : o.y;
      objetos.push({
        tipo: (o.type || o.class || '').toLowerCase(), nombre: o.name || '',
        bx: Math.floor((o.x + 1) / 16), by: Math.floor((y + 1) / 16), props,
      });
    }
  }
  const m: MapaCargado = { ancho: anchoB, alto: altoB, suelo: pintar('suelo'), encima: pintar('encima'), bloqueado, objetos };
  cache.set(archivo, m);
  return m;
}
