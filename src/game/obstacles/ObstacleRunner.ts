import type Phaser from 'phaser'
import { obstacleKey } from './loader'
import { getObstacle, isAnimated, type ObstacleId } from './registry'
import type { ObstacleSettings } from './types'

export interface ObstacleRunner {
  show(id: ObstacleId): void
  setSettings(settings: ObstacleSettings): void
  setPaused(paused: boolean): void
  update(delta: number): void
}

interface RunnerOptions {
  // Altura (y de pantalla) del suelo del escenario: a partir de ella se mide la altura del obstaculo.
  groundY: number
  depth: number
}

// Muestra un obstaculo que cruza la pantalla de derecha a izquierda y vuelve a entrar por la
// derecha. Solo es grafico y tiene su propio reloj: su velocidad, escala, altura y animacion no
// dependen de la velocidad del escenario (solo la pausa general lo detiene).
export function createObstacleRunner(scene: Phaser.Scene, { groundY, depth }: RunnerOptions): ObstacleRunner {
  const width = scene.scale.width
  let sprite: Phaser.GameObjects.Sprite | null = null
  let settings: ObstacleSettings | null = null
  let animated = false
  let paused = false

  const apply = () => {
    if (!sprite || !settings) return
    sprite.setScale(settings.scale).setY(groundY - settings.height)
    if (animated) sprite.anims.timeScale = settings.animationSpeed
  }

  return {
    show(id) {
      sprite?.destroy()
      const obstacle = getObstacle(id)
      const key = obstacleKey(id)
      settings = settings ?? obstacle.defaults
      animated = isAnimated(obstacle)
      sprite = scene.add.sprite(0, groundY, key).setOrigin(0.5, 1).setDepth(depth)
      if (animated) {
        sprite.play(key)
        if (paused) sprite.anims.pause()
      }
      apply()
      sprite.setX(width + sprite.displayWidth / 2)
    },
    setSettings(next) {
      settings = next
      apply()
    },
    setPaused(value) {
      paused = value
      if (!sprite || !animated) return
      if (value) sprite.anims.pause()
      else sprite.anims.resume()
    },
    update(delta) {
      if (!sprite || !settings || paused) return
      const half = sprite.displayWidth / 2
      const x = sprite.x - (settings.travelSpeed * delta) / 1000
      sprite.setX(x < -half ? width + half : x)
    },
  }
}
