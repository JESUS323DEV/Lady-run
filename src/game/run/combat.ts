import type Phaser from 'phaser'
import { MUNA_RUN_ANIM } from '../animations/ladyAnimations'
import { canvasTexture } from '../effects/textures'
import { LADY_JUMP_FRAME, MUNA_RUN_SHEET } from '../loaders/ladyAssets'
import type { ObstacleCategory } from '../obstacles/types'
import { obstacleBox, overlaps, type Box } from './boxes'
import {
  BONE_BURST,
  BONE_BURST_GAP_MS,
  BONE_DAMAGE,
  BONE_HIT,
  BONE_LAUNCH_HEIGHT,
  BONE_SPEED,
  ENEMY_AERIAL_CHANCE,
  ENEMY_FIRST_DELAY_MS,
  ENEMY_HIDDEN_MAX_MS,
  ENEMY_HIDDEN_MIN_MS,
  ENEMY_HIT,
  ENEMY_HP,
} from './config'
import { HUD_DEPTH, HUD_STYLE } from './hud'

// Un obstaculo que el hueso puede destruir.
export interface CombatTarget {
  sprite: Phaser.GameObjects.Sprite
}

interface CombatOptions {
  ladyX: number
  groundY: number
  depth: number
  // Altura de los pies de Lady sobre el suelo en este instante.
  ladyHeight(): number
  // Espera hasta volver a lanzar la rafaga (cambia con las mejoras).
  boneCooldownMs(): number
  obstacles(): CombatTarget[]
  throwObstacle(x: number, category: ObstacleCategory): void
  destroyObstacle(target: CombatTarget): void
  onDefeated(): void
  // Con false solo hay huesos (sin enemigo, barra de vida ni fin de fase): el modo libre.
  withEnemy: boolean
}

export interface Combat {
  reset(): void
  // Ms que faltan para poder volver a usar el poder (0: listo).
  readonly cooldownLeft: number
  fire(): void
  // Quita los huesos que estan entre esas dos x (los destruye la ulti).
  clearBonesIn(left: number, right: number): void
  update(ms: number): void
  destroy(): void
}

// Formas de entrar del enemigo en la fase 1. Cada una da su posicion segun el tiempo (ms desde que
// aparece), cuanto dura y en que momentos lanza un obstaculo.
type Pattern = 'borde' | 'cruce'

interface Pose {
  x: number
  y: number
  scale: number
}

interface PatternDef {
  totalMs: number
  throwsAt: number[]
  pose(t: number, width: number, groundY: number): Pose
}

const lerp = (from: number, to: number, k: number): number => from + (to - from) * k

// Entra por el borde derecho, se queda un rato y se va por donde vino.
const ENTER_MS = 500
const STAY_MS = 2600
const edgePose = (t: number, stayX: number, startX: number): number => {
  if (t < ENTER_MS) return lerp(startX, stayX, t / ENTER_MS)
  if (t > ENTER_MS + STAY_MS) return lerp(stayX, startX, (t - ENTER_MS - STAY_MS) / ENTER_MS)
  return stayX
}

const PATTERNS: Record<Pattern, PatternDef> = {
  borde: {
    totalMs: ENTER_MS * 2 + STAY_MS,
    throwsAt: [1100, 2100],
    pose: (t, width, groundY) => ({ x: edgePose(t, width - 130, width + 90), y: groundY, scale: 0.5 }),
  },
  // Cruza la pantalla corriendo y suelta un obstaculo al pasar.
  cruce: {
    totalMs: 1800,
    throwsAt: [650],
    pose: (t, width, groundY) => ({ x: lerp(width + 80, -80, t / 1800), y: groundY, scale: 0.5 }),
  },
}

const PATTERN_NAMES: Pattern[] = ['borde', 'cruce']

const THROW_POSE_MS = 300
const BONE_KEY = 'combat-bone'
const BAR_WIDTH = 240
const BAR_HEIGHT = 14

const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min)

interface Bone {
  sprite: Phaser.GameObjects.Image
}

