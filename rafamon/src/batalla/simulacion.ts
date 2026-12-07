// Simulación del turno del rival: el alma esquiva dentro de la caja mientras corre un patrón.
// Los patrones (patrones.json) se arman con las "primitivas" de este archivo.
import { ctx, rect, borde, sprite, type Imagen } from '../motor/pantalla';
import { imagen } from '../motor/recursos';
import { audio } from '../motor/audio';
import type { Control } from './tipos';
import type { Dificultad, Paso, Patron, Personaje, Proyectil } from '../datos';
import paletas from '../datos/paletas.json';

const [NEGRO, BLANCO, ROJO, AMARILLO] = paletas.batalla;

export type Caja = { x: number; y: number; w: number; h: number };
export type Modificadores = {
  danoMult: number;          // daño que recibes (cabeza dura)
  escalaRival: number;       // velocidad global del rival (b-baka)
  camaraLenta: { segundos: number; factor: number } | null;
  invencible?: boolean;      // modo debug
  sinEspecial?: boolean;     // SIN EDITS: sin imágenes, oscuridad, enojo ni robos
  despistado?: boolean;      // APAGÓN: los disparos dirigidos no apuntan al alma
  robar?: (item: string) => boolean; // quita un ítem al jugador; false si no tenía
};

type Proy = {
  x: number; y: number; vx: number; vy: number;
  defs: Proyectil[]; idx: number; img: Imagen;
  rebota: boolean; vida: number; dano: number; roba?: string;
};
type Aviso = { x: number; y: number; w: number; h: number; hasta: number };
type Zona = { x: number; y: number; w: number; h: number; hasta: number; dano: number };
export type Overlay = { img: Imagen; zona: 'caja' | 'superior'; rect?: number[]; hasta: number };

type Primitiva = (dt: number) => boolean; // devuelve true cuando terminó

export class Simulacion {
  t = 0;              // tiempo del patrón (escalado)
  real = 0;           // tiempo real transcurrido
  alma = { x: 0, y: 0 };
  invul = 0;
  temblor = 0;
  proyectiles: Proy[] = [];
  avisos: Aviso[] = [];
  zonas: Zona[] = [];
  overlays: Overlay[] = [];
  enojo = { mult: 1, hasta: 0 };
  lento = { activo: 0, usado: false };
  golpesRecibidos = 0;
  danoRecibido = 0;
  robos = 0;
  oscuridad: { hasta: number; inicio: number; radio: number; destellos: number; destello: number } | null = null;
  private mascara = document.createElement('canvas');
  private pendientes: Paso[];
  private activas: Primitiva[] = [];
  private imgAtaques: Imagen;

  constructor(
    public patron: Patron,
    public rival: Personaje,
    public idRival: string,
    public dif: Dificultad,
    public mods: Modificadores,
    public caja: Caja,
    public vida: { hp: number },
    public velocidadAlma: number,
  ) {
    this.pendientes = [...patron.pasos].sort((a, b) => a.t - b.t);
    this.alma = { x: caja.w / 2, y: caja.h - 12 };
    this.imgAtaques = imagen(`personajes/${idRival}/ataques.png`);
  }

  get escala() {
    const enojo = this.real < this.enojo.hasta ? this.enojo.mult : 1;
    const lento = this.lento.activo > 0 ? (this.mods.camaraLenta?.factor ?? 1) : 1;
    return this.mods.escalaRival * enojo * lento;
  }
  get enojado() { return this.real < this.enojo.hasta; }
  get terminado() { return this.t >= this.patron.duracion || this.vida.hp <= 0; }

