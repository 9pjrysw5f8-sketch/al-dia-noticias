# Rafamón: ¡Atrápalos a todos!

RPG de exploración y colección estilo **Pokémon Crystal** (Game Boy Color), con peleas
estilo **Undertale**: tu alma esquiva ataques dentro de una caja. Un juego de broma entre
amigos.

> **Estado: prototipo jugable.** Los 4 mapas están conectados, con placeholders.
> Campus Metepec se puede completar de principio a fin, terminando con MARINA. Hay
> **11 de 16 peleas** listas: El Zanahorio, Chichón, Gonz Tsundere, El Camarón, Coño,
> Romiikun, Mr. Camarón, Marina, Pucio, Pabo y El Tico (este con un ataque placeholder).
> Metepec y la casa del Palbo se pueden completar. Falta: las peleas de GonShalom,
> La negra, El Esmeraldas, Huevito cubano y El Peruano, y el modo versus.

- [Formato de assets (cómo dibujar y entregar)](docs/ASSETS.md)
- [Diseño: peleas, habilidades, mapas, versus](docs/DISENO.md)

---

## Jugar sin instalar nada

`npm run archivo` crea **`dist/rafamon.html`**: el juego completo en un solo archivo.
Ábrelo con doble clic en cualquier navegador de computadora (Chrome, Edge, Firefox, Safari).
Se puede mandar por WhatsApp o correo como archivo y funciona igual.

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

**Con control (mando):** conéctalo por USB o Bluetooth y presiona cualquier botón; arriba aparece
"CONTROL CONECTADO". Funcionan los de Xbox, PlayStation, Switch Pro y casi cualquiera que el
navegador reconozca. El navegador no deja sonar el audio hasta que haces **un clic o tocas una
tecla** una vez (los botones del control no cuentan): en la pantalla de título lo recuerda.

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
| `mapas.json` | Mapas: archivo de Tiled, música, personaje de misiones, quién está en cada mapa, pelea final y cómo se desbloquea |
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
   - Opcional: `"debilidades"` dentro de `pelea`. Si traes en tu equipo a uno de esos
     Rafamones, el rival se pone nervioso y ataca más lento toda la pelea:
     `"debilidades": { "el_camaron": { "velocidad": 0.8, "texto": "MR. CAMARÓN se calma..." } }`
   - Opcional: `dialogos.bloqueado`. Es lo que dice si todavía no puedes pelear con él
     (por ejemplo, si es el jefe del mapa). Acepta `{faltan}` y `{lista}`.
   - En `proyectiles`, `"brilla": true` hace que ese proyectil se vea aun en la oscuridad.
   - Mientras no esté lista su pelea, pon `"pendiente": true`.
2. Dibuja sus 3 PNG en `public/assets/personajes/<id>/` (ver ASSETS.md).
3. Agrégalo a la lista `rafamones` de su mapa en `mapas.json` (o como `jefe`).
4. Ponlo en el mapa: en Tiled, un objeto con clase `rafamon` y propiedad `id`.
   `npm run revisar-assets` te avisa si falta colocarlo.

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
| `oscuridad` | La pantalla se oscurece: solo ves un círculo de luz alrededor de tu alma | `duracion`, `radio` (pixeles de luz), `destellos` (cada cuántos segundos se ve todo un instante; 0 = nunca), `destello` (cuánto dura) |
| `encoger` | La caja se cierra (tu alma queda en un espacio más chico) y al final se vuelve a abrir | `rect` ([x, y, ancho, alto] en fracciones de la caja), `duracion`, `transicion` (segundos que tarda en cerrarse/abrirse), `sonido` |
| `persecucion` | Proyectiles que **te siguen** un rato y luego siguen derecho. Giran poco a poco: se esquivan haciéndose a un lado en el último momento | `sprite`, `cantidad`, `intervalo`, `velocidad`, `giro` (grados por segundo), `sigue` (segundos que te persiguen), `desde` (`arriba`/`abajo`/`izquierda`/`derecha`/`lados`/`bordes`) |
| `obstaculo` | Algo quieto dentro de la caja que hace daño si lo tocas (el nopal). Con varios `sprites`, crece: pasa al siguiente cada `crece` segundos | `sprites`, `origen` ([x, y] en fracciones), `crece`, `duracion`, `dano` |
| `empuje` | Te jala hacia un punto (Pabo te avienta al nopal). Te puedes resistir moviéndote al lado contrario | `origen`, `fuerza` (pixeles por segundo; negativa = te aleja), `duracion`, `sonido` |
| `sonido` | Reproduce un efecto | `sonido` |

