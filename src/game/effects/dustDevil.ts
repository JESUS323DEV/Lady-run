import { azar, limitar, mod, type Area } from './utils'
import { blobTexture } from './textures'
import type Phaser from 'phaser'
import { createEffect, type Effect } from './createEffect'

interface DustDevilOptions {
  seed?: number
  interval?: number
  duration?: number
  area?: Area
  speed?: number
  height?: number
  baseRadius?: number
  topRadius?: number
  count?: number
  spin?: number
  size?: [number, number]
  color?: number
  opacity?: number
  depth?: number
  intensity?: number
}

// Torbellino de polvo: una columna de particulas que giran en espiral, mas ancha arriba, y que
// cruza la escena de vez en cuando. Es analitico: todo se calcula a partir del tiempo, sin estado.
// Cada `interval` segundos aparece uno, dura `duration` segundos y se desvanece al principio y al final.
//
// Opciones (todas opcionales):
//   seed        semilla del azar (posicion y altura de cada aparicion)
//   interval    segundos entre apariciones
//   duration    segundos que dura cada torbellino
//   area        {x, y, width, height}: zona donde nace (x: borde derecho de salida; y: base)
//   speed       px/s hacia la izquierda con que cruza la pantalla
//   height      alto de la columna en px
//   baseRadius, topRadius   radio de la columna abajo y arriba, en px
//   count       particulas por torbellino
//   spin        radianes/s de giro
//   size        [min, max] tamaño de cada particula
//   color       color Phaser
//   opacity     opacidad maxima
//   depth       orden de dibujado
//   intensity   multiplicador de opacidad
export function createDustDevil(scene: Phaser.Scene, options: DustDevilOptions = {}): Effect {
  const c: Required<DustDevilOptions> = {
    seed: 1,
    interval: 14,
    duration: 7,
    area: { x: scene.scale.width + 60, y: scene.scale.height * 0.85, width: 200, height: 30 },
    speed: 160,
    height: 90,
    baseRadius: 5,
    topRadius: 26,
    count: 22,
    spin: 5,
    size: [5, 10],
    color: 0xe6c898,
    opacity: 0.4,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture = blobTexture(scene)
  const bits: Phaser.GameObjects.Image[] = []
  for (let i = 0; i < c.count; i++) {
    bits.push(scene.add.image(0, 0, texture).setTint(c.color).setDepth(c.depth).setVisible(false))
  }

  return createEffect({
    objects: bits,
    intensity: c.intensity,
    draw(t, level) {
      const cycle = Math.floor(t / c.interval)
      const age = mod(t, c.interval)
      if (age > c.duration) {
        bits.forEach((b) => b.setVisible(false))
        return
      }
      const u = age / c.duration
      const life = Math.min(limitar(u / 0.2), limitar((1 - u) / 0.2))
      const startX = c.area.x + azar(cycle, c.seed, 1) * c.area.width
      const baseY = c.area.y + azar(cycle, c.seed, 2) * c.area.height
      const cx = startX - c.speed * age + Math.sin(age * 0.9) * 14

      bits.forEach((b, i) => {
        // Reparto por altura (0 = base, 1 = copa) con un desfase propio de cada particula.
        const h = mod(i / c.count + age * 0.35, 1)
        const radius = c.baseRadius + (c.topRadius - c.baseRadius) * h
        const angle = age * c.spin + h * 9 + azar(i, c.seed, 3) * 6.283
        const x = cx + Math.cos(angle) * radius
        const y = baseY - h * c.height + Math.sin(angle) * radius * 0.25
        const size = c.size[0] + (c.size[1] - c.size[0]) * azar(i, c.seed, 4)
        const alpha = c.opacity * level * life * (1 - h * 0.6)
        b.setVisible(true).setPosition(x, y).setDisplaySize(size * 2, size * 1.6).setAlpha(alpha)
      })
    },
  })
}
