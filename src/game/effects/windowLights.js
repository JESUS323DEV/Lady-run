import Phaser from 'phaser'
import { azar, ruido1, smoothstep } from './utils.js'
import { blobTexture } from './textures.js'
import { createEffect } from './createEffect.js'
import { anchorX } from './anchor.js'

// Luces cálidas de ventanas y faroles, ancladas al fondo (se desplazan con él). Cada luz tiene
// un núcleo rectangular (la ventana) y un halo suave en mezcla aditiva. Cada una parpadea muy
// poco y, ademas, sube y baja de intensidad muy despacio por su cuenta, de modo que unas
// ventanas parecen mas encendidas que otras y varian con el tiempo.
//
// Opciones (todas opcionales):
//   seed       semilla del azar
//   points     lista de luces: {x, y, width, height, color, strength}
//              x, y: centro en coordenadas de la IMAGEN del fondo; width, height: tamaño del
//              nucleo (por defecto 5x7); color y strength (0 a 1) sustituyen a los generales.
//              Opcional pool {y, width, height}: charco de luz plano en el suelo bajo la luz,
//              centrado en y (imagen), con el mismo parpadeo que la luz
//   color      color Phaser por defecto de las luces
//   haloScale  tamaño del halo respecto al nucleo
//   opacity    opacidad maxima del nucleo
//   haloOpacity opacidad maxima del halo
//   poolOpacity opacidad maxima de los charcos de luz
//   flicker    0 a 1, parpadeo rapido y leve
//   variation  0 a 1, cuanto se apagan y encienden despacio (0 = siempre encendidas)
//   speed      px/s a la que se desplaza el fondo
//   loopWidth  ancho del fondo antes de repetirse
//   depth      orden de dibujado
//   intensity  multiplicador de opacidad
export function createWindowLights(scene, options = {}) {
  const c = {
    seed: 1,
    points: [],
    color: 0xffc46a,
    haloScale: 4,
    opacity: 0.55,
    haloOpacity: 0.35,
    poolOpacity: 0.3,
    flicker: 0.12,
    variation: 0.5,
    speed: 0,
    loopWidth: scene.scale.width,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture = blobTexture(scene)
  // Cada luz se dibuja dos veces (x y x + loopWidth): el fondo son dos copias contiguas.
  const makeLight = (p) => {
    const w = p.width ?? 5
    const h = p.height ?? 7
    const color = p.color ?? c.color
    return {
      p,
      w,
      h,
      strength: p.strength ?? 1,
      halo: scene.add.image(0, 0, texture).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(c.depth),
      core: scene.add.rectangle(0, 0, w, h, color).setBlendMode(Phaser.BlendModes.ADD).setDepth(c.depth),
      pool: p.pool
        ? scene.add.image(0, 0, texture).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(c.depth)
        : null,
    }
  }
  const lights = c.points.flatMap((p) => [makeLight(p), makeLight(p)])

  return createEffect({
    objects: lights.flatMap((l) => [l.halo, l.core, l.pool].filter(Boolean)),
    intensity: c.intensity,
    draw(t, level) {
      const anchor = { speed: c.speed, loopWidth: c.loopWidth }
      lights.forEach((l, i) => {
        // Subida y bajada lenta: la luz se mueve entre ~0,3 y 1 segun su propio ruido.
        const slow = smoothstep(0.2 + ruido1(t * 0.06 + (i >> 1) * 5.3, c.seed) * 0.6)
        const base = 1 - c.variation * (1 - 0.3 - 0.7 * slow)
        const quick = 1 - c.flicker * ruido1(t * (2.5 + azar(i >> 1, c.seed, 2) * 2) + (i >> 1) * 7.1, c.seed + 9)
        const k = base * quick * l.strength * level
        const copy = i % 2
        const x = anchorX(l.p.x, t, anchor) + copy * c.loopWidth
        const onScreen = x < scene.scale.width + 120
        ;[l.halo, l.core, l.pool].forEach((o) => o && o.setVisible(onScreen))
        if (!onScreen) return
        const halo = Math.max(l.w, l.h) * c.haloScale
        l.halo.setPosition(x, l.p.y).setDisplaySize(halo, halo).setAlpha(c.haloOpacity * k)
        l.core.setPosition(x, l.p.y).setAlpha(c.opacity * k)
        if (l.pool) l.pool.setPosition(x, l.p.pool.y).setDisplaySize(l.p.pool.width, l.p.pool.height).setAlpha(c.poolOpacity * k)
      })
    },
  })
}
