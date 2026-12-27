import type Phaser from 'phaser'
import { OBSTACLE_IDS, getObstacle, isAnimated, type ObstacleId } from './registry'

// Clave de la textura y de la animacion de un obstaculo (la misma para ambas).
export const obstacleKey = (id: ObstacleId): string => `obstacle-${id}`

// Carga la hoja de cada obstaculo del registro. Phaser no repite una textura ya cargada.
export function loadObstacleAssets(scene: Phaser.Scene): void {
  OBSTACLE_IDS.forEach((id) => {
    const { sheet, frameWidth, frameHeight } = getObstacle(id)
    scene.load.spritesheet(obstacleKey(id), sheet, { frameWidth, frameHeight })
  })
}

// Crea la animacion de cada obstaculo animado conservando la duracion original de cada fotograma.
// Phaser suma `duration` al tiempo base de cada fotograma; con 1000 fps el base es 1 ms, asi que
// restando 1 queda exactamente la duracion original.
export function createObstacleAnimations(scene: Phaser.Scene): void {
  OBSTACLE_IDS.forEach((id) => {
    const obstacle = getObstacle(id)
    const key = obstacleKey(id)
    if (!isAnimated(obstacle) || scene.anims.exists(key)) return
    scene.anims.create({
      key,
      frames: obstacle.frameDurations.map((ms, frame) => ({ key, frame, duration: ms - 1 })),
      frameRate: 1000,
      repeat: -1,
    })
  })
}
