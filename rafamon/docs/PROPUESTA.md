# Rafamón: ¡Atrápalos a todos! — Propuesta técnica (fase 1)

> **Histórico.** Esta fue la propuesta inicial. Lo que cambió tras tu visto bueno:
> - **Sin modo "mejorado"**: todo se queda fiel a la GBC (sección 8 descartada).
> - **Rafamón inicial** a elegir, como en Pokémon Crystal: El Zanahorio / Chichón / Gonz Tsundere.
> - La **casa del Palbo** se conecta con **Campus Metepec** (no con Toluca).
> - **GonShalom** se guarda para el final.
> - Las voces van en `audio/voces/`, y los formatos vigentes están en [ASSETS.md](ASSETS.md).

> Documento para visto bueno. Nada de código todavía: cuando lo apruebes (o me
> digas qué cambiar) arranco con el prototipo jugable.

---

## 1. Tecnología

**Recomendación: TypeScript + Vite, sin framework (motor propio pequeño).**

| | TS sin framework (recomendado) | Phaser 3 |
|---|---|---|
| Fidelidad GBC (160×144, paletas de 4 colores, escalado entero) | Total: dibujo a un canvas de 160×144 y lo escalo ×N sin suavizado | Posible, pero Phaser está pensado para resoluciones altas; hay que pelear con su cámara, sus fuentes y su escalado |
| Peso / complejidad | ~unos miles de líneas propias, todo entendible | Librería de ~1 MB, mucha API que no usaríamos |
| Mapas de Tiled | Leo el `.tmj` (JSON) directamente, es un formato simple | Lo trae integrado |
| Combate tipo Undertale | Es física trivial (cajas y círculos); no necesita motor | Igual de fácil |
| Sonido chiptune | Sintetizador propio en WebAudio con los 4 canales de la Game Boy (2 pulso, onda, ruido) | Igual, Phaser no ayuda aquí |

Correr en local con **un solo comando**:

```bash
cd rafamon && npm install && npm run dev     # abre http://localhost:5173
```

`npm run build` genera una carpeta estática (`dist/`) que se puede subir a
cualquier hosting gratuito o abrir desde un servidor local.

Controles: teclado (P1: flechas + Z/X/Enter; P2 en versus: WASD + Q/E/Espacio)
y mandos vía Gamepad API (dos mandos para versus).

**Ubicación:** este repo hoy contiene la app de noticias "Al Día". Propongo
poner el juego en una carpeta independiente `rafamon/` (no toca nada de lo
existente). Si prefieres un repo propio, dímelo.

---

## 2. Estructura de carpetas

```
rafamon/
├─ package.json · tsconfig.json · vite.config.ts · index.html
├─ README.md                    cómo correr, reemplazar assets y editar datos
├─ docs/
│  ├─ ASSETS.md                 especificación exacta de entrega (resumen abajo)
│  └─ DISENO.md                 combate, habilidades, sinergias, versus
├─ public/assets/               ← AQUÍ VAN TUS PNG (reemplazas archivo por archivo)
│  ├─ tilesets/                 campus_metepec.png, toluca.png, ccm.png, casa_palbo.png
│  ├─ mapas/                    campus_metepec.tmj, … (exportados de Tiled)
│  ├─ jugador/                  mundo.png, alma.png
│  ├─ personajes/<id>/          mundo.png, retrato.png, ataques.png (uno por personaje)
│  ├─ npcs/<id>/                mundo.png, retrato.png (los que dan misiones)
│  ├─ items/                    cartera.png, mollete.png
│  ├─ imagenes/                 memes y escenas especiales (Ice Cube, "es buena", …)
│  ├─ ui/                       fuente.png, marco_dialogo.png, iconos.png
│  └─ audio/                    voces/*.ogg (opcional: "es buena", "ok" nasal…)
├─ src/
│  ├─ main.ts
│  ├─ motor/                    render 160×144, paletas, input, audio, texto, tilemap, escenas
│  ├─ escenas/                  Titulo, Dificultad, Mundo, Dialogo, Menu, Batalla, Versus
│  ├─ batalla/                  alma, caja, proyectiles, primitivas de patrón, efectos especiales
│  └─ datos/                    ← TODO EL CONTENIDO EDITABLE
│     ├─ personajes.json        stats, diálogos, pelea, habilidad secreta de cada Rafamón
│     ├─ patrones.json          patrones de ataque compuestos de primitivas
│     ├─ habilidades.json       habilidades secretas (efecto, recarga, contra quién sirven)
│     ├─ mapas.json             qué .tmj usa cada mapa, música, NPC de misiones, conexiones
│     ├─ npcs.json              quién da misiones en cada mapa y sus diálogos
│     ├─ misiones.json          objetivos y recompensas
│     ├─ items.json             mollete del Argos, etc.
│     ├─ dificultades.json      los 4 niveles
│     ├─ paletas.json           paletas GBC (y las del modo mejorado)
│     └─ musica.json            canciones en formato tracker de texto
└─ herramientas/
   ├─ generar-placeholders.ts   crea todos los PNG/TMJ de relleno con tamaño final
   └─ revisar-assets.ts         `npm run revisar-assets`: valida tamaños y colores de tus PNG
```

