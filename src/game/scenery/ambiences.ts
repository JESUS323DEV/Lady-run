// Condiciones de la escena en dos ejes independientes que se pueden combinar:
//   HORA  (amanecer, mediodia...): la luz del sol y el color general.
//   CLIMA (despejado, lluvioso...): lo que cae del cielo y cuanto se oscurece todo.
//
// Cada uno indica la intensidad (0 a 1) de cada efecto. La intensidad final de un efecto es
//   max( intensidad de la hora x atenuacion del clima , intensidad que pone el clima )
// asi un clima puede tapar el sol (atenuacion `dim`) o encender cosas por si mismo (`fx`).
// Al cambiar de hora o de clima, los efectos se llevan de un valor a otro con un fundido de
// FADE_SECONDS segundos.
// En FADE_BY_EFFECT un efecto puede tener un fundido distinto al subir (up) y al bajar (down). Un efecto que no aparece vale 0 (apagado).
//
// Los nombres de los efectos son los de `fx` en climate.js. windowLights, lanterns y smoke solo existen
// en la ciudad; en los demas escenarios se ignoran.
import { typedKeys } from '../effects/utils'

// Nombres de todos los efectos que las horas y los climas pueden encender. Los de CLIMATE los crea
// climate.js para cualquier escenario; los de CITY solo existen en la ciudad.
const CLIMATE_EFFECTS = {
  sunGlow: true, grade: true, rays: true,
  sunGlowNoon: true, gradeNoon: true, raysNoon: true,
  fogHigh: true, fogLow: true,
  sunGlowDusk: true, raysDusk: true, gradeDusk: true, duskSky: true, duskTint: true,
  nightDark: true, gradeNight: true, stars: true, moon: true,
  puddles: true, snowFar: true, snowNear: true, snowGround: true, snowVeil: true,
  fogThickSky: true, fogThickMid: true,
  dapples: true, glints: true, leavesFar: true, leavesNear: true, vignette: true,
  dawnDark: true, dawnGlow: true, splashes: true, darkness: true, lightning: true,
  rainFar: true, rainNear: true,
}
const CITY_EFFECTS = { windowLights: true, lanterns: true, smoke: true }

export type ClimateEffectName = keyof typeof CLIMATE_EFFECTS
export type CityEffectName = keyof typeof CITY_EFFECTS
export type EffectName = ClimateEffectName | CityEffectName
export const CLIMATE_EFFECT_NAMES = typedKeys(CLIMATE_EFFECTS)
export const CITY_EFFECT_NAMES = typedKeys(CITY_EFFECTS)

export type TimeName = 'amanecer' | 'mediodia' | 'anochecer' | 'atardecer'
export type WeatherName = 'despejado' | 'nublado' | 'nevado' | 'niebla espesa' | 'lluvioso'

// Intensidad (0 a 1) de cada efecto; el que no aparece vale 0.
export type EffectLevels = Partial<Record<EffectName, number>>

export interface TimeAmbience {
  // true: la hora hace la transicion del amanecer cada vez que se elige.
  dawn?: boolean
  fx: EffectLevels
}

export interface WeatherAmbience {
  // Cuanto se oscurecen el cielo y las nubes (0 a 1).
  storm: number
  fx: EffectLevels
  // Atenuacion (0 a 1) que el clima aplica a los efectos de la hora.
  dim?: EffectLevels
}

// Fundido de un efecto: un numero de segundos, o uno distinto al subir (up) y al bajar (down).
export type FadeSpec = number | { up: number; down: number }

export const FADE_SECONDS = 2.5

// Efectos con un fundido propio (en segundos) en vez del general. Los charcos tardan en formarse
// cuando empieza a llover y en secarse cuando para; la nieve del suelo, en acumularse y fundirse.
export const FADE_BY_EFFECT: Partial<Record<EffectName, FadeSpec>> = { puddles: 18, snowGround: 30, snowVeil: 30, windowLights: { up: 4, down: 8 }, lanterns: { up: 4, down: 8 } }

// Duracion del amanecer: tiempo que tarda en pasar de la penumbra a la luz del dia.
export const DAWN_SECONDS = 10

export const DEFAULT_TIME: TimeName = 'amanecer'
export const DEFAULT_WEATHER: WeatherName = 'despejado'

export const TIMES: Record<TimeName, TimeAmbience> = {
  // Amanecer: arranca en penumbra azulada con una franja calida en el horizonte y, durante
  // DAWN_SECONDS, se ilumina hasta quedar con los efectos del bosque (resplandor, rayos en
  // diagonal y sombras de hojas). La niebla esta al principio y se desvanece cuando salen los
  // rayos. Las luces de la ciudad estan encendidas todo el amanecer y se apagan al terminar. `dawn: true` activa esa transicion, que se repite cada vez que se elige la hora.
  amanecer: {
    dawn: true,
    fx: {
      windowLights: 1, lanterns: 1, smoke: 1, vignette: 1,
      sunGlow: 1, grade: 1, rays: 1, fogHigh: 1, fogLow: 1, dapples: 1,
      dawnDark: 1, dawnGlow: 1,
    },
  },
  // Mediodia: sol alto y centrado, haces de luz verticales y blancos, sin niebla y sin
  // penumbra. Las luces de la ciudad estan apagadas.
  mediodia: {
    fx: {
      smoke: 1, vignette: 1,
      sunGlowNoon: 1, gradeNoon: 1, raysNoon: 1, dapples: 1,
    },
  },

  // Anochecer: penumbra azul oscuro, grade frio, estrellas que titilan y luna. Las luces de la
  // ciudad estan encendidas.
  anochecer: {
    fx: {
      windowLights: 1, lanterns: 1, smoke: 1, vignette: 1,
      nightDark: 1, gradeNight: 1, stars: 1, moon: 1,
    },
  },

  // Atardecer: sol bajo a la derecha con haces casi horizontales, cielo y nubes rojizos y grade
  // anaranjado. Las luces de la ciudad estan apagadas (se encienden al anochecer).
  atardecer: {
    fx: {
      smoke: 1, vignette: 1,
      sunGlowDusk: 1, raysDusk: 1, gradeDusk: 1, duskSky: 1, duskTint: 1, dapples: 0.6,
    },
  },
}

