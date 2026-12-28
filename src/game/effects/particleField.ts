import Phaser from 'phaser'
import { azar, limitar, mod, type Area } from './utils'
import { glintTexture, leafTexture, streakTexture } from './textures'
import { createEffect, type Effect } from './createEffect'

interface Sway {
  amplitude: number
  frequency: number
}

interface ParticleFieldOptions {
  seed?: number
  count?: number
  lifetime?: number
  area?: Area
  vx?: [number, number]
  vy?: [number, number]
  sway?: Sway | null
  size?: [number, number]
  colors?: number[]
  shape?: 'glint' | 'leaf' | 'streak'
  flicker?: number
  opacity?: number
  additive?: boolean
  spin?: number
  wind?: () => number
  depth?: number
  intensity?: number
}

// Campo de particulas analitico (principio de `particulas` de HighLoop): la posicion de cada
// particula se calcula directamente a partir del tiempo, sin simulacion ni estado. Cada
// particula es un sprite reutilizado; al cumplir su vida reaparece en otro punto.
// Sirve para polvo luminoso (shape 'glint') y para hojas (shape 'leaf'); se usa una instancia
// por capa de profundidad.
//
// Opciones (todas opcionales):
//   seed       semilla del azar
//   count      numero de particulas
//   lifetime   segundos que vive cada una antes de reaparecer
//   area       {x, y, width, height} zona donde nacen
//   vx, vy     [min, max] velocidad en px/s
//   sway       {amplitude, frequency} balanceo lateral (omitir para no balancear)
//   size       [min, max] tamaño (glint: radio del nucleo; leaf: semieje mayor; streak: largo = 16 x size)
//   colors     lista de colores Phaser; cada particula toma uno
//   shape      'glint' | 'leaf' | 'streak' (racha alargada, para viento o arena)
//   flicker    0 a 1, cuanto parpadea el brillo
//   opacity    opacidad maxima
//   additive   true para mezcla aditiva (brillos)
//   spin       radianes/s de giro (hojas)
//   wind       funcion que devuelve una velocidad horizontal extra (px/s, negativa = izquierda), consultada
//              en cada fotograma; sirve para empujar las particulas segun la velocidad del mundo
//   depth      orden de dibujado
//   intensity  multiplicador de opacidad
export function createParticleField(scene: Phaser.Scene, options: ParticleFieldOptions = {}): Effect {
  const c: Required<ParticleFieldOptions> = {
    seed: 1,
    count: 30,
    lifetime: 7,
    area: { x: 0, y: 0, width: scene.scale.width, height: scene.scale.height },
    vx: [-100, -50],
    vy: [-10, 10],
    sway: null,
    size: [1, 2],
    colors: [0xffffff],
    shape: 'glint',
    flicker: 0,
    opacity: 1,
    additive: false,
    spin: 2,
    wind: () => 0,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const texture =
    c.shape === 'leaf' ? leafTexture(scene) : c.shape === 'streak' ? streakTexture(scene) : glintTexture(scene)
  const items: { s: Phaser.GameObjects.Image; cycle: number | null }[] = []
  for (let i = 0; i < c.count; i++) {
    const s = scene.add.image(0, 0, texture).setDepth(c.depth).setVisible(false)
    if (c.additive) s.setBlendMode(Phaser.BlendModes.ADD)
    items.push({ s, cycle: null })
  }

  return createEffect({
    objects: items.map((item) => item.s),
    intensity: c.intensity,
    draw(t, level) {
      const wind = c.wind()
      for (let i = 0; i < c.count; i++) {
        const item = items[i]
        const offset = azar(i, c.seed, 1) * c.lifetime
        const cycle = Math.floor((t + offset) / c.lifetime)
        const age = mod(t + offset, c.lifetime)
        const u = age / c.lifetime
        const r = (k: number) => azar(i, c.seed * 31 + cycle, k + 10)

        const vx = c.vx[0] + (c.vx[1] - c.vx[0]) * r(1)
        const vy = c.vy[0] + (c.vy[1] - c.vy[0]) * r(2)
        let x = c.area.x + r(3) * c.area.width + (vx + wind) * age
        const y = c.area.y + r(4) * c.area.height + vy * age
        if (c.sway) x += Math.sin(age * c.sway.frequency * 6.283 + r(5) * 6.283) * c.sway.amplitude

        const fadeIn = limitar(u / 0.15)
        const fadeOut = limitar((1 - u) / 0.3)
        let alpha = c.opacity * level * Math.min(fadeIn, fadeOut)
        if (c.flicker) alpha *= 1 - c.flicker * (0.5 + 0.5 * Math.sin(t * (3 + r(6) * 6) + r(7) * 6.283))
        if (alpha <= 0.003) {
          item.s.setVisible(false)
          continue
        }

        const size = c.size[0] + (c.size[1] - c.size[0]) * r(8)
        if (item.cycle !== cycle) {
          item.cycle = cycle
          item.s.setTint(c.colors[Math.floor(r(9) * c.colors.length)])
        }
        item.s.setVisible(true).setPosition(x, y).setAlpha(alpha)

        if (c.shape === 'leaf') {
          // Largo 2*size, ancho size; gira y se voltea en el aire.
          const angle = r(11) * 6.283 + age * c.spin + Math.sin(age * 3 + r(12) * 6) * 0.6
          const flip = 0.45 + 0.55 * Math.abs(Math.sin(age * 2.2 + r(13) * 6))
          item.s.setRotation(angle).setDisplaySize(size * 2, size * flip)
        } else if (c.shape === 'streak') {
          // Trazo alargado en la direccion del movimiento: largo 16*size, grueso 1.4*size.
          item.s.setRotation(Math.atan2(vy, vx + wind)).setDisplaySize(size * 16, size * 1.4)
        } else {
          item.s.setDisplaySize(size * 6, size * 6)
        }
      }
    },
  })
}
