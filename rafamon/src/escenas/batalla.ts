// Pelea estilo Undertale: en tu turno eliges LUCHAR / HABILIDAD / OBJETO / HUIR;
// en el turno del rival tu alma esquiva su patrón dentro de la caja.
import { Escena, director, esperar } from '../motor/escenas';
import { limpiar, rect, borde, sprite } from '../motor/pantalla';
import { imagen, cargarImagen } from '../motor/recursos';
import { dibujarTexto, dibujarTextoCentrado, envolver } from '../motor/texto';
import { control } from '../motor/entrada';
import { audio } from '../motor/audio';
import { decir, elegir, marco, UI } from '../motor/ui';
import { personajes, patrones, habilidades, items, juego, type Personaje } from '../datos';
import { estado, dificultadActual, cantidad, quitarItem, darItem, maximo } from '../juego/estado';
import { Simulacion, type Modificadores } from '../batalla/simulacion';
import paletas from '../datos/paletas.json';

const [NEGRO, BLANCO, ROJO, AMARILLO] = paletas.batalla;
export type Resultado = 'victoria' | 'derrota' | 'huida';
export const debug = { invencible: false };

type Fase = 'menu' | 'barra' | 'esquivar' | 'fin';

export class Batalla extends Escena {
  p: Personaje;
  dif = dificultadActual();
  hpMax: number;
  vida: { hp: number };
  aguanteMax: number;
  aguante: number;
  fase: Fase = 'menu';
  turno = 0;
  t = 0;
  sim: Simulacion | null = null;
  recargas: Record<string, number> = {};
  efectos = {
    ventanaMult: 1, ventanaTurnos: 0, danoMult: 1, danoTurnos: 0, escalaRival: 1, escalaTurnos: 0,
    sinEspecialTurnos: 0, despistarTurnos: 0, camaraLenta: null as Modificadores['camaraLenta'],
    avisoExtra: 0, avisoTurnos: 0, roboVida: 0, // roboVida: fracción del daño de tu siguiente LUCHAR que te cura
  };
  /** Ventaja por traer en el equipo a alguien que contrarresta al rival (pelea.debilidades). */
  escalaDebilidad = 1;
  robados: Record<string, number> = {};
  barra = { x: 0, activa: false, detenida: -1, fin: null as null | ((d: number) => void) };
  golpeado = 0;
  numero = { texto: '', hasta: 0 };
  promesa: Promise<Resultado>;
  private resolver!: (r: Resultado) => void;

  constructor(public id: string) {
    super();
    this.p = personajes[id];
    this.hpMax = this.dif.vidaJugador;
    this.vida = { hp: this.hpMax };
    this.aguanteMax = Math.max(1, Math.round(this.p.pelea!.aguante * this.dif.aguanteRival));
    this.aguante = this.aguanteMax;
    this.promesa = new Promise((r) => (this.resolver = r));
  }

  static async iniciar(id: string) {
    const b = new Batalla(id);
    const imgs = [`personajes/${id}/retrato.png`, `personajes/${id}/ataques.png`, 'jugador/alma.png'];
    for (const pid of b.p.pelea!.patrones) for (const paso of patrones[pid].pasos) if (paso.imagen) imgs.push(`imagenes/${paso.imagen}.png`);
    for (const r of estado.equipo) imgs.push(`personajes/${r}/retrato.png`);
    await Promise.all(imgs.map(cargarImagen));
    audio.efecto('confirmar');
    await director.transicion(() => director.apilar(b));
    b.flujo();
    return { batalla: b, resultado: b.promesa };
  }

  get modoEscuchar() { return this.p.pelea!.modo === 'escuchar'; }

