import type Phaser from 'phaser'
import { LADY_RUN_ANIM } from '../animations/ladyAnimations'
import { LADY_JUMP_FRAME } from '../loaders/ladyAssets'
import { createObstacleSprite } from '../obstacles/obstacleSprite'
import { obstacleIdsFor, type ObstacleId } from '../obstacles/registry'
import type { SceneryCategory } from '../scenery/types'
import {
  AERIAL_HEIGHT,
  GRAVITY,
  HIT_INVULN_MS,
  JUMP_DOUBLE,
  JUMP_SINGLE,
  LADY_HIT,
  MAX_LIVES,
  OBSTACLE_HIT,
  OBSTACLE_SCALE,
  PAIR_GAP_PX,
  PX_PER_METER,
  POINTS_PER_SECOND,
  RETRY_DELAY_MS,
  SCENERY_BASE_SPEED,
  SPAWN_GAP_MAX_PX,
  SPAWN_GAP_MIN_PX,
  WORLD_SPEED_FACTOR,
} from './config'
import { createSpawner, speedAt, tierAt } from './spawner'

export interface RunGame {
  start(): void
  stop(): void
  // Toque o tecla: salta, o reintenta si la partida termino.
  press(): void
  update(delta: number): void
  setPaused(paused: boolean): void
  readonly over: boolean
}

interface RunOptions {
  lady: Phaser.GameObjects.Sprite
  ladyX: number
  groundY: number
  depth: number
  // Tipo de escenario, para elegir los obstaculos que el original usa en el.
  habitat: SceneryCategory
  // Velocidad del escenario como multiplicador de su velocidad base; null devuelve la que puso el laboratorio.
  setWorldSpeed(multiplier: number | null): void
  // Detiene o reanuda el escenario y la animacion de Lady (al perder).
  freezeWorld(frozen: boolean): void
}

interface Obstacle {
  sprite: Phaser.GameObjects.Sprite
  hit: boolean
}

const HUD_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'system-ui, sans-serif',
  fontSize: '22px',
  color: '#ffffff',
  stroke: '#000000',
  strokeThickness: 4,
}

const HUD_DEPTH = 40