  actualizar(dt: number, c: Control) {
    this.real += dt;
    if (this.lento.activo > 0) this.lento.activo -= dt;
    if (c.pulsado('b') && this.mods.camaraLenta && !this.lento.usado) {
      this.lento = { activo: this.mods.camaraLenta.segundos, usado: true };
      audio.efecto('habilidad');
    }
    // Alma (no le afecta la cámara lenta: esa es la ventaja)
    const v = this.velocidadAlma;
    this.alma.x = Math.max(4, Math.min(this.caja.w - 4, this.alma.x + c.ejeX() * v * dt));
    this.alma.y = Math.max(4, Math.min(this.caja.h - 4, this.alma.y + c.ejeY() * v * dt));
    if (this.invul > 0) this.invul -= dt;
    if (this.temblor > 0) this.temblor -= dt;

    const ds = dt * this.escala;
    this.t += ds;
    while (this.pendientes.length && this.pendientes[0].t <= this.t) this.activas.push(this.crear(this.pendientes.shift()!));
    this.activas = this.activas.filter((p) => !p(ds));

    for (const p of this.proyectiles) {
      p.x += p.vx * ds; p.y += p.vy * ds;
      p.vida -= ds;
      if (p.rebota) {
        const [hx, hy, hw, hh] = p.defs[p.idx].hitbox;
        let reboto = false;
        if (p.x - 8 + hx < 0 && p.vx < 0) { p.vx = -p.vx; reboto = true; }
        if (p.x - 8 + hx + hw > this.caja.w && p.vx > 0) { p.vx = -p.vx; reboto = true; }
        if (p.y - 8 + hy < 0 && p.vy < 0) { p.vy = -p.vy; reboto = true; }
        if (p.y - 8 + hy + hh > this.caja.h && p.vy > 0) { p.vy = -p.vy; reboto = true; }
        if (reboto && p.idx < p.defs.length - 1) p.idx++;
      }
    }
    const m = 24;
    this.proyectiles = this.proyectiles.filter((p) => p.vida > 0 && p.x > -m && p.y > -m && p.x < this.caja.w + m && p.y < this.caja.h + m);
    this.avisos = this.avisos.filter((a) => a.hasta > this.t);
    this.zonas = this.zonas.filter((z) => z.hasta > this.t);
    this.overlays = this.overlays.filter((o) => o.hasta > this.t);
    this.colisiones();
  }

  private colisiones() {
    if (this.invul > 0 || this.mods.invencible) return;
    const hb = this.dif.hitboxAlma;
    const ax = this.alma.x - hb / 2, ay = this.alma.y - hb / 2;
    const choca = (x: number, y: number, w: number, h: number) => ax < x + w && ax + hb > x && ay < y + h && ay + hb > y;
    for (const p of this.proyectiles) {
      if (p.dano <= 0) continue;
      const [hx, hy, hw, hh] = p.defs[p.idx].hitbox;
      if (choca(p.x - 8 + hx, p.y - 8 + hy, hw, hh)) {
        if (p.roba && this.mods.robar?.(p.roba)) {
          this.robos++;
          this.invul = this.dif.invulnerabilidad;
          audio.efecto('robo');
          p.vida = 0;
        } else this.recibir(p.dano);
        return;
      }
    }
    for (const z of this.zonas) if (choca(z.x, z.y, z.w, z.h)) { this.recibir(z.dano); return; }
  }

  private recibir(factor: number) {
    const d = Math.max(1, Math.round(this.dif.dano * factor * this.mods.danoMult));
    this.vida.hp = Math.max(0, this.vida.hp - d);
    this.danoRecibido += d;
    this.golpesRecibidos++;
    this.invul = this.dif.invulnerabilidad;
    this.temblor = 0.25;
    audio.efecto('golpe');
  }

