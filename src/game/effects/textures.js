import Phaser from 'phaser'

// Texturas que usan los efectos, dibujadas una sola vez en codigo (no son archivos de imagen).
// Cada efecto pide solo la que necesita; si ya existe en la escena no se vuelve a crear.
// Los efectos las animan con objetos de Phaser, sin redibujar canvas en cada fotograma.

const BLOB_KEY = 'fx-blob'
const GLINT_KEY = 'fx-glint'
const LEAF_KEY = 'fx-leaf'
const RAY_KEY = 'fx-ray'
const STREAK_KEY = 'fx-streak'

const RAY_WIDTH = 128
const RAY_HEIGHT = 1024

function canvasTexture(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) return key
  const tex = scene.textures.createCanvas(key, width, height)
  draw(tex.getContext(), width, height)
  tex.refresh()
  // Degradados suaves: el filtro vecino mas cercano del juego los dejaria en bloques.
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR)
  return key
}

// Mancha suave (niebla, sombras de follaje, brillo del sol). Mismos topes que la niebla de HighLoop.
export function blobTexture(scene) {
  return canvasTexture(scene, BLOB_KEY, 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.55, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

// Particula luminosa: nucleo brillante y halo.
export function glintTexture(scene) {
  return canvasTexture(scene, GLINT_KEY, 32, 32, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

// Hoja: elipse blanca (el color lo pone el tinte de cada particula).
export function leafTexture(scene) {
  return canvasTexture(scene, LEAF_KEY, 32, 16, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
    ctx.fill()
  })
}

// Racha: trazo horizontal alargado con los extremos suaves (el color lo pone el tinte).
export function streakTexture(scene) {
  return canvasTexture(scene, STREAK_KEY, 64, 8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.7, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, h / 2 - 1.5, w, 3)
  })
}

// Haz de luz: cuña que parte de arriba y se abre hacia abajo, con borde suave y
// desvanecida con la distancia. Sustituye al desenfoque de rayosLuz de HighLoop.
export function rayTexture(scene) {
  return canvasTexture(scene, RAY_KEY, RAY_WIDTH, RAY_HEIGHT, (ctx, w, h) => {
    for (let y = 0; y < h; y += 2) {
      const u = y / h
      const half = 4 + (w / 2 - 4) * u
      const fade = Math.pow(1 - u, 1.3)
      const g = ctx.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, `rgba(255,255,255,${fade})`)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(w / 2 - half, y, half * 2, 2)
    }
  })
}

export const RAY_TEXTURE_HEIGHT = RAY_HEIGHT

// Viñeta suave en los bordes: elipse que abarca todo el tamaño indicado.
// `color` es [r, g, b]; por defecto el verde oscuro del bosque.
export function vignetteTexture(scene, width, height, color = [4, 16, 8]) {
  return canvasTexture(scene, `fx-vignette-${width}x${height}-${color.join('-')}`, width, height, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2)
    ctx.scale(w / 2, h / 2)
    const g = ctx.createRadialGradient(0, 0, 0.55, 0, 0, 1.25)
    g.addColorStop(0, `rgba(${color.join(',')},0)`)
    g.addColorStop(1, `rgba(${color.join(',')},0.45)`)
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
  })
}

// Degradado vertical con varios puntos: stops = [{at, color: [r, g, b], alpha}].
export function gradientTexture(scene, width, height, stops) {
  const key = `fx-gradient-${width}x${height}-${JSON.stringify(stops)}`
  return canvasTexture(scene, key, width, height, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    stops.forEach((s) => g.addColorStop(s.at, `rgba(${s.color.join(',')},${s.alpha})`))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}

const RING_KEY = 'fx-ring'

// Anillo suave: se abre como una onda en el agua o una salpicadura (el color lo pone el tinte).
export function ringTexture(scene) {
  return canvasTexture(scene, RING_KEY, 64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 31)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.55, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  })
}