**Contenido 100 % en datos.** Los números, textos, diálogos y la
composición de cada pelea viven en JSON. El código solo aporta un catálogo de
*primitivas* (lluvia de proyectiles, ráfaga radial, zona de daño con aviso,
proyectil que te persigue, láser, embestida, efecto "robar ítem", efecto
"correa", "mostrar imagen + audio", etc.). Un patrón en `patrones.json` se ve
así:

```json
"estrella_judia_lluvia": {
  "duracion": 6,
  "pasos": [
    { "t": 0,   "primitiva": "lluvia",  "sprite": "estrella", "cantidad": 10, "velocidad": 50, "giro": true },
    { "t": 3,   "primitiva": "radial",  "sprite": "estrella", "cantidad": 8,  "desde": "centro_arriba" }
  ]
}
```

Al arrancar, el juego valida los JSON y muestra en pantalla un error claro
(archivo, campo, qué esperaba) si algo está mal escrito.

---

## 3. Formato de assets que espero de ti

Resolución y reglas base (fieles a la GBC):

* **Pantalla:** 160×144 px. Se ve escalada ×3, ×4… siempre en enteros.
* **Tiles de fondo:** 8×8 px, **máximo 4 colores por tile**, máximo 8 paletas
  distintas por mapa (= 32 colores por tileset).
* **Sprites:** 16×16 px, **3 colores + transparente** por sprite (como la GBC).
* **Colores:** RGB normal, sin preocuparte por nada más; el juego los ajusta
  a la profundidad de color de la GBC (15 bits). Transparente = alfa 0
  (no uses semitransparencias).
* **Formato:** PNG (indexado o RGBA, ambos sirven). Nombres en minúsculas, sin
  espacios ni acentos (`el_zanahorio`, no `El Zanahorio`).
* `npm run revisar-assets` te dice si algún PNG tiene tamaño o número de
  colores incorrecto, y en qué tile exactamente.

### 3.1 Mapas (Tiled)

| Cosa | Formato |
|---|---|
| Tileset | `tilesets/<mapa>.png`, ancho **128 px** (16 tiles por fila), alto múltiplo de 8 |
| Mapa | `mapas/<mapa>.tmj` — en Tiled: *Archivo → Exportar como → JSON map files (*.tmj)*, con *"Embed tilesets"* activado |
| Tamaño de tile en Tiled | **8×8** |
| Rejilla de movimiento | 16×16 (2×2 tiles), como Pokémon. El ancho y alto del mapa deben ser **pares** |
| Capas (nombres exactos) | `suelo` (tiles), `encima` (tiles dibujados sobre el jugador: copas de árbol, techos), `colision` (cualquier tile = bloqueado), `objetos` (capa de objetos) |
| Objetos (tipo en el campo *Class*) | `inicio` (donde aparece el jugador), `npc` (propiedad `id`), `rafamon` (propiedad `id`), `cartera` (propiedad `id`), `puerta` (propiedades `destino` y `entrada`), `letrero` (propiedad `texto`) |

Mientras no tengas tus mapas, genero un `.tmj` y un tileset de relleno por
mapa, que puedes abrir en Tiled y repintar encima conservando los objetos.

Si no quieres usar Tiled: también acepto **un PNG del mapa completo** (múltiplo
de 16×16) y yo lo corto en tiles y te genero el `.tmj` con un script; tú solo
me indicas colisiones con una segunda imagen (`<mapa>_colision.png`: negro =
bloqueado).

### 3.2 Personajes

Por cada personaje, carpeta `personajes/<id>/`:

