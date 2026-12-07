# Diseño del juego

## Principio clave

**La destreza del jugador decide la pelea, no la cantidad de Rafamones.**

- **Equipo de máximo 3** Rafamones por pelea (★ en *START > RAFAMONES*). Tener 15 solo da
  más opciones para escoger esos 3.
- **Una acción por turno.** Usar una habilidad **gasta tu turno**: ese turno no atacas.
- Cada habilidad tiene **recarga** (turnos de espera antes de volver a usarla).
- Ninguna habilidad da invencibilidad ni gana sola. Ralentizan, reducen daño, curan un
  poco o te ayudan a atinarle a la barra.
- Los efectos iguales **no se suman**: usar otro igual solo reinicia su duración.
- Tu ataque (LUCHAR) depende solo de qué tan al centro detengas la barra.
- Toda pelea se puede ganar solo con la barra y esquivando, en cualquier dificultad.

## Cómo es una pelea

1. **Tu turno:** `LUCHAR` / `HABIL.` / `OBJETO` / `HUIR`.
   - **LUCHAR:** un cursor cruza una barra; pulsa **A** lo más al centro posible.
     El centro exacto (zona clara) es **golpe perfecto** (×1.5). Lejos del centro haces
     menos daño. Si no pulsas, fallas.
   - **HABIL.:** usas la habilidad secreta de un Rafamón de tu equipo.
   - **OBJETO:** te comes un mollete del Argos (cura).
   - **HUIR:** sales; el rival se queda en el mapa para la revancha.
2. **Turno del rival:** dice una frase y lanza su **patrón**. Tu alma (♥) esquiva dentro
   de la caja con la cruceta. Al recibir un golpe parpadeas un momento (invulnerable).
3. Ganas cuando su **aguante** (barra de arriba) llega a 0. Pierdes si tu vida llega a 0.
4. Tu vida se llena al empezar cada pelea. Los molletes sirven **dentro** de la pelea.

## Mollete del Argos

Cada **cartera** del mapa trae un vale por un mollete. En pelea cura un porcentaje de la vida
según la dificultad (60 / 50 / 40 %). En "No me baño…" no se puede comer en pelea.
Máximo 3 en la mochila (`items.json`).

## Los 16 Rafamones

Apariencia: El Zanahorio es su cara en una zanahoria, El Esmeraldas en una esmeralda y El
Camarón en un camarón. Gonz Tsundere lleva vestido de maid con orejitas de panda. Pucio es un
perro blanco. El Peruano lleva chullo (gorro peruano). Chichón tiene un chichón en la frente.


