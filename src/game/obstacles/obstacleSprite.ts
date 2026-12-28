import type Phaser from 'phaser'
import { obstacleKey } from './loader'
import { getObstacle, isAnimated, type ObstacleId } from './registry'

interface SpriteOptions {
  x: number
  // Altura (y de pantalla) del suelo y separacion entre el suelo y la base del obstaculo.
  groundY: number
  height: number
  scale: number
  animationSpeed: number
  depth: number
}

// Crea el sprite de un obstaculo (apoyado por su base) y arranca su animacion si la tiene.
export function createObstacleSprite(scene: Phaser.Scene, id: ObstacleId, options: SpriteOptions): Phaser.GameObjects.Sprite {
  const key = obstacleKey(id)
  const sprite = scene.add
    .sprite(options.x, options.groundY - options.height, key)
    .setOrigin(0.5, 1)
    .setScale(options.scale)
    .setDepth(options.depth)
  if (isAnimated(getObstacle(id))) {
    sprite.play(key)
    sprite.anims.timeScale = options.animationSpeed
  }
  return sprite
}