| Archivo | Tamaño | Contenido |
|---|---|---|
| `mundo.png` | **48×64** | Sprite en el mapa. 3 columnas (quieto, paso A, paso B) × 4 filas (abajo, arriba, izquierda, derecha). Cada cuadro 16×16, 3 colores + transparente |
| `retrato.png` | **56×56** (o **112×56** si haces 2 cuadros de animación) | Cómo se ve arriba de la caja en la pelea (mismo tamaño que los sprites frontales de Pokémon en GBC). 4 colores, uno puede ser transparente |
| `ataques.png` | **64×32** | Hasta 8 proyectiles de 16×16 o 32 de 8×8 (estrella, laptop, auto, mojón…). Opcional: si no está, uso el placeholder |

`id` de los personajes: `gonshalom`, `gonz_tsundere`, `chichon`,
`el_zanahorio`, `el_esmeraldas`, `el_tico`, `el_camaron`, `mr_camaron`,
`huevito_cubano`, `la_ballena_negra`, `pucio`, `el_peruano`, `cono`,
`marina`, `pabo`.

Jugador: `jugador/mundo.png` (48×64, igual que arriba) y `jugador/alma.png`
(8×8, el "corazón" que esquiva).

### 3.3 Imágenes especiales y audio

* `imagenes/*.png` a **160×144** (pantalla completa) o **160×96** (encima de
  la caja): meme de Ice Cube, "saca 100 en pelirrojo", foto del Camarón "es
  buena", etc. En modo base se reducen automáticamente a 4 colores; en modo
  mejorado se muestran con todos sus colores.
* `audio/voces/*.ogg` (o `.mp3`): voces cortas opcionales (`es_buena.ogg`,
  `ok_nasal.ogg`, `gruñido_tsundere.ogg`…). Si no existen, uso una voz
  sintetizada tipo chiptune.
* Música y efectos: los genero yo como chiptune en código. Si alguien quiere
  componer, también acepto `.ogg` o un formato de texto tipo tracker
  (documentado en `DISENO.md`).

### 3.4 Interfaz

* `ui/fuente.png`: fuente de 8×8 (yo la hago; reemplazable).
* `ui/marco_dialogo.png`: 24×24, el marco de las cajas (3×3 piezas de 8×8).

---

## 4. Diseño de combate

### Pantalla de pelea (160×144)

```
┌──────────────────────────┐
│  [retrato rival 56×56]   │  ← nombre y barra de aguante del rival
│                          │
│   ┌──────────────────┐   │
│   │   caja de        │   │  ← la caja cambia de tamaño según el patrón
│   │   esquivar  ♥    │   │
│   └──────────────────┘   │
│ HP ████░░  LUCHAR HABIL. │
│            OBJETO  HUIR  │
└──────────────────────────┘
```

### Turno del jugador

* **LUCHAR:** barra de precisión (como Undertale). Daño según qué tan al
  centro detengas la barra → **la habilidad del jugador decide el daño**.
* **HABILIDAD:** usar la habilidad secreta de uno de tus Rafamones.
* **OBJETO:** comerte un mollete del Argos.
* **HUIR:** sales de la pelea (el personaje sigue ahí).

### Turno del rival

Esquivas su patrón durante 5–10 s. Ganas cuando su barra de aguante llega a 0.

### Cómo garantizo que gana la destreza, no la colección

1. **Equipo activo máximo de 3 Rafamones** por pelea. Tener 15 solo te da más
   opciones para elegir esos 3.
2. **Una habilidad por turno, con recarga** (2–4 turnos).
3. Ninguna habilidad da invencibilidad completa ni gana la pelea por sí sola:
   ralentizan, bloquean un golpe, avisan antes, curan un poco.
4. Cada pelea se diseña y prueba primero **sin ninguna habilidad**: siempre
   hay un hueco para esquivar todo.
5. Las bonificaciones no se acumulan (dos efectos de "ralentizar" no se suman).

### Mollete del Argos (ítem de las carteras)

Propuesta: **cura 50 % de la vida**. Variante: si te lo comes *durante* el
turno del rival (botón Select), cura solo 25 % pero te salva en el momento.
Máximo 3 en el inventario (para que no rompan la dificultad). Las carteras
reaparecen al cambiar de mapa… o no, según `items.json`.

---

## 5. Los 15 personajes: variación de pelea y habilidad secreta

