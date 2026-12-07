# Rafamón: ¡Atrápalos a todos!

RPG de exploración y colección estilo **Pokémon Crystal** (Game Boy Color), con peleas
estilo **Undertale**: tu alma esquiva ataques dentro de una caja. Un juego de broma entre
amigos.

> **Estado: prototipo jugable.** Campus Metepec completo, con el personaje de misiones y la
> elección del Rafamón inicial. Hay 5 peleas: El Zanahorio, Chichón, Gonz Tsundere,
> El Camarón y Coño. También funcionan las carteras con molletes, las 4 dificultades, el
> guardado en 3 ranuras y la música chiptune.
> Falta: Toluca, CCM, la casa del Palbo, los otros 10 personajes y el modo versus.

- [Formato de assets (cómo dibujar y entregar)](docs/ASSETS.md)
- [Diseño: peleas, habilidades, mapas, versus](docs/DISENO.md)

---

## Cómo jugar

### Requisitos (una sola vez)

Instala **Node.js** (versión LTS) desde https://nodejs.org.

### Correr el juego

Abre una terminal en la carpeta `rafamon` y escribe:

```bash
npm install      # solo la primera vez
npm run dev      # abre el juego en el navegador (http://localhost:5173)
```

Mientras `npm run dev` esté corriendo, cualquier cambio a tus dibujos o a los datos se ve
al recargar el navegador (casi siempre se recarga solo).

Para generar una versión que se pueda subir a internet: `npm run build` (queda en `dist/`).

### Controles

| Botón | Teclado (jugador 1) | Mando |
|---|---|---|
| Cruceta | Flechas | Cruceta o palanca |
| A (aceptar, hablar) | **Z** o Espacio | A / ✕ |
| B (cancelar, correr, cámara lenta) | **X**, Retroceso o Esc | B / ○ |
| START (menú) | **Enter** | Start |
| SELECT | Shift | Select |

En el mapa, mantén **B** para correr.

---

## Cómo reemplazar los assets

1. Dibuja tu PNG con el tamaño que dice [docs/ASSETS.md](docs/ASSETS.md).
2. Guárdalo **encima** del placeholder, con el mismo nombre (p. ej.
   `public/assets/personajes/cono/retrato.png`).
3. Corre `npm run revisar-assets` para verificar tamaños y colores.
4. Recarga el navegador.

Los placeholders se generan solos (`npm run placeholders`) y **nunca** sobrescriben un
archivo que ya existe.

---

## Cómo editar el contenido

Todo el contenido vive en `src/datos/` como JSON. **No hay que tocar código.** Al arrancar,
el juego revisa los datos. Si algo está mal escrito, muestra una pantalla de error que dice
qué archivo y qué campo fallaron.

> En JSON: textos entre comillas dobles, comas entre elementos y **sin coma** después del
> último. Si te equivocas, el juego te lo dice.

| Archivo | Qué contiene |
|---|---|
| `juego.json` | Nombre del protagonista, intro, mapa inicial, daño base, velocidad del alma, tamaño de la caja |
| `personajes.json` | Los Rafamones: nombre, diálogos, pelea, proyectiles, habilidad |
| `patrones.json` | Los ataques de cada pelea, armados con "primitivas" |
| `habilidades.json` | Las habilidades secretas |
| `dificultades.json` | Los 4 niveles de dificultad |
| `mapas.json` | Mapas: archivo de Tiled, música y personaje de misiones |
| `npcs.json` | Personas que hablan o dan misiones |
| `misiones.json` | Misiones: objetivo, diálogos y recompensa |
| `items.json` | Mollete del Argos y cartera |
| `musica.json` | Canciones y efectos de sonido chiptune |
| `paletas.json` | Colores de la interfaz y de la pelea |

### Agregar o editar un personaje

1. En `personajes.json` agrega (o edita) su entrada. El id va en minúsculas y sin acentos:

```json
"huevito_cubano": {
  "nombre": "HUEVITO CUBANO",
  "descripcion": "Compra un auto del año y te lo avienta.",
  "habilidad": "auto_del_ano",
  "proyectiles": {
    "auto": { "frame": 0, "hitbox": [1, 4, 14, 9] }
  },
  "pelea": {
    "aguante": 70,
    "musica": "batalla",
    "patrones": ["huevito_carriles", "huevito_lluvia"],
    "frases": ["Me compré otro.", "Del año, papá."]
  },
  "dialogos": {
    "antes": ["HUEVITO CUBANO: ¿Te gusta mi auto?"],
    "vencido": ["HUEVITO CUBANO: Ni modo, me compro otro."],
    "unirse": ["¡HUEVITO CUBANO se unió a tus RAFAMONES!"]
  }
}
```

   - `aguante`: la vida del rival en dificultad Intermedia. Tu golpe normal hace ~12 y el
     perfecto 18; con 60 de aguante son unos 4 o 5 golpes.
   - `patrones`: se usan en orden, uno por turno, y se repiten al final de la lista.
   - `frases`: el rival dice una al azar antes de atacar.
   - Opcional: `"modo": "escuchar"` con `"accion"`, `"textoAccion"` y `"danoAccion"`
     para peleas que no se ganan pegando (como El Camarón).
   - Mientras no esté lista su pelea, pon `"pendiente": true`.
