import Phaser from 'phaser'

// Resplandores de luz (fogatas, fraguas, faroles) pegados a una imagen del paisaje: se mueven con
// ella, se encienden segun lo de noche que sea y parpadean un poco.
export interface GlowSpot {
  // Posicion y radio en pixeles de la imagen original (1755x896).
  x: number
  y: number
  radius: number
}

export interface GlowSource {
  texture: string
  spots: GlowSpot[]
}

export interface Glows {
  // Esconde todos los resplandores; luego se colocan solo los de las imagenes que se ven.
  hideAll(): void
  // Coloca los resplandores de una imagen cuya esquina superior izquierda esta en (left, top) y que
  // se muestra a esa escala respecto a la original.
  place(texture: string, left: number, top: number, scale: number): void
  // Cuanto brillan (0 apagados, 1 del todo encendidos).
  setLevel(level: number): void
  update(time: number): void
  destroy(): void
}

const GLOW_TEXTURE = 'scenery-glow'
const GLOW_SIZE = 128
const GLOW_DEPTH = 1.05
const GLOW_MAX_ALPHA = 0.7
const GLOW_TINT = 0xffa040

function makeGlowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(GLOW_TEXTURE)) return
  const canvas = scene.textures.createCanvas(GLOW_TEXTURE, GLOW_SIZE, GLOW_SIZE)
  const context = canvas?.getContext()
  if (!canvas || !context) return
  const half = GLOW_SIZE / 2
  const gradient = context.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.4)')
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE)
  canvas.refresh()
}

export function createGlows(scene: Phaser.Scene, sources: GlowSource[]): Glows {
  makeGlowTexture(scene)
  const entries = sources.flatMap(({ texture, spots }) =>
    spots.map((spot, index) => ({
      texture,
      spot,
      phase: index * 1.7 + texture.length,
      image: scene.add
        .image(0, 0, GLOW_TEXTURE)
        .setDepth(GLOW_DEPTH)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(GLOW_TINT)
        .setVisible(false),
    })),
  )
  let level = 0
  let time = 0

  const refresh = () => {
    entries.forEach(({ image, phase }) => {
      const flicker = 0.82 + 0.12 * Math.sin(time * 9 + phase) + 0.06 * Math.sin(time * 23 + phase * 2)
      image.setAlpha(level * flicker * GLOW_MAX_ALPHA)
    })
  }

  return {
    hideAll() {
      entries.forEach(({ image }) => image.setVisible(false))
    },
    place(texture, left, top, scale) {
      entries.forEach(({ texture: own, spot, image }) => {
        if (own !== texture) return
        image
          .setPosition(left + spot.x * scale, top + spot.y * scale)
          .setScale((spot.radius * scale * 2) / GLOW_SIZE)
          .setVisible(level > 0.01)
      })
    },
    setLevel(next) {
      level = next
      refresh()
    },
    update(next) {
      time = next
      refresh()
    },
    destroy() {
      entries.forEach(({ image }) => image.destroy())
    },
  }
}