  // ------------------------------------------------------------ primitivas
  private n(cantidad: number) { return Math.max(1, Math.round(cantidad * this.dif.densidad)); }
  private v(vel: number) { return vel * this.dif.velocidad; }
  private defs(paso: Paso): Proyectil[] {
    const nombres: string[] = paso.sprites ?? [paso.sprite];
    return nombres.map((n) => this.rival.proyectiles![n]);
  }
  private disparar(paso: Paso, x: number, y: number, vx: number, vy: number, extra: Partial<Proy> = {}) {
    this.proyectiles.push({
      x, y, vx, vy, defs: this.defs(paso), idx: 0, img: this.imgAtaques, rebota: false, vida: 30,
      dano: paso.dano ?? 1, roba: this.mods.sinEspecial ? undefined : paso.roba, ...extra,
    });
  }
  private desdeBorde(lado: string) {
    const { w, h } = this.caja;
    const r = Math.random();
    switch (lado) {
      case 'abajo': return { x: 8 + r * (w - 16), y: h + 8, dx: 0, dy: -1 };
      case 'izquierda': return { x: -8, y: 8 + r * (h - 16), dx: 1, dy: 0 };
      case 'derecha': return { x: w + 8, y: 8 + r * (h - 16), dx: -1, dy: 0 };
      default: return { x: 8 + r * (w - 16), y: -8, dx: 0, dy: 1 };
    }
  }

