// Revisa que tus PNG y mapas cumplan el formato de la Game Boy Color que espera el juego.
// Uso: npm run revisar-assets
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PNG } from 'pngjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(raiz, 'public', 'assets');
const datos = (n) => JSON.parse(fs.readFileSync(path.join(raiz, 'src', 'datos', n), 'utf8'));
const personajes = datos('personajes.json');
const npcs = datos('npcs.json');
const patrones = datos('patrones.json');
const juego = datos('juego.json');
const mapasDef = Object.fromEntries(Object.entries(datos('mapas.json')).filter(([k]) => !k.startsWith('_')));

let errores = 0, avisos = 0;
const rel = (r) => path.relative(raiz, r);
const err = (f, m) => { errores++; console.log(`  ✖ ${rel(f)}: ${m}`); };
const aviso = (f, m) => { avisos++; console.log(`  ! ${rel(f)}: ${m}`); };
const ok = (f) => console.log(`  ✔ ${rel(f)}`);

function leer(f) {
  try { return PNG.sync.read(fs.readFileSync(f)); } catch (e) { err(f, 'no es un PNG válido'); return null; }
}
// Colores (como "r,g,b" ajustado a 15 bits) dentro de un rectángulo. Devuelve también si hay semitransparencia.
function colores(png, x0, y0, w, h) {
  const set = new Set(); let semi = false, transparente = false;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const i = (y * png.width + x) * 4;
    const a = png.data[i + 3];
    if (a === 0) { transparente = true; continue; }
    if (a < 255) semi = true;
    set.add(`${png.data[i] >> 3},${png.data[i + 1] >> 3},${png.data[i + 2] >> 3}`);
  }
  return { set, semi, transparente };
}
function tamano(f, png, opciones) {
  if (!opciones.some(([w, h]) => png.width === w && png.height === h)) {
    err(f, `mide ${png.width}x${png.height}; debe medir ${opciones.map(([w, h]) => `${w}x${h}`).join(' o ')}`);
    return false;
  }
  return true;
}
// Sprites: cada cuadro de 16x16 con máximo 3 colores + transparente.
function revisarSprite(f, tamanos, cuadro = 16, maxColores = 3) {
  if (!fs.existsSync(f)) { err(f, 'no existe'); return; }
  const png = leer(f); if (!png || !tamano(f, png, tamanos)) return;
  let bien = true;
  for (let y = 0; y < png.height; y += cuadro) for (let x = 0; x < png.width; x += cuadro) {
    const c = colores(png, x, y, Math.min(cuadro, png.width - x), Math.min(cuadro, png.height - y));
    if (c.semi) { err(f, `el cuadro en (${x},${y}) tiene pixeles semitransparentes; usa solo opaco o transparente`); bien = false; }
    if (c.set.size > maxColores) { err(f, `el cuadro en (${x},${y}) usa ${c.set.size} colores; máximo ${maxColores}${maxColores === 3 ? ' + transparente' : ''}`); bien = false; }
  }
  if (bien) ok(f);
}
// Fondos: cada tile de 8x8 con máximo 4 colores; máximo 8 paletas distintas.
function revisarFondo(f, maxPaletas = 8) {
  const png = leer(f); if (!png) return;
  if (png.width % 8 || png.height % 8) { err(f, `mide ${png.width}x${png.height}; ancho y alto deben ser múltiplos de 8`); return; }
  let bien = true;
  const paletas = [], conjuntos = [];
  for (let y = 0; y < png.height; y += 8) for (let x = 0; x < png.width; x += 8) {
    const c = colores(png, x, y, 8, 8);
    const n = c.set.size + (c.transparente ? 1 : 0);
    if (n > 4) { err(f, `el tile en (${x},${y}) usa ${n} colores; máximo 4 por tile de 8x8`); bien = false; }
    if (c.semi) { err(f, `el tile en (${x},${y}) tiene semitransparencias`); bien = false; }
    if (c.set.size) conjuntos.push(c.set);
  }
  // Agrupa los tiles en paletas de 4 colores (empacado voraz: de los tiles con más colores a los de menos).
  conjuntos.sort((a, b) => b.size - a.size);
  for (const cj of conjuntos) {
    const p = paletas.find((p) => new Set([...p, ...cj]).size <= 4);
    if (p) cj.forEach((k) => p.add(k)); else paletas.push(new Set(cj));
  }
  if (paletas.length > maxPaletas) { aviso(f, `parece usar ${paletas.length} paletas de 4 colores distintas (la GBC permite ${maxPaletas}). Intenta reutilizar combinaciones de colores.`); bien = false; }
  if (bien) ok(f);
}

