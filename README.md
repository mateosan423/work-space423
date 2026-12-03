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
src/agents.js     Sistema de agentes: sitios y G.Agents.spawn(...)
src/world.js      La taberna: suelo, paredes, muebles, luces, colisiones
src/player.js     Personaje controlable
src/main.js       Bucle del juego, cámara, iluminación, interacción
```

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
