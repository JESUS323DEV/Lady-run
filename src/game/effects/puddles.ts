import Phaser from 'phaser'
import { azar, mod } from './utils'
import { ringTexture } from './textures'
import { createEffect, type Effect } from './createEffect'

interface PuddleZone {
  y: number
  height: number
  count: number
  width: [number, number]
  squash: number
}

interface PuddlesOptions {
  seed?: number
  zones?: PuddleZone[]
  color?: number
  opacity?: number
  sheenColor?: number
  sheenOpacity?: number
  rippleColor?: number
  rippleOpacity?: number
  rippleRate?: number
  speed?: number
  loopWidth?: number
  depth?: number
  intensity?: number
}

interface PuddleRing {
  sprite: Phaser.GameObjects.Image
  dx: number
  dy: number
  phase: number
  rate: number
}

interface Puddle {
  water: Phaser.GameObjects.Ellipse
  sheen: Phaser.GameObjects.Ellipse
  rings: PuddleRing[]
  width: number
  height: number
  baseX: number
  y: number
}

// Charcos de agua: manchas ovaladas aplastadas, oscuras y con un brillo suave, con anillos que se
// abren dentro (las gotas al caer). Estan repartidos por una o varias franjas del suelo, se
// desplazan a `speed` px/s con el fondo y dan la vuelta cada `loopWidth`. Todo sale de la semilla
// y del tiempo, sin estado.
//
// Opciones (todas opcionales):
//   seed          semilla del azar
//   zones         lista de franjas {y, height, count, width: [min, max], squash}; `y` es el centro
//                 de la franja, `width` el ancho de cada charco y `squash` su alto en veces el ancho
//   color         color Phaser del agua
//   opacity       opacidad del agua
//   sheenColor    color Phaser del brillo
//   sheenOpacity  opacidad del brillo
//   rippleColor   color Phaser de los anillos
//   rippleOpacity opacidad de los anillos
//   rippleRate    anillos por segundo en cada charco (aprox.)
//   speed         px/s hacia la izquierda; 0 = fijos
//   loopWidth     ancho de la vuelta (por defecto, el de la escena)
//   depth         orden de dibujado
//   intensity     multiplicador de opacidad
export function createPuddles(scene: Phaser.Scene, options: PuddlesOptions = {}): Effect {
  const c: Required<PuddlesOptions> = {
    seed: 1,
    zones: [{ y: 400, height: 24, count: 6, width: [70, 140], squash: 0.2 }],
    color: 0x1f4a8c,
    opacity: 0.5,
    sheenColor: 0x7fb4ff,
    sheenOpacity: 0.25,
    rippleColor: 0xcfe3ff,
    rippleOpacity: 0.5,
    rippleRate: 0.9,
    speed: 0,
    loopWidth: scene.scale.width,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const maxWidth = Math.max(...c.zones.map((z) => z.width[1]))
  const margin = maxWidth
  const period = c.loopWidth + margin * 2
  const ring = ringTexture(scene)
  const puddles: Puddle[] = []
  let index = 0
  c.zones.forEach((zone) => {
    for (let i = 0; i < zone.count; i++, index++) {
      const k = index
      const width = zone.width[0] + azar(k, c.seed, 1) * (zone.width[1] - zone.width[0])
      const height = width * zone.squash
      const water = scene.add.ellipse(0, 0, width, height, c.color).setDepth(c.depth)
      const sheen = scene.add
        .ellipse(0, 0, width * 0.7, height * 0.45, c.sheenColor)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(c.depth)
      const rings = [0, 1].map((n) => ({
        sprite: scene.add.image(0, 0, ring).setTint(c.rippleColor).setDepth(c.depth),
        dx: (azar(k, c.seed, 10 + n) - 0.5) * width * 0.5,
        dy: (azar(k, c.seed, 20 + n) - 0.5) * height * 0.4,
        phase: azar(k, c.seed, 30 + n),
        rate: c.rippleRate * (0.7 + azar(k, c.seed, 40 + n) * 0.6),
      }))
      puddles.push({
        water,
        sheen,
        rings,
        width,
        height,
        baseX: azar(k, c.seed, 2) * period,
        y: zone.y + (azar(k, c.seed, 3) - 0.5) * zone.height,
      })
    }
  })

  return createEffect({
    objects: puddles.flatMap((p) => [p.water, p.sheen, ...p.rings.map((r) => r.sprite)]),
    intensity: c.intensity,
    draw(t, level, scroll) {
      puddles.forEach((p) => {
        const x = mod(p.baseX - scroll * c.speed, period) - margin
        p.water.setPosition(x, p.y).setAlpha(c.opacity * level)
        p.sheen.setPosition(x - p.width * 0.08, p.y - p.height * 0.12).setAlpha(c.sheenOpacity * level)
        p.rings.forEach((r) => {
          const u = mod(t * r.rate + r.phase, 1)
          const radius = u * p.width * 0.3
          r.sprite
            .setPosition(x + r.dx, p.y + r.dy)
            .setDisplaySize(radius * 2, radius * 2 * (p.height / p.width))
            .setAlpha(c.rippleOpacity * level * (1 - u))
        })
      })
    },
  })
}
