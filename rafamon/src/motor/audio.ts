// Sintetizador chiptune con los 4 canales de la Game Boy: 2 de pulso, onda (triangular) y ruido.
// Las canciones y efectos viven en src/datos/musica.json en un formato tipo tracker de texto.
import musica from '../datos/musica.json';
import { cargarAudio } from './recursos';
import listaVoces from 'virtual:voces';

type Evento = { nota: number | null | string; pasos: number }; // número = frecuencia, string = golpe de ruido
type Canal = { duty?: number; volumen?: number; notas: string };
type Cancion = { bpm: number; bucle?: boolean; p1?: Canal; p2?: Canal; onda?: Canal; ruido?: Canal };
const CANALES = ['p1', 'p2', 'onda', 'ruido'] as const;

const SEMITONOS: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

function frecuencia(tok: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(tok);
  if (!m) throw new Error(`Nota inválida en musica.json: "${tok}"`);
  let s = SEMITONOS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  s += (parseInt(m[3]) - 4) * 12;
  return 440 * Math.pow(2, s / 12);
}

function expandir(txt: string): string[] {
  // Expande repeticiones [ ... ]xN (se pueden anidar)
  let s = txt;
  const re = /\[([^[\]]*)\]x(\d+)/;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) s = s.slice(0, m.index) + Array(parseInt(m[2])).fill(m[1]).join(' ') + s.slice(m.index + m[0].length);
  return s.split(/\s+/).filter(Boolean);
}

const cache = new Map<string, Evento[]>();
export function parsear(txt: string, ruido = false): Evento[] {
  const c = cache.get(txt);
  if (c) return c;
  const ev = expandir(txt).map((tok) => {
    const [n, p] = tok.split('*');
    const pasos = p ? parseInt(p) : 1;
    if (n === '.') return { nota: null, pasos };
    if (ruido) return { nota: n, pasos };
    return { nota: frecuencia(n), pasos };
  });
  cache.set(txt, ev);
  return ev;
}

class Sintetizador {
  ctx: AudioContext | null = null;
  maestro!: GainNode;
  busMusica!: GainNode;
  busEfectos!: GainNode;
  ondas = new Map<number, PeriodicWave>();
  bufferRuido!: AudioBuffer;
  voces = new Map<string, AudioBuffer | null>();
  volMusica = 0.7;
  volEfectos = 0.8;

  cancionActual: string | null = null;
  pendiente: string | null = null;
  reproduccion: { cancion: Cancion; t0: number; idx: number[]; tiempo: number[]; nodos: AudioScheduledSourceNode[] } | null = null;
  temporizador = 0;

  /** true cuando el navegador ya deja sonar el audio. */
  get activo() { return !!this.ctx && this.ctx.state === 'running'; }

  iniciar() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AC();
    this.maestro = this.ctx.createGain();
    this.maestro.gain.value = 0.6;
    this.maestro.connect(this.ctx.destination);
    this.busMusica = this.ctx.createGain();
    this.busEfectos = this.ctx.createGain();
    this.busMusica.connect(this.maestro);
    // Eco corto en la música para que suene más llena (como un cuarto pequeño)
    const eco = this.ctx.createDelay(1);
    eco.delayTime.value = 0.16;
    const retro = this.ctx.createGain(); retro.gain.value = 0.28;
    const mezcla = this.ctx.createGain(); mezcla.gain.value = 0.22;
    this.busMusica.connect(eco); eco.connect(retro); retro.connect(eco); eco.connect(mezcla); mezcla.connect(this.maestro);
    this.busEfectos.connect(this.maestro);
    this.aplicarVolumenes();
    // Ruido de 1 bit tipo LFSR
    const n = this.ctx.sampleRate;
    this.bufferRuido = this.ctx.createBuffer(1, n, n);
    const d = this.bufferRuido.getChannelData(0);
    let lfsr = 0x7fff;
    for (let i = 0; i < n; i++) {
      if (i % 4 === 0) { const bit = (lfsr ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (bit << 14); }
      d[i] = lfsr & 1 ? 0.8 : -0.8;
    }
    this.temporizador = window.setInterval(() => this.programar(), 25);
    for (const n of Object.keys(musica.efectos)) this.precargarVoz(n);
    if (this.pendiente) { const p = this.pendiente; this.pendiente = null; this.musica(p, true); }
  }

  aplicarVolumenes() {
    if (!this.ctx) return;
    this.busMusica.gain.value = this.volMusica;
    this.busEfectos.gain.value = this.volEfectos;
  }

