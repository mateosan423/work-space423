// Configuración global del juego. Todo cuelga del objeto G.
window.G = window.G || {};

G.TILE = 16;            // pixel art: casillas de 16x16
G.MAP_W = 32;           // ancho de la taberna en casillas
G.MAP_H = 22;           // alto de la taberna en casillas
G.WORLD_W = G.TILE * G.MAP_W;
G.WORLD_H = G.TILE * G.MAP_H;

G.VIEW_TILES_TALL = 12; // casillas visibles en vertical (el zoom siempre es entero)
G.MIN_TILES_WIDE = 10;  // en pantallas estrechas, al menos esto en horizontal

G.PLAYER_SPEED = 62;    // píxeles de mundo por segundo
G.RUN_MULT = 1.65;
G.CAMERA_SMOOTH = 8;    // cuanto más alto, más pegada va la cámara

G.DARKNESS = 'rgba(16, 8, 24, 0.6)'; // oscuridad ambiente de la taberna
G.OUTLINE = '#1a0f0a';               // contorno de los sprites
G.SHADOW = 'rgba(0, 0, 0, 0.35)';