export const WEATHERS: Record<WeatherName, WeatherAmbience> = {
  // Despejado: sin lluvia, con los brillos y las hojas que caen.
  despejado: {
    storm: 0,
    fx: { glints: 1, leavesFar: 1, leavesNear: 1 },
  },
  // Nublado: cielo y nubes grises a medias, oscuridad leve y niebla fija (la misma del amanecer,
  // de momento). El sol queda tapado: se atenuan mucho su resplandor y sus rayos. Sin lluvia; caen
  // hojas por el viento.
  nublado: {
    storm: 0.6,
    fx: { fogHigh: 1, fogLow: 1, leavesFar: 1, leavesNear: 1, darkness: 0.4 },
    dim: {
      sunGlow: 0.15, sunGlowNoon: 0.15, rays: 0.1, raysNoon: 0.1, grade: 0.5, gradeNoon: 0.5,
      dapples: 0.3, dawnGlow: 0.5,
      sunGlowDusk: 0.15, raysDusk: 0.1, gradeDusk: 0.5, duskSky: 0.6, duskTint: 0.6,
      nightDark: 0.8, gradeNight: 0.8, stars: 0.15, moon: 0.35,
    },
  },
  // Nevado: copos que caen en dos capas, nieve que se acumula en el suelo y un blanqueado suave
  // del paisaje, con el cielo gris azulado y el sol tapado. Sin lluvia.
  nevado: {
    storm: 0.4,
    fx: {
      snowFar: 1, snowNear: 1, snowGround: 1, snowVeil: 1, darkness: 0.2, windowLights: 0.4, lanterns: 0.4,
    },
    dim: {
      sunGlow: 0.1, sunGlowNoon: 0.1, rays: 0, raysNoon: 0, grade: 0.4, gradeNoon: 0.4,
      dapples: 0.1, dawnGlow: 0.5,
      sunGlowDusk: 0.1, raysDusk: 0, gradeDusk: 0.4, duskSky: 0.6, duskTint: 0.6,
      nightDark: 0.8, gradeNight: 0.8, stars: 0.1, moon: 0.2,
    },
  },
  // Niebla espesa: manchas grandes y densas que cubren el cielo y la parte alta del paisaje, y
  // no bajan al camino. Cielo grisaceo, oscuridad leve y sol casi tapado. Sin lluvia ni hojas.
  'niebla espesa': {
    storm: 0.5,
    fx: { fogThickSky: 1, fogThickMid: 1, darkness: 0.25 },
    dim: {
      sunGlow: 0.1, sunGlowNoon: 0.1, rays: 0, raysNoon: 0, grade: 0.5, gradeNoon: 0.5,
      dapples: 0.2, dawnGlow: 0.6,
      sunGlowDusk: 0.1, raysDusk: 0, gradeDusk: 0.5, duskSky: 0.6, duskTint: 0.6,
      nightDark: 0.8, gradeNight: 0.8, stars: 0.1, moon: 0.25,
    },
  },
  // Lluvioso: cielo y nubes oscuros, oscuridad suave, lluvia, salpicaduras y relampagos. Tapa el
  // sol (atenua su resplandor y sus rayos) y enciende las luces de la ciudad.
  lluvioso: {
    storm: 1,
    fx: {
      darkness: 1, rainFar: 1, rainNear: 1, splashes: 1, lightning: 1, windowLights: 0.6, lanterns: 0.6,
      puddles: 1,
    },
    dim: {
      sunGlow: 0, sunGlowNoon: 0, rays: 0, raysNoon: 0, grade: 0.3, gradeNoon: 0.3,
      dapples: 0, fogHigh: 0.5, fogLow: 0.5, dawnGlow: 0.3,
      sunGlowDusk: 0, raysDusk: 0, gradeDusk: 0.3, duskSky: 0.5, duskTint: 0.6,
      nightDark: 0.6, gradeNight: 0.5, stars: 0.1, moon: 0.1,
    },
  },
}

export const TIME_NAMES = typedKeys(TIMES)
export const WEATHER_NAMES = typedKeys(WEATHERS)

export const isTimeName = (value: unknown): value is TimeName => typeof value === 'string' && value in TIMES
export const isWeatherName = (value: unknown): value is WeatherName => typeof value === 'string' && value in WEATHERS
