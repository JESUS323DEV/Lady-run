import { azar, ruido1, mod } from './utils'
import { blobTexture } from './textures'
import type Phaser from 'phaser'
import { createEffect, type Effect } from './createEffect'

interface FogOptions {
  seed?: number
  count?: number
  width?: number
  y?: number
  height?: number
  radius?: number
  color?: number
  opacity?: number
  speed?: number
  depth?: number
  intensity?: number
}

// Niebla: manchas suaves y aplastadas que derivan y respiran (principio de `niebla` de HighLoop).
// Se reparte en una banda horizontal; no tiene bordes ni cortes porque son degradados radiales.
//
// Opciones (todas opcionales):
//   seed      semilla del azar; cambia la distribucion de las manchas
//   count     numero de manchas
//   width     ancho de la zona de reparto (por defecto, el ancho de la escena)
//   y, height centro y alto de la banda vertical donde se reparten
//   radius    tamaño medio de cada mancha
//   color     color Phaser (0xRRGGBB)
//   opacity   opacidad maxima
//   speed     px/s; negativo = hacia la izquierda. Cada mancha varia ±40 %
//   depth     orden de dibujado
//   intensity multiplicador de opacidad (se puede cambiar con setIntensity)
export function createFog(scene: Phaser.Scene, options: FogOptions = {}): Effect {
  const c: Required<FogOptions> = {
    seed: 1,
    count: 10,
    width: scene.scale.width,
    y: scene.scale.height * 0.7,
    height: 70,
    radius: 200,
    color: 0xe1eee2,
    opacity: 0.25,
    speed: -100,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const margin = c.radius * 1.2
  const loop = c.width + margin * 2
  const texture = blobTexture(scene)
  const blobs: Phaser.GameObjects.Image[] = []
  for (let i = 0; i < c.count; i++) {
    blobs.push(scene.add.image(0, 0, texture).setTint(c.color).setDepth(c.depth))
  }

  return createEffect({
    objects: blobs,
    intensity: c.intensity,
    draw(t, level, scroll) {
      blobs.forEach((s, i) => {
        const v = c.speed * (0.6 + azar(i, c.seed, 1) * 0.8)
        const x = mod(azar(i, c.seed, 2) * loop + v * scroll, loop) - margin
        const y = c.y + (azar(i, c.seed, 3) - 0.5) * c.height + Math.sin(t * 0.35 + azar(i, c.seed, 4) * 6.283) * 6
        const r = c.radius * (0.6 + azar(i, c.seed, 5) * 0.8)
        const breathe = 0.35 + 0.65 * ruido1(t * 0.22 + i * 3.7, c.seed)
        s.setPosition(x, y).setDisplaySize(r * 2, r * 2 * 0.42).setAlpha(c.opacity * level * breathe)
      })
    },
  })
}
