import Phaser from 'phaser'
import { azar, limitar, type Point } from './utils'
import { createEffect, type Effect } from './createEffect'

interface LightningOptions {
  seed?: number
  interval?: number
  firstAt?: number
  jitter?: number
  flashColor?: number
  flashOpacity?: number
  bolt?: boolean
  boltColor?: number
  boltWidth?: number
  boltEndY?: number
  depth?: number
  intensity?: number
}

// Un efecto que ademas expone la intensidad del destello en este instante.
export interface LightningEffect extends Effect {
  readonly level: number
}

// Relampagos (principio de `relampago` de HighLoop): destello general que ilumina la escena y,
// opcionalmente, un rayo ramificado. Los instantes son fijos y se repiten (no usa azar en
// tiempo real): uno cada `interval` segundos con un pequeño desfase propio, asi es estable.
//
// El efecto expone `level` (0 a 1): la intensidad del destello en este instante. Sirve para
// modular otros efectos, por ejemplo aclarar la oscuridad de la tormenta durante el relampago.
//
// Opciones (todas opcionales):
//   seed          semilla del azar (forma del rayo y desfases)
//   interval      segundos entre relampagos
//   firstAt       segundo del primer relampago
//   jitter        desfase maximo, en segundos, de cada relampago (menor que interval)
//   flashColor    color Phaser del destello
//   flashOpacity  opacidad maxima del destello sobre toda la escena
//   bolt          true para dibujar el rayo ramificado
//   boltColor     color del rayo
//   boltWidth     grosor del nucleo del rayo en px
//   boltEndY      altura donde termina el rayo
//   depth         orden de dibujado del destello; el rayo va en depth - 1
//   intensity     multiplicador de opacidad
const DURATION = 0.9

// Dos golpes de luz seguidos, con caida rapida.
const flashLevel = (d: number): number => {
  if (d < 0 || d > DURATION) return 0
  return limitar(Math.max(Math.exp(-d * 9), d > 0.14 ? Math.exp(-(d - 0.14) * 7) * 0.8 : 0))
}

export function createLightning(scene: Phaser.Scene, options: LightningOptions = {}): LightningEffect {
  const c: Required<LightningOptions> = {
    seed: 9,
    interval: 9,
    firstAt: 2.2,
    jitter: 3,
    flashColor: 0x96aae6,
    flashOpacity: 0.3,
    bolt: true,
    boltColor: 0xe8f0ff,
    boltWidth: 2,
    boltEndY: scene.scale.height * 0.55,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const width = scene.scale.width
  const height = scene.scale.height
  const flash = scene.add
    .rectangle(0, 0, width, height, c.flashColor, 0)
    .setOrigin(0)
    .setScrollFactor(0)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(c.depth)
  const boltGraphics = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(c.depth - 1)

  let current = 0
  let drawnStrike: number | null = null
  let paths: Point[][] = []

  const strikeTime = (k: number): number => c.firstAt + k * c.interval + azar(k, c.seed, 1) * c.jitter

  // Camino irregular de arriba abajo, con dos ramas.
  const buildBolt = (k: number): Point[][] => {
    const r = (n: number) => azar(k, c.seed, 20 + n)
    const path: Point[] = []
    let x = 100 + r(0) * (width - 200)
    const steps = 14
    for (let i = 0; i <= steps; i++) {
      path.push({ x, y: -10 + (c.boltEndY + 10) * (i / steps) })
      x += (r(i + 1) - 0.5) * 46
    }
    const branches = [4, 8].map((from, b) => {
      const out = [path[from]]
      let bx = path[from].x
      for (let i = 1; i <= 5; i++) {
        bx += (r(30 + b * 6 + i) - 0.3 * (b ? -1 : 1)) * 26
        out.push({ x: bx, y: path[from].y + i * 20 })
      }
      return out
    })
    return [path, ...branches]
  }

  const drawBolt = (boltPaths: Point[][], alpha: number) => {
    boltGraphics.clear()
    ;[
      { w: c.boltWidth * 4, a: 0.22 },
      { w: c.boltWidth, a: 1 },
    ].forEach((pass) => {
      boltGraphics.lineStyle(pass.w, c.boltColor, alpha * pass.a)
      boltPaths.forEach((p, i) => {
        boltGraphics.beginPath()
        boltGraphics.moveTo(p[0].x, p[0].y)
        for (let n = 1; n < p.length; n++) boltGraphics.lineTo(p[n].x, p[n].y)
        boltGraphics.strokePath()
        // Las ramas son mas finas.
        if (i === 0) boltGraphics.lineStyle(pass.w * 0.55, c.boltColor, alpha * pass.a)
      })
    })
  }

  const effect = createEffect({
    objects: [flash, boltGraphics],
    intensity: c.intensity,
    draw(t, level) {
      // Relampago activo: el ultimo cuyo instante ya paso (puede ser el de este ciclo o el anterior).
      const k = Math.floor((t - c.firstAt) / c.interval)
      let strike: number | null = null
      let d = 0
      for (const candidate of [k, k - 1]) {
        if (candidate < 0) continue
        const dd = t - strikeTime(candidate)
        if (dd >= 0 && dd <= DURATION) {
          strike = candidate
          d = dd
          break
        }
      }
      current = strike === null ? 0 : flashLevel(d)
      flash.setAlpha(c.flashOpacity * level * current)
      if (c.bolt && strike !== null && d < 0.3 && current > 0.02) {
        if (drawnStrike !== strike) {
          drawnStrike = strike
          paths = buildBolt(strike)
        }
        drawBolt(paths, current * level)
      } else if (drawnStrike !== null) {
        drawnStrike = null
        boltGraphics.clear()
      }
    },
  })
  return {
    update: (t, scroll) => effect.update(t, scroll),
    setEnabled: (value) => effect.setEnabled(value),
    setIntensity: (value) => effect.setIntensity(value),
    destroy: () => effect.destroy(),
    get enabled() {
      return effect.enabled
    },
    get intensity() {
      return effect.intensity
    },
    get level() {
      return effect.enabled ? current : 0
    },
  }
}
