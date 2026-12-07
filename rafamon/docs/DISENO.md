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

## Los 15 Rafamones

| Personaje | Variación de pelea | Habilidad secreta | Ayuda contra… | Estado |
|---|---|---|---|---|
| **El Zanahorio** *(inicial: ataque)* | Exámenes con "100" que llueven y zanahorias que te persiguen. El meme de Ice Cube **tapa media caja** (esquivas a ciegas). "Saca 100 en pelirrojo" lanza ráfagas de exámenes | **SACA 100:** la zona perfecta de LUCHAR es el doble de ancha por 2 turnos | Rivales con mucho aguante | ✅ |
| **Chichón** *(inicial: defensa)* | El chi-chón **rebota** por la caja y **crece** con cada rebote. Lluvia de chichones. Cabezazos por carriles con aviso | **CABEZA DURA:** −40 % de daño el siguiente turno rival | El Esmeraldas | ✅ |
| **Gonz Tsundere** *(inicial: velocidad)* | Alterna calmado y **ENOJADO**: gruñe, la caja tiembla, pone cara anime y **todo va al doble de rápido** unos segundos. Le avienta "BAKA" | **B-BAKA!:** el siguiente ataque del rival va 30 % más lento | Pucio, Coño | ✅ |
| **El Camarón** | Dice "es buena": suena el audio y sale la imagen. **No hace daño.** Se gana con **ESCUCHAR** en vez de LUCHAR | **ES BUENA:** curas 30 % y tus otras habilidades se recargan 1 turno antes | Peleas largas, Mr. Camarón | ✅ |
| **Coño** | "ok" nasal y laptops directo a tu cara desde los lados. Lluvia de laptops. Laptops por carriles con aviso | **OK.:** durante el siguiente ataque, pulsa **B** para poner **cámara lenta** 3 s (tú te mueves normal) | Pucio, Huevito cubano | ✅ |
| **GonShalom** *(para el final)* | Estrellas de 6 puntas que rebotan; una grande estalla en 6 | **ESCUDO DE DAVID:** bloquea el siguiente golpe | Huevito cubano | pendiente |
| **El Esmeraldas** | A putazos: puños que entran por los lados con aviso, cada vez más rápido | **PUTAZO:** dash del alma con invulnerabilidad breve | La ballena negra (rompe la correa) | pendiente |
| **El Tico** | *Por definir* | *Por definir* | — | pendiente |
| **Mr. Camarón** | "No le hagan edits a mi papá": fotos flotando; las editadas dañan, las originales no. Más fácil si traes al Camarón | **SIN EDITS:** anula el efecto especial del rival un turno | Marina, La ballena negra, El Zanahorio | pendiente |
| **Huevito cubano** | Compra un auto del año: ruge el motor (aviso) y cruza la caja por carriles | **AUTO DEL AÑO:** tu siguiente LUCHAR son 3 barras seguidas | Pabo | pendiente |
| **La ballena negra** | Latigazos en línea con aviso. La **correa** te ata a un punto: solo te mueves en un radio hasta que machacas botones | **CORREA:** el siguiente ataque del rival dura la mitad | El Zanahorio, Gonz Tsundere | pendiente |
| **Pucio** | Se sube a tus brazos: la caja se cierra; luego embestidas que te siguen a la yugular | **MORDIDA:** tu siguiente golpe te cura la mitad del daño que hace | Peleas largas | pendiente |
| **El Peruano** | Se baja los pantalones (aviso) y arroja mojones en parábola que dejan charcos de daño | **MOJÓN BARRERA:** un bloque en la caja absorbe proyectiles un turno | GonShalom, Coño | pendiente |
| **Marina** | Casi no hace daño, pero si sus manos te tocan **te roba un mollete** | **MANO LIGERA:** le robas al rival un mollete o 15 % de su aguante | Huevito cubano, versus | pendiente |
| **Pabo** (pavo) | Te invita a su casa: la caja es su casa, el nopal crece en medio y dispara espinas, y Pabo te empuja hacia él | **CUIDADO NOPAL:** las zonas de daño del siguiente ataque se avisan 1 s antes | El Esmeraldas, La ballena negra | pendiente |

## Mapas

```
            TOLUCA ── CCM
              │
CASA DEL ── CAMPUS
 PALBO      METEPEC
```

- **Campus Metepec** (listo, con placeholders). Personaje de misiones: **COORDI** (placeholder).
  Al oeste, la casa del Palbo; al norte, Toluca. Las dos se abren con misiones del Coordi.
- **Toluca**, **CCM**, **Casa del Palbo**: siguiente fase.

Reparto **provisional** de Rafamones por mapa (tú decides el final):

| Mapa | Rafamones |
|---|---|
| Campus Metepec | Los 2 iniciales que no escojas, El Camarón, Coño |
| Toluca | Huevito cubano, Mr. Camarón, El Esmeraldas, Marina |
| CCM | La ballena negra, Pucio, El Peruano, El Tico, **GonShalom (jefe final)** |
| Casa del Palbo | Pabo |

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
