import Phaser from 'phaser'
import { azar, ruido1, limitar, smoothstep } from './utils'
import { blobTexture } from './textures'
import { createEffect, type Effect } from './createEffect'
import { anchorX } from './anchor'

// Recuadro de una ventana en pixeles de la capa de luces; `ground` pide charco de luz en el suelo.
export interface WindowBox {
  x: number
  y: number
  w: number
  h: number
  ground?: boolean
}

interface SunSide {
  level: () => number
  from: number
  to: number
}

interface LitWindowsOptions {
  texture?: string
  image?: { width: number; height: number }
  windows?: readonly WindowBox[]
  seed?: number
  color?: number
  haloScale?: number
  haloOpacity?: number
  poolOpacity?: number
  poolSize?: [number, number]
  poolDrop?: number
  buildingGap?: number
  glowColor?: number
  glowOpacity?: number
  glowPad?: number
  sunSide?: SunSide | null
  stagger?: number
  flicker?: number
  speed?: number
  loopWidth?: number
  height?: number
  depth?: number
  groundGlassDepth?: number
  intensity?: number
}

interface BuildingGroup {
  members: number[]
  right: number
}

// Ventanas encendidas dibujadas por el artista, ancladas al fondo. Recorta de una capa de luces
// (misma medida que el fondo, solo con los cristales encendidos) un trozo por ventana y le suma un
// halo calido. Ademas agrupa las ventanas por edificio y pone detras de cada edificio un
// resplandor grande y suave, mas fuerte en el centro, que crece segun cuantas de sus ventanas
// estan encendidas. Con la intensidad subiendo, las ventanas se encienden una a una (cada una
// tiene su umbral) y, ya encendidas, varian muy poco.
//
// Opciones (todas opcionales salvo `texture` y `windows`):
//   texture     clave de la capa de luces ya cargada
//   image       {width, height} de la capa de luces (la medida del fondo original)
//   windows     recuadros {x, y, w, h} de cada ventana, en pixeles de esa capa
//   seed        semilla del azar
//   color       color Phaser del halo de cada ventana
//   haloScale   tamaño del halo respecto a la ventana
//   haloOpacity opacidad maxima del halo de cada ventana
//   poolOpacity opacidad maxima del charco de luz de los elementos con `ground: true` (0 lo quita)
//   poolSize    [ancho, alto] en pantalla del charco de luz
//   poolDrop    cuanto baja el charco desde la base del elemento, en pantalla
//   buildingGap distancia maxima (en pixeles de la capa) entre ventanas del mismo edificio
//   glowColor   color Phaser del resplandor del edificio
//   glowOpacity opacidad maxima del resplandor del edificio (0 lo quita)
//   glowPad     margen (en pixeles de la capa) que el resplandor sobresale de las ventanas
//   sunSide     {level, from, to}: sol a la derecha. `level()` da cuanto sol hay (0 a 1); lo que cae
//               a la derecha de `to` (x de pantalla) se apaga del todo con sol 1 y lo que queda a
//               la izquierda de `from` no se toca; entre las dos hay un degradado. Sin sol no hace nada
//   stagger     0 a 1, cuanto se reparte el encendido entre ventanas (0 = todas a la vez)
//   flicker     0 a 1, parpadeo leve
//   speed       px/s a la que se desplaza el fondo
//   loopWidth   ancho del fondo antes de repetirse (y de la pantalla)
//   height      alto del fondo en pantalla
//   depth       orden de dibujado
//   groundGlassDepth  orden de dibujado del cristal (solo el cristal, no el halo ni el charco) de los elementos con
//               `ground: true`; por defecto, depth. Sirve para que el cristal de un farol del camino quede detras
//               de quien corre por el, mientras su halo sigue por encima
//   intensity   multiplicador de opacidad
export function createLitWindows(scene: Phaser.Scene, options: LitWindowsOptions = {}): Effect {
  const c: Required<Omit<LitWindowsOptions, 'groundGlassDepth'>> = {
    texture: '',
    image: { width: 1, height: 1 },
    windows: [],
    seed: 1,
    color: 0xffbe6e,
    haloScale: 4.5,
    haloOpacity: 0.4,
    poolOpacity: 0.28,
    poolSize: [150, 26],
    poolDrop: 14,
    buildingGap: 100,
    glowColor: 0xffa85a,
    glowOpacity: 0.22,
    glowPad: 60,
    sunSide: null,
    stagger: 0.7,
    flicker: 0.08,
    speed: 0,
    loopWidth: scene.scale.width,
    height: scene.scale.height,
    depth: 0,
    intensity: 1,
    ...options,
  }
  const groundGlassDepth = options.groundGlassDepth ?? c.depth
  const sx = c.loopWidth / c.image.width
  const sy = c.height / c.image.height
  const blob = blobTexture(scene)
  const source = scene.textures.get(c.texture)
  source.setFilter(Phaser.Textures.FilterMode.LINEAR)

  // Edificios: ventanas de izquierda a derecha, en el mismo grupo mientras la separacion con la
  // ventana anterior no pase de buildingGap.
  const groups: BuildingGroup[] = []
  c.windows
    .map((w, index) => ({ w, index }))
    .sort((a, b) => a.w.x - b.w.x)
    .forEach((item) => {
      const last = groups[groups.length - 1]
      if (last && item.w.x - last.right <= c.buildingGap) {
        last.members.push(item.index)
        last.right = Math.max(last.right, item.w.x + item.w.w)
      } else {
        groups.push({ members: [item.index], right: item.w.x + item.w.w })
      }
    })

  // Los resplandores se crean antes que las ventanas para quedar por detras de ellas.
  // Cada elemento se dibuja dos veces (x y x + loopWidth): el fondo son dos copias contiguas.
  const makeBuilding = (group: BuildingGroup) => {
    const boxes = group.members.map((i) => c.windows[i])
    const x0 = Math.min(...boxes.map((w) => w.x))
    const x1 = Math.max(...boxes.map((w) => w.x + w.w))
    const y0 = Math.min(...boxes.map((w) => w.y))
    const y1 = Math.max(...boxes.map((w) => w.y + w.h))
    return {
      members: group.members,
      cx: ((x0 + x1) / 2) * sx,
      cy: ((y0 + y1) / 2) * sy,
      glow: scene.add.image(0, 0, blob).setTint(c.glowColor).setBlendMode(Phaser.BlendModes.ADD)
        .setDisplaySize((x1 - x0 + 2 * c.glowPad) * sx * 1.2, (y1 - y0 + 2 * c.glowPad) * sy * 1.2)
        .setDepth(c.depth),
    }
  }
  const buildings = c.glowOpacity > 0 ? groups.flatMap((g) => [makeBuilding(g), makeBuilding(g)]) : []

  const makeWindow = (w: WindowBox, index: number) => {
    const frame = `win-${index}`
    if (!source.has(frame)) source.add(frame, 0, w.x, w.y, w.w, w.h)
    const width = w.w * sx
    const height = w.h * sy
    const size = Math.max(width, height) * c.haloScale
    return {
      cx: (w.x + w.w / 2) * sx,
      cy: (w.y + w.h / 2) * sy,
      threshold: azar(index, c.seed, 1) * c.stagger,
      poolY: (w.y + w.h) * sy + c.poolDrop,
      pool: w.ground && c.poolOpacity > 0
        ? scene.add.image(0, 0, blob).setTint(c.color).setBlendMode(Phaser.BlendModes.ADD)
          .setDisplaySize(c.poolSize[0], c.poolSize[1]).setDepth(c.depth)
        : null,
      glass: scene.add.image(0, 0, c.texture, frame).setDisplaySize(width, height).setDepth(w.ground ? groundGlassDepth : c.depth),
      halo: scene.add.image(0, 0, blob).setTint(c.color).setBlendMode(Phaser.BlendModes.ADD)
        .setDisplaySize(size, size).setDepth(c.depth),
    }
  }
  const lights = c.windows.flatMap((w, i) => [makeWindow(w, i), makeWindow(w, i)])
  const state = c.windows.map(() => 0)

  // Factor (0 a 1) de una luz segun su x en pantalla: la zona a la que da el sol se apaga.
  const shade = (x: number, sun: number): number => {
    const side = c.sunSide
    if (!side || sun <= 0) return 1
    return 1 - sun * smoothstep((x - side.from) / (side.to - side.from))
  }

  return createEffect({
    objects: [...buildings.map((b) => b.glow), ...lights.flatMap((l) => (l.pool ? [l.pool, l.glass, l.halo] : [l.glass, l.halo]))],
    intensity: c.intensity,
    draw(t, level, scroll) {
      const anchor = { speed: c.speed, loopWidth: c.loopWidth }
      const screenW = scene.scale.width
      const sun = c.sunSide ? c.sunSide.level() : 0

      // Estado de cada ventana (0 a 1): encendido escalonado por umbral, con un parpadeo leve.
      state.forEach((_, index) => {
        const on = limitar((level - lights[index * 2].threshold) / (1 - c.stagger + 0.001))
        const quick = 1 - c.flicker * ruido1(t * (1.5 + azar(index, c.seed, 2) * 2) + index * 7.1, c.seed + 9)
        const slow = 0.88 + 0.12 * ruido1(t * 0.07 + index * 5.3, c.seed)
        state[index] = on * quick * slow
      })

      buildings.forEach((b, i) => {
        let lit = b.members.reduce((sum, m) => sum + state[m], 0) / b.members.length
        const breath = 0.9 + 0.1 * ruido1(t * 0.1 + (i >> 1) * 3.7, c.seed + 4)
        const x = anchorX(b.cx, scroll, anchor) + (i % 2) * c.loopWidth
        lit *= shade(x, sun)
        const visible = lit > 0.001 && x < screenW + 200
        b.glow.setVisible(visible)
        if (visible) b.glow.setPosition(x, b.cy).setAlpha(c.glowOpacity * lit * breath)
      })

      lights.forEach((l, i) => {
        const x = anchorX(l.cx, scroll, anchor) + (i % 2) * c.loopWidth
        const k = state[i >> 1] * shade(x, sun)
        const visible = k > 0.001 && x < screenW + 120
        l.glass.setVisible(visible)
        l.halo.setVisible(visible)
        l.pool?.setVisible(visible)
        if (!visible) return
        l.glass.setPosition(x, l.cy).setAlpha(k)
        l.halo.setPosition(x, l.cy).setAlpha(c.haloOpacity * k)
        l.pool?.setPosition(x, l.poolY).setAlpha(c.poolOpacity * k)
      })
    },
  })
}
