// Genera todos los PNG y mapas de relleno con su tamaño y formato FINAL.
// Nunca sobrescribe un archivo que ya exista (tus dibujos están a salvo).
// Uso: npm run placeholders          (solo crea los que faltan)
//      npm run placeholders -- --forzar   (regenera todos los placeholders; ¡cuidado!)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Lienzo, fuente8x8 } from './lib/lienzo.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(raiz, 'public', 'assets');
const datos = (n) => JSON.parse(fs.readFileSync(path.join(raiz, 'src', 'datos', n), 'utf8'));
const forzar = process.argv.includes('--forzar');
let creados = 0;

function guardar(rel, lienzoOFn) {
  const ruta = path.join(assets, rel);
  if (fs.existsSync(ruta) && !forzar) return;
  const l = typeof lienzoOFn === 'function' ? lienzoOFn() : lienzoOFn;
  l.guardar(ruta);
  creados++;
}
function guardarTexto(rel, txt) {
  const ruta = path.join(assets, rel);
  if (fs.existsSync(ruta) && !forzar) return;
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  fs.writeFileSync(ruta, txt);
  creados++;
}

// ---------------------------------------------------------------- personas
const NEGRO = '#181010';
const PIEL = '#f8c090';

// Mapas 16x16: o = contorno, s = piel, c = color del personaje, . = transparente
const FRENTE = [
  '................',
  '.....oooooo.....',
  '....occcccco....',
  '...occcccccco...',
  '...occcccccco...',
  '...ocssssssco...',
  '...osossssoso...',
  '...osssssssso...',
  '....osssssso....',
  '....occcccco....',
  '...occcccccco...',
  '...osccccccso...',
  '....occcccco....',
  '....oco..oco....',
  '....oo....oo....',
  '................',
];
const ESPALDA = FRENTE.map((f, i) => (i >= 5 && i <= 8 ? f.replace(/s/g, 'c') : f));
const LADO = [
  '................',
  '.....oooooo.....',
  '....occcccco....',
  '...occcccccco...',
  '...occcccccco...',
  '...osssscccco...',
  '...ososssccco...',
  '...osssssssso...',
  '....osssssso....',
  '....occcccco....',
  '....occcccco....',
  '....ocscccco....',
  '....occcccco....',
  '.....occco......',
  '.....oo.oo......',
  '................',
];
function piernas(base, paso) {
  const m = base.slice();
  if (paso === 1) { m[13] = '....oco..oo.....'; m[14] = '....oo..........'; }
  if (paso === 2) { m[13] = '.....oo..oco....'; m[14] = '..........oo....'; }
  return m;
}
function piernasLado(base, paso) {
  const m = base.slice();
  if (paso === 1) { m[13] = '....oco.oco.....'; m[14] = '...oo.....oo....'; }
  if (paso === 2) { m[13] = '.....occco......'; m[14] = '......oo........'; }
  return m;
}
function spriteMundo(color) {
  const l = new Lienzo(48, 64);
  const pal = { o: NEGRO, s: PIEL, c: color };
  const filas = [FRENTE, ESPALDA, LADO, null];
  for (let f = 0; f < 3; f++) {
    for (let paso = 0; paso < 3; paso++) {
      const base = filas[f];
      const m = f === 2 ? piernasLado(base, paso) : piernas(base, paso);
      l.mapa(paso * 16, f * 16, m, pal);
    }
  }
  // derecha = espejo de izquierda
  for (let paso = 0; paso < 3; paso++) {
    const t = new Lienzo(16, 16);
    t.mapa(0, 0, piernasLado(LADO, paso), pal);
    l.pegar(t.espejo(), paso * 16, 48);
  }
  return l;
}

function retrato(nombre, color, frames = 1, extra = null) {
  const l = new Lienzo(56 * frames, 56);
  for (let f = 0; f < frames; f++) {
    const ox = f * 56;
    l.circulo(ox + 28, 26, 19, NEGRO);
    l.circulo(ox + 28, 26, 18, PIEL);
    // pelo
    for (let y = 6; y < 18; y++) for (let x = 10; x < 47; x++) {
      const dx = x - 28, dy = y - 26;
      if (dx * dx + dy * dy <= 18 * 18) l.px(ox + x, y, color);
    }
    // ojos y boca
    if (f === 0) {
      l.rect(ox + 20, 24, 3, 4, NEGRO); l.rect(ox + 33, 24, 3, 4, NEGRO);
      l.linea(ox + 23, 36, ox + 33, 36, NEGRO);
    } else {
      // enojado
      l.linea(ox + 18, 21, ox + 24, 24, NEGRO); l.linea(ox + 38, 21, ox + 32, 24, NEGRO);
      l.rect(ox + 20, 25, 3, 3, NEGRO); l.rect(ox + 33, 25, 3, 3, NEGRO);
      l.rect(ox + 22, 34, 12, 4, NEGRO); l.rect(ox + 23, 35, 10, 2, color);
      l.mapa(ox + 40, 8, ['#.#', '...', '#.#'], { '#': NEGRO });
    }
    if (extra) extra(l, ox);
    // nombre
    const corto = nombre.replace(/^(EL|LA|MR\.) /, '').slice(0, 13);
    const ancho = corto.length * 4 - 1;
    l.rect(ox + 27 - Math.ceil(ancho / 2) - 1, 47, ancho + 2, 7, color);
    l.mini(ox + 28 - Math.ceil(ancho / 2), 48, corto, NEGRO);
  }
  return l;
}