  private crear(paso: Paso): Primitiva {
    const p = paso;
    if (this.mods.sinEspecial && ['imagen', 'enojo', 'oscuridad'].includes(p.primitiva)) return () => true;
    switch (p.primitiva) {
      case 'lluvia': {
        const n = this.n(p.cantidad ?? 8), intervalo = (p.duracion ?? 4) / n;
        let hechos = 0, reloj = intervalo;
        return (dt) => {
          reloj += dt;
          while (reloj >= intervalo && hechos < n) {
            reloj -= intervalo; hechos++;
            const b = this.desdeBorde(p.desde ?? 'arriba');
            const vel = this.v(p.velocidad ?? 40);
            this.disparar(p, b.x, b.y, b.dx * vel, b.dy * vel);
          }
          return hechos >= n;
        };
      }
      case 'apuntado': {
        const n = this.n(p.cantidad ?? 4), intervalo = ((p.intervalo ?? 1) * (p.cantidad ?? 4)) / n;
        let hechos = 0, reloj = intervalo;
        const lados = ['izquierda', 'derecha', 'arriba', 'abajo'];
        return (dt) => {
          reloj += dt;
          while (reloj >= intervalo && hechos < n) {
            reloj -= intervalo;
            const lado = p.desde === 'lados' ? (hechos % 2 ? 'derecha' : 'izquierda')
              : p.desde === 'bordes' ? lados[Math.floor(Math.random() * 4)] : (p.desde ?? 'arriba');
            hechos++;
            const b = this.desdeBorde(lado);
            const obj = this.mods.despistado
              ? { x: 8 + Math.random() * (this.caja.w - 16), y: 8 + Math.random() * (this.caja.h - 16) }
              : this.alma;
            const dx = obj.x - b.x, dy = obj.y - b.y, d = Math.hypot(dx, dy) || 1;
            const vel = this.v(p.velocidad ?? 45);
            this.disparar(p, b.x, b.y, (dx / d) * vel, (dy / d) * vel);
          }
          return hechos >= n;
        };
      }
      case 'radial': {
        const n = this.n(p.cantidad ?? 8), repetir = p.repetir ?? 1, intervalo = p.intervalo ?? 1;
        const [fx, fy] = p.origen ?? [0.5, 0];
        let hechos = 0, reloj = intervalo;
        return (dt) => {
          reloj += dt;
          while (reloj >= intervalo && hechos < repetir) {
            reloj -= intervalo;
            const vel = this.v(p.velocidad ?? 35);
            for (let i = 0; i < n; i++) {
              const a = ((i * 360) / n + hechos * (p.desfase ?? 0)) * (Math.PI / 180);
              this.disparar(p, fx * this.caja.w, fy * this.caja.h, Math.cos(a) * vel, Math.sin(a) * vel);
            }
            hechos++;
          }
          return hechos >= repetir;
        };
      }
      case 'rebote': {
        const n = this.n(p.cantidad ?? 1);
        for (let i = 0; i < n; i++) {
          const vel = this.v(p.velocidad ?? 40);
          const a = (Math.random() * 50 + 20) * (Math.PI / 180) * (Math.random() < 0.5 ? 1 : -1) + Math.PI / 2;
          this.disparar(p, 16 + Math.random() * (this.caja.w - 32), 10, Math.cos(a) * vel, Math.abs(Math.sin(a)) * vel,
            { rebota: true, vida: p.duracion ?? 6 });
        }
        return () => true;
      }
      case 'carril': {
        const n = this.n(p.cantidad ?? 3), intervalo = ((p.intervalo ?? 1.2) * (p.cantidad ?? 3)) / n;
        const carriles = p.carriles ?? 3, lado = p.lado ?? 'izquierda';
        const horizontal = lado === 'izquierda' || lado === 'derecha';
        const aviso = (p.aviso ?? 0.7) * this.dif.aviso;
        let hechos = 0, reloj = intervalo, ultimo = -1;
        const cola: { k: number; t: number }[] = [];
        return (dt) => {
          reloj += dt;
          while (reloj >= intervalo && hechos < n) {
            reloj -= intervalo; hechos++;
            let k = Math.floor(Math.random() * carriles);
            if (k === ultimo) k = (k + 1 + Math.floor(Math.random() * (carriles - 1))) % carriles;
            ultimo = k;
            const tam = (horizontal ? this.caja.h : this.caja.w) / carriles;
            this.avisos.push(horizontal
              ? { x: 0, y: k * tam, w: this.caja.w, h: tam, hasta: this.t + aviso }
              : { x: k * tam, y: 0, w: tam, h: this.caja.h, hasta: this.t + aviso });
            audio.efecto('aviso');
            cola.push({ k, t: this.t + aviso });
          }
          while (cola.length && cola[0].t <= this.t) {
            const { k } = cola.shift()!;
            const tam = (horizontal ? this.caja.h : this.caja.w) / carriles;
            const c = (k + 0.5) * tam, vel = this.v(p.velocidad ?? 90);
            if (lado === 'izquierda') this.disparar(p, -8, c, vel, 0);
            if (lado === 'derecha') this.disparar(p, this.caja.w + 8, c, -vel, 0);
            if (lado === 'arriba') this.disparar(p, c, -8, 0, vel);
            if (lado === 'abajo') this.disparar(p, c, this.caja.h + 8, 0, -vel);
          }
          return hechos >= n && cola.length === 0;
        };
      }
      case 'zona': {
        const [fx, fy, fw, fh] = p.rect ?? [0, 0, 0.5, 1];
        const r = { x: fx * this.caja.w, y: fy * this.caja.h, w: fw * this.caja.w, h: fh * this.caja.h };
        const aviso = (p.aviso ?? 0.8) * this.dif.aviso;
        this.avisos.push({ ...r, hasta: this.t + aviso });
        audio.efecto('aviso');
        let activada = false;
        const inicio = this.t;
        return () => {
          if (!activada && this.t >= inicio + aviso) {
            activada = true;
            this.zonas.push({ ...r, hasta: this.t + (p.duracion ?? 0.5), dano: p.dano ?? 1 });
          }
          return activada;
        };
      }
      case 'imagen': {
        this.overlays.push({ img: imagen(`imagenes/${p.imagen}.png`), zona: p.zona ?? 'caja', rect: p.rect, hasta: this.t + (p.duracion ?? 2) });
        if (p.sonido) audio.efecto(p.sonido);
        return () => true;
      }
      case 'enojo': {
        this.enojo = { mult: p.multiplicador ?? 2, hasta: this.real + (p.duracion ?? 2) };
        this.temblor = p.duracion ?? 2;
        if (p.sonido) audio.efecto(p.sonido);
        return () => true;
      }
      case 'oscuridad': {
        // Radio de luz alrededor del alma; los avisos más largos (dificultad fácil) dan un poco más de luz.
        const radio = Math.round((p.radio ?? 22) * (0.75 + 0.25 * this.dif.aviso));
        this.oscuridad = { hasta: this.t + (p.duracion ?? 5), inicio: this.t, radio, destellos: p.destellos ?? 0, destello: p.destello ?? 0.25 };
        return () => true;
      }
      case 'sonido': {
        if (p.sonido) audio.efecto(p.sonido);
        return () => true;
      }
    }
    console.warn('[Rafamón] Primitiva desconocida', p.primitiva);
    return () => true;
  }

