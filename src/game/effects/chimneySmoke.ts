import { azar, limitar, mod, type Point } from './utils'
import { blobTexture } from './textures'
import type Phaser from 'phaser'
import { createEffect, type Effect } from './createEffect'
import { anchorX } from './anchor'

export interface SmokeSource extends Point {
  strength?: number
}

interface ChimneySmokeOptions {
  seed?: number
  sources?: SmokeSource[]
  puffs?: number
  lifetime?: number
  rise?: number
  drift?: number
  wobble?: number
  size?: [number, number]
  color?: number
  opacity?: number
  speed?: number
  loopWidth?: number
  depth?: number
  intensity?: number
}

interface Puff {
  source: SmokeSource
  s: number
  i: number
  image: Phaser.GameObjects.Image
}

// Humo suave que sale de puntos del fondo (chimeneas) y sube creciendo y desvaneciendose.
// Es analitico: la posicion de cada bocanada se calcula a partir del tiempo, sin estado.
// El humo queda en el aire del escenario: nace en el punto anclado al fondo y despues se
// desplaza con el (mas la deriva del viento), asi no se pega a la pantalla.
//
// Opciones (todas opcionales):
//   seed        semilla del azar
//   sources     lista de puntos {x, y} en coordenadas de la IMAGEN del fondo, y opcional {strength}
//   puffs       bocanadas simultaneas por chimenea
//   lifetime    segundos que vive cada bocanada
//   rise        px/s de ascenso
//   drift       px/s de deriva horizontal del viento (negativo = izquierda)
//   wobble      amplitud en px del balanceo lateral
//   size        [inicial, final] radio de la bocanada en px
//   color       color Phaser del humo
//   opacity     opacidad maxima
//   speed       px/s a la que se desplaza el fondo
//   loopWidth   ancho del fondo antes de repetirse
//   depth       orden de dibujado
//   intensity   multiplicador de opacidad
export function createChimneySmoke(scene: Phaser.Scene, options: ChimneySmokeOptions = {}): Effect {
  const c: Required<ChimneySmokeOptions> = {
    seed: 1,
    sources: [],
    puffs: 5,
    lifetime: 5,
    rise: 14,
    drift: 6,
    wobble: 4,
    size: [3, 11],
    color: 0xd9d2c6,
    opacity: 0.32,
    speed: 0,
    loopWidth: scene.scale.width,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture = blobTexture(scene)
  const puffs: Puff[] = []
  c.sources.forEach((source, s) => {
    for (let i = 0; i < c.puffs; i++) {
      puffs.push({ source, s, i, image: scene.add.image(0, 0, texture).setTint(c.color).setDepth(c.depth) })
    }
  })

  return createEffect({
    objects: puffs.map((p) => p.image),
    intensity: c.intensity,
    draw(t, level, scroll) {
      const anchor = { speed: c.speed, loopWidth: c.loopWidth }
      puffs.forEach((p) => {
        const phase = azar(p.s, c.seed, 1) * c.lifetime
        // Cada bocanada se reparte en el ciclo; la desviacion por ciclo evita que se repitan.
        const shifted = t + phase + (p.i / c.puffs) * c.lifetime
        const cycle = Math.floor(shifted / c.lifetime)
        const age = mod(shifted, c.lifetime)
        const u = age / c.lifetime
        const r = (k: number) => azar(p.s * 17 + p.i, c.seed * 13 + cycle, k)

        const strength = p.source.strength ?? 1
        const alpha = c.opacity * level * strength * limitar(u / 0.2) * (1 - u) * (1 - u)
        if (alpha <= 0.002) {
          p.image.setVisible(false)
          return
        }
        const x = anchorX(p.source.x + c.drift * age + Math.sin(age * 1.3 + r(1) * 6.283) * c.wobble + (r(2) - 0.5) * 4, scroll, anchor)
        const y = p.source.y - c.rise * age
        const radius = c.size[0] + (c.size[1] - c.size[0]) * Math.sqrt(u)
        p.image.setVisible(true).setPosition(x, y).setDisplaySize(radius * 2, radius * 1.7).setAlpha(alpha)
      })
    },
  })
}
