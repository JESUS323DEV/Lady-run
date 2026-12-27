import { vignetteTexture } from './textures.js'
import { createEffect } from './createEffect.js'

// Viñeta: oscurece suavemente los bordes (principio de `vineta` de HighLoop). Va fija a la pantalla.
//
// Opciones (todas opcionales):
//   width, height  tamaño cubierto (por defecto, toda la escena)
//   color     [r, g, b] del borde oscuro (por defecto verde oscuro del bosque)
//   depth     orden de dibujado
//   intensity multiplicador de la oscuridad de los bordes (1 = la configurada en la textura)
export function createVignette(scene, options = {}) {
  const c = {
    width: scene.scale.width,
    height: scene.scale.height,
    color: undefined,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const image = scene.add
    .image(0, 0, vignetteTexture(scene, c.width, c.height, c.color))
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(c.depth)
    .setAlpha(c.intensity)

  return createEffect({
    objects: [image],
    intensity: c.intensity,
    draw(t, level) {
      image.setAlpha(level)
    },
  })
}