  // ------------------------------------------------------------ dibujo
  dibujar(parpadeo: number) {
    const sx = this.temblor > 0 ? Math.round(Math.sin(this.real * 60)) : 0;
    const { x, y, w, h } = { ...this.caja, x: this.caja.x + sx };
    borde(x - 2, y - 2, w + 4, h + 4, BLANCO);
    borde(x - 1, y - 1, w + 2, h + 2, BLANCO);
    rect(x, y, w, h, NEGRO);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    for (const a of this.avisos) {
      if (Math.floor(this.real * 8) % 2 === 0) borde(x + a.x + 1, y + a.y + 1, a.w - 2, a.h - 2, AMARILLO);
      else borde(x + a.x + 2, y + a.y + 2, a.w - 4, a.h - 4, AMARILLO);
    }
    for (const z of this.zonas) rect(x + z.x, y + z.y, z.w, z.h, AMARILLO);
    for (const p of this.proyectiles) {
      const f = p.defs[p.idx].frame;
      sprite(p.img, (f % 4) * 16, Math.floor(f / 4) * 16, 16, 16, x + p.x - 8, y + p.y - 8);
    }
    for (const o of this.overlays) {
      if (o.zona !== 'caja') continue;
      const [fx, fy] = o.rect ?? [0, 0];
      ctx.drawImage(o.img, Math.round(x + fx * w), Math.round(y + fy * h));
    }
    this.dibujarAlma(x, y, parpadeo);
    ctx.restore();
    if (this.oscuro) this.dibujarOscuridad(x, y, w, h, parpadeo);
  }

  get oscuro() {
    const o = this.oscuridad;
    if (!o || this.t >= o.hasta) return false;
    if (o.destellos > 0 && (this.t - o.inicio) % o.destellos < o.destello) return false; // destello: se ve todo
    return true;
  }

  private dibujarAlma(x: number, y: number, parpadeo: number) {
    if (this.invul <= 0 || Math.floor(parpadeo * 12) % 2 === 0)
      ctx.drawImage(imagen('jugador/alma.png'), Math.round(x + this.alma.x - 4), Math.round(y + this.alma.y - 4));
  }

  /** Oscurece la pantalla (de arriba hasta la caja) salvo un círculo de luz alrededor del alma. */
  private dibujarOscuridad(x: number, y: number, w: number, h: number, parpadeo: number) {
    const alto = y + h + 2;
    const m = this.mascara;
    if (m.width !== 160 || m.height !== alto) { m.width = 160; m.height = alto; }
    const g = m.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = NEGRO;
    g.fillRect(0, 0, 160, alto);
    const cx = Math.round(x + this.alma.x), cy = Math.round(y + this.alma.y), r = this.oscuridad!.radio;
    if (r > 0) {
      const R = r + 3;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= r || (d <= R && (dx + dy) % 2 === 0)) g.clearRect(cx + dx, cy + dy, 1, 1); // borde tramado
      }
    }
    ctx.drawImage(m, 0, 0);
    // Lo que brilla (ojos) y el alma siempre se ven.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    for (const p of this.proyectiles) {
      if (!p.defs[p.idx].brilla) continue;
      const f = p.defs[p.idx].frame;
      sprite(p.img, (f % 4) * 16, Math.floor(f / 4) * 16, 16, 16, x + p.x - 8, y + p.y - 8);
    }
    this.dibujarAlma(x, y, parpadeo);
    ctx.restore();
  }
}
