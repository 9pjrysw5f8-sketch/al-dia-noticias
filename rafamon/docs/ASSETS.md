# Formato de assets (lo que dibujas tú)

Todo lo que dibujas va en `public/assets/`. Ya hay un **placeholder** (relleno) en cada
archivo con el **tamaño y formato final**: para meter tu dibujo, **reemplaza el archivo con
el mismo nombre** y recarga el navegador. Nada más.

Después de reemplazar, corre:

```bash
npm run revisar-assets
```

Te dice archivo por archivo si algo tiene un tamaño o número de colores incorrecto
(y en qué cuadro o tile exactamente).

> Los placeholders se regeneran solo si falta el archivo. **Nunca sobrescriben tus dibujos.**
> Si borras uno tuyo, al volver a correr `npm run dev` vuelve a aparecer el de relleno.

---

## Reglas generales (Game Boy Color)

| Regla | Valor |
|---|---|
| Pantalla | 160×144 px (se escala ×2, ×3, ×4… en enteros) |
| Tiles de fondo | 8×8 px, **máximo 4 colores por tile** |
| Paletas de fondo por mapa | máximo **8 combinaciones de 4 colores** (32 colores en total) |
| Sprites (personajes, ítems, proyectiles) | cuadros de 16×16, **3 colores + transparente** |
| Transparencia | pixel totalmente transparente (alfa 0). **Nada de semitransparencias** ni bordes suavizados |
| Formato | PNG (indexado o RGBA, los dos sirven) |
| Colores | los que quieras; el juego los ajusta a la profundidad de color de la GBC (15 bits) |
| Nombres | minúsculas, sin espacios ni acentos: `el_zanahorio`, no `El Zanahorio` |

Consejo: dibuja en **Aseprite**, **Pixelorama** (gratis) o **LibreSprite** (gratis) con la
rejilla en 8×8 o 16×16. Apaga el antialias y exporta en PNG al 100 % (sin escalar).

---

## 1. Personajes (Rafamones)

Una carpeta por personaje: `public/assets/personajes/<id>/`

| Archivo | Tamaño | Qué es |
|---|---|---|
| `mundo.png` | **48×64** | Cómo se ve caminando en el mapa |
| `retrato.png` | **56×56** (o **112×56** con 2 cuadros) | Cómo se ve arriba de la caja en la pelea |
| `ataques.png` | **64×32** | Sus proyectiles (estrella, laptop, chichón…) |

### Los dibujos actuales

Los retratos y sprites de los 16 personajes ya están dibujados (pose estándar tipo Pokémon,
usando las fotos solo como referencia). Se generan con código en `herramientas/dibujos/`:

- `personajes.py`: cómo es cada retrato (peinado, lentes, ropa, accesorios, colores).
- `sprites.py`: cómo es cada uno caminando (`DEF` al final del archivo).
- `peinados.py`: los peinados dibujados a mano, pixel por pixel.

Para rehacerlos después de un cambio: `python3 herramientas/dibujos/generar.py <id>`
(necesita Pillow: `pip install pillow`). **Ojo:** eso sobrescribe `retrato.png` y `mundo.png`
de ese personaje. Si un día reemplazas uno a mano, ya no lo regeneres.

### `mundo.png` (48×64)

Cuadros de 16×16. **Columnas:** quieto, paso A, paso B. **Filas:** abajo, arriba, izquierda, derecha.

```
        quieto   paso A   paso B
abajo   [16x16]  [16x16]  [16x16]
arriba  [16x16]  [16x16]  [16x16]
izq.    [16x16]  [16x16]  [16x16]
der.    [16x16]  [16x16]  [16x16]
```

Cada cuadro: 3 colores + transparente. El personaje se dibuja 4 px más arriba de su
casilla (como en Pokémon), así que deja la parte de los pies abajo del cuadro.

### `retrato.png` (56×56, o 112×56)

Mismo tamaño que los sprites frontales de Pokémon en GBC. Máximo 4 colores contando el
transparente. Si lo haces de **112×56** (dos cuadros lado a lado), el segundo cuadro se usa
cuando el personaje está **enojado** o en su momento especial (Gonz Tsundere ya lo usa).

### `ataques.png` (64×32)

Hasta **8 proyectiles de 16×16** (4 por fila). El orden lo define `src/datos/personajes.json`
en `"proyectiles"`: `"frame": 0` es el de arriba a la izquierda, `1` el siguiente, y así;
`"frame": 4` es el primero de la segunda fila.

```
 frame 0 | frame 1 | frame 2 | frame 3
 frame 4 | frame 5 | frame 6 | frame 7
```

