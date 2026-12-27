// Ambientes (climas): cada uno indica la intensidad (0 a 1) de cada efecto y cuanto se oscurece
// el cielo. Al cambiar de ambiente, la escena los lleva de uno a otro con un fundido de
// FADE_SECONDS segundos. Un efecto que no aparece en la lista vale 0 (apagado).
//
// Los nombres de los efectos son los de `fx` en climate.js (paisajes) y `this.fx` en CityScenery.
// windowLights y smoke solo existen en la ciudad; en los demas escenarios se ignoran.
export const FADE_SECONDS = 2.5
export const DEFAULT_AMBIENCE = 'despejado'

// Efectos que siempre estan encendidos, sea cual sea el ambiente.
const ALWAYS = { windowLights: 1, smoke: 1, vignette: 1 }

export const AMBIENCES = {
  // Dia despejado: de momento usa los efectos del bosque (resplandor, rayos, niebla, sombras
  // de hojas, polvo de luz y hojas que caen) sobre la ciudad.
  despejado: {
    storm: 0,
    fx: {
      ...ALWAYS,
      sunGlow: 1, grade: 1, rays: 1, fogHigh: 1, fogLow: 1, dapples: 1,
      glints: 1, leavesFar: 1, leavesNear: 1,
    },
  },
  // Dia lluvioso: cielo y nubes oscuros, oscuridad suave, lluvia, salpicaduras y relampagos.
  lluvioso: {
    storm: 1,
    fx: {
      ...ALWAYS,
      darkness: 1, rainFar: 1, rainNear: 1, splashes: 1, lightning: 1,
    },
  },
}

export const AMBIENCE_NAMES = Object.keys(AMBIENCES)
