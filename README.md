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

## Estructura

```
index.html        Página y HUD
style.css         Estilos de la interfaz
src/config.js     Constantes (tamaño del mapa, velocidad, zoom...)
src/gfx.js        Utilidades de pixel art (rectángulos, elipses pixeladas, sprites)
src/input.js      Teclado y joystick táctil
src/character.js  Sprites de personajes 12x15 con animación en 4 direcciones
src/agents.js     Sistema de agentes: sitios por sala y G.Agents.spawn(...)
src/rooms/kit.js      Fábrica de salas, paleta y piezas comunes (puertas, antorchas, plantas...)
src/rooms/taberna.js  Sala: La Taberna (la puerta de abajo lleva al pasillo)
src/rooms/pasillo.js  Sala: El Pasillo, con puertas a ambos lados hacia las futuras mazmorras
src/player.js     Personaje controlable
src/main.js       Bucle del juego, cambio de sala, cámara, iluminación, interacción
```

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
