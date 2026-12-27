import { azar, limitar, mod, type Area } from './utils'
import { ringTexture } from './textures'
import type Phaser from 'phaser'
import { createEffect, type Effect } from './createEffect'

interface RipplesOptions {
  seed?: number
  count?: number
  area?: Area
  lifetime?: number
  maxRadius?: number
  squash?: number
  color?: number
  opacity?: number
  depth?: number
  intensity?: number
}

// Anillos que se abren y se desvanecen: salpicaduras de lluvia en el suelo u ondas en el agua
// (principio de `salpicaduras` y `anillosOnda` de HighLoop). Analitico y sin estado: cada
// anillo reaparece en otro punto cuando termina. Los mas lejanos (mas arriba en la banda) son
// mas pequeños, para dar perspectiva.
//
// Opciones (todas opcionales):
//   seed       semilla del azar
//   count      numero de anillos
//   area       {x, y, width, height} banda donde aparecen
//   lifetime   segundos que dura cada anillo
//   maxRadius  radio final de los mas cercanos, en px
//   squash     alto respecto al ancho (0,28 = elipse aplastada, vista en perspectiva)
//   color      color Phaser
//   opacity    opacidad maxima
//   depth      orden de dibujado
//   intensity  multiplicador de opacidad
export function createRipples(scene: Phaser.Scene, options: RipplesOptions = {}): Effect {
  const c: Required<RipplesOptions> = {
    seed: 1,
    count: 20,
    area: { x: 0, y: scene.scale.height * 0.7, width: scene.scale.width, height: scene.scale.height * 0.25 },
    lifetime: 0.9,
    maxRadius: 24,
    squash: 0.28,
    color: 0xcfe0ff,
    opacity: 0.5,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture = ringTexture(scene)
  const rings: Phaser.GameObjects.Image[] = []
  for (let i = 0; i < c.count; i++) {
    rings.push(scene.add.image(0, 0, texture).setTint(c.color).setDepth(c.depth).setVisible(false))
  }

  return createEffect({
    objects: rings,
    intensity: c.intensity,
    draw(t, level) {
      rings.forEach((ring, i) => {
        const offset = azar(i, c.seed, 1) * c.lifetime
        const cycle = Math.floor((t + offset) / c.lifetime)
        const u = mod(t + offset, c.lifetime) / c.lifetime
        const x = c.area.x + azar(i, c.seed + cycle, 2) * c.area.width
        const depth = azar(i, c.seed + cycle, 3)
        const y = c.area.y + depth * c.area.height
        const r = Math.max(1, c.maxRadius * (0.35 + depth * 0.65) * u)
        const alpha = c.opacity * level * (1 - u) * limitar(u * 12)
        ring.setVisible(alpha > 0.004).setPosition(x, y).setDisplaySize(r * 2, r * 2 * c.squash).setAlpha(alpha)
      })
    },
  })
}
