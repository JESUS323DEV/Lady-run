import type Phaser from 'phaser'
import { createObstacleSprite } from './obstacleSprite'
import { getObstacle, isAnimated, type ObstacleId } from './registry'
import type { ObstacleSettings } from './types'

export interface ObstacleRunner {
  show(id: ObstacleId): void
  setSettings(settings: ObstacleSettings): void
  setPaused(paused: boolean): void
  // Oculta y detiene el obstaculo (mientras se juega una partida) o lo devuelve.
  setSuspended(suspended: boolean): void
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
  let suspended = false

  const apply = () => {
    if (!sprite || !settings) return
    sprite.setScale(settings.scale).setY(groundY - settings.height)
    if (animated) sprite.anims.timeScale = settings.animationSpeed
  }

  return {
    show(id) {
      sprite?.destroy()
      const obstacle = getObstacle(id)
      settings = settings ?? obstacle.defaults
      animated = isAnimated(obstacle)
      sprite = createObstacleSprite(scene, id, { x: 0, groundY, depth, ...settings })
      if (animated && paused) sprite.anims.pause()
      sprite.setVisible(!suspended)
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
    setSuspended(value) {
      suspended = value
      sprite?.setVisible(!value)
    },
    update(delta) {
      if (!sprite || !settings || paused || suspended) return
      const half = sprite.displayWidth / 2
      const x = sprite.x - (settings.travelSpeed * delta) / 1000
      sprite.setX(x < -half ? width + half : x)
    },
  }
}
