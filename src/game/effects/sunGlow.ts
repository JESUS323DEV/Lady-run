import Phaser from 'phaser'
import { ruido1 } from './utils'
import { blobTexture } from './textures'
import { createEffect, type Effect } from './createEffect'

interface SunGlowOptions {
  x?: number
  y?: number
  width?: number
  height?: number
  color?: number
  opacity?: number
  depth?: number
  intensity?: number
}

// Brillo del sol: un halo grande en mezcla aditiva que respira despacio.
//
// Opciones (todas opcionales):
//   x, y      centro del halo
//   width, height  tamaño del halo
//   color     color Phaser
//   opacity   opacidad media
//   depth     orden de dibujado
//   intensity multiplicador de opacidad
export function createSunGlow(scene: Phaser.Scene, options: SunGlowOptions = {}): Effect {
  const c: Required<SunGlowOptions> = {
    x: 0,
    y: 0,
    width: scene.scale.width,
    height: scene.scale.height * 1.5,
    color: 0xffe8aa,
    opacity: 0.3,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const glow = scene.add
    .image(c.x, c.y, blobTexture(scene))
    .setDisplaySize(c.width, c.height)
    .setTint(c.color)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(c.depth)

  return createEffect({
    objects: [glow],
    intensity: c.intensity,
    draw(t, level) {
      glow.setAlpha(c.opacity * level * (0.82 + 0.18 * Math.sin(t * 0.4) + 0.1 * (ruido1(t * 0.25, 7) - 0.5)))
    },
  })
}
