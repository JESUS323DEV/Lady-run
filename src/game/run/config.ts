// Constantes del prototipo de Modo Libre, copiadas del juego original (RunnerScreen.jsx) y
// multiplicadas por 2: la pista del original mide 220 px de alto y el lienzo del 2.0, 440. Asi las
// distancias, velocidades y la gravedad se sienten igual. Los comentarios dan el valor original.

// Salto (px/s y px/s2). Original: gravedad 2200, 1er salto 650, 2o salto 780.
export const GRAVITY = 4400
export const JUMP_SINGLE = 1300
export const JUMP_DOUBLE = 1560

// Velocidad de la carrera (px/s). Original: tramos de 280, 320, 380 y 440; despues +20 cada 10 s hasta 700.
export const SPEED_TIERS = [560, 640, 760, 880]
export const SPEED_TIER_MS = 5000
export const SPEED_RAMP_STEP = 40
export const SPEED_RAMP_MS = 10000
export const SPEED_MAX = 1400

// Aparicion de obstaculos. El hueco se mide en distancia (a la velocidad del tramo 1) y se convierte
// en tiempo con la velocidad actual. Original: entre 1,1 y 1,9 s a 280 px/s.
export const SPAWN_GAP_MIN_PX = 1.1 * SPEED_TIERS[0]
export const SPAWN_GAP_MAX_PX = 1.9 * SPEED_TIERS[0]
// Separacion de los dos terrestres de una pareja. Original: 90.
export const PAIR_GAP_PX = 180

// Una sola dificultad, la de Medio del original: los aereos y el patron complejo empiezan en el tramo 3,
// la pareja sale un 35 % de las veces hasta el tramo 8 y despues siempre, y el terrestre suelto del
// patron tambien sale en pareja desde el tramo 9.
export const AERIAL_UNLOCK_TIER = 3
export const PAIR_CHANCE = 0.35
export const PAIR_ALWAYS_TIER = 8
export const DOUBLE_SOLO_UNLOCK_TIER = 9

// Vidas, invulnerabilidad tras un golpe (ms), puntos por segundo y pixeles por metro (original: 25).
export const MAX_LIVES = 3
export const HIT_INVULN_MS = 900
export const POINTS_PER_SECOND = 10
export const PX_PER_METER = 50

// Dos pulsaciones mas juntas que esto (ms) cuentan como una sola: en el movil un toque puede llegar
// como evento tactil y como evento de raton, y no debe gastar el salto y el doble salto a la vez.
export const PRESS_DEBOUNCE_MS = 90

// Pausa tras perder antes de aceptar el toque de reintentar, para que un toque de mas no lo salte.
export const RETRY_DELAY_MS = 600

// Tamaño y colocacion de lo que se ve. Los obstaculos aereos pasan por encima de Lady corriendo
// (ella mide unos 100 px) y golpean si se salta hacia ellos.
export const OBSTACLE_SCALE = 0.8
export const AERIAL_HEIGHT = 170

// Cajas de colision. Lady: tamaño fijo, algo menor que su dibujo para perdonar roces. Obstaculo:
// fraccion de su tamaño en pantalla, apoyada en su base.
export const LADY_HIT = { width: 70, height: 80 }
export const OBSTACLE_HIT = { width: 0.7, height: 0.75 }

// El escenario avanza a esta fraccion de la velocidad de carrera (con 1 se veria muy rapido), sobre
// la velocidad base de los escenarios (120 px/s).
export const WORLD_SPEED_FACTOR = 0.35
export const SCENERY_BASE_SPEED = 120
