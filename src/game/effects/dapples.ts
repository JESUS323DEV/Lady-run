import { azar, ruido1, mod } from './utils'
import { blobTexture } from './textures'
import type Phaser from 'phaser'
import { createEffect, type Effect } from './createEffect'

interface DapplesOptions {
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

// Sombras del follaje (principio de `sombrasFollaje` de HighLoop): manchas oscuras sobre el
// suelo que se mueven con el y cambian de intensidad, como luz entre las hojas.
//
// Opciones (todas opcionales):
//   seed      semilla del azar
//   count     numero de manchas
//   width     ancho de la zona de reparto (por defecto, el ancho de la escena)
//   y, height banda vertical donde caen (borde superior y alto)
//   radius    tamaño medio de cada mancha
//   color     color Phaser de la sombra
//   opacity   opacidad maxima
//   speed     px/s a los que avanza el suelo (hacia la izquierda); usar la velocidad del fondo
//   depth     orden de dibujado
//   intensity multiplicador de opacidad
export function createDapples(scene: Phaser.Scene, options: DapplesOptions = {}): Effect {
  const c: Required<DapplesOptions> = {
    seed: 3,
    count: 12,
    width: scene.scale.width,
    y: scene.scale.height * 0.7,
    height: 100,
    radius: 90,
    color: 0x06180a,
    opacity: 0.2,
    speed: 100,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const loop = c.width + c.radius * 2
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
        const x = mod(azar(i, c.seed, 1) * loop - c.speed * scroll, loop) - c.radius + (ruido1(t * 0.5 + i * 3.3, c.seed) - 0.5) * 30
        const y = c.y + azar(i, c.seed, 2) * c.height + (ruido1(t * 0.4 + i * 5.1, c.seed + 1) - 0.5) * 12
        const r = c.radius * (0.5 + azar(i, c.seed, 3))
        const a = c.opacity * level * (0.4 + 0.6 * ruido1(t * 0.7 + i * 2.2, c.seed + 2))
        s.setPosition(x, y).setDisplaySize(r * 2, r * 2 * 0.4).setAlpha(a)
      })
    },
  })
}
