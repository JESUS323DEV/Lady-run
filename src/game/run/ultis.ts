import type { JumpStyle } from '../loaders/ladyAssets'
import { ULTI_DIVE_MS, ULTI_HANG_MS, ULTI_HEIGHT, ULTI_UP_MS } from './config'

// Las ultis son piezas independientes: cada una dice donde esta Lady en cada instante y que zona destruye.
// No dependen del personaje, solo de la hoja del movimiento que usan.
export type UltiId = 'picado' | 'giro' | 'rodada'

export const ULTI_IDS: UltiId[] = ['picado', 'giro', 'rodada']

export const isUltiId = (value: unknown): value is UltiId => typeof value === 'string' && ULTI_IDS.some((id) => id === value)

// Contexto de una ulti: donde esta Lady y el tamano del escenario.
export interface UltiContext {
  ladyX: number
  width: number
  // Altura de Lady al pulsar la ulti.
  from: number
}

// Lo que se ve de Lady en un instante: estilo y fotograma (style null: la carrera normal), posicion y tamano.
export interface UltiPose {
  style: JumpStyle | null
  frame: number
  x: number
  height: number
  scale: number
}

export interface UltiDef {
  durationMs: number
  pose(t: number, ctx: UltiContext): UltiPose
  // Zona horizontal (x) donde destruye en ese instante; null: todavia no destruye.
  zone(t: number, ctx: UltiContext): { left: number; right: number } | null
  // Torbellino: entre estos dos instantes los obstaculos son absorbidos hacia Lady y destruidos al llegar; al acabar, los que queden se destruyen.
  pullFromMs?: number
  pullUntilMs?: number
  // Radio del anillo que se dibuja alrededor de Lady (null: sin anillo).
  ring?(t: number): number | null
  // Destello, temblor y anillo final al acabar (el impacto del picado).
  impact: boolean
}

const ALL = { left: -Infinity, right: Infinity }
const easeOut = (p: number): number => 1 - (1 - p) * (1 - p)
const easeIn = (p: number): number => p * p
const clamp01 = (p: number): number => Math.min(1, Math.max(0, p))

// Picado supremo: sube, se queda arriba, cae en picado y al tocar el suelo destruye todo.
const PICADO_TOTAL = ULTI_UP_MS + ULTI_HANG_MS + ULTI_DIVE_MS

// Giro supremo: Lady va al centro a media altura y gira; un torbellino absorbe todos los obstaculos y los destruye al llegar a ella.
const GIRO_GO_MS = 300
const GIRO_PULL_MS = 1400
const GIRO_BACK_MS = 250
const GIRO_HEIGHT = 150
const GIRO_SCALE = 1.3
const GIRO_FRAME_MS = 60
const GIRO_RING_MS = 450
const GIRO_TOTAL = GIRO_GO_MS + GIRO_PULL_MS + GIRO_BACK_MS

// Rodada suprema: sale disparada rodando por el suelo hasta el borde derecho y vuelve rebotando por los aires, rodando, hasta su sitio.
const RODADA_OUT_MS = 500
const RODADA_BACK_MS = 700
const RODADA_SCALE = 1.3
const RODADA_FRAME_MS = 60
const RODADA_MARGIN = 140
const RODADA_HALF_REACH = 80
const RODADA_BOUNCE = 200
const RODADA_TOTAL = RODADA_OUT_MS + RODADA_BACK_MS
const outX = (t: number, ctx: UltiContext): number => ctx.ladyX + (ctx.width + RODADA_MARGIN - ctx.ladyX) * easeIn(t / RODADA_OUT_MS)
const backX = (p: number, ctx: UltiContext): number => ctx.width + RODADA_MARGIN + (ctx.ladyX - ctx.width - RODADA_MARGIN) * p

export const ULTIS: Record<UltiId, UltiDef> = {
  picado: {
    durationMs: PICADO_TOTAL,
    impact: true,
    pose(t, ctx) {
      if (t < ULTI_UP_MS) {
        const p = t / ULTI_UP_MS
        return { style: 'picado', frame: Math.min(2, Math.floor(p * 3)), x: ctx.ladyX, height: ctx.from + (ULTI_HEIGHT - ctx.from) * easeOut(p), scale: 1 }
      }
      if (t < ULTI_UP_MS + ULTI_HANG_MS) return { style: 'picado', frame: 2, x: ctx.ladyX, height: ULTI_HEIGHT, scale: 1 }
      const p = clamp01((t - ULTI_UP_MS - ULTI_HANG_MS) / ULTI_DIVE_MS)
      const height = ULTI_HEIGHT * (1 - easeIn(p))
      return { style: 'picado', frame: height > 90 ? 3 : height > 40 ? 4 : 5, x: ctx.ladyX, height, scale: 1 }
    },
    zone: (t) => (t >= PICADO_TOTAL ? ALL : null),
  },
  giro: {
    durationMs: GIRO_TOTAL,
    impact: false,
    pullFromMs: GIRO_GO_MS,
    pullUntilMs: GIRO_GO_MS + GIRO_PULL_MS,
    pose(t, ctx) {
      const centerX = ctx.width / 2
      let x = centerX
      let height = GIRO_HEIGHT
      if (t < GIRO_GO_MS) {
        const p = easeOut(t / GIRO_GO_MS)
        x = ctx.ladyX + (centerX - ctx.ladyX) * p
        height = ctx.from + (GIRO_HEIGHT - ctx.from) * p
      } else if (t > GIRO_GO_MS + GIRO_PULL_MS) {
        const p = easeIn(clamp01((t - GIRO_GO_MS - GIRO_PULL_MS) / GIRO_BACK_MS))
        x = centerX + (ctx.ladyX - centerX) * p
        height = GIRO_HEIGHT * (1 - p)
      }
      return { style: 'giro', frame: Math.floor(t / GIRO_FRAME_MS) % 6, x, height, scale: GIRO_SCALE }
    },
    zone: () => null,
    // Anillos que se cierran hacia Lady mientras absorbe.
    ring(t) {
      if (t < GIRO_GO_MS || t > GIRO_GO_MS + GIRO_PULL_MS) return null
      const phase = ((t - GIRO_GO_MS) % GIRO_RING_MS) / GIRO_RING_MS
      return 320 * (1 - phase) + 30
    },
  },
  rodada: {
    durationMs: RODADA_TOTAL,
    impact: false,
    pose(t, ctx) {
      const frame = Math.floor(t / RODADA_FRAME_MS) % 6
      if (t < RODADA_OUT_MS) return { style: 'rodada', frame, x: outX(t, ctx), height: 0, scale: RODADA_SCALE }
      // Vuelta: rebota por los aires (dos saltos cada vez mas bajos) hasta su sitio.
      const p = clamp01((t - RODADA_OUT_MS) / RODADA_BACK_MS)
      const height = RODADA_BOUNCE * (1 - 0.5 * p) * Math.abs(Math.sin(p * Math.PI * 2))
      return { style: 'rodada', frame, x: backX(p, ctx), height, scale: RODADA_SCALE }
    },
    zone(t, ctx) {
      const x = t < RODADA_OUT_MS ? outX(t, ctx) : backX(clamp01((t - RODADA_OUT_MS) / RODADA_BACK_MS), ctx)
      return { left: x - RODADA_HALF_REACH, right: x + RODADA_HALF_REACH }
    },
  },
}
