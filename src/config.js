// Configuración global del juego. Todo cuelga del objeto G.
window.G = window.G || {};

G.TILE = 32;            // tamaño de una casilla en píxeles de mundo
G.MAP_W = 32;           // ancho de la taberna en casillas
G.MAP_H = 22;           // alto de la taberna en casillas
G.WORLD_W = G.TILE * G.MAP_W;
G.WORLD_H = G.TILE * G.MAP_H;

G.VIEW_TILES_TALL = 11; // casillas visibles en vertical (controla el zoom)
G.MIN_TILES_WIDE = 9;   // en pantallas estrechas, al menos esto en horizontal

G.PLAYER_SPEED = 115;   // píxeles de mundo por segundo
G.RUN_MULT = 1.65;
G.CAMERA_SMOOTH = 8;    // cuanto más alto, más pegada va la cámara

G.DARKNESS = 'rgba(14, 7, 20, 0.58)'; // oscuridad ambiente de la taberna
