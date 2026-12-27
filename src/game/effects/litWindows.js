import Phaser from 'phaser'
import { azar, ruido1, limitar } from './utils.js'
import { blobTexture } from './textures.js'
import { createEffect } from './createEffect.js'
import { anchorX } from './anchor.js'

// Ventanas encendidas dibujadas por el artista, ancladas al fondo. Recorta de una capa de luces
// (misma medida que el fondo, solo con los cristales encendidos) un trozo por ventana y le suma un
// halo calido que se acumula en el centro de cada edificio. Con la intensidad subiendo, las
// ventanas se encienden una a una (cada una tiene su umbral) y, ya encendidas, varian muy poco.
//
// Opciones (todas opcionales salvo `texture` y `windows`):
//   texture     clave de la capa de luces ya cargada
//   image       {width, height} de la capa de luces (la medida del fondo original)
//   windows     recuadros {x, y, w, h} de cada ventana, en pixeles de esa capa
//   seed        semilla del azar
//   color       color Phaser del halo
//   haloScale   tamaño del halo respecto a la ventana
//   haloOpacity opacidad maxima del halo
//   stagger     0 a 1, cuanto se reparte el encendido entre ventanas (0 = todas a la vez)
//   flicker     0 a 1, parpadeo leve
//   speed       px/s a la que se desplaza el fondo
//   loopWidth   ancho del fondo antes de repetirse (y de la pantalla)
//   height      alto del fondo en pantalla
//   depth       orden de dibujado
//   intensity   multiplicador de opacidad
export function createLitWindows(scene, options = {}) {
  const c = {
    texture: '',
    image: { width: 1, height: 1 },
    windows: [],
    seed: 1,
    color: 0xffbe6e,
    haloScale: 4.5,
    haloOpacity: 0.4,
    stagger: 0.7,
    flicker: 0.08,
    speed: 0,
    loopWidth: scene.scale.width,
    height: scene.scale.height,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const sx = c.loopWidth / c.image.width
  const sy = c.height / c.image.height
  const blob = blobTexture(scene)
  const source = scene.textures.get(c.texture)
  source.setFilter(Phaser.Textures.FilterMode.LINEAR)

  // Cada ventana se dibuja dos veces (x y x + loopWidth): el fondo son dos copias contiguas.
  const makeWindow = (w, index) => {
    const frame = `win-${index}`
    if (!source.has(frame)) source.add(frame, 0, w.x, w.y, w.w, w.h)
    const cx = (w.x + w.w / 2) * sx
    const cy = (w.y + w.h / 2) * sy
    const width = w.w * sx
    const height = w.h * sy
    const size = Math.max(width, height) * c.haloScale
    return {
      cx,
      cy,
      threshold: azar(index, c.seed, 1) * c.stagger,
      glass: scene.add.image(0, 0, c.texture, frame).setDisplaySize(width, height).setDepth(c.depth),
      halo: scene.add.image(0, 0, blob).setTint(c.color).setBlendMode(Phaser.BlendModes.ADD)
        .setDisplaySize(size, size).setDepth(c.depth),
    }
  }
  const lights = c.windows.flatMap((w, i) => [makeWindow(w, i), makeWindow(w, i)])

  return createEffect({
    objects: lights.flatMap((l) => [l.glass, l.halo]),
    intensity: c.intensity,
    draw(t, level) {
      const anchor = { speed: c.speed, loopWidth: c.loopWidth }
      lights.forEach((l, i) => {
        const index = i >> 1
        // Encendido escalonado: cada ventana pasa de 0 a 1 en un tramo del nivel general.
        const on = limitar((level - l.threshold) / (1 - c.stagger + 0.001))
        const quick = 1 - c.flicker * ruido1(t * (1.5 + azar(index, c.seed, 2) * 2) + index * 7.1, c.seed + 9)
        const slow = 0.88 + 0.12 * ruido1(t * 0.07 + index * 5.3, c.seed)
        const k = on * quick * slow
        const x = anchorX(l.cx, t, anchor) + (i % 2) * c.loopWidth
        const onScreen = k > 0.001 && x < scene.scale.width + 120
        l.glass.setVisible(onScreen)
        l.halo.setVisible(onScreen)
        if (!onScreen) return
        l.glass.setPosition(x, l.cy).setAlpha(k)
        l.halo.setPosition(x, l.cy).setAlpha(c.haloOpacity * k)
      })
    },
  })
}