  onda(duty: number) {
    let w = this.ondas.get(duty);
    if (w) return w;
    const N = 48;
    const re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) {
      re[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI);
      im[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI);
    }
    w = this.ctx!.createPeriodicWave(re, im);
    this.ondas.set(duty, w);
    return w;
  }

  /** Programa una nota en un canal; devuelve el nodo fuente. */
  nota(canal: typeof CANALES[number], def: Canal, ev: Evento, t: number, dur: number, destino: AudioNode) {
    const ctx = this.ctx!;
    if (ev.nota === null) return null;
    const vol = def.volumen ?? 0.5;
    const g = ctx.createGain();
    g.connect(destino);
    let src: AudioScheduledSourceNode;
    if (canal === 'ruido') {
      const b = ctx.createBufferSource();
      b.buffer = this.bufferRuido;
      b.loop = true;
      const tipo = ev.nota as string;
      const conf = tipo === 'k' ? { rate: 0.12, len: 0.09 } : tipo === 's' ? { rate: 0.5, len: 0.12 } : { rate: 1.6, len: 0.035 };
      b.playbackRate.value = conf.rate;
      const len = Math.min(dur, conf.len * Math.max(1, ev.pasos));
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      src = b;
      src.start(t);
      src.stop(t + len + 0.01);
    } else {
      const o = ctx.createOscillator();
      if (canal === 'onda') o.type = 'triangle';
      else o.setPeriodicWave(this.onda(def.duty ?? 0.5));
      o.frequency.value = ev.nota as number;
      const fin = t + Math.max(0.02, dur - 0.012);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
      g.gain.setValueAtTime(vol, Math.max(t + 0.005, fin - Math.min(0.2, dur * 0.5)));
      g.gain.linearRampToValueAtTime(vol * (canal === 'onda' ? 0.9 : 0.55), fin - 0.005);
      g.gain.linearRampToValueAtTime(0, fin);
      src = o;
      src.start(t);
      src.stop(fin + 0.01);
    }
    return src;
  }

  musica(nombre: string | null, forzar = false) {
    if (!this.ctx) { this.pendiente = nombre; return; }
    if (nombre === this.cancionActual && !forzar) return;
    this.detenerMusica();
    this.cancionActual = nombre;
    if (!nombre) return;
    const cancion = (musica.canciones as Record<string, Cancion>)[nombre];
    if (!cancion) { console.warn('[Rafamón] No existe la canción', nombre); return; }
    const t0 = this.ctx.currentTime + 0.05;
    this.reproduccion = { cancion, t0, idx: [0, 0, 0, 0], tiempo: [t0, t0, t0, t0], nodos: [] };
    this.programar();
  }

  detenerMusica() {
    if (this.reproduccion) {
      for (const n of this.reproduccion.nodos) { try { n.stop(); } catch { /* ya parado */ } }
    }
    this.reproduccion = null;
    this.cancionActual = null;
  }

  programar() {
    const r = this.reproduccion;
    if (!r || !this.ctx) return;
    const ahora = this.ctx.currentTime;
    const paso = 60 / r.cancion.bpm / 4;
    r.nodos = r.nodos.filter((_, i) => i > r.nodos.length - 200);
    CANALES.forEach((canal, ci) => {
      const def = r.cancion[canal];
      if (!def) return;
      const evs = parsear(def.notas, canal === 'ruido');
      while (r.tiempo[ci] < ahora + 0.2) {
        if (r.idx[ci] >= evs.length) {
          if (!r.cancion.bucle) return;
          r.idx[ci] = 0;
        }
        const ev = evs[r.idx[ci]++];
        const dur = ev.pasos * paso;
        const n = this.nota(canal, def, ev, r.tiempo[ci], dur, this.busMusica);
        if (n) r.nodos.push(n);
        r.tiempo[ci] += dur;
      }
    });
  }

  async precargarVoz(nombre: string) {
    if (!this.ctx || this.voces.has(nombre)) return;
    const archivo = listaVoces.find((f) => f.replace(/\.[^.]+$/, '') === nombre);
    this.voces.set(nombre, archivo ? await cargarAudio(`audio/voces/${archivo}`, this.ctx) : null);
  }

  /** Efecto de sonido. Si existe audio/voces/<nombre>.ogg (o .mp3) se usa ese archivo. */
  efecto(nombre: string) {
    if (!this.ctx) return;
    const voz = this.voces.get(nombre);
    if (voz) {
      const s = this.ctx.createBufferSource();
      s.buffer = voz;
      s.connect(this.busEfectos);
      s.start();
      return;
    }
    const def = (musica.efectos as Record<string, Cancion>)[nombre];
    if (!def) { console.warn('[Rafamón] No existe el efecto', nombre); return; }
    const paso = 60 / def.bpm / 4;
    const t0 = this.ctx.currentTime + 0.01;
    CANALES.forEach((canal) => {
      const c = def[canal];
      if (!c) return;
      let t = t0;
      for (const ev of parsear(c.notas, canal === 'ruido')) {
        this.nota(canal, c, ev, t, ev.pasos * paso, this.busEfectos);
        t += ev.pasos * paso;
      }
    });
  }
}

export const audio = new Sintetizador();
