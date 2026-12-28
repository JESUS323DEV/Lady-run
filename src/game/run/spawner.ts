import type { ObstacleCategory } from '../obstacles/types'
import {
  AERIAL_UNLOCK_TIER,
  DOUBLE_SOLO_UNLOCK_TIER,
  PAIR_ALWAYS_TIER,
  PAIR_CHANCE,
  SPEED_MAX,
  SPEED_RAMP_MS,
  SPEED_RAMP_STEP,
  SPEED_TIERS,
  SPEED_TIER_MS,
} from './config'

// Lo que sale en cada aparicion: una categoria y cuantos (1, o 2 en una pareja de terrestres).
export interface SpawnGroup {
  category: ObstacleCategory
  count: 1 | 2
}

const TIERS_FIXED = SPEED_TIERS.length
const FIXED_MS = TIERS_FIXED * SPEED_TIER_MS

// Tramo (1, 2, 3...) en el que esta la partida: los primeros duran SPEED_TIER_MS y despues uno cada SPEED_RAMP_MS.
export function tierAt(elapsedMs: number): number {
  if (elapsedMs < FIXED_MS) return 1 + Math.floor(elapsedMs / SPEED_TIER_MS)
  return TIERS_FIXED + 1 + Math.floor((elapsedMs - FIXED_MS) / SPEED_RAMP_MS)
}

// Velocidad de la carrera (px/s) tras elapsedMs de partida.
export function speedAt(elapsedMs: number): number {
  if (elapsedMs < FIXED_MS) return SPEED_TIERS[Math.floor(elapsedMs / SPEED_TIER_MS)]
  const base = SPEED_TIERS[TIERS_FIXED - 1]
  return Math.min(SPEED_MAX, base + SPEED_RAMP_STEP * (1 + Math.floor((elapsedMs - FIXED_MS) / SPEED_RAMP_MS)))
}

// Patron de apariciones del original. Tramos 1 y 2: terrestre, aereo, terrestre... Desde el tramo 3:
// pareja de terrestres, aereo, terrestre suelto. El terrestre suelto tambien sale en pareja desde el
// tramo 9. Las parejas salen con PAIR_CHANCE hasta el tramo 8 y siempre despues.
export function createSpawner(random: () => number = Math.random) {
  let index = 0
  return {
    next(tier: number): SpawnGroup {
      let aerial: boolean
      let pair = false
      if (tier >= AERIAL_UNLOCK_TIER) {
        const step = index % 3
        aerial = step === 1
        const wouldBePair = step === 0 || (step === 2 && tier >= DOUBLE_SOLO_UNLOCK_TIER)
        pair = tier < PAIR_ALWAYS_TIER ? wouldBePair && random() < PAIR_CHANCE : wouldBePair
      } else {
        aerial = index % 2 === 1
      }
      index += 1
      return { category: aerial ? 'aereo' : 'terrestre', count: pair ? 2 : 1 }
    },
  }
}