// --- proyectiles (cada uno 16x16, 3 colores + transparente)
const P = {
  examen: (l, x, y) => { l.rect(x + 3, y + 2, 10, 12, NEGRO); l.rect(x + 4, y + 3, 8, 10, '#f8f8f8'); l.mini(x + 4, y + 6, '1', '#e02818'); l.mini(x + 6, y + 6, '00', '#e02818'); },
  zanahoria: (l, x, y) => { l.mapa(x, y, ['......#..#......', '.......##.......', '......####......', '.......oo.......', '......oooo......', '......oooo......', '.......oo.......', '.......oo.......', '.......oo.......', '.......oo.......', '........o.......', '................', '................', '................', '................', '................'], { '#': '#38a038', o: '#f87818' }); },
  chichon_chico: (l, x, y) => { l.circulo(x + 8, y + 8, 3, NEGRO); l.circulo(x + 8, y + 8, 2, PIEL); l.px(x + 7, y + 7, '#f8f8f8'); },
  chichon_medio: (l, x, y) => { l.circulo(x + 8, y + 8, 5, NEGRO); l.circulo(x + 8, y + 8, 4, PIEL); l.rect(x + 6, y + 6, 2, 2, '#f8f8f8'); },
  chichon_grande: (l, x, y) => { l.circulo(x + 8, y + 8, 7, NEGRO); l.circulo(x + 8, y + 8, 6, PIEL); l.rect(x + 5, y + 5, 3, 2, '#f8f8f8'); },
  venita: (l, x, y) => { l.mapa(x, y, ['................', '................', '................', '.....##..##.....', '....#..##..#....', '....#.#..#.#....', '.....#....#.....', '.....#....#.....', '....#.#..#.#....', '....#..##..#....', '.....##..##.....', '................', '................', '................', '................', '................'], { '#': '#e02818' }); },
  grr: (l, x, y) => { l.rect(x + 2, y + 5, 12, 7, '#e02818'); l.mini(x + 3, y + 6, 'GRR', '#f8f8f8'); },
  baka: (l, x, y) => { l.rect(x + 0, y + 5, 16, 7, '#f878a8'); l.mini(x + 0, y + 6, 'BAKA', NEGRO); },
  nota: (l, x, y) => { l.mapa(x, y, ['................', '................', '.......#####....', '.......#...#....', '.......#...#....', '.......#...#....', '.......#...#....', '....####.###....', '...#########....', '...####.###.....', '....##..........', '................', '................', '................', '................', '................'], { '#': '#f8f8f8' }); },
  es_buena_texto: (l, x, y) => { l.mini(x + 0, y + 3, 'ES', '#f878a8'); l.mini(x + 0, y + 9, 'BUEN', '#f878a8'); },
  laptop: (l, x, y) => { l.rect(x + 2, y + 3, 12, 8, NEGRO); l.rect(x + 3, y + 4, 10, 6, '#58a8f8'); l.rect(x + 1, y + 11, 14, 2, '#a8a8a8'); l.rect(x + 1, y + 13, 14, 1, NEGRO); },
  ok_texto: (l, x, y) => { l.rect(x + 3, y + 5, 10, 7, '#f8f8f8'); l.mini(x + 5, y + 6, 'OK', NEGRO); },
  estrella: (l, x, y) => { l.mapa(x, y, ['.......#........', '......###.......', '.#############..', '..##.......##...', '...##.....##....', '...#.......#....', '..##.......##...', '.#############..', '......###.......', '.......#........', '................', '................', '................', '................', '................', '................'], { '#': '#4878f8' }); },
  pantalon: (l, x, y) => { l.mapa(x, y, ['................', '................', '...##########...', '...#oooooooo#...', '...#oooooooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...#ooo##ooo#...', '...####..####...', '................', '................', '................'], { '#': NEGRO, o: '#3858c8' }); },
  ojos: (l, x, y) => { l.mapa(x, y, ['................', '................', '................', '................', '................', '...###....###...', '..#ooo#..#ooo#..', '..#o#o#..#o#o#..', '..#ooo#..#ooo#..', '...###....###...', '................', '................', '................', '................', '................', '................'], { '#': '#f8d800', o: '#f8f8f8' }); },
  cinturon: (l, x, y) => { l.rect(x, y + 6, 16, 4, '#583018'); l.rect(x + 6, y + 5, 5, 6, '#f8d800'); l.rect(x + 8, y + 7, 1, 2, '#583018'); },
  foto_edit: (l, x, y) => { l.rect(x + 2, y + 2, 12, 12, '#f8f8f8'); l.rect(x + 4, y + 4, 8, 6, '#f8a898'); l.linea(x + 3, y + 3, x + 12, y + 12, '#e02818'); l.linea(x + 12, y + 3, x + 3, y + 12, '#e02818'); },
  foto_original: (l, x, y) => { l.rect(x + 2, y + 2, 12, 12, '#f8f8f8'); l.rect(x + 4, y + 4, 8, 6, '#f8a898'); l.rect(x + 6, y + 11, 4, 2, '#38a038'); },
  no: (l, x, y) => { l.rect(x + 2, y + 5, 12, 7, '#e02818'); l.mini(x + 5, y + 6, 'NO', '#f8f8f8'); },
  interrogacion: (l, x, y) => { l.mapa(x, y, ['................', '................', '.....######.....', '....##....##....', '..........##....', '.........##.....', '........##......', '.......##.......', '.......##.......', '................', '.......##.......', '.......##.......', '................', '................', '................', '................'], { '#': '#a8a838' }); },
  mano: (l, x, y) => { l.mapa(x, y, ['................', '....#.#.#.......', '...#s#s#s#......', '...#s#s#s#.#....', '...#s#s#s##s#...', '...#sssss#s#....', '...#ssssssss#...', '...#sssssss#....', '....#sssss#.....', '.....#####......', '................', '................', '................', '................', '................', '................'], { '#': NEGRO, s: '#f8c090' }); },
  cartera: (l, x, y) => { l.rect(x + 3, y + 5, 10, 7, NEGRO); l.rect(x + 4, y + 6, 8, 5, '#805030'); l.rect(x + 8, y + 7, 4, 2, '#c8a048'); },
  bolsa: (l, x, y) => { l.circulo(x + 8, y + 9, 6, NEGRO); l.circulo(x + 8, y + 9, 5, '#38a8c8'); l.rect(x + 6, y + 1, 4, 3, NEGRO); l.mini(x + 7, y + 7, '$', '#f8f8f8'); },
  pucio: (l, x, y) => { l.mapa(x, y, ['................', '..##........##..', '.#bb#......#bb#.', '.#bbb######bbb#.', '..#bbbbbbbbbb#..', '..#b#bbbbbb#b#..', '..#bbbbbbbbbb#..', '..#bbbb##bbbb#..', '...#bbb##bbb#...', '...#b#wwww#b#...', '....#w#ww#w#....', '.....######.....', '................', '................', '................', '................'], { '#': NEGRO, b: '#9858c8', w: '#f8f8f8' }); },
  colmillo: (l, x, y) => { l.mapa(x, y, ['................', '................', '................', '................', '......####......', '......#ww#......', '......#ww#......', '......#ww#......', '.......#w#......', '.......#w#......', '........#.......', '................', '................', '................', '................', '................'], { '#': NEGRO, w: '#f8f8f8' }); },
  huella: (l, x, y) => { l.circulo(x + 8, y + 10, 3, '#9858c8'); l.rect(x + 4, y + 4, 2, 2, '#9858c8'); l.rect(x + 7, y + 3, 2, 2, '#9858c8'); l.rect(x + 10, y + 4, 2, 2, '#9858c8'); },
  nopal_chico: (l, x, y) => { l.rect(x + 6, y + 8, 4, 6, NEGRO); l.rect(x + 7, y + 9, 2, 4, '#38a038'); l.rect(x + 5, y + 14, 6, 2, '#a85818'); },
  nopal_medio: (l, x, y) => { l.circulo(x + 8, y + 9, 5, NEGRO); l.circulo(x + 8, y + 9, 4, '#38a038'); l.px(x + 6, y + 8, NEGRO); l.px(x + 10, y + 10, NEGRO); l.rect(x + 4, y + 14, 8, 2, '#a85818'); },
  nopal_grande: (l, x, y) => { l.circulo(x + 8, y + 8, 7, NEGRO); l.circulo(x + 8, y + 8, 6, '#38a038'); l.circulo(x + 3, y + 4, 3, NEGRO); l.circulo(x + 3, y + 4, 2, '#38a038'); for (const [a, b] of [[6, 6], [10, 9], [7, 11], [11, 5], [3, 3]]) l.px(x + a, y + b, '#f8f8f8'); },
  espina: (l, x, y) => { l.rect(x + 7, y + 6, 2, 4, '#f8f8f8'); l.rect(x + 6, y + 7, 4, 2, '#f8f8f8'); l.px(x + 7, y + 7, NEGRO); },
  pluma: (l, x, y) => { l.mapa(x, y, ['................', '................', '.......#........', '......#o#.......', '.....#ooo#......', '.....#oto#......', '.....#oto#......', '.....#oto#......', '......#t#.......', '.......t........', '.......t........', '.......t........', '................', '................', '................', '................'], { '#': NEGRO, o: '#a87848', t: '#f8f8f8' }); },
  pabo: (l, x, y) => { l.circulo(x + 8, y + 10, 5, NEGRO); l.circulo(x + 8, y + 10, 4, '#a87848'); l.circulo(x + 8, y + 5, 3, NEGRO); l.circulo(x + 8, y + 5, 2, '#a87848'); l.px(x + 8, y + 4, NEGRO); l.rect(x + 10, y + 5, 2, 1, '#e02818'); l.rect(x + 9, y + 7, 1, 3, '#e02818'); },
  generico: (l, x, y, c) => { l.circulo(x + 8, y + 8, 5, NEGRO); l.circulo(x + 8, y + 8, 4, c); },
};
const PROYECTILES_EXTRA = { gonshalom: ['estrella'] };

