// Arma dist/rafamon.html: el juego completo en UN solo archivo (código + imágenes + mapas + audio),
// para abrirlo con doble clic sin instalar nada. Correr después de `vite build` (npm run archivo).
import fs from 'fs';
import path from 'path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(raiz, 'dist');
const assets = path.join(raiz, 'public', 'assets');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

// 1) Meter el JS y el CSS dentro del HTML
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/g, (_, f) => {
  const js = fs.readFileSync(path.join(dist, f), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">${js}</script>`;
});
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g, (_, f) => `<style>${fs.readFileSync(path.join(dist, f), 'utf8')}</style>`);
if (/src="\.\/assets\//.test(html)) throw new Error('Quedó un script sin empacar');

// 2) Empacar todos los assets
const tipos = { '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const archivos = {};
(function recorrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { recorrer(f); continue; }
    const rel = path.relative(assets, f).split(path.sep).join('/');
    const ext = path.extname(f).toLowerCase();
    if (ext === '.tmj' || ext === '.json') archivos[rel] = fs.readFileSync(f, 'utf8');
    else if (tipos[ext]) archivos[rel] = `data:${tipos[ext]};base64,${fs.readFileSync(f).toString('base64')}`;
  }
})(assets);
const datos = `<script>window.__RAFAMON_ARCHIVOS=${JSON.stringify(archivos).replace(/<\//g, '<\\/')};</script>`;
html = html.replace('<script type="module">', datos + '\n<script type="module">');

const salida = path.join(dist, 'rafamon.html');
fs.writeFileSync(salida, html);
console.log(`Listo: ${path.relative(raiz, salida)} (${(fs.statSync(salida).size / 1024).toFixed(0)} KB, ${Object.keys(archivos).length} archivos empacados)`);
