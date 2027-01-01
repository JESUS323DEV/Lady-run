import type Phaser from 'phaser'
import { OBSTACLE_HIT } from './config'

// Caja rectangular en coordenadas de pantalla.
export interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

export const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

// Obstaculo: fraccion de su tamaño en pantalla, apoyada en su base.
export const obstacleBox = (sprite: Phaser.GameObjects.Sprite): Box => ({
  left: sprite.x - (sprite.displayWidth * OBSTACLE_HIT.width) / 2,
  right: sprite.x + (sprite.displayWidth * OBSTACLE_HIT.width) / 2,
  top: sprite.y - sprite.displayHeight * OBSTACLE_HIT.height,
  bottom: sprite.y,
})