const COLORES = {
  jugador: '#e02818', benji: '#3858c8', estudiante: '#58a048',
  el_zanahorio: '#f87818', chichon: '#a86838', gonz_tsundere: '#f878a8', el_camaron: '#f8a898', cono: '#585858',
  gonshalom: '#4878f8', el_esmeraldas: '#38a038', el_tico: '#a8a838', mr_camaron: '#e05858', huevito_cubano: '#f8d838',
  la_negra: '#384858', pucio: '#9858c8', el_peruano: '#c83838', marina: '#38a8c8', pabo: '#a87848',
  romiikun: '#283898', rubi: '#c83838', palbo: '#787878',
};

// ---------------------------------------------------------------- generar
function generarPersonajes() {
  const personajes = datos('personajes.json');
  guardar('jugador/mundo.png', () => spriteMundo(COLORES.jugador));
  guardar('jugador/alma.png', () => {
    const l = new Lienzo(8, 8);
    l.mapa(0, 0, ['.##.##..', '#######.', '#######.', '#######.', '.#####..', '..###...', '...#....', '........'], { '#': '#f83800' });
    l.px(1, 1, '#f8f8f8');
    return l;
  });
  for (const n of Object.values(datos('npcs.json'))) if (!n.personaje) guardar(`npcs/${n.sprite}/mundo.png`, () => spriteMundo(COLORES[n.sprite] || '#888888'));
  for (const [id, p] of Object.entries(personajes)) {
    const color = COLORES[id] || '#888888';
    guardar(`personajes/${id}/mundo.png`, () => spriteMundo(color));
    guardar(`personajes/${id}/retrato.png`, () => retrato(p.nombre, color, id === 'gonz_tsundere' ? 2 : 1));
    guardar(`personajes/${id}/ataques.png`, () => {
      const l = new Lienzo(64, 32);
      const nombres = Object.entries(p.proyectiles || {}).sort((a, b) => a[1].frame - b[1].frame).map(([n, d]) => [n, d.frame]);
      (PROYECTILES_EXTRA[id] || []).forEach((n, i) => nombres.push([n, i]));
      const usados = new Set();
      for (const [n, frame] of nombres) {
        const x = (frame % 4) * 16, y = Math.floor(frame / 4) * 16;
        (P[n] || ((l, x, y) => P.generico(l, x, y, color)))(l, x, y);
        usados.add(frame);
      }
      if (usados.size === 0) P.generico(l, 0, 0, color);
      return l;
    });
  }
}