2. Dibuja sus 3 PNG en `public/assets/personajes/<id>/` (ver ASSETS.md).
3. Ponlo en un mapa: en Tiled, un objeto con clase `rafamon` y propiedad `id`.

### Crear o editar un patrón de ataque (`patrones.json`)

Un patrón dura `duracion` segundos y ejecuta `pasos` en el segundo `t`:

```json
"cono_lluvia": {
  "duracion": 6.5,
  "pasos": [
    { "t": 0, "primitiva": "lluvia", "sprite": "laptop", "cantidad": 12, "duracion": 5.5, "velocidad": 40, "desde": "arriba" },
    { "t": 2, "primitiva": "apuntado", "sprite": "laptop", "cantidad": 2, "intervalo": 1.5, "velocidad": 50, "desde": "lados" }
  ]
}
```

Opcional: `"caja": { "ancho": 80, "alto": 56 }` cambia el tamaño de la caja en ese patrón.

Las **velocidades** se miden en pixeles por segundo; la caja mide 112×56 y el alma se
mueve a 50. Las cantidades y velocidades son las de la dificultad Intermedia: las otras
dificultades las multiplican.

| Primitiva | Qué hace | Parámetros |
|---|---|---|
| `lluvia` | Proyectiles que entran desde un borde, repartidos en el tiempo | `sprite`, `cantidad`, `duracion`, `velocidad`, `desde` (arriba/abajo/izquierda/derecha), `dano` |
| `apuntado` | Disparos dirigidos a donde está tu alma | `sprite`, `cantidad`, `intervalo`, `velocidad`, `desde` (lados/bordes/arriba/…) |
| `radial` | Ráfaga en círculo desde un punto | `sprite`, `cantidad`, `velocidad`, `origen` [x, y] de 0 a 1, `repetir`, `intervalo`, `desfase` (grados) |
| `rebote` | Proyectil que rebota en las paredes; puede cambiar de sprite en cada rebote | `sprites` (lista), `cantidad`, `velocidad`, `duracion` |
| `carril` | Avisa un carril (parpadea) y luego lo cruza un proyectil rápido | `sprite`, `lado`, `carriles`, `cantidad`, `intervalo`, `aviso`, `velocidad` |
| `zona` | Avisa un rectángulo y luego hace daño en él | `rect` [x, y, ancho, alto] de 0 a 1, `aviso`, `duracion`, `dano` |
| `imagen` | Muestra una imagen (meme) | `imagen`, `zona` (`caja` o `superior`), `rect` [x, y, ancho, alto] para `caja`, `duracion`, `sonido` |
| `enojo` | Todo va más rápido un rato, la caja tiembla y el retrato cambia al cuadro 2 | `multiplicador`, `duracion`, `sonido` |
| `sonido` | Reproduce un efecto | `sonido` |

`dano` multiplica el daño del golpe (por defecto 1). Con `"dano": 0` el proyectil es
decorativo y no hace daño.

### Habilidades secretas (`habilidades.json`)

```json
"b_baka": {
  "nombre": "B-BAKA!",
  "rafamon": "gonz_tsundere",
  "descripcion": "El rival se avergüenza: su siguiente ataque va 30% más lento.",
  "efecto": "ralentizar_rival",
  "parametros": { "multiplicador": 0.7, "turnos": 1 },
  "recarga": 2,
  "texto": "¡GONZ TSUNDERE gritó B-BAKA! El rival se puso rojo.",
  "sonido": "grunido"
}
```

`recarga` es cuántos turnos pasan antes de poder usarla otra vez.

| Efecto | Parámetros |
|---|---|
| `ventana_perfecta` | `multiplicador`, `turnos`: agranda la zona perfecta de LUCHAR |
| `reducir_dano` | `multiplicador`, `turnos`: multiplica el daño que recibes |
| `ralentizar_rival` | `multiplicador`, `turnos`: velocidad del ataque del rival |
| `curar` | `porcentaje`, `reducirRecargas` |
| `camara_lenta` | `segundos`, `factor`: se activa con B mientras esquivas |
| `pendiente` | Habilidad todavía no programada (sale deshabilitada) |