  // ------------------------------------------------------------ flujo de la pelea
  async flujo() {
    audio.musica(this.p.pelea!.musica ?? 'batalla');
    await decir(`¡${this.p.nombre} te reta!`);
    for (const [r, d] of Object.entries(this.p.pelea!.debilidades ?? {})) {
      if (!estado.equipo.includes(r)) continue;
      this.escalaDebilidad = Math.min(this.escalaDebilidad, d.velocidad ?? 1);
      await decir(d.texto ?? `¡${personajes[r].nombre} pone nervioso a ${this.p.nombre}!`);
    }
    while (true) {
      const accion = await this.menuPrincipal();
      let gastaTurno = true;
      if (accion === 0) {
        if (this.modoEscuchar) await this.escuchar();
        else await this.luchar();
      } else if (accion === 1) gastaTurno = await this.usarHabilidad();
      else if (accion === 2) gastaTurno = await this.usarObjeto();
      else if (accion === 3) {
        audio.efecto('escape');
        await decir('¡RAFA huyó de la pelea!');
        return this.terminar('huida');
      }
      if (this.aguante <= 0) return this.victoria();
      if (!gastaTurno) continue;
      await this.turnoRival();
      if (this.vida.hp <= 0) return this.derrota();
      this.avanzarTurno();
    }
  }

  menuPrincipal() {
    this.fase = 'menu';
    const op = [this.p.pelea!.accion ?? 'LUCHAR', 'HABIL.', 'OBJETO', 'HUIR'];
    return elegir(op, { columnas: 2, x: 0, y: 96, ancho: 160, alto: 48, cancelable: false });
  }

  async luchar() {
    const dano = await new Promise<number>((r) => {
      this.fase = 'barra';
      this.barra = { x: 0, activa: true, detenida: -1, fin: r };
    });
    await esperar(0.3);
    this.fase = 'menu';
    const roboVida = this.efectos.roboVida;
    this.efectos.roboVida = 0;
    if (dano <= 0) { audio.efecto('fallo'); await decir('¡Fallaste!'); return; }
    this.golpear(dano);
    const perfecto = dano >= Math.round(juego.jugador.danoBase * juego.jugador.multiplicadorPerfecto);
    await decir(perfecto ? `¡GOLPE PERFECTO! ${this.p.nombre} recibió ${dano} de daño.` : `${this.p.nombre} recibió ${dano} de daño.`);
    if (roboVida > 0) {
      const antes = this.vida.hp;
      this.vida.hp = Math.min(this.hpMax, this.vida.hp + Math.max(1, Math.round(dano * roboVida)));
      if (this.vida.hp > antes) {
        this.numero = { texto: `+${this.vida.hp - antes}`, hasta: this.t + 1 };
        audio.efecto('curar');
        await decir(`¡Mordida! Recuperas ${this.vida.hp - antes} de vida.`);
      }
    }
  }

  async escuchar() {
    await decir(this.p.pelea!.textoAccion ?? '...');
    this.golpear(this.p.pelea!.danoAccion ?? 10, false);
  }

  golpear(dano: number, sonido = true) {
    this.aguante = Math.max(0, this.aguante - dano);
    this.golpeado = 0.6;
    this.numero = { texto: `-${dano}`, hasta: this.t + 1 };
    if (sonido) audio.efecto(dano >= Math.round(juego.jugador.danoBase * juego.jugador.multiplicadorPerfecto) ? 'perfecto' : 'ataque');
  }

  calcularDano(x: number) {
    const J = juego.jugador;
    const ventana = this.dif.ventanaPerfecta * this.efectos.ventanaMult;
    const d = Math.abs(x - 64);
    if (d <= ventana / 2) return Math.round(J.danoBase * J.multiplicadorPerfecto);
    const frac = 1 - (d - ventana / 2) / (64 - ventana / 2);
    return Math.max(J.danoMinimo, Math.round(J.danoBase * frac));
  }