| Personaje | Variación de pelea | Habilidad secreta | Ayuda contra… | Estado |
|---|---|---|---|---|
| **El Zanahorio** *(inicial: ataque)* | Exámenes con "100" que llueven y zanahorias que te persiguen. El meme de Ice Cube **tapa media caja** (esquivas a ciegas). "Saca 100 en pelirrojo" lanza ráfagas de exámenes | **SACA 100:** la zona perfecta de LUCHAR es el doble de ancha por 2 turnos | Rivales con mucho aguante | ✅ |
| **Chichón** *(inicial: defensa)* | El chi-chón **rebota** por la caja y **crece** con cada rebote. Lluvia de chichones. Cabezazos por carriles con aviso | **CABEZA DURA:** −40 % de daño el siguiente turno rival | El Esmeraldas | ✅ |
| **Gonz Tsundere** *(inicial: velocidad)* | Alterna calmado y **ENOJADO**: gruñe, la caja tiembla, pone cara anime y **todo va al doble de rápido** unos segundos. Le avienta "BAKA" | **B-BAKA!:** el siguiente ataque del rival va 30 % más lento | Pucio, Coño | ✅ |
| **El Camarón** | Dice "es buena": suena el audio y sale la imagen. **No hace daño.** Se gana con **ESCUCHAR** en vez de LUCHAR | **ES BUENA:** curas 30 % y tus otras habilidades se recargan 1 turno antes | Peleas largas, Mr. Camarón | ✅ |
| **Coño** | "ok" nasal y laptops directo a tu cara desde los lados. Lluvia de laptops. Laptops por carriles con aviso | **OK.:** durante el siguiente ataque, pulsa **B** para poner **cámara lenta** 3 s (tú te mueves normal) | Pucio, Huevito cubano | ✅ |
| **GonShalom** *(para el final)* | Estrellas de 6 puntas que rebotan; una grande estalla en 6 | **ESCUDO DE DAVID:** bloquea el siguiente golpe | Huevito cubano | pendiente |
| **El Esmeraldas** | A putazos: puños que entran por los lados con aviso, cada vez más rápido | **PUTAZO:** dash del alma con invulnerabilidad breve | La negra (rompe la correa) | pendiente |
| **El Tico** | *Por definir* (hoy tiene un ataque placeholder para que Metepec se pueda terminar) | *Por definir* | — | placeholder |
| **Mr. Camarón** | "No le hagan edits a mi papá": fotos flotando; las editadas dañan, las originales no. Si traes al Camarón en tu equipo se pone nervioso y ataca 20 % más lento | **SIN EDITS:** anula el efecto especial del rival un turno (imágenes, oscuridad, enojo, robos) | Marina, Romiikun, Gonz Tsundere | ✅ |
| **Huevito cubano** | Compra un auto del año: ruge el motor (aviso) y cruza la caja por carriles | **AUTO DEL AÑO:** tu siguiente LUCHAR son 3 barras seguidas | Pabo | pendiente |
| **La negra** | Latigazos en línea con aviso. La **correa** te ata a un punto: solo te mueves en un radio hasta que machacas botones | **CORREA:** el siguiente ataque del rival dura la mitad | El Zanahorio, Gonz Tsundere | pendiente |
| **Pucio** *(casa del Palbo)* | Se sube a tus brazos: **la caja se cierra** y quedas en un espacio chico mientras caen colmillos y te embiste por carriles. Luego se lanza **a la yugular**: embestidas que **te persiguen** (giran poco a poco, se esquivan haciéndote a un lado al último momento). Si traes a Gonz Tsundere, sus gruñidos lo asustan y va más lento | **MORDIDA:** tu siguiente LUCHAR te cura la mitad del daño que hagas | Peleas largas, rivales que pegan mucho | ✅ |
| **El Peruano** | Se baja los pantalones (aviso) y arroja mojones en parábola que dejan charcos de daño | **MOJÓN BARRERA:** un bloque en la caja absorbe proyectiles un turno | GonShalom, Coño | pendiente |
| **Marina** *(pelea final de Metepec)* | Casi no hace daño, pero si sus manos te tocan **te roba un mollete**. Si la vences te los devuelve; si pierdes o huyes, se los queda | **MANO LIGERA:** le robas al rival un mollete o 15 % de su aguante | Huevito cubano, versus | ✅ |
| **Romiikun** | **Se baja el pantalón y todo se oscurece:** la pantalla y la caja quedan negras y solo ves un círculo de luz alrededor de tu alma. Es justo porque: tu alma siempre se ve, sus **ojos brillan** en la oscuridad, cada tanto hay un **destello** que deja ver todo, los proyectiles van más lentos que en otras peleas y el círculo es más grande en dificultades fáciles. Tres ataques: apagón (pantalones que caen), destellos (círculo chico pero ves todo cada 1.2 s) y ojos (anillos de ojos brillantes) | **APAGÓN:** durante el siguiente ataque, el rival no te ve: sus disparos dirigidos apuntan a cualquier lado | El Zanahorio y Coño (que apuntan a ti), El Esmeraldas | ✅ |
| **Pabo** (pavo) *(casa del Palbo)* | Te invita a su casa: **el nopal crece** en medio de la caja y dispara espinas, y **Pabo te avienta hacia el nopal** (te jala; te resistes moviéndote al lado contrario). Plumas que caen, zonas de daño con aviso y picotazos. En su casa la caja es más angosta | **CUIDADO NOPAL:** los carriles y zonas de daño del siguiente ataque se avisan 1 s antes | El Esmeraldas, La negra, Coño | ✅ |

## Mapas

```
            TOLUCA ── CCM
              │
CASA DEL ── CAMPUS
 PALBO      METEPEC
```

Los 4 mapas existen con placeholders y están conectados. Cada uno tiene su personaje de
misiones (placeholder): COORDI (Metepec), COORDI TOLUCA, COORDI CCM y CONSERJE (casa del Palbo).

| Mapa | Rafamones | Pelea final | Se abre con |
|---|---|---|---|
| Campus Metepec | Gonz Tsundere, El Zanahorio, Mr. Camarón, El Tico, Romiikun | **Marina** (cuando venciste a los demás) | — |
| Casa del Palbo | Pabo, Pucio | — | Vencer a todo Metepec (incluida Marina) |
| Campus Toluca | GonShalom, La negra, Coño, Chichón | — | Vencer a Pabo y Pucio |
| Campus CCM | El Esmeraldas, El Camarón, Huevito cubano, El Peruano | — | Vencer a todo Toluca |

El inicial que escojas ya es tuyo: no aparece para pelear y no cuenta para desbloquear al
jefe. Todo esto se cambia en `src/datos/mapas.json` (`rafamones`, `jefe`, `orden`, `acceso`):
ver README.

## Modo versus (siguiente fase)

Pantalla dividida: dos cajas lado a lado, los dos esquivan **al mismo tiempo**.

1. Cada jugador escoge 3 Rafamones de su partida guardada (o un "modo fiesta" con todos).
   Esos 3 definen **la pelea que lanza contra el otro** y **las habilidades con que se defiende**.
2. Ronda de ~30 s:
   - Solo uno sobrevive → gana.
   - **Los dos sobreviven** → sube la dificultad (+15 % velocidad y densidad) y se repite.
   - **Los dos caen** → gana quien duró más.
3. Cada pelea lanzada tiene la **misma intensidad máxima**: 15 Rafamones no generan más
   proyectiles que 1, solo más variedad y mejores defensas.

Controles: J1 flechas + Z/X, J2 WASD + F/G, o dos mandos.