### Dificultades (`dificultades.json`)

| Campo | Qué ajusta |
|---|---|
| `vidaJugador` | Tu vida |
| `velocidad` | Multiplica la velocidad de los proyectiles |
| `densidad` | Multiplica la cantidad de proyectiles |
| `dano` | Daño por golpe recibido |
| `invulnerabilidad` | Segundos de parpadeo tras un golpe (margen de error) |
| `hitboxAlma` | Tamaño en pixeles de la zona del alma que recibe daño (más chico = más fácil) |
| `aviso` | Multiplica el tiempo de aviso de carriles y zonas |
| `aguanteRival` | Multiplica el aguante de los rivales |
| `ventanaPerfecta` | Ancho en pixeles de la zona perfecta de la barra |
| `velocidadBarra` | Velocidad del cursor de la barra (pixeles/s; la barra mide 128) |
| `curaMollete` | Fracción de vida que cura un mollete (0.5 = 50 %) |
| `molleteEnPelea` | Si se pueden comer molletes en pelea |

### Personaje de misiones de cada mapa

En `mapas.json`, `npcMisiones` dice quién da las misiones de ese mapa. En `npcs.json`:

```json
"coordi": {
  "nombre": "COORDI",
  "sprite": "coordi",
  "misiones": ["elegir_inicial", "primeros_retos", "carteras_campus", "campeon_campus"],
  "dialogos": { "sinMisiones": ["COORDI: Ya hiciste todo."] }
}
```

`sprite` es la carpeta en `public/assets/npcs/`. Las misiones se dan en orden y, al
completar una, se ofrece la siguiente. Para cambiar quién da las misiones, cambia nombre,
sprite y diálogos (o crea otro NPC). Después ponlo en el mapa con un objeto `npc`.
Los NPC que no dan misiones usan `"dialogos": { "hablar": [...] }`.

### Misiones (`misiones.json`)

| `objetivo.tipo` | Campos | Se cumple cuando… |
|---|---|---|
| `elegir_inicial` | `opciones` (3 ids) | Escoges tu Rafamón inicial |
| `vencer` | `cantidad`, `mapa` (o `ids`) | Venciste a esa cantidad de Rafamones del mapa (o de la lista) |
| `vencer_todos` | `mapa` | Venciste a todos los del mapa |
| `recoger_carteras` | `cantidad`, `mapa` | Recogiste esa cantidad de carteras del mapa |

Los diálogos `ofrecer`, `enCurso` y `completar` aceptan `{progreso}` y `{meta}`.
`recompensa` puede dar `items` (`{ "mollete": 1 }`) y `desbloquear` banderas. Las
banderas abren puertas que tengan `requiere` en el mapa.

### Música (`musica.json`)

Cada canción tiene `bpm` y hasta 4 canales, como la Game Boy: `p1` y `p2` (pulso),
`onda` y `ruido`. Las notas se escriben así:

- `C5`, `F#4`, `Bb3`: nota y octava.
- `C5*4`: la nota dura 4 pasos (un paso es 1/4 de pulso).
- `.`: silencio de 1 paso.
- `[ ... ]x4`: repite lo de adentro 4 veces.
- En `ruido`: `k` (bombo), `s` (tarola), `h` (platillo).
- `duty` del pulso: 0.125, 0.25 o 0.5 (cambia el timbre).

En las canciones con bucle, todos los canales deben durar lo mismo. El juego te avisa
si no.

---

## Estructura

```
rafamon/
├─ public/assets/     tus dibujos, mapas y voces
├─ src/datos/         TODO el contenido editable (JSON)
├─ src/motor/         pantalla 160x144, fuente, entrada, audio chiptune, mapas de Tiled, menús
├─ src/batalla/       simulación de la caja tipo Undertale y sus primitivas
├─ src/escenas/       título, mundo, pelea, menús, elección de inicial
├─ src/juego/         partida guardada, misiones, inicio de peleas
├─ herramientas/      generador de placeholders y revisor de assets
└─ docs/              formato de assets y diseño
```

## Para probar rápido (modo debug)

Abre `http://localhost:5173/?debug` y en la consola del navegador (F12):

```js
rafamon.pelear('cono')   // pelea directa contra un personaje
rafamon.ganar()          // deja al rival actual con 1 de aguante
rafamon.estado()         // ver la partida actual
```

Con `?debug&dios` tu alma no recibe daño.