  async usarHabilidad(): Promise<boolean> {
    if (!estado.equipo.length) { await decir('No tienes RAFAMONES en tu equipo.'); return false; }
    const hs = estado.equipo.map((r) => personajes[r].habilidad);
    const ops = hs.map((h) => habilidades[h].nombre + ((this.recargas[h] ?? 0) > 0 ? ` (${this.recargas[h]})` : ''));
    const i = await elegir(ops, {
      x: 0, y: 96, ancho: 160, alto: 48, visibles: 2,
      deshabilitadas: hs.map((h) => (this.recargas[h] ?? 0) > 0 || habilidades[h].efecto === 'pendiente'),
      fondo: (k) => {
        const h = habilidades[hs[k]];
        marco(0, 0, 160, 64);
        dibujarTexto(personajes[estado.equipo[k]].nombre, 8, 8, UI.negro);
        const r = this.recargas[hs[k]] ?? 0;
        const lineas = (r > 0 ? `Lista en ${r} turno(s). ` : '') + h.descripcion;
        envolverEn(lineas, 8, 20, 18, 4);
      },
    });
    if (i < 0) return false;
    const id = hs[i];
    const h = habilidades[id];
    const par = h.parametros ?? {};
    switch (h.efecto) {
      case 'ventana_perfecta': this.efectos.ventanaMult = par.multiplicador ?? 2; this.efectos.ventanaTurnos = par.turnos ?? 2; break;
      case 'reducir_dano': this.efectos.danoMult = par.multiplicador ?? 0.6; this.efectos.danoTurnos = par.turnos ?? 1; break;
      case 'ralentizar_rival': this.efectos.escalaRival = par.multiplicador ?? 0.7; this.efectos.escalaTurnos = par.turnos ?? 1; break;
      case 'curar': {
        const antes = this.vida.hp;
        this.vida.hp = Math.min(this.hpMax, this.vida.hp + Math.round((this.hpMax * (par.porcentaje ?? 30)) / 100));
        for (const k of Object.keys(this.recargas)) if (k !== id) this.recargas[k] = Math.max(0, this.recargas[k] - (par.reducirRecargas ?? 0));
        this.numero = { texto: `+${this.vida.hp - antes}`, hasta: this.t + 1 };
        break;
      }
      case 'camara_lenta': this.efectos.camaraLenta = { segundos: par.segundos ?? 3, factor: par.factor ?? 0.5 }; break;
      case 'anular_especial': this.efectos.sinEspecialTurnos = par.turnos ?? 1; break;
      case 'despistar_rival': this.efectos.despistarTurnos = par.turnos ?? 1; break;
      case 'aviso_extra': this.efectos.avisoExtra = par.segundos ?? 1; this.efectos.avisoTurnos = par.turnos ?? 1; break;
      case 'robar_vida': this.efectos.roboVida = (par.porcentaje ?? 50) / 100; break;
      case 'robar_rival': {
        this.recargas[id] = h.recarga;
        audio.efecto(h.sonido ?? 'robo');
        await decir(h.texto ?? `¡Usaste ${h.nombre}!`);
        if (cantidad('mollete') < maximo('mollete')) {
          darItem('mollete');
          await decir(`¡Le robaste un ${items.mollete.nombre} a ${this.p.nombre}!`);
        } else {
          const d = Math.max(1, Math.round((this.aguanteMax * (par.porcentaje ?? 15)) / 100));
          this.golpear(d, false);
          await decir(`Ya no te caben molletes, así que le robaste las ganas: ${this.p.nombre} pierde ${d} de aguante.`);
        }
        return true;
      }
    }
    this.recargas[id] = h.recarga;
    audio.efecto(h.sonido ?? 'habilidad');
    await decir(h.texto ?? `¡Usaste ${h.nombre}!`);
    return true;
  }

  async usarObjeto(): Promise<boolean> {
    const m = items.mollete;
    const n = cantidad('mollete');
    if (n <= 0) { await decir('No traes MOLLETES DEL ARGOS. Búscalos en las CARTERAS.'); return false; }
    if (!this.dif.molleteEnPelea) { await decir('En esta dificultad no se puede comer en plena pelea. Eso te pasa por no bañarte.'); return false; }
    const i = await elegir([`${m.nombreCorto} x${n}`], { x: 0, y: 96, ancho: 160, alto: 48 });
    if (i < 0) return false;
    quitarItem('mollete');
    const antes = this.vida.hp;
    this.vida.hp = Math.min(this.hpMax, this.vida.hp + Math.round(this.hpMax * this.dif.curaMollete));
    this.numero = { texto: `+${this.vida.hp - antes}`, hasta: this.t + 1 };
    audio.efecto('curar');
    await decir(m.textoUsar.replace('{cura}', String(this.vida.hp - antes)));
    return true;
  }

