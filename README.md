# work-space423 · La Taberna

Mi espacio de trabajo en forma de juego 2D. Por ahora es una taberna por la que puedo caminar;
en el futuro la habitarán mis agentes de IA y una puerta llevará a mazmorras para aprender alemán.

Estilo pixel art con casillas de 16x16: el mundo se dibuja a resolución nativa en un lienzo pequeño
y se amplía con un zoom entero sin suavizado, así cada píxel queda nítido.

## Controles

| Acción | Teclado | Móvil |
|---|---|---|
| Moverse | WASD / flechas | Arrastrar el dedo |
| Correr | Shift | Arrastrar más lejos |
| Interactuar | E / Enter | Toque rápido |
| Ver sitios de agentes | G | — |

## Ejecutar en local

No necesita instalación ni compilación: es HTML + JavaScript puro.
Basta con abrir `index.html` en el navegador o servir la carpeta con cualquier servidor estático.
Sin Supabase configurado, la pantalla de entrada solo ofrece «Jugar como invitado».

## Cuentas (register / login) con Supabase

Antes de entrar al juego aparece una pantalla para **crear cuenta** (eliges tu apodo) o **entrar**.
También se puede jugar como invitado (el progreso queda solo en ese navegador).

- Cada cuenta guarda su partida en Supabase (progreso de práctica, tiempo de juego, batallas, dificultad)
  y se sincroniza cada 30 s, al abrir la tabla de clasificación y al salir.
- La tabla de clasificación de la taberna muestra a **todos los jugadores con cuenta**.
- Al crear una cuenta, el progreso de invitado de ese navegador pasa a la cuenta.
- Internamente el apodo se convierte en un email (`apodo@jugadores.ws423.app`); no se envía ningún correo.

### Configuración (una sola vez)

1. Crea un proyecto en [supabase.com](https://supabase.com) (o desde Vercel: *Storage → Create → Supabase*,
   que además crea las variables de entorno en el proyecto).
2. En Supabase: **SQL Editor → New query**, pega el contenido de `supabase/schema.sql` y pulsa **Run**.
3. En Supabase: **Authentication → Sign In / Providers → Email**, desactiva **Confirm email**
   (los emails son internos y nadie podría confirmarlos).
4. En Vercel: **Settings → Environment Variables**, añade `SUPABASE_URL` y `SUPABASE_ANON_KEY`
   (Project Settings → API en Supabase) si la integración no las creó. `api/config.js` se las pasa al navegador.
5. Para probar en local sin Vercel, pega esos dos valores en `src/supabase-config.js`.

La clave *anon* es pública; la seguridad la dan las políticas RLS del esquema
(cada jugador solo puede leer y escribir su propia partida; los perfiles de la tabla son públicos).
Las cifras de la tabla las envía el navegador, así que alguien con conocimientos podría falsear las suyas.

## Estructura

```
index.html        Página y HUD (carga la pantalla de entrada; el juego se carga al entrar)
style.css         Estilos de la interfaz
src/auth.js       Pantalla de register / login, partida en la nube y carga del juego
src/supabase-config.js  URL y clave pública de Supabase para pruebas en local
api/config.js     Función de Vercel que entrega la configuración de Supabase
supabase/schema.sql     Tablas, políticas RLS y trigger para Supabase
src/stats.js      Tiempo de juego y batallas
src/leaderboard.js  Tabla de clasificación de la taberna
src/config.js     Constantes (tamaño del mapa, velocidad, zoom...)
src/gfx.js        Utilidades de pixel art (rectángulos, elipses pixeladas, sprites)
src/input.js      Teclado y joystick táctil
src/character.js  Sprites de personajes 12x15 con animación en 4 direcciones
src/agents.js     Sistema de agentes: sitios por sala y G.Agents.spawn(...)
src/rooms/kit.js      Fábrica de salas, paleta y piezas comunes (puertas, antorchas, plantas...)
src/rooms/taberna.js  Sala: La Taberna (la puerta de abajo lleva al pasillo)
src/rooms/pasillo.js  Sala: El Pasillo; la puerta de la pared izquierda («ÜBEN») abre el menú de práctica
src/rooms/artikel.js  Mazmorra «Artikel» (antigua; ya no tiene puerta, sigue accesible con G.state.goTo('artikel'))
src/data/artikel-words.js  76 sustantivos A1 con artículo, traducción y reglas
src/data/themen.js    Temas de práctica con su vocabulario, frases y respuestas de ejemplo
src/practice.js       Menú de práctica «Üben»: modos Artikel y Schreiben
src/battle.js         Batalla en el Bosque Nevado: enemigos, arco de luz y escritura
src/sfx.js        Sonidos retro con Web Audio (M para silenciar)
src/player.js     Personaje controlable
src/main.js       Bucle del juego, cambio de sala, cámara, iluminación, interacción
```

