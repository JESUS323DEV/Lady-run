import Phaser from 'phaser'
import { mod } from './utils'
import { blobTexture } from './textures'
import { createEffect, type Effect } from './createEffect'

interface MoonOptions {
  x?: number
  y?: number
  radius?: number
  color?: number
  haloColor?: number
  haloScale?: number
  haloOpacity?: number
  opacity?: number
  speed?: number
  loopWidth?: number
  depth?: number
  intensity?: number
}

// Luna: disco palido con unos crateres suaves y un halo frio en mezcla aditiva. Puede derivar a
// `speed` px/s (hacia la izquierda) y vuelve a entrar por la derecha cuando sale por completo,
// para moverse con un cielo que se desplaza.
//
// Opciones (todas opcionales):
//   x, y          posicion inicial del centro
//   radius        radio del disco
//   color         color Phaser del disco
//   haloColor     color Phaser del halo
//   haloScale     radio del halo, en veces el del disco
//   haloOpacity   opacidad del halo
//   opacity       opacidad del disco
//   speed         px/s hacia la izquierda; 0 = fija
//   loopWidth     ancho de la vuelta (por defecto, el de la escena)
//   depth         orden de dibujado
//   intensity     multiplicador de opacidad
export function createMoon(scene: Phaser.Scene, options: MoonOptions = {}): Effect {
  const c: Required<MoonOptions> = {
    x: 600,
    y: 70,
    radius: 20,
    color: 0xeef2ff,
    haloColor: 0x9db8ff,
    haloScale: 5,
    haloOpacity: 0.35,
    opacity: 1,
    speed: 0,
    loopWidth: scene.scale.width,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const margin = c.radius * c.haloScale + 20
  const period = c.loopWidth + margin * 2
  const halo = scene.add
    .image(0, 0, blobTexture(scene))
    .setTint(c.haloColor)
    .setDisplaySize(c.radius * 2 * c.haloScale, c.radius * 2 * c.haloScale)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(c.depth)
  const disc = scene.add.circle(0, 0, c.radius, c.color).setDepth(c.depth + 0.01)
  // Crateres: circulos de gris azulado, relativos al radio.
  const craters = [
    { dx: -0.3, dy: -0.25, r: 0.26 },
    { dx: 0.35, dy: 0.1, r: 0.18 },
    { dx: -0.05, dy: 0.45, r: 0.14 },
  ].map(({ dx, dy, r }) => ({
    dx: dx * c.radius,
    dy: dy * c.radius,
    shape: scene.add.circle(0, 0, r * c.radius, 0x9aa8cc).setDepth(c.depth + 0.02),
  }))

  return createEffect({
    objects: [halo, disc, ...craters.map((k) => k.shape)],
    intensity: c.intensity,
    draw(_t, level, scroll) {
      const x = mod(c.x - scroll * c.speed + margin, period) - margin
      halo.setPosition(x, c.y).setAlpha(c.haloOpacity * level)
      disc.setPosition(x, c.y).setAlpha(c.opacity * level)
      craters.forEach((k) => k.shape.setPosition(x + k.dx, c.y + k.dy).setAlpha(0.35 * level))
    },
  })
}
