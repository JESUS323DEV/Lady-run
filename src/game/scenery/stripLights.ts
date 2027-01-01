import Phaser from 'phaser'
import { azar, ruido1, limitar } from '../effects/utils'
import { blobTexture } from '../effects/textures'
import type { WindowBox } from '../effects/index'

// Luces de noche (ventanas, faroles, braseros) de las imagenes del paisaje por capas, con la misma
// idea que las de la ciudad original: cada luz es un recuadro de la imagen de "solo luces" con su
// propio halo calido; se encienden una a una segun sube la noche (cada una con su umbral), parpadean
// un poco y varian despacio por su cuenta; y detras de cada grupo de luces (un edificio) hay un
// resplandor grande y suave que crece con cuantas de ellas estan encendidas.
export interface StripLightSource {
  // Textura de la imagen del paisaje a la que se pegan.
  base: string
  // Textura de la imagen de solo luces (misma medida que la del paisaje).
  lights: string
  boxes: readonly WindowBox[]
  depth: number
  // Opacidad maxima (la de la capa a la que pertenecen, para que no destaquen sobre ella).
  alpha?: number
  seed: number
}

export interface StripLights {
  hideAll(): void
  // Coloca las luces de una imagen que esta en (left, top) y se muestra con ese ancho y alto.
  place(base: string, left: number, top: number, width: number, height: number): void
  // Anima las luces colocadas. `level` es lo de noche que es (0 a 1).
  update(time: number, level: number): void
  destroy(): void
}

const COPIES = 3
const HALO_SCALE = 4.5
const HALO_OPACITY = 0.4
const GLOW_OPACITY = 0.22
const GLOW_PAD = 60
const BUILDING_GAP = 100
const STAGGER = 0.7
const FLICKER = 0.08
const HALO_COLOR = 0xffbe6e
const GLOW_COLOR = 0xffa85a
const SCREEN_MARGIN = 120

interface Placement {
  source: number
  copy: number
  left: number
  top: number
  sx: number
  sy: number
}

export function createStripLights(scene: Phaser.Scene, sources: StripLightSource[]): StripLights {
  const blob = blobTexture(scene)

  const prepared = sources.map((source) => {
    const texture = scene.textures.get(source.lights)
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
    const size = texture.getSourceImage()

    // Edificios: luces de izquierda a derecha, en el mismo grupo mientras la separacion con la anterior no
    // pase de BUILDING_GAP.
    const groups: { members: number[]; right: number }[] = []
    source.boxes
      .map((box, index) => ({ box, index }))
      .sort((a, b) => a.box.x - b.box.x)
      .forEach(({ box, index }) => {
        const last = groups[groups.length - 1]
        if (last && box.x - last.right <= BUILDING_GAP) {
          last.members.push(index)
          last.right = Math.max(last.right, box.x + box.w)
        } else groups.push({ members: [index], right: box.x + box.w })
      })

    source.boxes.forEach((box, index) => {
      const frame = `luz-${index}`
      if (!texture.has(frame)) texture.add(frame, 0, box.x, box.y, box.w, box.h)
    })

    const make = (texture: string, frame?: string) => scene.add.image(0, 0, texture, frame).setDepth(source.depth).setVisible(false)
    const copies = Array.from({ length: COPIES }, () => ({
      // Los resplandores de edificio se crean antes que las ventanas, para quedar detras.
      buildings: groups.map((group) => ({
        group,
        glow: make(blob).setTint(GLOW_COLOR).setBlendMode(Phaser.BlendModes.ADD),
      })),
      windows: source.boxes.map((box, index) => ({
        box,
        glass: make(source.lights, `luz-${index}`),
        halo: make(blob).setTint(HALO_COLOR).setBlendMode(Phaser.BlendModes.ADD),
      })),
    }))
    return {
      source,
      width: size.width,
      height: size.height,
      copies,
      state: source.boxes.map(() => 0),
    }
  })

  let placements: Placement[] = []
  const everyImage = () =>
    prepared.flatMap(({ copies }) =>
      copies.flatMap(({ buildings, windows }) => [
        ...buildings.map(({ glow }) => glow),
        ...windows.flatMap(({ glass, halo }) => [glass, halo]),
      ]),
    )

  return {
    hideAll() {
      placements = []
      everyImage().forEach((image) => image.setVisible(false))
    },
    place(base, left, top, width, height) {
      prepared.forEach((entry, source) => {
        if (entry.source.base !== base) return
        const copy = placements.filter((p) => p.source === source).length
        if (copy >= COPIES) return
        placements.push({ source, copy, left, top, sx: width / entry.width, sy: height / entry.height })
      })
    },
    update(time, level) {
      const screenWidth = scene.scale.width
      // Estado de cada luz (0 a 1): encendido escalonado por umbral, con parpadeo leve y variacion lenta.
      prepared.forEach(({ source, state }) => {
        state.forEach((_, index) => {
          const threshold = azar(index, source.seed, 1) * STAGGER
          const on = limitar((level - threshold) / (1 - STAGGER + 0.001))
          const quick = 1 - FLICKER * ruido1(time * (1.5 + azar(index, source.seed, 2) * 2) + index * 7.1, source.seed + 9)
          const slow = 0.88 + 0.12 * ruido1(time * 0.07 + index * 5.3, source.seed)
          state[index] = on * quick * slow
        })
      })

      placements.forEach(({ source, copy, left, top, sx, sy }) => {
        const entry = prepared[source]
        const maxAlpha = entry.source.alpha ?? 1
        const { buildings, windows } = entry.copies[copy]

        buildings.forEach(({ group, glow }, i) => {
          const boxes = group.members.map((m) => entry.source.boxes[m])
          const x0 = Math.min(...boxes.map((b) => b.x))
          const x1 = Math.max(...boxes.map((b) => b.x + b.w))
          const y0 = Math.min(...boxes.map((b) => b.y))
          const y1 = Math.max(...boxes.map((b) => b.y + b.h))
          const lit = group.members.reduce((sum, m) => sum + entry.state[m], 0) / group.members.length
          const x = left + ((x0 + x1) / 2) * sx
          const breath = 0.9 + 0.1 * ruido1(time * 0.1 + i * 3.7, entry.source.seed + 4)
          const visible = lit > 0.001 && x > -SCREEN_MARGIN - 300 && x < screenWidth + SCREEN_MARGIN + 300
          glow.setVisible(visible)
          if (!visible) return
          glow
            .setPosition(x, top + ((y0 + y1) / 2) * sy)
            .setDisplaySize((x1 - x0 + 2 * GLOW_PAD) * sx * 1.2, (y1 - y0 + 2 * GLOW_PAD) * sy * 1.2)
            .setAlpha(GLOW_OPACITY * lit * breath * maxAlpha)
        })

        windows.forEach(({ box, glass, halo }, index) => {
          const k = entry.state[index]
          const x = left + (box.x + box.w / 2) * sx
          const visible = k > 0.001 && x > -SCREEN_MARGIN && x < screenWidth + SCREEN_MARGIN
          glass.setVisible(visible)
          halo.setVisible(visible)
          if (!visible) return
          const y = top + (box.y + box.h / 2) * sy
          const haloSize = Math.max(box.w * sx, box.h * sy) * HALO_SCALE
          glass.setPosition(x, y).setDisplaySize(box.w * sx, box.h * sy).setAlpha(k * maxAlpha)
          halo.setPosition(x, y).setDisplaySize(haloSize, haloSize).setAlpha(HALO_OPACITY * k * maxAlpha)
        })
      })
    },
    destroy() {
      everyImage().forEach((image) => image.destroy())
    },
  }
}
