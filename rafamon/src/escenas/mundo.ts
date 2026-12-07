// Exploración vista desde arriba con movimiento por bloques de 16x16, como en Pokémon.
import { Escena, director } from '../motor/escenas';
import { ctx, ANCHO, ALTO, sprite, limpiar } from '../motor/pantalla';
import { cargarMapa, type MapaCargado, type ObjetoMapa } from '../motor/mapa';
import { cargarImagen, imagen } from '../motor/recursos';
import { control } from '../motor/entrada';
import { audio } from '../motor/audio';
import { decir, preguntarSiNo } from '../motor/ui';
import { mapas, npcs, personajes, items, juego } from '../datos';
import {
  bloqueoDePelea, estado, guardarPartida, tieneBandera, darItem, cantidad, maximo, carterasPorMapa, rafamonesDeMapa,
} from '../juego/estado';
import { hablarConNpcMisiones } from '../juego/misiones';
import { pelearContra } from '../juego/peleas';
import { menuPausa } from './menuPausa';

export const DIRS = { abajo: 0, arriba: 1, izquierda: 2, derecha: 3 } as const;
const DX = [0, 0, -1, 1], DY = [1, -1, 0, 0];
const VELOCIDAD = 64; // pixeles por segundo (1 bloque = 0.25 s)

type Entidad = {
  obj: ObjetoMapa;
  tipo: string;
  id: string;
  bx: number; by: number;
  dir: number;
  sprite?: string;
};

function dirDe(nombre?: string) {
  return (DIRS as Record<string, number>)[nombre ?? 'abajo'] ?? 0;
}

export class Mundo extends Escena {
  mapa!: MapaCargado;
  entidades: Entidad[] = [];
  jx = 0; jy = 0; // bloque del jugador
  dir = 0;
  mov = 0; // pixeles recorridos en el paso actual (0 = quieto)
  pasoAlterno = false;
  giro = 0; // pequeño retraso al girar sin moverse
  guion = false;
  listo = false;

  static async crear(): Promise<Mundo> {
    const m = new Mundo();
    await m.cargar(estado.mapa, estado.x < 0 ? juego.entradaInicial : null);
    return m;
  }

  async cargar(idMapa: string, entrada: string | null) {
    const def = mapas[idMapa];
    this.mapa = await cargarMapa(def.archivo);
    estado.mapa = idMapa;
    const colocados = this.mapa.objetos.filter((o) => o.tipo === 'rafamon').map((o) => o.props.id);
    // Un NPC con "personaje" (p. ej. COÑO) también es Rafamón: se le reta hablando con él.
    for (const o of this.mapa.objetos) if (o.tipo === 'npc') { const p = npcs[o.props.id ?? o.nombre]?.personaje; if (p) colocados.push(p); }
    for (const r of rafamonesDeMapa(idMapa)) if (!colocados.includes(r)) console.warn(`[Rafamón] ${r} está en mapas.json > ${idMapa} pero no tiene objeto "rafamon" en ${def.archivo}`);
    carterasPorMapa[idMapa] = this.mapa.objetos.filter((o) => o.tipo === 'cartera').map((o) => o.props.id);
    this.entidades = [];
    for (const o of this.mapa.objetos) {
      const id = o.props.id ?? o.nombre;
      const e: Entidad = { obj: o, tipo: o.tipo, id, bx: o.bx, by: o.by, dir: dirDe(o.props.direccion) };
      if (o.tipo === 'npc') {
        if (!npcs[id]) { console.warn('[Rafamón] NPC desconocido en el mapa:', id); continue; }
        e.sprite = npcs[id].personaje ? `personajes/${npcs[id].personaje}/mundo.png` : `npcs/${npcs[id].sprite}/mundo.png`;
      } else if (o.tipo === 'rafamon') {
        if (!personajes[id]) { console.warn('[Rafamón] Personaje desconocido en el mapa:', id); continue; }
        e.sprite = `personajes/${id}/mundo.png`;
      } else if (o.tipo === 'cartera') {
        e.sprite = `items/${items.cartera.sprite}.png`;
      } else if (!['letrero', 'puerta'].includes(o.tipo)) continue;
      if (e.sprite) await cargarImagen(e.sprite);
      this.entidades.push(e);
    }
    if (entrada) {
      const o = this.mapa.objetos.find((o) => (entrada === 'inicio' ? o.tipo === 'inicio' : o.tipo === 'entrada' && (o.props.id ?? o.nombre) === entrada))
        ?? this.mapa.objetos.find((o) => o.tipo === 'inicio');
      this.jx = o?.bx ?? 1; this.jy = o?.by ?? 1;
      this.dir = dirDe(o?.props.direccion);
    } else {
      this.jx = estado.x; this.jy = estado.y; this.dir = estado.direccion;
    }
    this.sincronizar();
    audio.musica(def.musica);
    this.listo = true;
  }