  async turnoRival() {
    const pel = this.p.pelea!;
    const frase = pel.frases[Math.floor(Math.random() * pel.frases.length)];
    await decir(`${this.p.nombre}: ${frase}`);
    const pid = pel.patrones[this.turno % pel.patrones.length];
    const pat = patrones[pid];
    const caja = pat.caja ?? juego.caja;
    this.sim = new Simulacion(pat, this.p, this.id, this.dif, {
      danoMult: this.efectos.danoTurnos > 0 ? this.efectos.danoMult : 1,
      escalaRival: (this.efectos.escalaTurnos > 0 ? this.efectos.escalaRival : 1) * this.escalaDebilidad,
      camaraLenta: this.efectos.camaraLenta,
      invencible: debug.invencible,
      sinEspecial: this.efectos.sinEspecialTurnos > 0,
      despistado: this.efectos.despistarTurnos > 0,
      avisoExtra: this.efectos.avisoTurnos > 0 ? this.efectos.avisoExtra : 0,
      robar: (item) => {
        if (cantidad(item) <= 0) return false;
        quitarItem(item);
        this.robados[item] = (this.robados[item] ?? 0) + 1;
        return true;
      },
    }, { x: Math.round((160 - caja.ancho) / 2), y: 68, w: caja.ancho, h: caja.alto }, this.vida, juego.jugador.velocidadAlma);
    this.fase = 'esquivar';
    await new Promise<void>((r) => { this.finEsquivar = r; });
    this.fase = 'menu';
    const robos = this.sim.robos;
    if (robos > 0) await decir(`¡${this.p.nombre} te robó ${robos} ${robos === 1 ? items.mollete.nombreCorto : 'MOLLETES'} sin que te dieras cuenta!`);
    this.sim = null;
    this.turno++;
  }
  finEsquivar: (() => void) | null = null;

  avanzarTurno() {
    for (const k of Object.keys(this.recargas)) this.recargas[k] = Math.max(0, this.recargas[k] - 1);
    const e = this.efectos;
    if (e.danoTurnos > 0) e.danoTurnos--;
    if (e.sinEspecialTurnos > 0) e.sinEspecialTurnos--;
    if (e.despistarTurnos > 0) e.despistarTurnos--;
    if (e.avisoTurnos > 0) e.avisoTurnos--;
    if (e.escalaTurnos > 0) e.escalaTurnos--;
    if (e.ventanaTurnos > 0 && --e.ventanaTurnos === 0) e.ventanaMult = 1;
    e.camaraLenta = null;
  }

  async victoria() {
    this.fase = 'fin';
    audio.musica('victoria');
    await decir(`¡Venciste a ${this.p.nombre}!`);
    for (const [it, n] of Object.entries(this.robados)) {
      const dev = darItem(it, n);
      if (dev > 0) await decir(`${this.p.nombre} te devolvió ${dev} ${items[it].nombreCorto}${dev > 1 ? 'S' : ''}... a regañadientes.`);
    }
    this.terminar('victoria');
  }

  async derrota() {
    this.fase = 'fin';
    audio.musica('derrota');
    await decir('RAFA ya no puede más...');
    this.terminar('derrota');
  }

  terminar(r: Resultado) { this.resolver(r); }

  // ------------------------------------------------------------ actualización
  actualizar(dt: number) {
    this.t += dt;
    if (this.golpeado > 0) this.golpeado -= dt;
    if (this.fase === 'barra' && this.barra.activa) {
      if (this.barra.detenida < 0) {
        this.barra.x += this.dif.velocidadBarra * dt;
        if (control.pulsado('a')) {
          this.barra.detenida = this.barra.x;
          this.barra.activa = false;
          this.barra.fin?.(this.calcularDano(this.barra.x));
        } else if (this.barra.x >= 128) {
          this.barra.activa = false;
          this.barra.fin?.(0);
        }
      }
    }
    if (this.fase === 'esquivar' && this.sim) {
      this.sim.actualizar(dt, control);
      if (this.sim.terminado) { const f = this.finEsquivar; this.finEsquivar = null; f?.(); }
    }
  }