| Personaje | Variación de pelea (patrón tipo Undertale) | Habilidad secreta que te da | Contrarresta a… |
|---|---|---|---|
| **GonShalom** | Estrellas de 6 puntas que caen girando y rebotan en las paredes de la caja; luego una gran estrella que estalla en 6 | **Escudo de David:** bloquea el siguiente golpe que recibirías | Huevito cubano (el auto) |
| **Gonz Tsundere** | Alterna "calmado" y "ENOJADO": al enojarse (gruñido + cara anime) la caja tiembla y todo va al doble de rápido unos segundos | **B-baka!:** el rival se avergüenza; su próximo patrón va 30 % más lento | Pucio, Coño |
| **Chichón** | Lanza su chi-chón: un bulto que rebota por la caja y crece con cada rebote | **Cabeza dura:** −40 % daño recibido durante el siguiente turno rival | El Esmeraldas |
| **El Zanahorio** | Pantalla con el meme "todo por ponerla" de Ice Cube que tapa parte de la caja; luego exámenes con "100" vuelan como proyectiles | **Saca 100 en pelirrojo:** la zona perfecta de la barra de LUCHAR es el doble de ancha por 2 turnos | La ballena negra (mucho aguante) |
| **El Esmeraldas** | Pelea a putazos: puños que entran por los lados de la caja con aviso de medio segundo, cada vez más rápido | **Putazo:** dash del alma con 0.3 s de invulnerabilidad (recarga dentro del turno) | La ballena negra (rompe la correa) |
| **El Tico** | *Placeholder:* patrón genérico (ráfaga simple) hasta que definas su habilidad | *Placeholder: "¿?"* | — |
| **El Camarón** | Dice "es buena": suena el audio y sale la imagen. **No hace daño.** Para ganar solo tienes que escucharlo (opción ESCUCHAR en vez de LUCHAR) | **Es buena:** curas 30 % de vida y te inspiras (+1 turno de recarga menos en otra habilidad) | Mr. Camarón |
| **Mr. Camarón** | "No le hagan edits a mi papá": fotos editadas flotan por la caja; las que tienen edit te dañan, las originales no (hay que leerlas rápido). Si tienes al Camarón en tu equipo se calma y su pelea es más corta | **Sin edits:** anula el efecto especial del rival por un turno (no te roban, no te atan, no te tapan la pantalla) | Marina, La ballena negra, El Zanahorio |
| **Huevito cubano** | Compra un auto del año: aparece en un lado de la caja, ruge el motor (aviso) y cruza a toda velocidad; varios carriles al final | **Auto del año:** tu siguiente LUCHAR son 3 barras seguidas | Pabo |
| **La ballena negra** | Látigo: zonas de daño en línea con aviso. Correa: si te alcanza, te ata a un punto y solo te mueves en un radio; machacar botones te suelta | **Correa:** su siguiente patrón dura la mitad | El Zanahorio, Gonz Tsundere |
| **Pucio** | Se sube a tus brazos: las paredes de la caja se cierran; luego se lanza a la yugular con embestidas que te siguen | **Mordida:** tu siguiente golpe cura la mitad del daño que hace | Peleas largas |
| **El Peruano** | Se baja los pantalones (aviso cómico) y arroja mojones en parábola que dejan charcos de daño en el piso de la caja | **Mojón de barrera:** pones un bloque en la caja que absorbe proyectiles durante un turno | GonShalom, Coño |
| **Coño** | "Ok" con voz nasal y laptops volando en línea recta hacia donde estás; luego una lluvia de laptops | **Ok.:** cámara lenta por 3 s, activable mientras esquivas (botón B) | Pucio, Huevito cubano |
| **Marina** | Casi no ataca, pero si te toca una de sus manos **te roba un ítem** (o un turno de habilidad). Hay que esquivar a la ladrona más que al daño | **Mano ligera:** le robas al rival: obtienes un mollete o reduces su aguante 15 % | Huevito cubano, versus |
| **Pabo (pavo)** | Te invita a su casa: la caja es su casa, hay un nopal en medio que crece y dispara espinas, y Pabo te empuja hacia él ("no te acerques al nopal") | **Cuidado con el nopal:** las zonas de daño del siguiente patrón se marcan 1 s antes | El Esmeraldas, La ballena negra |

Todo esto vive en `personajes.json` + `patrones.json` + `habilidades.json`:
cambiar números, textos o el orden de los ataques no requiere tocar código.

---

## 6. Modo versus (local, 2 jugadores)

Propuesta: **pantalla dividida simultánea** (dos cajas lado a lado, 72 px de
ancho cada una).