  sincronizar() { estado.x = this.jx; estado.y = this.jy; estado.direccion = this.dir; }

  visible(e: Entidad) {
    if (e.tipo === 'rafamon') return !estado.rafamones.includes(e.id);
    if (e.tipo === 'cartera') return !estado.carteras.includes(e.id);
    return true;
  }

  entidadEn(bx: number, by: number, tipos?: string[]) {
    return this.entidades.find((e) => e.bx === bx && e.by === by && this.visible(e) && (!tipos || tipos.includes(e.tipo)));
  }

  bloqueado(bx: number, by: number) {
    if (bx < 0 || by < 0 || bx >= this.mapa.ancho || by >= this.mapa.alto) return true;
    if (this.mapa.bloqueado[by * this.mapa.ancho + bx]) return true;
    return !!this.entidadEn(bx, by, ['npc', 'rafamon', 'cartera', 'letrero']);
  }

  actualizar(dt: number) {
    if (!this.listo || this.guion) return;
    estado.tiempo += dt;
    if (this.mov > 0) {
      const vel = control.presionado('b') ? VELOCIDAD * 2 : VELOCIDAD;
      this.mov += vel * dt;
      if (this.mov >= 16) {
        this.mov = 0;
        this.jx += DX[this.dir]; this.jy += DY[this.dir];
        this.sincronizar();
        this.alLlegar();
      } else return;
    }
    if (this.guion) return;
    if (control.pulsado('start')) { this.ejecutar(() => menuPausa(this)); return; }
    if (control.pulsado('a')) { this.interactuar(); return; }
    let d = -1;
    if (control.presionado('abajo')) d = 0;
    else if (control.presionado('arriba')) d = 1;
    else if (control.presionado('izquierda')) d = 2;
    else if (control.presionado('derecha')) d = 3;
    if (d < 0) { this.giro = 0; return; }
    if (d !== this.dir && this.mov === 0 && this.giro <= 0) { this.dir = d; this.giro = 0.08; return; }
    if (this.giro > 0) { this.giro -= dt; return; }
    this.dir = d;
    const nx = this.jx + DX[d], ny = this.jy + DY[d];
    const puerta = this.entidadEn(nx, ny, ['puerta']);
    if (puerta && !this.puedePasar(puerta)) return;
    if (this.bloqueado(nx, ny)) {
      if (control.pulsado(['abajo', 'arriba', 'izquierda', 'derecha'][d] as any)) audio.efecto('bloqueo');
      return;
    }
    this.mov = 0.001;
    this.pasoAlterno = !this.pasoAlterno;
  }

  puedePasar(p: Entidad): boolean {
    const destino = p.obj.props.destino;
    const def = mapas[destino];
    if (!def || def.disponible === false) {
      this.ejecutar(() => decir(`${def?.nombre ?? destino}: ¡próximamente!`));
      return false;
    }
    // El acceso se define en mapas.json (acceso.bandera); en Tiled también se puede poner "requiere" en la puerta.
    const bandera = p.obj.props.requiere ?? def.acceso?.bandera;
    if (bandera && !tieneBandera(bandera)) {
      this.ejecutar(() => decir(p.obj.props.mensaje ?? def.acceso?.mensaje ?? 'Todavía no puedes pasar.'));
      return false;
    }
    return true;
  }