function imagenTexto(w, h, lineas, fondo, tinta, marco) {
  const l = new Lienzo(w, h, fondo);
  l.borde(0, 0, w, h, marco); l.borde(1, 1, w - 2, h - 2, marco);
  const y0 = Math.floor((h - lineas.length * 10) / 2);
  lineas.forEach((t, i) => l.texto(Math.floor((w - t.length * 8) / 2), y0 + i * 10, t, tinta));
  return l;
}

function generarImagenes() {
  guardar('imagenes/ice_cube.png', () => imagenTexto(56, 56, ['ICE', 'CUBE', 'TODO', 'POR..'], '#f8f8f8', '#101010', '#585858'));
  guardar('imagenes/saca_100.png', () => imagenTexto(160, 56, ['SACA 100 EN UN', 'EXAMEN EN', 'PELIRROJO'], '#f87818', '#101010', '#f8f8f8'));
  guardar('imagenes/camaron_es_buena.png', () => imagenTexto(160, 56, ['(FOTO DEL', 'CAMARÓN)', '"ES BUENA"'], '#f8a898', '#101010', '#f8f8f8'));
  guardar('items/cartera.png', () => {
    const l = new Lienzo(16, 16);
    l.rect(3, 6, 10, 7, NEGRO); l.rect(4, 7, 8, 5, '#805030'); l.rect(8, 8, 4, 2, '#c8a048');
    return l;
  });
  guardar('items/mollete.png', () => {
    const l = new Lienzo(16, 16);
    l.circulo(8, 9, 6, NEGRO); l.circulo(8, 9, 5, '#d8a048');
    l.rect(4, 8, 9, 2, '#a83818'); l.rect(5, 6, 3, 1, '#a83818');
    return l;
  });
}

