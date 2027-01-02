import type { JumpStyle } from '../loaders/ladyAssets'

// Constantes del prototipo de Modo Libre, copiadas del juego original (RunnerScreen.jsx) y
// multiplicadas por 2: la pista del original mide 220 px de alto y el lienzo del 2.0, 440. Asi las
// distancias, velocidades y la gravedad se sienten igual. Los comentarios dan el valor original.

// Salto (px/s y px/s2). Original: gravedad 2200, 1er salto 650, 2o salto 780. El 2.0 baja el 2o salto a 500 (x2): es un impulso corto que
// alarga el vuelo para esquivar varios terrestres seguidos, y si se da cerca de la cima sube hasta la altura de los aereos (170) y se pueden comer.
export const GRAVITY = 4400
export const JUMP_SINGLE = 1300
export const JUMP_DOUBLE = 1000
// Animacion del salto. Un toque: los fotogramas intermedios del estilo normal siguen la velocidad vertical (de subida a caida) y el ultimo
// sale al caer a menos de POSE_TOUCH_HEIGHT del suelo. Doble salto: el estilo de DOUBLE_JUMP_STYLE se reproduce entero en FLIP_MS.
// El estilo del doble salto se elige en el laboratorio (pestaña Jugar); 'alternar' usa uno distinto en cada doble salto, en orden.
export const POSE_TOUCH_HEIGHT = 28
export const FLIP_MS = 420
export const DOUBLE_JUMP_STYLES: readonly JumpStyle[] = ['voltereta', 'barril', 'giro', 'picado']
export type DoubleJumpChoice = 'voltereta' | 'barril' | 'giro' | 'picado' | 'alternar'
export const DEFAULT_DOUBLE_JUMP: DoubleJumpChoice = 'alternar'
export const isDoubleJumpChoice = (value: unknown): value is DoubleJumpChoice =>
  value === 'voltereta' || value === 'barril' || value === 'giro' || value === 'picado' || value === 'alternar'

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

// Combate (prototipo de la fase 1 del Modo Historia). Las cifras de huesos y daño son las del original
// (recarga 5 s, 1 s entre disparos, 4 cargas, 5 de daño, 350 px/s) con la velocidad x2 como el resto.
export type RunMode = 'libre' | 'fase1' | 'jefe'
export const ENEMY_HP = 20
export const BONE_DAMAGE = 5
export const BONE_SPEED = 700
export const BONE_MAX_CHARGES = 4
export const BONE_RECHARGE_MS = 5000
export const BONE_COOLDOWN_MS = 1000
export const BONE_HIT = { width: 40, height: 16 }
// Altura de salida del hueso sobre los pies de Lady (a la altura del pecho).
export const BONE_LAUNCH_HEIGHT = 45
// Pausa entre apariciones del enemigo (ms) y probabilidad de que lo que lance sea aereo (de momento solo terrestres).
export const ENEMY_HIDDEN_MIN_MS = 1200
export const ENEMY_HIDDEN_MAX_MS = 2400
export const ENEMY_FIRST_DELAY_MS = 1500
export const ENEMY_AERIAL_CHANCE = 0
// Caja de golpe del enemigo: fraccion de su tamaño en pantalla, apoyada en los pies.
export const ENEMY_HIT = { width: 0.4, height: 0.85 }

// Fase 1 del Modo Historia (prototipo): recorrido de obstaculos como el original, con energia y tapeo.
// Todo es ajustable. La energia se gana esquivando: perfecto (salto justo antes de chocar) o normal.
export const PHASE1_DISTANCE_M = 1000
export const ENERGY_MAX = 20
export const ENERGY_PERFECT = 2
export const ENERGY_NORMAL = 1
// Un mismo salto que esquiva una pareja de obstaculos da una sola recompensa: perfecto da esto (normal sigue siendo 1).
export const ENERGY_PERFECT_PAIR = 3
// Un salto cuenta como perfecto si se pulsa como mucho estos ms antes del choque.
export const PERFECT_LEAD_MAX_MS = 100
// Hasta donde mira hacia delante (ms) al saltar para saber que obstaculos esquiva ese salto.
export const LEAD_LOOKAHEAD_MS = 700
// Aparicion del jefe durante el recorrido: la primera vez y cada cuanto despues (ms de carrera).
export const PHASE1_BOSS_FIRST_MS = 8000
export const PHASE1_BOSS_EVERY_MS = 14000
// Tapeo: ventana maxima (ms), energia y daño por toque, y pausa final al agotarse energia o vida.
export const TAP_WINDOW_MS = 4000
export const ENERGY_PER_TAP = 1
export const TAP_DAMAGE = 1
export const TAP_END_GRACE_MS = 350

// Tutorial del tapeo: solo la primera aparicion del jefe en una partida. El juego se para, Muna se queda
// quieta y se le da una energia minima para poder probar. Ponlo en false para saltarselo al probar.
export const PHASE1_TUTORIAL = true
export const TUTORIAL_ENERGY = 6

// Aparicion normal del jefe en la fase 1 (sin pausar): cuanto se queda (ms), y como esquiva. Tras el primer
// golpe alterna entre quedarse quieto (se le puede acertar) y esquivar con un salto o un paso hacia Lady
// (los toques que llegan en ese momento fallan y gastan energia igualmente).
export const BOSS_FIGHT_MS = 9000
export const BOSS_EXPOSED_MIN_MS = 700
export const BOSS_EXPOSED_MAX_MS = 1300
export const BOSS_EVADE_MS = 600
export const BOSS_JUMP_PX = 110
export const BOSS_STEP_PX = 90
// Cada cuanto lanza un obstaculo terrestre, que se suma a los que ya salen.
export const BOSS_THROW_EVERY_MS = 2600
