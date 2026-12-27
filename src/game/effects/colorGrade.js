import { createEffect } from './createEffect.js'

// Capa de color uniforme sobre la escena (principio de `tinte` de HighLoop): da una luz
// calida o fria comun a todo lo que queda por debajo. Va fija a la pantalla.
//
// Opciones (todas opcionales):
//   color     color Phaser de la capa
//   opacity   opacidad de la capa
//   width, height  tamaño cubierto (por defecto, toda la escena)
//   depth     orden de dibujado; lo que tenga menos profundidad queda teñido
//   intensity multiplicador de opacidad
export function createColorGrade(scene, options = {}) {
  const c = {
    color: 0xffe2aa,
    opacity: 0.14,
    width: scene.scale.width,
    height: scene.scale.height,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const layer = scene.add
    .rectangle(0, 0, c.width, c.height, c.color, c.opacity * c.intensity)
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(c.depth)
  let applied = c.intensity

  return createEffect({
    objects: [layer],
    intensity: c.intensity,
    draw(t, level) {
      if (level === applied) return
      applied = level
      layer.setFillStyle(c.color, c.opacity * level)
    },
  })
}
