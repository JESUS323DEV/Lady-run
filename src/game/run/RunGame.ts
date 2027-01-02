import type Phaser from 'phaser'
import { LADY_RUN_ANIM } from '../animations/ladyAnimations'
import { LADY_JUMP_STYLES, type JumpStyle } from '../loaders/ladyAssets'
import { createObstacleSprite } from '../obstacles/obstacleSprite'
import { obstacleIdsFor, type ObstacleId } from '../obstacles/registry'
import type { ObstacleCategory } from '../obstacles/types'
import type { SceneryCategory } from '../scenery/types'
import {
  AERIAL_HEIGHT,
  GRAVITY,
  HIT_INVULN_MS,
  JUMP_DOUBLE,
  JUMP_SINGLE,
  POSE_TOUCH_HEIGHT,
  POWER_ARM,
  HURT_MS,
  POWER_AIR_IMPULSE,
  POWER_DIVE_SPEED,
  POWER_DROP_PX,
  POWER_KIND,
  POWER_LIFT_PX,
  POWER_MS,
  POWER_WINDUP_MS,
  LADY_HIT,
  MAX_LIVES,
  OBSTACLE_SCALE,
  PAIR_GAP_PX,
  PX_PER_METER,
  POINTS_PER_SECOND,
  RETRY_DELAY_MS,
  SCENERY_BASE_SPEED,
  SPAWN_GAP_MAX_PX,
  SPAWN_GAP_MIN_PX,
  WORLD_SPEED_FACTOR,
  LEAD_LOOKAHEAD_MS,
  ENERGY_NORMAL,
  ENERGY_PERFECT,
  ENERGY_PERFECT_PAIR,
  PERFECT_LEAD_MAX_MS,
  PHASE1_DISTANCE_M,
  type RunMode,
} from './config'
import { obstacleBox, overlaps } from './boxes'
import { createCombat, type Combat } from './combat'
import { createPhaseOne, type PhaseOne } from './phaseOne'
import { HUD_DEPTH, HUD_STYLE } from './hud'
import { createSpawner, speedAt, tierAt } from './spawner'
import { createTouchControls, type ActionView, type TouchControls } from './touchControls'

export interface RunGame {
  start(mode?: RunMode): void
  stop(): void
  // Toque o tecla: salta (o tapea, en la fase 1 durante el tapeo), o reintenta si la partida termino.
  press(): void
  // Boton satelite de accion: golpea (fase 1, durante el tapeo) o lanza un hueso (fase del jefe).
  fire(): void
  update(delta: number): void
  setPaused(paused: boolean): void
  readonly over: boolean
  // Hay una partida en marcha (modo libre, fase 1 o jefe).
  readonly active: boolean
  // Poder (salto acrobatico como ataque): solo desde el suelo; destruye los terrestres con los que choca tras el inicio de su animacion.
  usePower(style: JumpStyle): void
  // Cuanto baja el suelo en pantalla cuando Lady salta (parallax vertical del escenario): los obstaculos bajan lo mismo para seguir pegados al camino.
  setGroundShift(pixels: number): void
  // Es el momento del tapeo de la fase 1: cada toque cuenta, sin el filtro de toques dobles.
  readonly tapping: boolean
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
  // Y de reposo del sprite, sin el desplazamiento del suelo.
  baseY: number
  hit: boolean
  aerial: boolean
  // Ya paso a Lady sin tocarla (para dar energia una sola vez).
  passed: boolean
  // Ms que faltaban para el choque cuando Lady salto para esquivarlo (null si no salto por el).
  lead: number | null
  // Salto que lo esquiva y cuantos obstaculos esquiva ese mismo salto (una pareja cuenta como una sola esquiva).
  group: number | null
  groupSize: number
}