function generarUI() {
  const f = fuente8x8;
  const filas = Math.ceil(f.caracteres.length / 16);
  guardar('ui/fuente.png', () => {
    const l = new Lienzo(128, filas * 8);
    [...f.caracteres].forEach((ch, i) => l.texto((i % 16) * 8, Math.floor(i / 16) * 8, ch, '#000000'));
    return l;
  });
  guardar('ui/marco_dialogo.png', () => {
    const l = new Lienzo(24, 24, '#f8f8f8');
    l.borde(1, 1, 22, 22, '#101010'); l.borde(2, 2, 20, 20, '#101010');
    l.borde(4, 4, 16, 16, '#a8a8a8');
    l.rect(5, 5, 14, 14, '#f8f8f8');
    l.rect(8, 8, 8, 8, '#f8f8f8');
    return l;
  });
}

// ---------------------------------------------------------------- tileset y mapa
// 8 paletas de 4 colores como máximo (límite de la GBC para fondos).
const C = {
  pasto: ['#88c070', '#58a048', '#f85858', '#f8f8f8'],
  camino: ['#e8d8a8', '#c8b078', '#a08850', '#706030'],
  arbol: ['#306830', '#58a048', '#183818', '#604020'],
  techo: ['#c84848', '#902828', '#581818', '#f8a0a0'],
  muro: ['#f0e8d8', '#c0b8a8', '#807868', '#404040'],
  puerta: ['#805030', '#583018', '#f0e8d8', '#583018'],
  agua: ['#78b8f8', '#3870c8', '#f8f8f8', '#888888'],
  reja: ['#f8f8f8', '#a8a8a8', '#88c070', '#58a048'],
  letrero: ['#805030', '#583018', '#88c070', '#f0e8d8'],
  arco: ['#c0b8a8', '#807868', '#404040', null],
  colision: ['#c84848', '#581818', null, null],
};
C.flor = C.pasto;
// Cada tile 8x8 se describe con 8 filas de dígitos 0-3 (índice en su paleta de 4 colores).
const T = {
  pasto: ['00000000', '00100000', '01000000', '00000010', '00000100', '00000000', '01000000', '00000000'],
  pasto2: ['00000000', '00000300', '00000000', '01000000', '00100000', '00000000', '00000010', '00000100'],
  flor: ['00000000', '02200000', '23320000', '02200010', '00100000', '00000220', '00000232', '01000022'],
  camino: ['00000000', '00000100', '00000000', '01000000', '00000000', '00000001', '00100000', '00000000'],
  arbol_ai: ['00001111', '00111111', '01111110', '01111011', '11111111', '11011111', '11111111', '11111110'],
  arbol_ad: ['11110000', '11111100', '01111110', '11011110', '11111111', '11111011', '11111111', '01111111'],
  arbol_bi: ['01111111', '01111111', '00111111', '00011122', '00000233', '00000233', '00000233', '00002222'],
  arbol_bd: ['11111110', '11111110', '11111100', '22111000', '33200000', '33200000', '33200000', '22220000'],
  techo: ['22222222', '00010001', '11111111', '00100010', '11111111', '00010001', '11111111', '22222222'],
  muro: ['00000000', '01111110', '01000010', '01000010', '01111110', '00000000', '22222222', '00000000'],
  muro_liso: ['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '22222222', '00000000'],
  puerta_ai: ['33333333', '30000000', '30111111', '30100000', '30100000', '30100000', '30100002', '30100000'],
  puerta_ad: ['33333333', '00000003', '11111103', '00000103', '00000103', '00000103', '20000103', '00000103'],
  puerta_bi: ['30100000', '30100000', '30100000', '30100000', '30100000', '30100000', '30111111', '33333333'],
  puerta_bd: ['00000103', '00000103', '00000103', '00000103', '00000103', '00000103', '11111103', '33333333'],
  agua_ai: ['33333333', '30000000', '30111000', '30000000', '30001110', '30000000', '30110000', '30000000'],
  agua_ad: ['33333333', '00000003', '00011103', '00000003', '01110003', '00000003', '00001103', '00000003'],
  agua_bi: ['30000000', '30011100', '30000000', '30000011', '30120000', '30000000', '30000000', '33333333'],
  agua_bd: ['00000003', '00111003', '00000003', '11000003', '00002103', '00000003', '00000003', '33333333'],
  reja: ['22222222', '00000000', '01001001', '00000000', '00000000', '01001001', '00000000', '22222222'].map(f => f.replace(/1/g, '1')),
  reja_v: ['22000022', '20000002', '00011000', '00011000', '00011000', '00011000', '20000002', '22000022'],
  letrero_a: ['22222222', '21111112', '13333331', '13000031', '13333331', '13000031', '13333331', '11111111'],
  letrero_ad: ['22222222', '21111112', '13333331', '10000331', '13333331', '13003331', '13333331', '11111111'],
  letrero_b: ['22211222', '22211222', '22211222', '22211222', '22211222', '22211222', '22222222', '22222222'],
  arco: ['22222222', '00000000', '11111111', '00000000', '22222222', '33333333', '33333333', '33333333'],
  arco_pilar: ['22222222', '00000000', '11111111', '00000000', '22222222', '33300333', '33300333', '33300333'],
  nopal_ai: ['00000000', '00011100', '00111110', '00121110', '00111110', '00111111', '00011111', '00001111'],
  nopal_ad: ['00000000', '00000000', '00011100', '00111110', '11121110', '11111110', '11111110', '11111100'],
  nopal_bi: ['00001111', '00111111', '01111211', '01111111', '00111111', '00011111', '00000333', '00000333'],
  nopal_bd: ['11110000', '11111100', '12111110', '11111110', '11111100', '11111000', '33300000', '33300000'],
  colision: ['10000001', '01000010', '00100100', '00011000', '00011000', '00100100', '01000010', '10000001'],
};
const TILES = [
  ['pasto', 'pasto'], ['pasto2', 'pasto'], ['flor', 'flor'], ['camino', 'camino'],
  ['arbol_ai', 'arbol'], ['arbol_ad', 'arbol'], ['arbol_bi', 'arbol'], ['arbol_bd', 'arbol'],
  ['techo', 'techo'], ['muro', 'muro'], ['muro_liso', 'muro'],
  ['puerta_ai', 'puerta'], ['puerta_ad', 'puerta'], ['puerta_bi', 'puerta'], ['puerta_bd', 'puerta'],
  ['agua_ai', 'agua'], ['agua_ad', 'agua'], ['agua_bi', 'agua'], ['agua_bd', 'agua'],
  ['reja', 'reja'], ['reja_v', 'reja'],
  ['letrero_a', 'letrero'], ['letrero_ad', 'letrero'], ['letrero_b', 'letrero'],
  ['arco', 'arco'], ['arco_pilar', 'arco'],
  ['nopal_ai', 'arbol'], ['nopal_ad', 'arbol'], ['nopal_bi', 'arbol'], ['nopal_bd', 'arbol'],
  ['colision', 'colision'],
];
const IDX = Object.fromEntries(TILES.map(([n], i) => [n, i + 1])); // gid (firstgid = 1)

function generarTileset(nombreMapa) {
  const filas = Math.ceil(TILES.length / 16);
  const l = new Lienzo(128, filas * 8);
  TILES.forEach(([n, pal], i) => {
    const x0 = (i % 16) * 8, y0 = Math.floor(i / 16) * 8;
    T[n].forEach((fila, y) => [...fila].forEach((d, x) => l.px(x0 + x, y0 + y, C[pal][+d])));
  });
  return l;
}

// Bloques de 16x16 (2x2 tiles): [ai, ad, bi, bd], encima opcional, bloquea?
const BLOQUES = {
  '.': { s: ['pasto', 'pasto2', 'pasto2', 'pasto'] },
  ',': { s: ['flor', 'pasto', 'pasto', 'flor'] },
  '=': { s: ['camino', 'camino', 'camino', 'camino'] },
  'T': { s: ['arbol_ai', 'arbol_ad', 'arbol_bi', 'arbol_bd'], b: true },
  'R': { s: ['techo', 'techo', 'techo', 'techo'], b: true },
  'B': { s: ['muro', 'muro', 'muro_liso', 'muro_liso'], b: true },
  'D': { s: ['puerta_ai', 'puerta_ad', 'puerta_bi', 'puerta_bd'], b: true },
  'W': { s: ['agua_ai', 'agua_ad', 'agua_bi', 'agua_bd'], b: true },
  'F': { s: ['reja_v', 'reja_v', 'reja_v', 'reja_v'], b: true },
  'S': { s: ['letrero_a', 'letrero_ad', 'letrero_b', 'letrero_b'], b: true },
  'A': { s: ['camino', 'camino', 'camino', 'camino'], e: ['arco', 'arco', null, null] },
  'N': { s: ['nopal_ai', 'nopal_ad', 'nopal_bi', 'nopal_bd'], b: true },
};

const CAMPUS = [
  'TTTTTTTTTAATTTTTTTTT',
  'T,,......==......,,T',
  'T.RRRRR..==..RRRRR.T',
  'T.BBDBB..==..BBDBB.T',
  'T...=...S==....=...T',
  'T...=====..=====...T',
  'T,..=....WW....=..,T',
  '=====....WW....=...T',
  'T,..=..........=..,T',
  'T...============...T',
  'T...,....==....,...T',
  'T.FFFF...==...FFFF.T',
  'T.F,,F...==...F,,F.T',
  'T.FFFF...==...FFFF.T',
  'T........==........T',
  'T,,,.....==.....,,,T',
  'T,,,.....==.....,,,T',
  'TTTTTTTTTTTTTTTTTTTT',
];
// Objetos fijos en coordenadas de bloque (16x16). Los Rafamones se colocan según mapas.json
// en los "lugares" de cada mapa (en orden), y el jefe en "lugarJefe".
const OBJETOS_CAMPUS = [
  ['inicio', 9, 12, { direccion: 'arriba' }],
  ['entrada', 9, 1, { id: 'norte', direccion: 'abajo' }],
  ['entrada', 1, 7, { id: 'oeste', direccion: 'derecha' }],
  ['puerta', 9, 0, { destino: 'toluca', entrada: 'sur' }],
  ['puerta', 10, 0, { destino: 'toluca', entrada: 'sur' }],
  ['puerta', 0, 7, { destino: 'casa_palbo', entrada: 'este' }],
  ['npc', 9, 8, { id: 'benji', direccion: 'abajo' }],
  ['npc', 12, 1, { id: 'estudiante', direccion: 'izquierda' }],
  ['cartera', 1, 16, { id: 'campus_1' }],
  ['cartera', 18, 1, { id: 'campus_2' }],
  ['cartera', 7, 3, { id: 'campus_3' }],
  ['cartera', 12, 15, { id: 'campus_4' }],
  ['letrero', 8, 4, { texto: 'CAMPUS METEPEC. Norte: TOLUCA. Sur: MARINA (cuidado).' }],
  ['letrero', 4, 3, { texto: 'EDIFICIO A. Huele a café de máquina.' }],
  ['letrero', 15, 3, { texto: 'BIBLIOTECA. Silencio... o algo así.' }],
];

const TOLUCA = [
  'TTTTTTTTTTTTTTTTTTTT',
  'T,,......,,......,,T',
  'T.RRRRR.....RRRRR..T',
  'T.BBDBB.....BBDBB..T',
  'T....=.......=.....T',
  'T....=========.....T',
  'T,.......==.......,T',
  'T........==........T',
  'T........==========',
  'T...WW...==........T',
  'T...WW...==...,,...T',
  'T........==........T',
  'T.FFFF...==...FFFF.T',
  'T.F,,F...==...F,,F.T',
  'T.FFFF...==...FFFF.T',
  'T........==........T',
  'T,,......==......,,T',
  'TTTTTTTTTAATTTTTTTTT',
];
const OBJETOS_TOLUCA = [
  ['inicio', 9, 15, { direccion: 'arriba' }],
  ['entrada', 9, 16, { id: 'sur', direccion: 'arriba' }],
  ['entrada', 18, 8, { id: 'este', direccion: 'izquierda' }],
  ['puerta', 9, 17, { destino: 'campus_metepec', entrada: 'norte' }],
  ['puerta', 10, 17, { destino: 'campus_metepec', entrada: 'norte' }],
  ['puerta', 19, 8, { destino: 'ccm', entrada: 'oeste' }],
  ['npc', 8, 7, { id: 'cono', direccion: 'abajo' }],
  ['cartera', 2, 1, { id: 'toluca_1' }],
  ['cartera', 17, 16, { id: 'toluca_2' }],
  ['cartera', 12, 10, { id: 'toluca_3' }],
  ['letrero', 4, 3, { texto: 'CAMPUS TOLUCA. Sur: METEPEC. Este: CCM.' }],
];

const CCM = [
  'TTTTTTTTTTTTTTTTTTTT',
  'T,,......,,......,,T',
  'T..RRRRRRRRRRRRRR..T',
  'T..BBBBBBDBBBBBBB..T',
  'T........=.........T',
  'T........=.........T',
  'T,.......=.......,.T',
  'T........=.........T',
  '===================T',
  'T........=.........T',
  'T..WW....=....WW...T',
  'T..WW....=....WW...T',
  'T........=.........T',
  'T.FFFF...=....FFFF.T',
  'T.F,,F...=....F,,F.T',
  'T.FFFF...=....FFFF.T',
  'T,,,.....=.....,,,,T',
  'TTTTTTTTTTTTTTTTTTTT',
];
const OBJETOS_CCM = [
  ['inicio', 2, 8, { direccion: 'derecha' }],
  ['entrada', 1, 8, { id: 'oeste', direccion: 'derecha' }],
  ['puerta', 0, 8, { destino: 'toluca', entrada: 'este' }],
  ['npc', 11, 7, { id: 'rubi', direccion: 'abajo' }],
  ['cartera', 18, 1, { id: 'ccm_1' }],
  ['cartera', 1, 16, { id: 'ccm_2' }],
  ['cartera', 13, 4, { id: 'ccm_3' }],
  ['letrero', 9, 3, { texto: 'CAMPUS CCM. Oeste: TOLUCA.' }],
];

const CASA_PALBO = [
  'TTTTTTTTTTTTTTTT',
  'T,,....RRRR...,T',
  'T......BBDB....T',
  'T........=.....T',
  'T........=..S..T',
  'T,.......=.....T',
  'T........=======',
  'T........,.....T',
  'T...N..........T',
  'T..............T',
  'T,,..........,,T',
  'TTTTTTTTTTTTTTTT',
];
const OBJETOS_CASA_PALBO = [
  ['inicio', 13, 6, { direccion: 'izquierda' }],
  ['entrada', 14, 6, { id: 'este', direccion: 'izquierda' }],
  ['puerta', 15, 6, { destino: 'campus_metepec', entrada: 'oeste' }],
  ['npc', 6, 4, { id: 'palbo', direccion: 'abajo' }],
  ['cartera', 2, 1, { id: 'palbo_1' }],
  ['cartera', 14, 10, { id: 'palbo_2' }],
  ['letrero', 12, 4, { texto: 'CASA DEL PALBO. NO SE ACERQUE AL NOPAL.' }],
  ['letrero', 9, 2, { texto: 'La puerta del PALBO. Adentro se oye ladrar.' }],
];

const MAPAS = {
  campus_metepec: { filas: CAMPUS, objetos: OBJETOS_CAMPUS, lugares: [[2, 4], [17, 4], [13, 10], [6, 15], [17, 8], [3, 10], [16, 12]], lugarJefe: [9, 16] },
  toluca: { filas: TOLUCA, objetos: OBJETOS_TOLUCA, lugares: [[3, 4], [16, 4], [4, 11], [15, 11], [6, 15], [13, 15]], lugarJefe: [12, 7] },
  ccm: { filas: CCM, objetos: OBJETOS_CCM, lugares: [[4, 5], [15, 5], [6, 11], [12, 12], [4, 16], [16, 9]], lugarJefe: [9, 4] },
  casa_palbo: { filas: CASA_PALBO, objetos: OBJETOS_CASA_PALBO, lugares: [[5, 8], [11, 9], [2, 4], [12, 8]], lugarJefe: [9, 3] },
};

function objetosDe(id) {
  const def = MAPAS[id];
  const conf = datos('mapas.json')[id] ?? {};
  const raf = (conf.rafamones ?? []).map((r, i) => {
    const lugar = def.lugares[i];
    if (!lugar) throw new Error(`No hay lugar libre en el mapa ${id} para ${r}: agrega uno en "lugares".`);
    return ['rafamon', lugar[0], lugar[1], { id: r, direccion: 'abajo' }];
  });
  const npcsJ = datos('npcs.json');
  const jefeEsNpc = def.objetos.some(([t, , , p]) => t === 'npc' && npcsJ[p.id]?.personaje === conf.jefe);
  if (conf.jefe && !jefeEsNpc) raf.push(['rafamon', def.lugarJefe[0], def.lugarJefe[1], { id: conf.jefe, direccion: 'arriba' }]);
  return [...def.objetos, ...raf];
}

function generarMapa(nombre, filasBloques, objetos) {
  const anchoB = filasBloques[0].length, altoB = filasBloques.length;
  const w = anchoB * 2, h = altoB * 2;
  const suelo = new Array(w * h).fill(0), encima = new Array(w * h).fill(0), colision = new Array(w * h).fill(0);
  filasBloques.forEach((fila, by) => [...fila].forEach((ch, bx) => {
    const b = BLOQUES[ch];
    if (!b) throw new Error(`Bloque desconocido "${ch}"`);
    const pos = [[0, 0], [1, 0], [0, 1], [1, 1]];
    pos.forEach(([dx, dy], k) => {
      const i = (by * 2 + dy) * w + bx * 2 + dx;
      suelo[i] = IDX[b.s[k]];
      if (b.e && b.e[k]) encima[i] = IDX[b.e[k]];
      if (b.b) colision[i] = IDX.colision;
    });
  }));
  let idObj = 1;
  const objs = objetos.map(([tipo, bx, by, props]) => ({
    id: idObj++, name: props.id || '', type: tipo, x: bx * 16, y: by * 16, width: 16, height: 16, rotation: 0, visible: true,
    properties: Object.entries(props).map(([k, v]) => ({ name: k, type: 'string', value: String(v) })),
  }));
  const capa = (id, name, data) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: w, height: h, opacity: 1, visible: name !== 'colision', data });
  const filasTs = Math.ceil(TILES.length / 16);
  const mapa = {
    type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    infinite: false, width: w, height: h, tilewidth: 8, tileheight: 8, compressionlevel: -1,
    nextlayerid: 5, nextobjectid: idObj,
    layers: [
      capa(1, 'suelo', suelo), capa(2, 'encima', encima), capa(3, 'colision', colision),
      { id: 4, name: 'objetos', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: objs },
    ],
    tilesets: [{
      firstgid: 1, name: nombre, image: `../tilesets/${nombre}.png`, imagewidth: 128, imageheight: filasTs * 8,
      tilewidth: 8, tileheight: 8, columns: 16, tilecount: TILES.length, margin: 0, spacing: 0,
    }],
  };
  return JSON.stringify(mapa, null, 1);
}

generarPersonajes();
generarImagenes();
generarUI();
for (const id of Object.keys(MAPAS)) {
  guardar(`tilesets/${id}.png`, () => generarTileset(id));
  guardarTexto(`mapas/${id}.tmj`, generarMapa(id, MAPAS[id].filas, objetosDe(id)));
}
console.log(creados ? `Placeholders: ${creados} archivo(s) creados en public/assets.` : 'Placeholders: no faltaba ninguno.');
