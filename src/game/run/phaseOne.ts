import type Phaser from 'phaser'
import { MUNA_RUN_ANIM } from '../animations/ladyAnimations'
import { LADY_JUMP_FRAME, MUNA_RUN_SHEET } from '../loaders/ladyAssets'
import {
  BOSS_EVADE_MS,
  BOSS_EXPOSED_MAX_MS,
  BOSS_EXPOSED_MIN_MS,
  BOSS_FIGHT_MS,
  BOSS_JUMP_PX,
  BOSS_STEP_PX,
  BOSS_THROW_EVERY_MS,
  ENEMY_HP,
  ENERGY_MAX,
  ENERGY_PER_TAP,
  PHASE1_BOSS_EVERY_MS,
  PHASE1_BOSS_FIRST_MS,
  PHASE1_TUTORIAL,
  TAP_DAMAGE,
  TAP_END_GRACE_MS,
  TAP_WINDOW_MS,
  TUTORIAL_ENERGY,
} from './config'
import { HUD_DEPTH, HUD_STYLE } from './hud'

export type DodgeKind = 'perfecto' | 'normal'

interface PhaseOneOptions {
  groundY: number
  depth: number
  // El jefe lanza un obstaculo terrestre desde esta x.
  throwObstacle(x: number): void
  // El jefe se queda sin vida: la fase 1 termina.
  onComplete(): void
}

export interface PhaseOne {
  reset(): void
  // `clear` es verdadero cuando Lady esta en el suelo y no hay un obstaculo encima: buen momento para el tutorial.
  update(ms: number, clear: boolean): void
  // El mundo esta parado (solo durante el tutorial: el jefe entra, se tapea o se va).
  readonly frozen: boolean
  // Durante el tutorial cualquier toque tapea en vez de saltar.
  readonly tapping: boolean
  // Se puede dar Golpe ahora (tutorial o aparicion normal).
  readonly canTap: boolean
  readonly energy: number
  tap(): void
  addEnergy(kind: DodgeKind, amount: number, x: number, y: number): void
  destroy(): void
}

// 'enter', 'tap' y 'leave' son del tutorial o de la aparicion normal segun `tutorial`; 'fight' solo de la normal.
type State = 'run' | 'enter' | 'tap' | 'fight' | 'leave'
type Evade = 'salto' | 'paso'

const SLIDE_MS = 450
const BAR_WIDTH = 240
const BAR_HEIGHT = 14
const ENERGY_BAR_WIDTH = 200
const ENEMY_SCALE = 0.5
const THROW_POSE_MS = 250

const lerp = (from: number, to: number, k: number): number => from + (to - from) * k
const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min)