`dano` multiplica el daño del golpe (por defecto 1). Con `"dano": 0` el proyectil es
decorativo y no hace daño.

`"roba": "mollete"` en un paso hace que esos proyectiles **te roben** un mollete en lugar
de hacerte daño. Si ya no tienes molletes, sí te hacen daño. Al vencer al ladrón te
devuelve lo robado. Si huyes o pierdes, se lo queda.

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
| `anular_especial` | `turnos`: el rival no usa imágenes, oscuridad, enojo, robos, cierres de caja ni empujones |
| `despistar_rival` | `turnos`: los disparos dirigidos (`apuntado`) ya no apuntan a tu alma |
| `robar_rival` | `porcentaje`: le robas un mollete al rival; si no te cabe, le quitas ese % de aguante |
| `aviso_extra` | `segundos`, `turnos`: los carriles y zonas de daño del rival se avisan más temprano |
| `robar_vida` | `porcentaje`: tu siguiente LUCHAR te cura ese % del daño que hagas |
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

### Mapas: quién está en cada uno, pelea final y orden (`mapas.json`)

```json
"campus_metepec": {
  "nombre": "CAMPUS METEPEC",
  "archivo": "campus_metepec.tmj",
  "musica": "campus",
  "npcMisiones": "benji",
  "rafamones": ["gonz_tsundere", "el_zanahorio", "mr_camaron", "el_tico", "romiikun"],
  "jefe": "marina",
  "orden": "libre"
},
"toluca": {
  ...
  "acceso": { "bandera": "ruta_toluca", "mensaje": "Sin permiso del COORDI no sales a TOLUCA." }
}
```

| Campo | Qué hace |
|---|---|
| `rafamones` | Los personajes de ese mapa |
| `jefe` | La pelea final. Solo se desbloquea cuando venciste a todos los de `rafamones` (el inicial que escogiste ya es tuyo y no cuenta) |
| `orden` | `"libre"`: los peleas en el orden que quieras. `"en_orden"`: hay que vencerlos en el orden de la lista |
| `acceso` | Bandera necesaria para entrar al mapa y lo que se dice si no la tienes. Si no tiene `acceso`, siempre se puede entrar |

**Orden de los mapas:** cada mapa se abre con una bandera (`acceso.bandera`) que da una
misión (`recompensa.desbloquear`). Ahora va así: Metepec → (vencer a todos, incluida Marina) casa del
Palbo → (vencer a Pabo y Pucio) Toluca → (vencer a todos) CCM. Para cambiar el
orden, cambia qué misión da qué bandera.

### Personaje de misiones de cada mapa

En `mapas.json`, `npcMisiones` dice quién da las misiones de ese mapa. En `npcs.json`:

```json
"benji": {
  "nombre": "BENJI",
  "sprite": "benji",
  "misiones": ["elegir_inicial", "primeros_retos", "carteras_campus", "campeon_campus"],
  "dialogos": { "sinMisiones": ["BENJI: Ya hiciste todo."] }
}
```

`sprite` es la carpeta en `public/assets/npcs/`. Si el NPC también es un Rafamón (como COÑO en Toluca), agrega `"personaje": "cono"`: usa el sprite de ese personaje y, cuando ya no falte nadie antes que él, te pregunta si quieres pelear. Las misiones se dan en orden y, al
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
rafamon.pelear('romiikun')   // pelea directa contra un personaje
rafamon.ganar()          // deja al rival actual con 1 de aguante
rafamon.estado()         // ver la partida actual
```

Con `?debug&dios` tu alma no recibe daño.
