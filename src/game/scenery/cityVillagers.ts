import Phaser from 'phaser'
import type { NightLiftTarget } from '../effects/index'
import { VILLAGER_SHEETS } from '../loaders/cityAssets'
import { mod } from '../effects/utils'

// Pies del aldeano en la hoja (fila 511 de 724): origen vertical del sprite.
const FEET_ORIGIN_Y = 511 / 724
// Alto del dibujo en la hoja ~290 px; a 0.12 mide ~35 px en el juego.
const SCALE = 0.12
const FIGURE_SOURCE_HEIGHT = 290
const FRAME_RATE = 7
const WALK_FRAMES = 6
const SCREEN_WIDTH = 860
const MARGIN = 60

// Aldeanos del fondo: caminan por el mundo y se desplazan con el. `x` es la posicion inicial en
// pantalla, `direction` 1 mira y camina a la derecha, -1 a la izquierda, `walk` es su velocidad
// propia en px/s y `feetY` la fila de pantalla donde apoyan los pies.
interface Villager {
  sheet: string
  x: number
  direction: 1 | -1
  walk: number
  feetY: number
}

const VILLAGERS: Villager[] = [
  { sheet: VILLAGER_SHEETS.red, x: 210, direction: 1, walk: 26, feetY: 358 },
  { sheet: VILLAGER_SHEETS.blue, x: 520, direction: -1, walk: 22, feetY: 360 },
  { sheet: VILLAGER_SHEETS.dark, x: 760, direction: 1, walk: 32, feetY: 357 },
]

function animationKey(sheet: string): string {
  return `${sheet}-walk`
}

export interface CityVillagers {
  // Para aclararlos de noche (createNightLift).
  readonly liftTargets: NightLiftTarget[]
  update(t: number, scroll: number): void
  setPaused(paused: boolean): void
  destroy(): void
}

interface VillagersOptions {
  worldSpeed: number
  depth: number
  // Escala del dibujo (0.12 por defecto, unos 35 px de alto).
  scale?: number
  // Cuanto se baja o se sube la fila de los pies en esa x de pantalla (el suelo cambia entre barrios).
  feetOffset?: (x: number) => number
  // Si en esa x de pantalla hay sitio para ellos (en algun barrio no lo hay y se ocultan).
  allowedAt?: (x: number) => boolean
}

// Devuelve { update(t, scroll), setPaused, destroy }. `t` es el reloj ambiental del escenario (su paso) y
// `scroll` el del mundo (lo que pasa bajo sus pies); `worldSpeed` es la velocidad base del fondo (px/s).
export function createCityVillagers(scene: Phaser.Scene, { worldSpeed, depth, scale = SCALE, feetOffset, allowedAt }: VillagersOptions): CityVillagers {
  Object.values(VILLAGER_SHEETS).forEach((sheet) => {
    scene.textures.get(sheet).setFilter(Phaser.Textures.FilterMode.LINEAR)
    if (!scene.anims.exists(animationKey(sheet))) {
      scene.anims.create({
        key: animationKey(sheet),
        frames: scene.anims.generateFrameNumbers(sheet, { start: 0, end: WALK_FRAMES - 1 }),
        frameRate: FRAME_RATE,
        repeat: -1,
      })
    }
  })

  const items = VILLAGERS.map((config, index) => {
    const sprite = scene.add
      .sprite(config.x, config.feetY, config.sheet)
      .setOrigin(0.5, FEET_ORIGIN_Y)
      .setScale(scale)
      .setFlipX(config.direction < 0)
      .setDepth(depth)
    sprite.play({ key: animationKey(config.sheet), startFrame: index * 2 })
    return { sprite, config }
  })

  // Velocidad en pantalla = lo que camina el aldeano menos lo que avanza el mundo. Vuelve por el
  // otro lado al salir, con margen para que no se vea el salto.
  const period = SCREEN_WIDTH + MARGIN * 2
  return {
    liftTargets: items.map(({ sprite }) => ({ sprite, height: FIGURE_SOURCE_HEIGHT * scale })),
    update(t, scroll) {
      items.forEach(({ sprite, config }) => {
        // Su paso va a ritmo normal (t); el mundo que pasa bajo sus pies, con la velocidad del suelo (scroll).
        sprite.x = mod(config.x + MARGIN + config.direction * config.walk * t - worldSpeed * scroll, period) - MARGIN
        sprite.y = config.feetY + (feetOffset ? feetOffset(sprite.x) : 0)
        sprite.setVisible(allowedAt ? allowedAt(sprite.x) : true)
      })
    },
    setPaused(paused) {
      items.forEach(({ sprite }) => (paused ? sprite.anims.pause() : sprite.anims.resume()))
    },
    destroy() {
      items.forEach(({ sprite }) => sprite.destroy())
    },
  }
}