  // ------------------------------------------------------------ dibujo
  dibujar() {
    limpiar(NEGRO);
    dibujarTexto(this.p.nombre.slice(0, 12), 2, 1, BLANCO);
    borde(103, 2, 55, 7, BLANCO);
    rect(104, 3, 53, 5, ROJO);
    rect(104, 3, Math.round((53 * this.aguante) / this.aguanteMax), 5, AMARILLO);
    const superior = this.sim?.overlays.find((o) => o.zona === 'superior');
    if (superior) {
      sprite(superior.img, 0, 0, superior.img.width, superior.img.height, Math.round((160 - superior.img.width) / 2), 10);
    } else if (this.golpeado <= 0 || Math.floor(this.t * 16) % 2 === 0) {
      const img = imagen(`personajes/${this.id}/retrato.png`);
      const frames = Math.max(1, Math.floor(img.width / 56));
      const f = this.sim?.enojado && frames > 1 ? 1 : 0;
      const sx = (this.golpeado > 0 ? (Math.floor(this.t * 30) % 2) * 2 - 1 : 0);
      sprite(img, f * 56, 0, 56, 56, 52 + sx, 10);
    }
    if (this.t < this.numero.hasta) dibujarTextoCentrado(this.numero.texto, 80, 40, this.numero.texto.startsWith('+') ? AMARILLO : ROJO);

    if (this.fase === 'esquivar' && this.sim) {
      this.sim.dibujar(this.t);
      this.dibujarVida(128);
      const s = this.sim;
      if (this.efectos.camaraLenta) {
        const txt = s.lento.activo > 0 ? `LENTO ${Math.ceil(s.lento.activo)}` : s.lento.usado ? '' : 'B: CÁMARA LENTA';
        dibujarTexto(txt, 8, 136, AMARILLO);
      } else if (this.efectos.escalaTurnos > 0) dibujarTexto('RIVAL LENTO', 8, 136, AMARILLO);
      else if (this.efectos.danoTurnos > 0) dibujarTexto('CABEZA DURA', 8, 136, AMARILLO);
      else if (this.efectos.sinEspecialTurnos > 0) dibujarTexto('SIN EDITS', 8, 136, AMARILLO);
      else if (this.efectos.despistarTurnos > 0) dibujarTexto('APAGÓN', 8, 136, AMARILLO);
      else if (this.efectos.avisoTurnos > 0) dibujarTexto('CUIDADO NOPAL', 8, 136, AMARILLO);
      else if (this.escalaDebilidad < 1) dibujarTexto('RIVAL NERVIOSO', 8, 136, AMARILLO);
    } else {
      this.dibujarVida(80);
      if (this.efectos.ventanaMult > 1) dibujarTexto('SACA 100', 96, 70, AMARILLO);
    }
    if (this.fase === 'barra') this.dibujarBarra();
  }

  dibujarVida(y: number) {
    dibujarTexto(juego.jugador.nombre, 4, y, BLANCO);
    rect(44, y + 1, 56, 6, ROJO);
    rect(44, y + 1, Math.round((56 * this.vida.hp) / this.hpMax), 6, AMARILLO);
    dibujarTexto(`${this.vida.hp}/${this.hpMax}`, 104, y, BLANCO);
  }

  dibujarBarra() {
    marco(0, 96, 160, 48);
    dibujarTexto('¡A en el centro!', 8, 102, UI.negro);
    const x0 = 16, y0 = 116, w = 128, h = 16;
    rect(x0, y0, w, h, UI.negro);
    const ventana = this.dif.ventanaPerfecta * this.efectos.ventanaMult;
    rect(x0 + 64 - Math.floor(ventana / 2) - 8, y0 + 2, ventana + 16, h - 4, UI.oscuro);
    rect(x0 + 64 - Math.floor(ventana / 2), y0 + 2, ventana, h - 4, UI.claro);
    for (let k = 0; k <= 8; k++) rect(x0 + k * 16, y0 + h - 3, 1, 2, UI.claro);
    const x = this.barra.detenida >= 0 ? this.barra.detenida : this.barra.x;
    if (this.barra.detenida < 0 || Math.floor(this.t * 12) % 2 === 0) {
      rect(x0 + Math.round(x) - 1, y0 - 2, 3, h + 4, UI.blanco);
      borde(x0 + Math.round(x) - 2, y0 - 3, 5, h + 6, UI.negro);
    }
  }
}

function envolverEn(txt: string, x: number, y: number, ancho: number, maxLineas: number) {
  envolver(txt, ancho).slice(0, maxLineas).forEach((l, k) => dibujarTexto(l, x, y + k * 10, UI.negro));
}