// Prueba de la fase del jefe: Muna entra y sale de la pantalla lanzando obstaculos, y Lady lo ataca
// con huesos. El hueso destruye los obstaculos que toca y le quita vida al enemigo mientras esta a la vista.
export function createCombat(scene: Phaser.Scene, options: CombatOptions): Combat {
  const { ladyX, groundY, depth, withEnemy } = options
  const width = scene.scale.width

  canvasTexture(scene, BONE_KEY, 40, 16, (ctx) => {
    const draw = (color: string, grow: number) => {
      ctx.fillStyle = color
      ctx.fillRect(6 - grow, 5 - grow, 28 + grow * 2, 6 + grow * 2)
      ;[
        [6, 4],
        [6, 12],
        [34, 4],
        [34, 12],
      ].forEach(([cx, cy]) => {
        ctx.beginPath()
        ctx.arc(cx, cy, 4 + grow, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    draw('#5a4a2e', 1)
    draw('#f5ecd2', 0)
  })

  const enemy = scene.add
    .sprite(0, groundY, MUNA_RUN_SHEET)
    .setOrigin(0.5, 1)
    .setFlipX(true)
    .setDepth(depth - 0.1)
    .setVisible(false)
  enemy.play(MUNA_RUN_ANIM)

  const barBack = scene.add.rectangle(width / 2 - BAR_WIDTH / 2, 50, BAR_WIDTH, BAR_HEIGHT, 0x000000, 0.6).setOrigin(0, 0.5).setDepth(HUD_DEPTH)
  const barFill = scene.add.rectangle(width / 2 - BAR_WIDTH / 2, 50, BAR_WIDTH, BAR_HEIGHT, 0xd84a4a).setOrigin(0, 0.5).setDepth(HUD_DEPTH + 1)
  const enemyText = scene.add.text(width / 2, 22, '', { ...HUD_STYLE, fontSize: '18px' }).setOrigin(0.5, 0).setDepth(HUD_DEPTH)
  const boneText = scene.add.text(16, 44, '', { ...HUD_STYLE, fontSize: '18px' }).setOrigin(0, 0).setDepth(HUD_DEPTH)
  ;[barBack, barFill, enemyText, boneText].forEach((item) => item.setVisible(withEnemy))

  let hp = ENEMY_HP
  // Huesos que quedan por lanzar de la rafaga en curso, instante (clock) del siguiente y espera restante.
  let burstLeft = 0
  let nextBoneAt = 0
  let cooldownLeft = 0
  let clock = 0
  let hitFlashUntil = 0
  let throwPoseUntil = 0
  let defeated = false
  let pattern: Pattern | null = null
  let lastPattern: Pattern | null = null
  let t = 0
  let throwIndex = 0
  let hiddenTimer = ENEMY_FIRST_DELAY_MS
  let bones: Bone[] = []

  const clearBones = () => {
    bones.forEach((b) => b.sprite.destroy())
    bones = []
  }

  const hideEnemy = () => {
    pattern = null
    enemy.setVisible(false)
    hiddenTimer = randomBetween(ENEMY_HIDDEN_MIN_MS, ENEMY_HIDDEN_MAX_MS)
  }

  const begin = () => {
    const choices = PATTERN_NAMES.filter((name) => name !== lastPattern)
    const next = choices[Math.floor(Math.random() * choices.length)]
    pattern = next
    lastPattern = next
    t = 0
    throwIndex = 0
    throwPoseUntil = 0
    enemy.setVisible(true).play(MUNA_RUN_ANIM)
  }

  const throwNow = () => {
    const category: ObstacleCategory = Math.random() < ENEMY_AERIAL_CHANCE ? 'aereo' : 'terrestre'
    options.throwObstacle(enemy.x, category)
    enemy.stop()
    enemy.setFrame(LADY_JUMP_FRAME)
    throwPoseUntil = clock + THROW_POSE_MS
  }

  const enemyBox = (): Box => ({
    left: enemy.x - (enemy.displayWidth * ENEMY_HIT.width) / 2,
    right: enemy.x + (enemy.displayWidth * ENEMY_HIT.width) / 2,
    top: enemy.y - enemy.displayHeight * ENEMY_HIT.height,
    bottom: enemy.y,
  })

  const updateEnemy = (ms: number) => {
    if (!pattern) {
      hiddenTimer -= ms
      if (hiddenTimer <= 0) begin()
      return
    }
    const def = PATTERNS[pattern]
    t += ms
    const pose = def.pose(t, width, groundY)
    enemy.setPosition(pose.x, pose.y).setScale(pose.scale)
    const next = def.throwsAt[throwIndex]
    if (next !== undefined && t >= next) {
      throwIndex += 1
      throwNow()
    }
    if (throwPoseUntil > 0 && clock >= throwPoseUntil) {
      throwPoseUntil = 0
      enemy.play(MUNA_RUN_ANIM)
    }
    enemy.setAlpha(clock < hitFlashUntil ? 0.4 : 1)
    if (t >= def.totalMs) hideEnemy()
  }

  const updateBones = (dt: number) => {
    bones = bones.filter((bone) => {
      const sprite = bone.sprite
      sprite.x += BONE_SPEED * dt
      sprite.angle += 720 * dt
      const box: Box = {
        left: sprite.x - BONE_HIT.width / 2,
        right: sprite.x + BONE_HIT.width / 2,
        top: sprite.y - BONE_HIT.height / 2,
        bottom: sprite.y + BONE_HIT.height / 2,
      }
      const target = options.obstacles().find((o) => overlaps(box, obstacleBox(o.sprite)))
      let used = false
      if (target) {
        options.destroyObstacle(target)
        used = true
      } else if (pattern && enemy.x > 0 && enemy.x < width && overlaps(box, enemyBox())) {
        hp = Math.max(0, hp - BONE_DAMAGE)
        hitFlashUntil = clock + 120
        used = true
      }
      const gone = used || sprite.x > width + 40
      if (gone) sprite.destroy()
      return !gone
    })
  }

  const updateHud = () => {
    barFill.setScale(hp / ENEMY_HP, 1)
    enemyText.setText(`Muna ${hp}/${ENEMY_HP}`)
    boneText.setText(cooldownLeft > 0 ? `Hueso ${Math.ceil(cooldownLeft / 1000)} s` : 'Hueso listo')
  }

  const reset = () => {
    clearBones()
    hp = ENEMY_HP
    burstLeft = 0
    cooldownLeft = 0
    hitFlashUntil = 0
    throwPoseUntil = 0
    defeated = false
    lastPattern = null
    hideEnemy()
    hiddenTimer = ENEMY_FIRST_DELAY_MS
    updateHud()
  }

  reset()

  return {
    reset,
    get cooldownLeft() {
      return cooldownLeft
    },
    clearBonesIn(left, right) {
      bones = bones.filter((bone) => {
        const inside = bone.sprite.x >= left && bone.sprite.x <= right
        if (inside) bone.sprite.destroy()
        return !inside
      })
    },
    fire() {
      if (defeated || burstLeft > 0 || cooldownLeft > 0) return
      burstLeft = BONE_BURST
      nextBoneAt = clock
      cooldownLeft = options.boneCooldownMs()
    },
    update(ms) {
      if (defeated) return
      clock += ms
      cooldownLeft = Math.max(0, cooldownLeft - ms)
      if (burstLeft > 0 && clock >= nextBoneAt) {
        burstLeft -= 1
        nextBoneAt = clock + BONE_BURST_GAP_MS
        const sprite = scene.add
          .image(ladyX + 60, groundY - options.ladyHeight() - BONE_LAUNCH_HEIGHT, BONE_KEY)
          .setDepth(depth + 0.2)
        bones.push({ sprite })
      }
      if (withEnemy) updateEnemy(ms)
      updateBones(ms / 1000)
      updateHud()
      if (hp <= 0) {
        defeated = true
        clearBones()
        hideEnemy()
        options.onDefeated()
      }
    },
    destroy() {
      clearBones()
      enemy.destroy()
      barBack.destroy()
      barFill.destroy()
      enemyText.destroy()
      boneText.destroy()
    },
  }
}