La **hitbox** (la zona que hace daño) de cada proyectil también está en `personajes.json`
como `[x, y, ancho, alto]` dentro de su cuadro de 16×16. Si dibujas un proyectil más chico
o más grande, ajusta su hitbox para que sea justo.

Lo que usa cada personaje hoy:

| Personaje | frame 0 | frame 1 | frame 2 |
|---|---|---|---|
| el_zanahorio | examen con "100" | zanahoria | — |
| chichon | chichón chico | chichón mediano | chichón grande |
| gonz_tsundere | venita de enojo | "GRR" | "BAKA" |
| el_camaron | nota musical | "ES BUENA" | — |
| cono | laptop | "OK" | — |
| romiikun | pantalón | ojos (brillan en la oscuridad) | cinturón |
| mr_camaron | foto **editada** (sí daña) | foto **original** (no daña) | "NO" |
| marina | mano (roba molletes) | cartera | bolsa |
| el_tico | "?" (placeholder) | — | — |
| pucio | Pucio embistiendo | colmillo | huella |
| pabo | nopal chico | nopal mediano | nopal grande |

Pabo usa 6 cuadros: además de los 3 del nopal, `frame 3` = espina, `frame 4` = pluma y
`frame 5` = Pabo picoteando (segunda fila, segundo cuadro). El nopal crece del 0 al 2, así
que dibújalo cada vez más grande en el mismo lugar.

Ojo con Mr. Camarón: la gracia es distinguir de un vistazo la foto editada (daña) de la
original (no daña). Que se diferencien bien.

Ids de los 16 personajes: `gonshalom`, `gonz_tsundere`, `chichon`, `el_zanahorio`,
`el_esmeraldas`, `el_tico`, `el_camaron`, `mr_camaron`, `huevito_cubano`,
`la_negra`, `pucio`, `el_peruano`, `cono`, `marina`, `pabo`, `romiikun`.

---

## 2. Jugador y NPCs

| Archivo | Tamaño | Qué es |
|---|---|---|
| `jugador/mundo.png` | 48×64 | Rafa caminando (mismo formato que arriba) |
| `jugador/alma.png` | 8×8 | El corazón que esquiva en las peleas |
| `npcs/benji/mundo.png` | 48×64 | BENJI, profe de física: misiones en Campus Metepec (dibujado) |
| `npcs/rubi/mundo.png` | 48×64 | RUBÍ (El Esmeraldas humano): misiones en Campus CCM (dibujado) |
| `npcs/palbo/mundo.png` | 48×64 | PALBO: misiones en su casa, el secreto opcional (placeholder) |
| — | — | COÑO da las misiones en Toluca y usa su propio sprite `personajes/cono/mundo.png` (campo `"personaje"` en npcs.json) |
| `npcs/estudiante/mundo.png` | 48×64 | NPC de relleno |

Cuando definas quién da las misiones en cada mapa, crea su carpeta en `npcs/<id>/` con su
`mundo.png` y dalo de alta en `src/datos/npcs.json` (ver README).

---

## 3. Ítems

| Archivo | Tamaño | Qué es |
|---|---|---|
| `items/cartera.png` | 16×16 | La cartera tirada en el mapa |
| `items/mollete.png` | 16×16 | Icono del mollete del Argos (en la mochila) |

---

## 4. Imágenes especiales (memes)

Van en `imagenes/`. Se dibujan tal cual (sin escalar), así que respeta el tamaño:

| Archivo | Tamaño | Dónde sale |
|---|---|---|
| `ice_cube.png` | **56×56** | Tapa la mitad izquierda de la caja en la pelea del Zanahorio |
| `saca_100.png` | **160×56** | Sale en lugar del retrato del Zanahorio ("saca 100 en pelirrojo") |
| `camaron_es_buena.png` | **160×56** | La imagen del Camarón cuando dice "es buena" |

Mismas reglas que los fondos: **4 colores por cada bloque de 8×8**, máximo 8 combinaciones.
Así se veían las fotos en la GBC (piensa en la Game Boy Camera). Si conviertes una foto,
redúcela primero a 4 tonos (en Aseprite: *Sprite > Color Mode > Indexed* con 4 colores).

Regla general para imágenes nuevas: si la imagen sale en la zona `"superior"` mide 160×56;
si sale dentro de la caja, mide lo que ocupe su `"rect"` en `patrones.json`
(la caja mide 112×56). `npm run revisar-assets` te dice el tamaño esperado de cada una.

---

## 5. Voces y sonidos reales (opcional)