1. Cada jugador elige 3 Rafamones de su colección. Esos 3 definen **la pelea
   que lanza contra el otro** (sus patrones) y **las habilidades que puede
   usar para defenderse**.
2. Ambos esquivan al mismo tiempo durante la ronda (p. ej. 30 s).
3. Se aplican tus reglas:
   * Solo uno sobrevive → gana ese.
   * **Ambos sobreviven** → sube la dificultad (velocidad y densidad +15 %) y
     se repite.
   * **Ambos caen** → gana quien duró más tiempo (cronómetro visible).
4. Equidad: cada pelea lanzada tiene un **presupuesto de intensidad fijo**, así
   que 15 Rafamones no generan más proyectiles que 1; solo dan más variedad y
   mejores defensas. Con un solo Rafamón también se puede ganar.

Las colecciones se guardan en el navegador (`localStorage`) en 3 ranuras de
partida; para versus cada jugador elige su ranura. También habrá un "modo
fiesta" donde ambos usan colecciones completas, para jugar sin haber jugado
la historia.

---

## 7. Dificultades (`dificultades.json`)

| Parámetro | Sencillo | Intermedio | Difícil | No me baño… |
|---|---|---|---|---|
| Vida del jugador | 30 | 20 | 14 | 6 |
| Velocidad de proyectiles | ×0.75 | ×1 | ×1.25 | ×1.6 |
| Densidad (cantidad) | ×0.7 | ×1 | ×1.3 | ×1.7 |
| Daño por golpe | 2 | 3 | 4 | 3 (con 6 de vida) |
| Invulnerabilidad tras golpe | 1.2 s | 0.9 s | 0.6 s | 0.3 s |
| Hitbox del alma | 4×4 | 5×5 | 6×6 | 6×6 |
| Aviso de zonas de daño | 1.0 s | 0.7 s | 0.5 s | 0.3 s |
| Aguante de los rivales | ×0.7 | ×1 | ×1.3 | ×1.8 |
| Ventana perfecta de LUCHAR | ancha | normal | estrecha | mínima |
| Molletes | curan 60 % | 50 % | 40 % | no se pueden usar en pelea |

Todos los números se ajustan en el JSON.

---

## 8. Modo "mejorado" (opcional, desde Opciones)

La base es 100 % GBC. El modo mejorado (un interruptor) añade, sin perder la
estética:

* Paletas de hasta 16 colores en retratos e imágenes especiales (puedes
  entregar un `retrato_mejorado.png` opcional del mismo tamaño).
* Movimiento sub-pixel a 60 fps (en base, el movimiento va por pasos de pixel
  como en la GBC).
* Efectos: temblor de pantalla, destellos, transiciones de mapa con fundido
  y onda, partículas al golpear.
* Filtro opcional de pantalla LCD de GBC (rejilla de pixeles y colores
  desaturados).
* Pantalla panorámica opcional (240×144) solo en el mundo.

---

## 9. Plan de entregas

1. **(Esta propuesta)** — espero tu visto bueno.
2. **Prototipo:** Campus Metepec + su NPC de misiones, 3 peleas (propongo
   GonShalom, El Camarón y Coño: una de proyectiles, la especial sin daño y
   una con habilidad activa), recolección de Rafamones, selector de
   dificultad, guardado, música, placeholders y `revisar-assets`.
3. **Juego completo:** los 15 personajes, 4 mapas conectados, carteras y
   molletes, misiones de los 4 NPC, modo versus, modo mejorado.
4. **README** completo (se va actualizando desde el prototipo).

---

## 10. Preguntas para ti

1. ¿Va en la carpeta `rafamon/` de este repo o prefieres un repo aparte?
2. **Protagonista:** ¿quién eres en el juego? (Placeholder: "Rafa".)
3. **Inicio:** propongo que empieces sin Rafamones y solo con LUCHAR, y que la
   primera pelea del Campus sea fácil (tutorial). ¿O prefieres elegir un
   Rafamón inicial como en Pokémon?
4. **Conexiones entre mapas:** propongo Campus Metepec ↔ Toluca ↔ CCM, y la
   casa del Palbo accesible desde Toluca. ¿Está bien o tienes otra geografía?
5. **¿Qué personaje va en qué mapa?** Si no lo decides, los reparto yo.
6. ¿Te parecen bien las habilidades secretas y el efecto del mollete, o
   quieres cambiar alguna?
