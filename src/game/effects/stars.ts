import Phaser from 'phaser'
import { azar, mod, ruido1, type Area } from './utils'
import { glintTexture } from './textures'
import { createEffect, type Effect } from './createEffect'

interface StarsOptions {
  seed?: number
  count?: number
  area?: Area
  size?: [number, number]
  colors?: number[]
  twinkle?: number
  opacity?: number
  speed?: number
  loopWidth?: number
  depth?: number
  intensity?: number
}

interface Star {
  sprite: Phaser.GameObjects.Image
  baseX: number
  y: number
  rate: number
  bright: number
}

// Estrellas fijas que titilan. Cada una tiene su posicion, su tamaño y su ritmo de parpadeo
// (todo sale de la semilla y del tiempo, sin estado). Pueden derivar despacio a `speed` px/s y
// dan la vuelta cada `loopWidth`, para moverse con un cielo que se desplaza.
//
// Opciones (todas opcionales):
//   seed       semilla del azar
//   count      numero de estrellas
//   area       {x, y, width, height} zona donde se reparten
//   size       [min, max] radio del nucleo de cada estrella
//   colors     lista de colores Phaser; cada estrella toma uno
//   twinkle    0 a 1, cuanto titilan
//   opacity    opacidad maxima
//   speed      px/s hacia la izquierda; 0 = fijas
//   loopWidth  ancho de la vuelta (por defecto, el de la escena)
//   depth      orden de dibujado
//   intensity  multiplicador de opacidad
export function createStars(scene: Phaser.Scene, options: StarsOptions = {}): Effect {
  const c: Required<StarsOptions> = {
    seed: 1,
    count: 60,
    area: { x: 0, y: 0, width: scene.scale.width, height: 140 },
    size: [0.6, 1.6],
    colors: [0xffffff, 0xcfe0ff, 0xfff1d6],
    twinkle: 0.7,
    opacity: 1,
    speed: 0,
    loopWidth: scene.scale.width,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const margin = 20
  const period = c.loopWidth + margin * 2
  const texture = glintTexture(scene)
  const stars: Star[] = []
  for (let i = 0; i < c.count; i++) {
    const size = c.size[0] + azar(i, c.seed, 3) * (c.size[1] - c.size[0])
    const sprite = scene.add
      .image(0, 0, texture)
      .setDisplaySize(size * 6, size * 6)
      .setTint(c.colors[Math.floor(azar(i, c.seed, 4) * c.colors.length) % c.colors.length])
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(c.depth)
    stars.push({
      sprite,
      baseX: azar(i, c.seed, 1) * period,
      y: c.area.y + azar(i, c.seed, 2) * c.area.height,
      rate: 0.8 + azar(i, c.seed, 5) * 1.4,
      bright: 0.5 + azar(i, c.seed, 6) * 0.5,
    })
  }

  return createEffect({
    objects: stars.map((s) => s.sprite),
    intensity: c.intensity,
    draw(t, level, scroll) {
      stars.forEach((s, i) => {
        const x = mod(s.baseX - scroll * c.speed, period) - margin
        const flick = 1 - c.twinkle + c.twinkle * ruido1(t * s.rate + i * 5.3, c.seed)
        s.sprite.setPosition(c.area.x + x, s.y).setAlpha(c.opacity * level * s.bright * flick)
      })
    },
  })
}