  alLlegar() {
    const p = this.entidadEn(this.jx, this.jy, ['puerta']);
    if (p) this.ejecutar(async () => {
      audio.efecto('puerta');
      await director.transicion(() => this.cargar(p.obj.props.destino, p.obj.props.entrada ?? null));
      guardarPartida();
    });
  }

  async ejecutar(fn: () => Promise<void>) {
    this.guion = true;
    try { await fn(); } finally { this.guion = false; }
  }

  interactuar() {
    const nx = this.jx + DX[this.dir], ny = this.jy + DY[this.dir];
    const e = this.entidadEn(nx, ny, ['npc', 'rafamon', 'cartera', 'letrero']);
    if (!e) return;
    if (e.tipo === 'npc' || e.tipo === 'rafamon') e.dir = [1, 0, 3, 2][this.dir];
    this.ejecutar(async () => {
      if (e.tipo === 'letrero') await decir(e.obj.props.texto ?? '...');
      else if (e.tipo === 'cartera') await this.recogerCartera(e);
      else if (e.tipo === 'npc') {
        const n = npcs[e.id];
        if (n.misiones?.length) await hablarConNpcMisiones(e.id);
        else await decir(n.dialogos.hablar ?? ['...']);
        // NPC que también es Rafamón: cuando ya no hay nadie antes que él, te reta.
        if (n.personaje && !estado.rafamones.includes(n.personaje) && estado.rafamones.length && !bloqueoDePelea(n.personaje)) {
          if (await preguntarSiNo(`¿Pelear contra ${personajes[n.personaje].nombre}?`)) {
            await pelearContra(n.personaje, this);
            if (estado.rafamones.includes(n.personaje)) await hablarConNpcMisiones(e.id);
          }
        }
      } else if (e.tipo === 'rafamon') {
        await pelearContra(e.id, this);
        e.dir = dirDe(e.obj.props.direccion);
      }
    });
  }

  async recogerCartera(e: Entidad) {
    const c = items.cartera;
    const [item, n] = Object.entries(c.da as Record<string, number>)[0];
    if (cantidad(item) >= maximo(item)) { await decir(c.textoLleno); return; }
    estado.carteras.push(e.id);
    darItem(item, n);
    audio.efecto('item');
    await decir(c.textoRecoger, `Ahora tienes ${cantidad(item)} ${items[item].nombreCorto}.`);
  }

  // ------------------------------------------------------------ dibujo
  dibujar() {
    limpiar('#000000');
    if (!this.listo) return;
    const px = this.jx * 16 + DX[this.dir] * Math.floor(this.mov);
    const py = this.jy * 16 + DY[this.dir] * Math.floor(this.mov);
    const mw = this.mapa.ancho * 16, mh = this.mapa.alto * 16;
    let cx = px - 64, cy = py - 64;
    cx = mw <= ANCHO ? (mw - ANCHO) / 2 : Math.max(0, Math.min(mw - ANCHO, cx));
    cy = mh <= ALTO ? (mh - ALTO) / 2 : Math.max(0, Math.min(mh - ALTO, cy));
    cx = Math.round(cx); cy = Math.round(cy);
    ctx.drawImage(this.mapa.suelo, -cx, -cy);
    const dibujables: { y: number; f: () => void }[] = [];
    for (const e of this.entidades) {
      if (!e.sprite || !this.visible(e)) continue;
      const img = imagen(e.sprite);
      const x = e.bx * 16 - cx, y = e.by * 16 - cy;
      if (e.tipo === 'cartera') dibujables.push({ y: e.by * 16, f: () => sprite(img, 0, 0, 16, 16, x, y) });
      else dibujables.push({ y: e.by * 16, f: () => sprite(img, 0, e.dir * 16, 16, 16, x, y - 4) });
    }
    const imgJ = imagen(`jugador/mundo.png`);
    const frame = this.mov > 0 && this.mov < 12 ? (this.pasoAlterno ? 1 : 2) : 0;
    dibujables.push({ y: py, f: () => sprite(imgJ, frame * 16, this.dir * 16, 16, 16, px - cx, py - cy - 4) });
    dibujables.sort((a, b) => a.y - b.y).forEach((d) => d.f());
    ctx.drawImage(this.mapa.encima, -cx, -cy);
  }
}
