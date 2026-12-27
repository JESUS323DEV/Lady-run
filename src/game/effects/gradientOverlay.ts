import Phaser from 'phaser'
import { gradientTexture, type GradientStop } from './textures'
import { createEffect, type Effect } from './createEffect'

type GradientBlend = 'normal' | 'add' | 'multiply'

interface GradientOverlayOptions {
  stops?: GradientStop[]
  blend?: GradientBlend
  width?: number
  height?: number
  opacity?: number
  depth?: number
  intensity?: number
}

// Degradado vertical de color sobre toda la escena, fijo a la pantalla. Sirve para dar un
// cielo de atardecer, oscurecer el suelo o enfriar las sombras sin recortar el fondo en bandas:
// es un unico degradado continuo con la transparencia que se indique en cada punto.
//
// Opciones (todas opcionales):
//   stops      lista de puntos {at, color: [r, g, b], alpha}; `at` va de 0 (arriba) a 1 (abajo)
//   blend      'normal' | 'add' | 'multiply'
//   width, height  tamaño cubierto (por defecto, toda la escena)
//   opacity    multiplicador general de opacidad
//   depth      orden de dibujado; lo que tenga menos profundidad queda afectado
//   intensity  multiplicador de opacidad
export function createGradientOverlay(scene: Phaser.Scene, options: GradientOverlayOptions = {}): Effect {
  const c: Required<GradientOverlayOptions> = {
    stops: [
      { at: 0, color: [255, 255, 255], alpha: 0 },
      { at: 1, color: [255, 255, 255], alpha: 0 },
    ],
    blend: 'normal',
    width: scene.scale.width,
    height: scene.scale.height,
    opacity: 1,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const modes: Record<GradientBlend, Phaser.BlendModes> = {
    normal: Phaser.BlendModes.NORMAL,
    add: Phaser.BlendModes.ADD,
    multiply: Phaser.BlendModes.MULTIPLY,
  }
  const image = scene.add
    .image(0, 0, gradientTexture(scene, c.width, c.height, c.stops))
    .setOrigin(0)
    .setScrollFactor(0)
    .setBlendMode(modes[c.blend])
    .setDepth(c.depth)
    .setAlpha(c.opacity * c.intensity)

  return createEffect({
    objects: [image],
    intensity: c.intensity,
    draw(_t, level) {
      image.setAlpha(c.opacity * level)
    },
  })
}