// Prototipo grafico del Modo Libre: Lady salta (con doble salto), los obstaculos del catalogo cruzan
// la pista con el patron del original, los golpes quitan vidas y al perder se puede reintentar. No
// incluye monedas, recompensas, dificultades, jefes ni CPU.
export function createRunGame(scene: Phaser.Scene, options: RunOptions): RunGame {
  const { lady, ladyX, groundY, depth, habitat } = options
  const width = scene.scale.width
  const spawner = createSpawner()

  let active = false
  let over = false
  let paused = false
  let elapsed = 0
  let sinceOver = 0
  let distance = 0
  let scoreTime = 0
  let lives = MAX_LIVES
  let invulnUntil = 0
  let spawnTimer = 0
  let shownSpeed = 0
  // Salto: altura de los pies sobre el suelo y velocidad vertical.
  let height = 0
  let velocity = 0
  let grounded = true
  let doubleUsed = false
  let obstacles: Obstacle[] = []
  let hud: { stats: Phaser.GameObjects.Text; lives: Phaser.GameObjects.Text } | null = null
  let overlay: Phaser.GameObjects.GameObject[] = []

  const clearObstacles = () => {
    obstacles.forEach((o) => o.sprite.destroy())
    obstacles = []
  }

  const clearOverlay = () => {
    overlay.forEach((o) => o.destroy())
    overlay = []
  }

  const land = () => {
    height = 0
    velocity = 0
    grounded = true
    doubleUsed = false
    lady.play(LADY_RUN_ANIM)
  }

  const pickId = (category: 'terrestre' | 'aereo'): ObstacleId | null => {
    const pool = obstacleIdsFor(habitat, category)
    return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null
  }

  const spawn = (tier: number) => {
    const group = spawner.next(tier)
    for (let i = 0; i < group.count; i++) {
      const id = pickId(group.category)
      if (!id) continue
      const sprite = createObstacleSprite(scene, id, {
        x: 0,
        groundY,
        height: group.category === 'aereo' ? AERIAL_HEIGHT : 0,
        scale: OBSTACLE_SCALE,
        animationSpeed: 1,
        depth,
      })
      sprite.setX(width + sprite.displayWidth / 2 + i * PAIR_GAP_PX)
      obstacles.push({ sprite, hit: false })
    }
  }

  // Cajas rectangulares (izquierda, derecha, arriba, abajo) en coordenadas de pantalla.
  const ladyBox = () => ({
    left: ladyX - LADY_HIT.width / 2,
    right: ladyX + LADY_HIT.width / 2,
    top: groundY - height - LADY_HIT.height,
    bottom: groundY - height,
  })

  const obstacleBox = (sprite: Phaser.GameObjects.Sprite) => ({
    left: sprite.x - (sprite.displayWidth * OBSTACLE_HIT.width) / 2,
    right: sprite.x + (sprite.displayWidth * OBSTACLE_HIT.width) / 2,
    top: sprite.y - sprite.displayHeight * OBSTACLE_HIT.height,
    bottom: sprite.y,
  })

  const showOver = () => {
    const w = scene.scale.width
    const h = scene.scale.height
    const shade = scene.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0).setScrollFactor(0).setDepth(HUD_DEPTH)
    const title = scene.add
      .text(w / 2, h / 2 - 24, 'Perdiste', { ...HUD_STYLE, fontSize: '44px' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 1)
    const hint = scene.add
      .text(w / 2, h / 2 + 24, 'Toca para reintentar', HUD_STYLE)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 1)
    overlay = [shade, title, hint]
  }

  const gameOver = () => {
    over = true
    sinceOver = 0
    lady.setAlpha(1)
    options.freezeWorld(true)
    showOver()
  }

  const updateHud = () => {
    if (!hud) return
    const score = Math.floor(scoreTime * POINTS_PER_SECOND)
    const meters = Math.floor(distance / PX_PER_METER)
    hud.stats.setText(`Puntos ${score}   Metros ${meters}`)
    hud.lives.setText(`Vidas ${lives}`)
  }

  const reset = () => {
    clearObstacles()
    clearOverlay()
    elapsed = 0
    sinceOver = 0
    distance = 0
    scoreTime = 0
    lives = MAX_LIVES
    invulnUntil = 0
    spawnTimer = 0
    shownSpeed = 0
    over = false
    land()
    lady.setY(groundY).setAlpha(1)
    options.freezeWorld(false)
    updateHud()
  }

  const jump = () => {
    if (grounded) {
      grounded = false
      doubleUsed = false
      velocity = JUMP_SINGLE
      lady.stop()
      lady.setFrame(LADY_JUMP_FRAME)
    } else if (!doubleUsed) {
      doubleUsed = true
      velocity = JUMP_DOUBLE
    }
  }

  return {
    start() {
      if (!active) {
        hud = {
          stats: scene.add.text(16, 12, '', HUD_STYLE).setScrollFactor(0).setDepth(HUD_DEPTH),
          lives: scene.add.text(width - 16, 12, '', HUD_STYLE).setOrigin(1, 0).setScrollFactor(0).setDepth(HUD_DEPTH),
        }
      }
      active = true
      reset()
    },
    stop() {
      if (!active) return
      active = false
      clearObstacles()
      clearOverlay()
      hud?.stats.destroy()
      hud?.lives.destroy()
      hud = null
      over = false
      land()
      lady.setY(groundY).setAlpha(1)
      options.freezeWorld(false)
      options.setWorldSpeed(null)
    },
    press() {
      if (!active) return
      if (over) {
        if (sinceOver >= RETRY_DELAY_MS) reset()
        return
      }
      jump()
    },
    setPaused(value) {
      paused = value
    },
    get over() {
      return over
    },
    update(delta) {
      if (!active) return
      if (over) {
        sinceOver += delta
        return
      }
      if (paused) return
      // Un tirón (cambio de pestaña) no debe teletransportar nada.
      const ms = Math.min(delta, 50)
      const dt = ms / 1000
      elapsed += ms

      const speed = speedAt(elapsed)
      if (speed !== shownSpeed) {
        shownSpeed = speed
        options.setWorldSpeed((speed * WORLD_SPEED_FACTOR) / SCENERY_BASE_SPEED)
      }
      distance += speed * dt
      scoreTime += dt

      if (!grounded) {
        velocity -= GRAVITY * dt
        height += velocity * dt
        if (height <= 0) land()
        lady.setY(groundY - height)
      }

      spawnTimer -= ms
      if (spawnTimer <= 0) {
        spawnTimer = ((SPAWN_GAP_MIN_PX + Math.random() * (SPAWN_GAP_MAX_PX - SPAWN_GAP_MIN_PX)) / speed) * 1000
        spawn(tierAt(elapsed))
      }

      const invulnerable = elapsed < invulnUntil
      lady.setAlpha(invulnerable && Math.floor(elapsed / 100) % 2 === 0 ? 0.4 : 1)

      const box = ladyBox()
      obstacles.forEach((o) => {
        o.sprite.x -= speed * dt
        if (o.hit || elapsed < invulnUntil) return
        const b = obstacleBox(o.sprite)
        if (box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top) {
          o.hit = true
          lives -= 1
          invulnUntil = elapsed + HIT_INVULN_MS
        }
      })
      obstacles = obstacles.filter((o) => {
        const gone = o.sprite.x < -o.sprite.displayWidth
        if (gone) o.sprite.destroy()
        return !gone
      })

      updateHud()
      if (lives <= 0) gameOver()
    },
  }
}