## Menú de práctica «Üben»

En la pared izquierda del pasillo hay una puerta con un letrero **ÜBEN** («practicar»).
Al cruzarla (o pulsar E delante) no se cambia de sala: se abre un menú con el personaje exhibiéndose a la izquierda
y las opciones a la derecha, con paneles que entran deslizándose y sonidos mecánicos.

- **Artikel**: aparece un sustantivo y eliges *der*, *die* o *das* (teclas 1, 2, 3).
- **Schreiben**: aparece la traducción y escribes la palabra en alemán (los sustantivos, con su artículo).
  Botones para ä ö ü ß, pista letra a letra y avisos de mayúsculas, artículo o ortografía.
- **Wortschatz**: el vocabulario completo del tema, frases útiles (Redemittel) y respuestas de ejemplo.
- Temas: por ahora *«Was gefällt Ihnen an Ihrer Arbeit / Ihrem Studium besonders gut?»* (B1):
  64 sustantivos, 17 verbos, 17 adjetivos y 11 frases.
- Rondas de 10 con repaso espaciado; una palabra está dominada tras 3 aciertos seguidos sin pista.
  El progreso se guarda en `localStorage` (clave `ws423.practice`).
- Para añadir un tema, agrega un objeto a `G.Themen` en `src/data/themen.js`.

## Batalla: Schneewald (Bosque Nevado)

Tras elegir modo y tema en «Üben», eliges arena: **Schneewald · Kampf** o **Ronda tranquila**.
En el bosque, tu héroe se queda quieto junto a un brasero con su **arco de luz**, y goblins y orcos avanzan hacia ti.

- Encima de cada enemigo aparece la palabra en español (en Artikel, el sustantivo alemán).
- **Schreiben**: escribe la palabra en alemán y pulsa Enter (sustantivos con artículo: «das Bett»).
  Se exigen mayúsculas y artículo correctos; para teclados sin diéresis vale ae / oe / ue / ss.
- **Artikel**: escribe der / die / das (o pulsa 1 · 2 · 3) para el enemigo más cercano (marcado en dorado).
  Si fallas, ese enemigo se enfurece y acelera.
- Si fallas no puedes matarlo hasta escribirlo bien. Si te alcanza te quita **20 de vida** (tienes 100),
  ves la respuesta correcta y la palabra vuelve más tarde.
- Dificultades (se recuerda la última elegida):

  | | Fácil | Normal | Difícil |
  |---|---|---|---|
  | Velocidad de los enemigos | lenta | media | rápida |
  | Aparición / a la vez | espaciada, 1-2 | media, 2-3 | seguida, 3-4 |
  | Oleadas | 2 | 3 | 4 |
  | Vida del jefe orco (palabras) | 2 | 3 | 5 |

- Al elegir el tema, **Palabras y progreso** muestra cada palabra con su barra de aciertos seguidos
  (3 sin pista para dominarla; un fallo la devuelve a 0), por separado para Artikel y Schreiben.
- Al final: Sieg / Niederlage, precisión y lista de palabras para repasar. Esc pausa la batalla.
- Los resultados alimentan el mismo repaso espaciado que el resto de la práctica.

## Mazmorra «Artikel» (antigua)

Ya no tiene puerta en el pasillo; su práctica de artículos ahora vive en el menú «Üben».
Aparece un sustantivo con su traducción y hay que pisar la losa correcta: **DER** (azul), **DIE** (roja) o **DAS** (verde).

- Al acertar o fallar se muestra la regla que ayuda a recordarlo (por ejemplo, *-ung → die*).
- Repaso espaciado: las palabras falladas vuelven antes; una palabra está dominada tras 3 aciertos seguidos.
- Rondas de 10 palabras con resumen al final.
- El progreso se guarda en el navegador (`localStorage`, clave `ws423.artikel`).
- El libro del atril resume las reglas principales.

## Salas

Se pasa de una sala a otra cruzando una puerta (se abre sola al acercarte) o pulsando E delante de ella.
Para añadir una sala nueva: crea `src/rooms/<nombre>.js` con `G.Rooms.<nombre> = function () { ... }`,
cárgalo en `index.html` y conéctalo con `room.exit(...)` desde otra sala.

## Añadir un agente (futuro)

```js
G.Agents.spawn({
  id: 'tabernero',
  name: 'Hans',
  seatId: 'barra-tabernero', // pulsa G en el juego para ver los sitios
  greeting: 'Guten Abend! Was darf es sein?',
});
```

## Despliegue

Conectado a Vercel: cada push a `main` se publica automáticamente.