// Prototipo grafico del Modo Libre (y de las fases del Historia): Lady salta (con doble salto), los obstaculos del catalogo cruzan
// la pista con el patron del original, los golpes quitan vidas y al perder se puede reintentar. No
// incluye monedas, recompensas ni dificultades. Modo 'fase1': recorrido de obstaculos con energia
// (esquives perfectos y normales) y el jefe que aparece para tapearlo. Modo 'jefe': el enemigo lanza los
// obstaculos y se le ataca con huesos (prueba de la fase del jefe).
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
  // Pose de salto que se muestra (cadena vacia: ninguna).
  let shownPose = ''
  // Poder en marcha (null: ninguno) y ms de partida en que empezo.
  let power: { style: JumpStyle; at: number } | null = null
  // Poder aereo en marcha: estilo y si ya esta en la fase de caida en picado.
  let airPower: { style: JumpStyle; diving: boolean; at: number } | null = null
  // Ms de partida en que Lady recibio un golpe en el suelo (null: no esta con la reaccion de dolor).
  let hurtAt: number | null = null
  let obstacles: Obstacle[] = []
  let groundShift = 0
  let hud: { stats: Phaser.GameObjects.Text; lives: Phaser.GameObjects.Text } | null = null
  let overlay: Phaser.GameObjects.GameObject[] = []
  let mode: RunMode = 'libre'
  let combat: Combat | null = null
  let phaseOne: PhaseOne | null = null
  // El mundo esta parado por el tapeo (no por perder).
  let frozenByPhase = false
  let jumpSeq = 0
  let controls: TouchControls | null = null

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
    shownPose = ''
    power = null
    airPower = null
    hurtAt = null
    lady.play(LADY_RUN_ANIM)
  }

  // Reaccion de dolor: reparte los fotogramas de 'dano' en HURT_MS y vuelve a correr. Se corta si Lady salta o usa un poder.
  const updateHurt = () => {
    if (hurtAt === null) return
    const t = elapsed - hurtAt
    if (!grounded || power || t >= HURT_MS) {
      hurtAt = null
      if (grounded && !power) {
        shownPose = ''
        lady.play(LADY_RUN_ANIM)
      }
      return
    }
    const { key, frames } = LADY_JUMP_STYLES.dano
    const frame = Math.min(frames - 1, Math.floor((t / HURT_MS) * frames))
    const id = `dano:${frame}`
    if (id !== shownPose) {
      shownPose = id
      lady.setTexture(key, frame)
    }
  }

  // Animacion del poder: impulso (agachada y despegue del salto normal, subiendo), luego la animacion del estilo a esa altura, que al
  // final baja; al acabar vuelve a correr. Lady sigue contando como en el suelo para los choques (height no cambia).
  const updatePower = () => {
    if (!power) return
    const t = elapsed - power.at
    if (t >= POWER_WINDUP_MS + POWER_MS) {
      power = null
      shownPose = ''
      lady.setY(groundY)
      lady.play(LADY_RUN_ANIM)
      return
    }
    let style: JumpStyle
    let frame: number
    let lift: number
    let drop = 0
    if (t < POWER_WINDUP_MS) {
      const half = POWER_WINDUP_MS / 2
      style = 'normal'
      frame = t < half ? 0 : 1
      lift = t < half ? 0 : POWER_LIFT_PX * Math.sin(((t - half) / half) * (Math.PI / 2))
    } else {
      const p = (t - POWER_WINDUP_MS) / POWER_MS
      const frames = LADY_JUMP_STYLES[power.style].frames
      style = power.style
      frame = Math.min(frames - 1, Math.floor(p * frames))
      lift = p < 0.7 ? POWER_LIFT_PX : POWER_LIFT_PX * (1 - (p - 0.7) / 0.3)
      drop = !LADY_JUMP_STYLES[power.style].onGround && frame > 0 && frame < frames - 1 ? POWER_DROP_PX : 0
    }
    const id = `${style}:${frame}`
    if (id !== shownPose) {
      shownPose = id
      lady.setTexture(LADY_JUMP_STYLES[style].key, frame)
    }
    lady.setY(groundY + drop - lift)
  }

  // Fotograma del salto: el primer y el ultimo fotograma del estilo normal son la agachada y el aterrizaje, y los de en medio siguen la
  // velocidad vertical, de subida a caida (el doble salto, al subir otra vez, repite los de subida). Con un poder aereo, el del picado.
  const jumpFrame = (): { style: JumpStyle; frame: number } => {
    if (airPower && POWER_KIND[airPower.style] === 'hibrido') {
      // Hibrido en el aire: su animacion completa repartida en POWER_MS, mientras sigue el salto.
      const frames = LADY_JUMP_STYLES[airPower.style].frames
      return { style: airPower.style, frame: Math.min(frames - 1, Math.floor(((elapsed - airPower.at) / POWER_MS) * frames)) }
    }
    if (airPower) {
      // Subida: los tres primeros fotogramas segun la velocidad; caida: los tres ultimos segun la altura que queda.
      if (!airPower.diving) return { style: airPower.style, frame: Math.min(2, Math.floor((1 - velocity / POWER_AIR_IMPULSE) * 3)) }
      return { style: airPower.style, frame: height > 90 ? 3 : height > 40 ? 4 : 5 }
    }
    const frames = LADY_JUMP_STYLES.normal.frames
    if (velocity < 0 && height < POSE_TOUCH_HEIGHT) return { style: 'normal', frame: frames - 1 }
    const air = frames - 2
    const progress = Math.min(1, Math.max(0, (JUMP_SINGLE - velocity) / (2 * JUMP_SINGLE)))
    return { style: 'normal', frame: 1 + Math.min(air - 1, Math.floor(progress * air)) }
  }

  const showJumpPose = () => {
    const { style, frame } = jumpFrame()
    const id = `${style}:${frame}`
    if (id === shownPose) return
    shownPose = id
    lady.setTexture(LADY_JUMP_STYLES[style].key, frame)
  }

  const pickId = (category: 'terrestre' | 'aereo'): ObstacleId | null => {
    const pool = obstacleIdsFor(habitat, category)
    return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null
  }

  // Crea un obstaculo. Sin x sale por el borde derecho (i es su puesto en la pareja); con x sale de ese punto.
  const addObstacle = (category: ObstacleCategory, i: number, x?: number) => {
    const id = pickId(category)
    if (!id) return
    const sprite = createObstacleSprite(scene, id, {
      x: 0,
      groundY,
      height: category === 'aereo' ? AERIAL_HEIGHT : 0,
      scale: OBSTACLE_SCALE,
      animationSpeed: 1,
      depth,
    })
    sprite.setX(x ?? width + sprite.displayWidth / 2 + i * PAIR_GAP_PX)
    obstacles.push({ sprite, baseY: sprite.y, hit: false, aerial: category === 'aereo', passed: false, lead: null, group: null, groupSize: 1 })
  }

  const spawn = (tier: number) => {
    const group = spawner.next(tier)
    for (let i = 0; i < group.count; i++) addObstacle(group.category, i)
  }

  // Cajas rectangulares (izquierda, derecha, arriba, abajo) en coordenadas de pantalla.
  const ladyBox = () => ({
    left: ladyX - LADY_HIT.width / 2,
    right: ladyX + LADY_HIT.width / 2,
    top: groundY - height - LADY_HIT.height,
    bottom: groundY - height,
  })

  const showOver = (titleText: string, hintText: string) => {
    const w = scene.scale.width
    const h = scene.scale.height
    const shade = scene.add.rectangle(0, 0, w, h, 0x000000, 0.55).setOrigin(0).setScrollFactor(0).setDepth(HUD_DEPTH)
    const title = scene.add
      .text(w / 2, h / 2 - 24, titleText, { ...HUD_STYLE, fontSize: '44px' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 1)
    const hint = scene.add
      .text(w / 2, h / 2 + 24, hintText, HUD_STYLE)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 1)
    overlay = [shade, title, hint]
  }

  // Lo que muestra el satelite de accion segun el modo.
  const actionView = (): ActionView | null => {
    if (phaseOne) return { label: 'Golpe', count: String(phaseOne.energy), enabled: phaseOne.canTap && phaseOne.energy > 0 }
    if (combat) return { label: 'Hueso', count: String(combat.charges), enabled: combat.charges > 0 }
    return null
  }

  const finish = (titleText: string) => {
    over = true
    sinceOver = 0
    lady.setAlpha(1)
    options.freezeWorld(true)
    showOver(titleText, 'Toca para reintentar')
  }

  // Al perder, Lady se queda tumbada en el suelo con el 4o fotograma de 'dano' (el mas agachado).
  const gameOver = () => {
    const { key } = LADY_JUMP_STYLES.dano
    hurtAt = null
    power = null
    airPower = null
    height = 0
    velocity = 0
    grounded = true
    lady.stop()
    lady.setTexture(key, 3)
    lady.setY(groundY)
    finish('Perdiste')
  }

  const updateHud = () => {
    if (!hud) return
    const score = Math.floor(scoreTime * POINTS_PER_SECOND)
    const meters = Math.floor(distance / PX_PER_METER)
    const goal = mode === 'fase1' ? `/${PHASE1_DISTANCE_M}` : ''
    hud.stats.setText(`Puntos ${score}   Metros ${meters}${goal}`)
    hud.lives.setText(`Vidas ${lives}`)
  }

  const reset = () => {
    clearObstacles()
    clearOverlay()
    combat?.reset()
    phaseOne?.reset()
    frozenByPhase = false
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
    if (power || airPower) return
    hurtAt = null
    if (grounded) {
      // Fase 1: anota cuanto faltaba para el choque con lo que este salto esquiva, para puntuarlo al pasar.
      if (phaseOne) {
        const box = ladyBox()
        const speed = speedAt(elapsed)
        const ahead = obstacles
          .filter((o) => !o.aerial && !o.hit && !o.passed && o.lead === null)
          .map((o) => ({ o, t: ((obstacleBox(o.sprite).left - box.right) / speed) * 1000 }))
          .filter(({ t }) => t >= 0 && t <= LEAD_LOOKAHEAD_MS)
        const first = Math.min(...ahead.map(({ t }) => t))
        jumpSeq += 1
        ahead.forEach(({ o }) => {
          o.lead = first
          o.group = jumpSeq
          o.groupSize = ahead.length
        })
      }
      grounded = false
      doubleUsed = false
      velocity = JUMP_SINGLE
      lady.stop()
      showJumpPose()
    } else if (!doubleUsed) {
      doubleUsed = true
      velocity = JUMP_DOUBLE
    }
  }

  const api: RunGame = {
    start(newMode = 'libre') {
      combat?.destroy()
      combat = null
      phaseOne?.destroy()
      phaseOne = null
      mode = newMode
      if (mode === 'fase1') {
        phaseOne = createPhaseOne(scene, {
          groundY,
          depth: depth - 0.1,
          throwObstacle: (x) => addObstacle('terrestre', 0, x),
          onComplete: () => finish('Fase 1 superada') })
      }
      if (mode !== 'fase1') {
        combat = createCombat(scene, {
          withEnemy: mode === 'jefe',
          ladyX,
          groundY,
          depth: depth - 0.1,
          ladyHeight: () => height,
          obstacles: () => obstacles,
          throwObstacle: (x, category) => addObstacle(category, 0, x),
          destroyObstacle: (target) => {
            obstacles = obstacles.filter((o) => o !== target)
            target.sprite.destroy()
          },
          onDefeated: () => finish('Fase 1 superada'),
        })
      }
      if (!controls) {
        controls = createTouchControls(scene, { onJump: () => api.press(), onAction: () => api.fire(), onPower: (style) => api.usePower(style) })
      }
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
      combat?.destroy()
      combat = null
      phaseOne?.destroy()
      phaseOne = null
      controls?.destroy()
      controls = null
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
      if (phaseOne) {
        // Fase 1: durante el tapeo cada toque golpea; mientras el jefe entra o se va no se hace nada.
        if (phaseOne.tapping) phaseOne.tap()
        else if (!phaseOne.frozen) jump()
        return
      }
      jump()
    },
    fire() {
      if (!active || over || paused) return
      if (phaseOne) phaseOne.tap()
      else combat?.fire()
    },
    setPaused(value) {
      paused = value
    },
    get over() {
      return over
    },
    get active() {
      return active
    },
    usePower(style) {
      const kind = POWER_KIND[style]
      if (!kind || !active || over || paused || power || airPower) return
      if (phaseOne && (phaseOne.tapping || phaseOne.frozen)) return
      if (!grounded) {
        // Desde el aire (tras el salto normal o el doble): solo los aereos o hibridos. No gasta el doble salto.
        if (kind === 'terrestre') return
        // Aereo: impulso hacia arriba. Hibrido: se queda a su altura y empieza a caer al acabar la animacion.
        const hybrid = kind === 'hibrido'
        airPower = { style, diving: false, at: elapsed }
        velocity = hybrid ? 0 : POWER_AIR_IMPULSE
        showJumpPose()
        return
      }
      if (kind === 'aereo') return
      hurtAt = null
      power = { style, at: elapsed }
      lady.stop()
      shownPose = ''
      updatePower()
    },
    setGroundShift(pixels) {
      groundShift = pixels
    },
    get tapping() {
      return phaseOne?.tapping ?? false
    },
    update(delta) {
      if (!active) return
      controls?.refresh(actionView())
      if (over) {
        sinceOver += delta
        return
      }
      if (paused) return
      // Un tirón (cambio de pestaña) no debe teletransportar nada.
      const ms = Math.min(delta, 50)
      const dt = ms / 1000

      if (phaseOne) {
        // Buen momento para que entre el jefe: Lady en el suelo y sin obstaculos encima ni muy cerca delante.
        const box = ladyBox()
        const clear =
          grounded &&
          !obstacles.some((o) => {
            const b = obstacleBox(o.sprite)
            return b.right > box.left - 40 && b.left < box.right + 320
          })
        phaseOne.update(ms, clear)
        if (over) return
        if (phaseOne.frozen !== frozenByPhase) {
          frozenByPhase = phaseOne.frozen
          options.freezeWorld(frozenByPhase)
        }
        if (phaseOne.frozen) return
      }
      elapsed += ms

      const speed = speedAt(elapsed)
      if (speed !== shownSpeed) {
        shownSpeed = speed
        options.setWorldSpeed((speed * WORLD_SPEED_FACTOR) / SCENERY_BASE_SPEED)
      }
      distance += speed * dt
      scoreTime += dt
      if (mode === 'fase1' && distance / PX_PER_METER >= PHASE1_DISTANCE_M) {
        finish('Fase 1 superada')
        return
      }

      if (!grounded) {
        velocity -= GRAVITY * dt
        if (airPower) {
          if (POWER_KIND[airPower.style] === 'hibrido') {
            // El hibrido gira a su altura (sin caer) y, al acabar empieza a caer.
            velocity = 0
            if (elapsed - airPower.at >= POWER_MS) {
              velocity = 0
              airPower = null
              shownPose = ''
            }
          } else {
            if (velocity <= 0) airPower.diving = true
            if (airPower.diving) velocity = Math.min(velocity, -POWER_DIVE_SPEED)
          }
        }
        height += velocity * dt
        if (height <= 0) land()
        else showJumpPose()
        lady.setY(groundY - height)
      }
      updatePower()
      updateHurt()

      spawnTimer -= ms
      if (mode !== 'jefe' && spawnTimer <= 0) {
        spawnTimer = ((SPAWN_GAP_MIN_PX + Math.random() * (SPAWN_GAP_MAX_PX - SPAWN_GAP_MIN_PX)) / speed) * 1000
        spawn(tierAt(elapsed))
      }

      const invulnerable = elapsed < invulnUntil
      lady.setAlpha(invulnerable && Math.floor(elapsed / 100) % 2 === 0 ? 0.4 : 1)

      // En la fase del jefe, el enemigo lanza los obstaculos y los huesos se mueven antes de comprobar los choques.
      combat?.update(ms)
      if (over) return

      const box = ladyBox()
      const powerArmed = power !== null && elapsed - power.at >= POWER_WINDUP_MS + POWER_MS * POWER_ARM
      const airPowerOn = airPower !== null
      const broken = new Set<Obstacle>()
      obstacles.forEach((o) => {
        o.sprite.x -= speed * dt
        o.sprite.y = o.baseY + groundShift
        const b = obstacleBox(o.sprite)
        // Fase 1: pasar sin tocar da energia, mas si el salto fue justo antes del choque (perfecto). Los aereos
        // no dan nada: se esquivan sin hacer nada, y la energia premia el salto.
        if (phaseOne && !o.hit && !o.passed && b.right < box.left) {
          o.passed = true
          if (!o.aerial && elapsed >= invulnUntil) {
            const y = groundY - height - 100
            if (o.group === null) {
              phaseOne.addEnergy('normal', ENERGY_NORMAL, ladyX, y)
            } else {
              // Un salto, una recompensa: se da cuando han pasado todos los que esquiva y ninguno golpeo.
              const members = obstacles.filter((m) => m.group === o.group)
              if (members.every((m) => m.passed && !m.hit)) {
                const perfect = o.lead !== null && o.lead <= PERFECT_LEAD_MAX_MS
                const amount = perfect ? (o.groupSize >= 2 ? ENERGY_PERFECT_PAIR : ENERGY_PERFECT) : ENERGY_NORMAL
                phaseOne.addEnergy(perfect ? 'perfecto' : 'normal', amount, ladyX, y)
              }
            }
          }
        }
        // Poder armado: destruye el terrestre con el que choca, sin perder vida (en la fase 1 cuenta como esquivado).
        // El poder aereo destruye tambien los aereos y actua desde que empieza.
        if (((powerArmed && !o.aerial) || airPowerOn) && !o.hit && overlaps(box, b)) {
          broken.add(o)
          if (phaseOne && !o.aerial) phaseOne.addEnergy('normal', ENERGY_NORMAL, ladyX, groundY - height - 100)
          const sprite = o.sprite
          scene.tweens.add({ targets: sprite, alpha: 0, scaleX: sprite.scaleX * 1.3, scaleY: sprite.scaleY * 1.3, duration: 180, onComplete: () => sprite.destroy() })
          return
        }
        if (o.hit || elapsed < invulnUntil) return
        if (overlaps(box, b)) {
          o.hit = true
          lives -= 1
          if (grounded && !power) {
            hurtAt = elapsed
            lady.stop()
            shownPose = ''
          }
          invulnUntil = elapsed + HIT_INVULN_MS
        }
      })
      obstacles = obstacles.filter((o) => {
        if (broken.has(o)) return false
        const gone = o.sprite.x < -o.sprite.displayWidth
        if (gone) o.sprite.destroy()
        return !gone
      })

      updateHud()
      if (lives <= 0) gameOver()
    },
  }
  return api
}