`audio/voces/<nombre>.ogg` (también `.mp3` o `.wav`). El nombre es el del efecto en
`src/datos/musica.json`:

| Archivo | Cuándo suena |
|---|---|
| `es_buena.ogg` | El Camarón dice "es buena" |
| `ok.ogg` | Coño dice "ok" con voz nasal |
| `grunido.ogg` | Gonz Tsundere gruñe |
| `ice_cube.ogg` | El meme de Ice Cube |
| `saca_100.ogg` | "Saca 100" del Zanahorio |

Si el archivo existe se usa; si no, suena la versión chiptune. Clips cortos (1–3 s).

---

## 6. Interfaz

| Archivo | Tamaño | Qué es |
|---|---|---|
| `ui/fuente.png` | 128 × (múltiplo de 8) | Fuente de 8×8. El orden de letras está en `src/datos/fuente.json` |
| `ui/marco_dialogo.png` | 24×24 | Marco de las cajas de texto: 9 piezas de 8×8 (esquinas, bordes y centro) |

---

## 7. Mapas

Cada mapa tiene dos archivos:

| Archivo | Qué es |
|---|---|
| `tilesets/<mapa>.png` | Los tiles de 8×8, **128 px de ancho** (16 tiles por fila), alto múltiplo de 8 |
| `mapas/<mapa>.tmj` | El mapa armado en Tiled (formato JSON) |

Nombres: `campus_metepec`, `toluca`, `ccm`, `casa_palbo`. Los 4 ya tienen placeholder
con los personajes colocados según `src/datos/mapas.json`.

### Opción A: con Tiled (recomendado, gratis: https://www.mapeditor.org)

**Lo más fácil es abrir `mapas/campus_metepec.tmj` (el placeholder) en Tiled y repintarlo**:
ya tiene las capas y los objetos correctos. Para un mapa nuevo:

1. *Archivo > Nuevo > Nuevo mapa*: orientación **ortogonal**, formato de capa **CSV**,
   tamaño de patrón (tile) **8×8 px**. Ancho y alto en tiles **pares**
   (el jugador camina en casillas de 16×16 = 2×2 tiles). Una pantalla son 20×18 tiles.
2. *Mapa > Nuevo conjunto de patrones*: elige tu `tilesets/<mapa>.png`, tamaño 8×8,
   y marca **"Incrustar en mapa"** (*Embed in map*).
3. Crea estas capas con **estos nombres exactos**:

| Capa | Tipo | Para qué |
|---|---|---|
| `suelo` | patrones | El piso, paredes, todo lo que va debajo del jugador |
| `encima` | patrones | Lo que tapa al jugador: copas de árboles, techos, arcos |
| `colision` | patrones | Pinta con cualquier tile donde **no** se puede caminar (no se ve en el juego) |
| `objetos` | objetos | Personas, carteras, puertas, letreros… |

4. En la capa `objetos`, pon **rectángulos de 16×16** alineados a casillas pares
   (activa *Ver > Ajustar a la rejilla*). En el campo **Clase** (*Class*) escribe el tipo
   y agrega las **propiedades personalizadas** (texto):

| Clase | Propiedades | Qué hace |
|---|---|---|
| `inicio` | `direccion` (abajo/arriba/izquierda/derecha) | Donde aparece Rafa al empezar |
| `entrada` | `id`, `direccion` | Donde aparece Rafa al llegar desde otro mapa |
| `puerta` | `destino` (mapa), `entrada` (id de la entrada en el otro mapa), opcional `requiere` (bandera) y `mensaje` | Pisarla te lleva a otro mapa |
| `npc` | `id` (de `npcs.json`), `direccion` | Una persona; si es la de misiones, da misiones |
| `rafamon` | `id` (de `personajes.json`), `direccion` | Un personaje que te reta al hablarle |
| `cartera` | `id` (único, p. ej. `toluca_1`) | Cartera con vale por un mollete |
| `letrero` | `texto` | Texto al pulsar A frente a él |

5. Guarda como **`.tmj`** (JSON) en `public/assets/mapas/`. Si tu Tiled guarda `.tmx`,
   usa *Archivo > Exportar como > JSON map files (\*.tmj)*.

### Opción B: sin Tiled

Mándame:
- `<mapa>.png`: el mapa completo dibujado, con ancho y alto múltiplos de 16, y
- `<mapa>_colision.png`: la misma imagen, con **negro** donde no se puede caminar.

Yo lo corto en tiles, armo el tileset y el `.tmj`, y te pregunto dónde van los personajes.
