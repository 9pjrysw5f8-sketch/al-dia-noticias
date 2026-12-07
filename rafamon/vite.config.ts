import { defineConfig, type Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

// Módulo virtual con la lista de voces (public/assets/audio/voces/*.ogg|mp3) que existen,
// para no pedir al servidor archivos que no están.
function voces(): Plugin {
  const dir = path.resolve(__dirname, 'public/assets/audio/voces');
  const id = 'virtual:voces';
  return {
    name: 'rafamon-voces',
    resolveId: (s) => (s === id ? '\0' + id : null),
    load(s) {
      if (s !== '\0' + id) return null;
      const lista = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(ogg|mp3|wav)$/i.test(f)) : [];
      return `export default ${JSON.stringify(lista)};`;
    },
    configureServer(server) {
      server.watcher.add(dir);
      const recargar = (f: string) => {
        if (!f.startsWith(dir)) return;
        const m = server.moduleGraph.getModuleById('\0' + id);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', recargar);
      server.watcher.on('unlink', recargar);
    },
  };
}

export default defineConfig({
  base: './',
  server: { port: 5173 },
  plugins: [voces()],
});
