import type { JumpStyle } from '../loaders/ladyAssets'

// Habilidades con espera (cooldown) entre usos. Cada una tiene una espera base y un tope minimo: las mejoras bajan la espera
// stepMs por nivel, pero nunca por debajo de minMs.
export type PowerStyle = 'barril' | 'giro' | 'picado' | 'rodada'
export type AbilityId = PowerStyle | 'hueso'

export const POWER_STYLES: PowerStyle[] = ['barril', 'giro', 'picado', 'rodada']

// Comprueba un valor cualquiera (por ejemplo, el guardado en el registro del juego).
export const isPowerName = (value: unknown): value is PowerStyle => typeof value === 'string' && POWER_STYLES.some((id) => id === value)

export const isPowerStyle = (style: JumpStyle): style is PowerStyle => POWER_STYLES.some((id) => id === style)

export const POWER_LABELS: Record<PowerStyle, string> = { barril: 'Barril', giro: 'Giro', picado: 'Picado', rodada: 'Rodada' }

interface CooldownDef {
  baseMs: number
  minMs: number
  stepMs: number
}

export const ABILITY_COOLDOWN: Record<AbilityId, CooldownDef> = {
  barril: { baseMs: 3000, minMs: 1200, stepMs: 300 },
  giro: { baseMs: 5000, minMs: 2000, stepMs: 500 },
  picado: { baseMs: 6000, minMs: 2500, stepMs: 500 },
  rodada: { baseMs: 3000, minMs: 1200, stepMs: 300 },
  hueso: { baseMs: 4000, minMs: 1500, stepMs: 500 },
}

// Espera de una habilidad segun su nivel de mejora (0: sin mejorar).
export const cooldownMs = (id: AbilityId, level: number): number => {
  const { baseMs, minMs, stepMs } = ABILITY_COOLDOWN[id]
  return Math.max(minMs, baseMs - Math.max(0, level) * stepMs)
}