console.log('\nJugador y NPCs');
revisarSprite(path.join(assets, 'jugador/mundo.png'), [[48, 64]]);
revisarSprite(path.join(assets, 'jugador/alma.png'), [[8, 8]], 8);
for (const [id, n] of Object.entries(npcs)) if (!n.personaje) revisarSprite(path.join(assets, `npcs/${n.sprite}/mundo.png`), [[48, 64]]);

console.log('\nPersonajes');
for (const id of Object.keys(personajes)) {
  revisarSprite(path.join(assets, `personajes/${id}/mundo.png`), [[48, 64]]);
  const r = path.join(assets, `personajes/${id}/retrato.png`);
  if (!fs.existsSync(r)) err(r, 'no existe');
  else {
    const png = leer(r);
    if (png && tamano(r, png, [[56, 56], [112, 56]])) {
      let bien = true;
      for (let x = 0; x < png.width; x += 56) {
        const c = colores(png, x, 0, 56, 56);
        if (c.semi) { err(r, 'tiene semitransparencias'); bien = false; }
        if (c.set.size + (c.transparente ? 1 : 0) > 4) { err(r, `el cuadro ${x / 56 + 1} usa ${c.set.size + (c.transparente ? 1 : 0)} colores (contando transparente); máximo 4`); bien = false; }
      }
      if (bien) ok(r);
    }
  }
  const a = path.join(assets, `personajes/${id}/ataques.png`);
  if (fs.existsSync(a)) revisarSprite(a, [[64, 32]]);
}

console.log('\nÍtems e interfaz');
for (const f of ['items/cartera.png', 'items/mollete.png']) revisarSprite(path.join(assets, f), [[16, 16]]);
{
  const f = path.join(assets, 'ui/marco_dialogo.png');
  const png = leer(f); if (png && tamano(f, png, [[24, 24]])) ok(f);
  const g = path.join(assets, 'ui/fuente.png');
  const pf = leer(g); if (pf) { if (pf.width !== 128 || pf.height % 8) err(g, 'debe medir 128 de ancho y alto múltiplo de 8'); else ok(g); }
}

console.log('\nImágenes especiales');
const esperadas = new Map();
for (const p of Object.values(patrones)) for (const paso of p.pasos) if (paso.primitiva === 'imagen') {
  const [, , fw, fh] = paso.rect ?? [0, 0, 1, 1];
  const t = paso.zona === 'superior' ? [160, 56] : [Math.round(fw * (p.caja?.ancho ?? juego.caja.ancho)), Math.round(fh * (p.caja?.alto ?? juego.caja.alto))];
  esperadas.set(paso.imagen, t);
}
for (const [n, [w, h]] of esperadas) {
  const f = path.join(assets, `imagenes/${n}.png`);
  if (!fs.existsSync(f)) { err(f, 'no existe'); continue; }
  const png = leer(f); if (!png) continue;
  if (png.width > w || png.height > h) aviso(f, `mide ${png.width}x${png.height}; el espacio donde se muestra es de ${w}x${h} (se recorta)`);
  revisarFondo(f);
}

