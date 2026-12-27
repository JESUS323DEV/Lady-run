import Phaser from 'phaser'
import { azar, ruido1, type Point } from './utils'
import { rayTexture, RAY_TEXTURE_HEIGHT } from './textures'
import { createEffect, type Effect } from './createEffect'

interface LightRaysOptions {
  seed?: number
  count?: number
  origin?: Point
  angle?: number
  spread?: number
  length?: number
  color?: number
  opacity?: number
  depth?: number
  intensity?: number
}

// Haces de luz (principio de `rayosLuz` de HighLoop): cuñas suaves en mezcla aditiva que parten
// de un punto, cada una con su propia intensidad lenta y una oscilacion angular muy leve.
//
// Opciones (todas opcionales):
//   seed      semilla del azar
//   count     numero de haces
//   origin    {x, y} punto de donde parten (puede estar fuera de la pantalla)
//   angle     direccion central en radianes (0 = derecha, π/2 = abajo)
//   spread    apertura total del abanico, en radianes
//   length    largo de cada haz en px
//   color     color Phaser de la luz
//   opacity   opacidad maxima de cada haz
//   depth     orden de dibujado
//   intensity multiplicador de opacidad
export function createLightRays(scene: Phaser.Scene, options: LightRaysOptions = {}): Effect {
  const c: Required<LightRaysOptions> = {
    seed: 5,
    count: 10,
    origin: { x: -100, y: -100 },
    angle: -0.9,
    spread: 0.8,
    length: scene.scale.width * 1.5,
    color: 0xffecb4,
    opacity: 0.1,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture = rayTexture(scene)
  const rays: Phaser.GameObjects.Image[] = []
  for (let i = 0; i < c.count; i++) {
    const angle = c.angle + (azar(i, c.seed, 1) - 0.5) * c.spread
    const widthScale = 1.4 + azar(i, c.seed, 2) * 2.4
    rays.push(
      scene.add
        .image(c.origin.x, c.origin.y, texture)
        .setOrigin(0.5, 0)
        .setRotation(angle)
        .setScale(widthScale, c.length / RAY_TEXTURE_HEIGHT)
        .setTint(c.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(c.depth),
    )
  }

  return createEffect({
    objects: rays,
    intensity: c.intensity,
    draw(t, level) {
      rays.forEach((ray, i) => {
        const pulse = 0.35 + 0.65 * ruido1(t * 0.3 + i * 4.1, c.seed)
        ray.setAlpha(c.opacity * level * pulse)
        // Oscilacion angular muy leve: el aire se mueve.
        ray.setRotation(c.angle + (azar(i, c.seed, 1) - 0.5) * c.spread + (ruido1(t * 0.12 + i * 2.9, c.seed + 3) - 0.5) * 0.06)
      })
    },
  })
}