// Fase 1 del Historia. Durante el recorrido aparece el jefe cada cierto tiempo. La primera vez es un
// tutorial: el juego se para y se tapea con Muna quieta. Las demas veces el juego sigue: Muna se queda un rato,
// lanza obstaculos y, cuando le aciertas, empieza a esquivar. Cada toque gasta energia (que se gana
// esquivando) y, si acierta, le quita vida. Al quedarse sin vida la fase termina; tambien termina al
// recorrer la distancia (lo decide RunGame).
export function createPhaseOne(scene: Phaser.Scene, options: PhaseOneOptions): PhaseOne {
  const { groundY, depth } = options
  const width = scene.scale.width
  const standX = width - 150

  const boss = scene.add
    .sprite(width + 90, groundY, MUNA_RUN_SHEET)
    .setOrigin(0.5, 1)
    .setFlipX(true)
    .setScale(ENEMY_SCALE)
    .setDepth(depth - 0.1)
    .setVisible(false)
  boss.play(MUNA_RUN_ANIM)

  const bossBarBack = scene.add.rectangle(width / 2 - BAR_WIDTH / 2, 50, BAR_WIDTH, BAR_HEIGHT, 0x000000, 0.6).setOrigin(0, 0.5).setDepth(HUD_DEPTH)
  const bossBarFill = scene.add.rectangle(width / 2 - BAR_WIDTH / 2, 50, BAR_WIDTH, BAR_HEIGHT, 0xd84a4a).setOrigin(0, 0.5).setDepth(HUD_DEPTH + 1)
  const bossText = scene.add.text(width / 2, 22, '', { ...HUD_STYLE, fontSize: '18px' }).setOrigin(0.5, 0).setDepth(HUD_DEPTH)
  // La energia va arriba a la izquierda, bajo los puntos: abajo a la izquierda estan los botones.
  const energyText = scene.add.text(16, 44, '', { ...HUD_STYLE, fontSize: '18px' }).setOrigin(0, 0).setDepth(HUD_DEPTH)
  const energyBack = scene.add.rectangle(16, 78, ENERGY_BAR_WIDTH, BAR_HEIGHT, 0x000000, 0.6).setOrigin(0, 0.5).setDepth(HUD_DEPTH)
  const energyFill = scene.add.rectangle(16, 78, ENERGY_BAR_WIDTH, BAR_HEIGHT, 0x4fc3f7).setOrigin(0, 0.5).setDepth(HUD_DEPTH + 1)
  const prompt = scene.add
    .text(width / 2, 140, '¡HAZ TAP!', { ...HUD_STYLE, fontSize: '54px' })
    .setOrigin(0.5)
    .setDepth(HUD_DEPTH)
    .setVisible(false)
  const promptTime = scene.add.text(width / 2, 188, '', HUD_STYLE).setOrigin(0.5).setDepth(HUD_DEPTH).setVisible(false)
  const promptHint = scene.add
    .text(width / 2, 222, 'Cada toque gasta energía. La consigues esquivando.', { ...HUD_STYLE, fontSize: '16px' })
    .setOrigin(0.5)
    .setDepth(HUD_DEPTH)
    .setVisible(false)

  let state: State = 'run'
  let tutorial = PHASE1_TUTORIAL
  let stateMs = 0
  let bossTimer = PHASE1_BOSS_FIRST_MS
  let tapLeft = 0
  let fightLeft = 0
  let hp = ENEMY_HP
  let energy = 0
  let clock = 0
  let flashUntil = 0
  let poseUntil = 0
  let throwTimer = 0
  let finished = false
  // Esquiva del jefe en la aparicion normal: se activa con el primer golpe acertado.
  let engaged = false
  let exposedLeft = 0
  let evade: { kind: Evade; ms: number } | null = null

  const popup = (text: string, x: number, y: number, color: string) => {
    const label = scene.add
      .text(x, y, text, { ...HUD_STYLE, fontSize: '20px', color })
      .setOrigin(0.5)
      .setDepth(HUD_DEPTH)
    scene.tweens.add({ targets: label, y: y - 34, alpha: 0, duration: 700, onComplete: () => label.destroy() })
  }

  const updateHud = () => {
    bossBarFill.setScale(hp / ENEMY_HP, 1)
    bossText.setText(`Muna ${hp}/${ENEMY_HP}`)
    energyFill.setScale(energy / ENERGY_MAX, 1)
    energyText.setText(`Energía ${energy}/${ENERGY_MAX}`)
  }

  const go = (next: State) => {
    state = next
    stateMs = 0
  }

  const showPrompt = (visible: boolean) => {
    prompt.setVisible(visible)
    promptTime.setVisible(visible)
    promptHint.setVisible(visible)
  }

  const reset = () => {
    state = 'run'
    tutorial = PHASE1_TUTORIAL
    stateMs = 0
    bossTimer = PHASE1_BOSS_FIRST_MS
    tapLeft = 0
    fightLeft = 0
    hp = ENEMY_HP
    energy = 0
    flashUntil = 0
    poseUntil = 0
    throwTimer = 0
    finished = false
    engaged = false
    exposedLeft = 0
    evade = null
    boss.setVisible(false).setPosition(width + 90, groundY).setAlpha(1).play(MUNA_RUN_ANIM)
    showPrompt(false)
    updateHud()
  }

  reset()

  // El jefe esta esquivando (en el aire o desplazado): los toques fallan.
  const evading = () => evade !== null

  const startEvade = () => {
    evade = { kind: Math.random() < 0.5 ? 'salto' : 'paso', ms: 0 }
  }

  const updateFight = (ms: number) => {
    fightLeft -= ms
    // Esquiva: alterna quieto (se le puede acertar) y esquivando, una vez enganchado.
    if (engaged) {
      if (evade) {
        evade.ms += ms
        const k = Math.min(1, evade.ms / BOSS_EVADE_MS)
        const bump = Math.sin(Math.PI * k)
        if (evade.kind === 'salto') boss.setPosition(standX, groundY - bump * BOSS_JUMP_PX)
        else boss.setPosition(standX - bump * BOSS_STEP_PX, groundY)
        if (evade.ms >= BOSS_EVADE_MS) {
          evade = null
          exposedLeft = randomBetween(BOSS_EXPOSED_MIN_MS, BOSS_EXPOSED_MAX_MS)
          boss.setPosition(standX, groundY)
        }
      } else {
        exposedLeft -= ms
        if (exposedLeft <= 0) startEvade()
      }
    }
    // Lanza un obstaculo terrestre de vez en cuando; se suma a los que salen solos.
    throwTimer -= ms
    if (throwTimer <= 0) {
      throwTimer = BOSS_THROW_EVERY_MS
      options.throwObstacle(boss.x)
      boss.stop()
      boss.setFrame(LADY_JUMP_FRAME)
      poseUntil = clock + THROW_POSE_MS
    }
    if (poseUntil > 0 && clock >= poseUntil) {
      poseUntil = 0
      boss.play(MUNA_RUN_ANIM)
    }
    if (fightLeft <= 0) go('leave')
  }

  return {
    reset,
    get frozen() {
      return tutorial && state !== 'run'
    },
    get tapping() {
      return tutorial && state === 'tap'
    },
    get canTap() {
      return state === 'fight' || (tutorial && state === 'tap')
    },
    get energy() {
      return energy
    },
    tap() {
      if (!(state === 'fight' || (tutorial && state === 'tap'))) return
      if (energy < ENERGY_PER_TAP || hp <= 0) return
      energy -= ENERGY_PER_TAP
      if (state === 'fight' && evading()) {
        // Muna esta esquivando: el golpe se pierde.
        popup('Falló', boss.x, boss.y - 110, '#b8c4d0')
      } else {
        hp = Math.max(0, hp - TAP_DAMAGE)
        flashUntil = clock + 90
        popup(`-${TAP_DAMAGE}`, boss.x - 20 + Math.random() * 40, boss.y - 110, '#ffd24a')
        if (state === 'fight' && !engaged) {
          engaged = true
          exposedLeft = randomBetween(BOSS_EXPOSED_MIN_MS, BOSS_EXPOSED_MAX_MS)
        }
        if (hp <= 0) {
          if (state === 'tap') tapLeft = Math.min(tapLeft, TAP_END_GRACE_MS)
          else fightLeft = Math.min(fightLeft, TAP_END_GRACE_MS)
        }
      }
      // Tutorial: sin energia se acaba tras una pausa corta para que se vea el ultimo golpe.
      if (state === 'tap' && energy < ENERGY_PER_TAP) tapLeft = Math.min(tapLeft, TAP_END_GRACE_MS)
      updateHud()
    },
    addEnergy(kind, amount, x, y) {
      energy = Math.min(ENERGY_MAX, energy + amount)
      popup(kind === 'perfecto' ? `Perfecto +${amount}` : `+${amount}`, x, y, kind === 'perfecto' ? '#7dffb0' : '#ffffff')
      updateHud()
    },
    update(ms, clear) {
      if (finished) return
      clock += ms
      stateMs += ms
      switch (state) {
        case 'run': {
          bossTimer -= ms
          // El tutorial para el juego, asi que espera un momento seguro. La aparicion normal no lo necesita.
          if (bossTimer <= 0 && (!tutorial || clear)) {
            boss.setVisible(true).setPosition(width + 90, groundY)
            if (tutorial) {
              energy = Math.max(energy, TUTORIAL_ENERGY)
              updateHud()
            }
            go('enter')
          }
          break
        }
        case 'enter': {
          boss.x = lerp(width + 90, standX, Math.min(1, stateMs / SLIDE_MS))
          if (stateMs >= SLIDE_MS) {
            if (tutorial) {
              tapLeft = TAP_WINDOW_MS
              showPrompt(true)
              go('tap')
            } else {
              fightLeft = BOSS_FIGHT_MS
              throwTimer = BOSS_THROW_EVERY_MS
              engaged = false
              evade = null
              go('fight')
            }
          }
          break
        }
        case 'tap': {
          tapLeft -= ms
          prompt.setScale(1 + 0.08 * Math.sin(clock / 90))
          promptTime.setText(`${Math.max(0, tapLeft / 1000).toFixed(1)} s`)
          if (tapLeft <= 0) {
            showPrompt(false)
            go('leave')
          }
          break
        }
        case 'fight': {
          updateFight(ms)
          break
        }
        case 'leave': {
          boss.x = lerp(standX, width + 90, Math.min(1, stateMs / SLIDE_MS))
          if (stateMs >= SLIDE_MS) {
            boss.setVisible(false)
            if (hp <= 0) {
              finished = true
              options.onComplete()
            } else {
              // Tras el tutorial, las apariciones siguientes son normales.
              tutorial = false
              bossTimer = PHASE1_BOSS_EVERY_MS
              go('run')
            }
          }
          break
        }
      }
      boss.setAlpha(clock < flashUntil ? 0.4 : 1)
    },
    destroy() {
      boss.destroy()
      bossBarBack.destroy()
      bossBarFill.destroy()
      bossText.destroy()
      energyText.destroy()
      energyBack.destroy()
      energyFill.destroy()
      prompt.destroy()
      promptTime.destroy()
      promptHint.destroy()
    },
  }
}