console.log('\nMapas y tilesets');
for (const [id, m] of Object.entries(mapasDef)) {
  const f = path.join(assets, 'mapas', m.archivo);
  if (!fs.existsSync(f)) { (m.disponible === false ? aviso : err)(f, m.disponible === false ? 'todavía no existe (mapa marcado como no disponible)' : 'no existe'); continue; }
  let tmj;
  try { tmj = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { err(f, 'no es JSON válido. Exporta desde Tiled como "JSON map files (*.tmj)"'); continue; }
  let bien = true;
  if (tmj.tilewidth !== 8 || tmj.tileheight !== 8) { err(f, 'el tamaño de tile debe ser 8x8'); bien = false; }
  if (tmj.width % 2 || tmj.height % 2) { err(f, 'ancho y alto (en tiles) deben ser pares'); bien = false; }
  const capas = tmj.layers.map((l) => l.name);
  for (const c of ['suelo', 'colision', 'objetos']) if (!capas.includes(c)) { err(f, `falta la capa "${c}"`); bien = false; }
  for (const l of tmj.layers) if (l.compression) { err(f, `la capa "${l.name}" está comprimida; usa formato CSV`); bien = false; }
  for (const ts of tmj.tilesets) {
    if (ts.source) { err(f, `el tileset "${ts.source}" es externo; activa "Embed tilesets" al exportar`); bien = false; continue; }
    const img = path.resolve(path.dirname(f), ts.image);
    if (!fs.existsSync(img)) { err(f, `no existe el tileset ${ts.image}`); bien = false; }
    else revisarFondo(img);
  }
  const tipos = ['inicio', 'entrada', 'npc', 'rafamon', 'cartera', 'puerta', 'letrero'];
  const objetos = tmj.layers.filter((l) => l.type === 'objectgroup').flatMap((l) => l.objects);
  if (!objetos.some((o) => (o.type || o.class) === 'inicio') && id === juego.mapaInicial) { err(f, 'falta un objeto "inicio"'); bien = false; }
  for (const o of objetos) {
    const tipo = o.type || o.class;
    const props = Object.fromEntries((o.properties || []).map((p) => [p.name, p.value]));
    if (!tipos.includes(tipo)) { aviso(f, `objeto con tipo "${tipo}" desconocido (válidos: ${tipos.join(', ')})`); continue; }
    if (tipo === 'rafamon' && !personajes[props.id]) { err(f, `rafamon con id "${props.id}" no existe en personajes.json`); bien = false; }
    if (tipo === 'npc' && !npcs[props.id]) { err(f, `npc con id "${props.id}" no existe en npcs.json`); bien = false; }
    if (tipo === 'puerta' && !mapasDef[props.destino]) { err(f, `puerta con destino "${props.destino}" no existe en mapas.json`); bien = false; }
    if (['rafamon', 'npc', 'cartera'].includes(tipo) && !props.id) { err(f, `un objeto "${tipo}" no tiene la propiedad "id"`); bien = false; }
    if (o.x % 16 || o.y % 16) aviso(f, `el objeto "${tipo}" ${props.id ?? ''} no está alineado a la rejilla de 16x16 (x=${o.x}, y=${o.y})`);
  }
  const colocados = objetos.filter((o) => (o.type || o.class) === 'rafamon').map((o) => (o.properties || []).find((p) => p.name === 'id')?.value);
  // un NPC con "personaje" (p. ej. COÑO) también cuenta como ese Rafamón
  for (const o of objetos) if ((o.type || o.class) === 'npc') { const idN = (o.properties ?? []).find((p) => p.name === 'id')?.value ?? o.name; if (npcs[idN]?.personaje) colocados.push(npcs[idN].personaje); }
  for (const r of [...(m.rafamones ?? []), ...(m.jefe ? [m.jefe] : [])]) if (!colocados.includes(r)) { err(f, `"${r}" está en mapas.json > ${id} pero no tiene objeto "rafamon" en el mapa`); bien = false; }
  for (const r of colocados) if (![...(m.rafamones ?? []), m.jefe].includes(r)) aviso(f, `"${r}" está colocado en el mapa pero no aparece en mapas.json > ${id} > rafamones`);
  if (bien) ok(f);
}

console.log(`\n${errores ? `✖ ${errores} error(es)` : '✔ Sin errores'}${avisos ? `, ${avisos} aviso(s)` : ''}.\n`);
process.exit(errores ? 1 : 0);
