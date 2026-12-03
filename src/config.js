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

// Iluminación: ambiente tenue y tranquilo, con poco contraste entre luz y sombra.
G.DARKNESS = 'rgba(22, 14, 28, 0.42)'; // oscuridad ambiente de la taberna
G.LIGHT_STRENGTH = 0.7;  // cuánto "abren" la oscuridad las luces (0-1)
G.GLOW_STRENGTH = 0.05;  // brillo cálido que añaden encima (muy sutil)
G.GLOW_SATURATION = 0.55; // 1 = color puro, 0 = blanco cálido neutro
G.FLICKER = 0.015;       // amplitud del parpadeo de velas y fuego
G.OUTLINE = '#1a0f0a';               // contorno de los sprites
G.SHADOW = 'rgba(0, 0, 0, 0.35)';
