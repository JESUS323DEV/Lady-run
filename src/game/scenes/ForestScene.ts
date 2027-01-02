import Phaser from 'phaser'
import { LADY_RUN_SHEET, WALK_AWAY_FRAMES, loadLadyAssets } from '../loaders/ladyAssets'
import { LADY_RUN_ANIM, createLadyAnimations } from '../animations/ladyAnimations'
import { createNightLift, type Effect } from '../effects/index'
import { SCENERIES, DEFAULT_SCENERY, DEFAULT_TIME, DEFAULT_WEATHER, isSceneryName, type SceneryName } from '../scenery/sceneries'
import { isTimeName, isWeatherName, type TimeName, type WeatherName } from '../scenery/ambiences'
import type { Scenery, SceneryDef, SceneryExit } from '../scenery/types'
import { LADY_EVENTS, onLadyEvent, offLadyEvent } from '../testEvents'
import { loadObstacleAssets, createObstacleAnimations } from '../obstacles/loader'
import { createObstacleRunner, type ObstacleRunner } from '../obstacles/ObstacleRunner'
import { isPowerName, type PowerStyle } from '../run/abilities'
import { isUltiId, type UltiId } from '../run/ultis'
import { isObstacleId, isObstacleSettings, type ObstacleId } from '../obstacles/registry'
import type { ObstacleSettings } from '../obstacles/types'
import { createRunGame, type RunGame } from '../run/RunGame'
import { PRESS_DEBOUNCE_MS, type RunMode } from '../run/config'

// Lady a escala 0.5: en el original se muestra a ese tamaño relativo al fondo de 860x440.
const LADY_SCALE = 0.5
const LADY_X = 190
// Salida por un puente: Lady camina de espaldas hasta la puerta, con el escenario parado, y la camara se funde a negro antes
// de cambiar. La imagen de espaldas mide 189 px de alto (100 a esta escala, como Lady al correr) y las siguientes son mas
// pequenas porque se aleja.
const WALK_AWAY_SCALE = 0.53
const WALK_AWAY_MS = 1800
const EXIT_FADE_MS = 500

// Estado de los controles de prueba que debe sobrevivir al cambio de escenario (el selector
// reinicia la escena): se guarda en el registro del juego.
const STATE = {
  SPEED: 'lady:speed',
  PAUSED: 'lady:paused',
  TIME: 'lady:time',
  WEATHER: 'lady:weather',
  OBSTACLE: 'lady:obstacle',
  OBSTACLE_SETTINGS: 'lady:obstacle-settings',
  ULTI: 'lady:ulti',
  ABILITY: 'lady:ability',
  PASSIVES: 'lady:passives',
}

// Datos con los que se reinicia la escena al cambiar de escenario.
interface ForestSceneData {
  scenery?: SceneryName
}

// Lo que existe una vez creada la escena.
interface Stage {
  scenery: Scenery
  lady: Phaser.GameObjects.Sprite
  shadow: Phaser.GameObjects.Ellipse
  nightLift: Effect
  obstacles: ObstacleRunner
  run: RunGame
}

// El registro de Phaser devuelve any: cada lectura se valida antes de usarla.
function readNumber(registry: Phaser.Data.DataManager, key: string, fallback: number): number {
  const value: unknown = registry.get(key)
  return typeof value === 'number' ? value : fallback
}

function readTime(registry: Phaser.Data.DataManager): TimeName {
  const value: unknown = registry.get(STATE.TIME)
  return isTimeName(value) ? value : DEFAULT_TIME
}

function readWeather(registry: Phaser.Data.DataManager): WeatherName {
  const value: unknown = registry.get(STATE.WEATHER)
  return isWeatherName(value) ? value : DEFAULT_WEATHER
}

// Escena de pruebas (el nombre es historico, empezo con el bosque). El escenario que muestra se
// elige en el selector de la interfaz y se define en scenery/sceneries.js.
export default class ForestScene extends Phaser.Scene {
  private sceneryName: SceneryName = DEFAULT_SCENERY
  private sceneryDef: SceneryDef = SCENERIES[DEFAULT_SCENERY]
  private stage: Stage | null = null
  // Lady esta cruzando una salida: se ignoran los toques hasta que cambia el escenario.
  private exiting = false

  constructor() {
    super('ForestScene')
  }

  init(data?: ForestSceneData) {
    this.sceneryName = isSceneryName(data?.scenery) ? data.scenery : DEFAULT_SCENERY
    this.sceneryDef = SCENERIES[this.sceneryName]
    this.exiting = false
  }

  preload() {
    this.sceneryDef.load(this)
    loadLadyAssets(this)
    loadObstacleAssets(this)
  }

  create() {
    const { depth, groundY } = this.sceneryDef
    const scenery = this.sceneryDef.create(this)

    createLadyAnimations(this)
    createObstacleAnimations(this)
    // Los obstaculos pasan por detras de Lady, por encima de su sombra.
    const obstacles = createObstacleRunner(this, { groundY, depth: depth.LADY - 0.1 })
    const shadow = this.add
      .ellipse(LADY_X, groundY + 1, 96, 10, 0x000000, 0.25)
      .setDepth(depth.SHADOW)
    const lady = this.add
      .sprite(LADY_X, groundY, LADY_RUN_SHEET)
      .setOrigin(0.5, 1)
      .setScale(LADY_SCALE)
      .setDepth(depth.LADY)
    lady.play(LADY_RUN_ANIM)

    // De noche la penumbra se come a Lady y a los aldeanos: se dibuja encima una copia aclarada.
    const nightLift = createNightLift(this, {
      // Lady por encima de los aldeanos, como de dia.
      targets: [{ sprite: lady, height: lady.displayHeight, depth: 20.25 }, ...scenery.liftTargets],
    })
    // Prototipo de Modo Libre: se activa desde la pestaña Jugar y toma el control de Lady y del ritmo del escenario.
    const run = createRunGame(this, {
      lady,
      ladyX: LADY_X,
      groundY,
      depth: depth.LADY - 0.1,
      habitat: this.sceneryDef.category,
      setWorldSpeed: (multiplier) => {
        const speed = multiplier ?? readNumber(this.game.registry, STATE.SPEED, 1)
        lady.anims.timeScale = speed
        // En una partida el fondo no acelera: va al ritmo elegido en el control de velocidad.
        scenery.setSpeed(speed, multiplier === null ? speed : readNumber(this.game.registry, STATE.SPEED, 1))
      },
      freezeWorld: (frozen) => {
        scenery.setPaused(frozen)
        if (frozen) lady.anims.pause()
        else lady.anims.resume()
      },
    })
    this.stage = { scenery, lady, shadow, nightLift, obstacles, run }

    // Un toque o una tecla saltan (o reintentan al perder); solo tienen efecto durante una partida.
    let lastPress = -Infinity
    const press = () => {
      const now = this.time.now
      // Tapear es machacar: el filtro de toques dobles solo vale para saltar.
      if (!run.tapping && now - lastPress < PRESS_DEBOUNCE_MS) return
      lastPress = now
      run.press()
    }
    // Los botones de pantalla (salto y satelites) tienen su propio manejador: aqui solo cuenta un toque en
    // un hueco libre, que salta (o reintenta). Permite pulsar dos botones a la vez en el movil.
    this.input.addPointer(2)
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length > 0 || this.exiting) return
      // Pulsar una salida (el puente) cruza a otro escenario; solo fuera de una partida, donde un toque es un salto.
      const exit = run.active ? undefined : scenery.exitAt?.(pointer.x, pointer.y)
      if (exit) this.startExit(exit)
      else press()
    })
    // Mantener la tecla pulsada repite el evento: solo cuenta la primera pulsacion.
    const onKey = (event: KeyboardEvent) => {
      if (!event.repeat) press()
    }
    this.input.keyboard?.on('keydown-SPACE', onKey)
    this.input.keyboard?.on('keydown-UP', onKey)
    // Boton de accion en el teclado: golpe (fase 1) o hueso (fase del jefe). W como en el original, y X.
    const onFire = (event: KeyboardEvent) => {
      if (!event.repeat) run.fire()
    }
    this.input.keyboard?.on('keydown-W', onFire)
    this.input.keyboard?.on('keydown-X', onFire)

    this.cameras.main.fadeIn(700)

    const events = this.game.events
    onLadyEvent(events, LADY_EVENTS.PLAY, this.handlePlay, this)
    onLadyEvent(events, LADY_EVENTS.PAUSE, this.handlePause, this)
    onLadyEvent(events, LADY_EVENTS.SPEED, this.handleSpeed, this)
    onLadyEvent(events, LADY_EVENTS.TIME, this.handleTime, this)
    onLadyEvent(events, LADY_EVENTS.WEATHER, this.handleWeather, this)
    onLadyEvent(events, LADY_EVENTS.SCENERY, this.handleScenery, this)
    onLadyEvent(events, LADY_EVENTS.OBSTACLE, this.handleObstacle, this)
    onLadyEvent(events, LADY_EVENTS.OBSTACLE_SETTINGS, this.handleObstacleSettings, this)
    onLadyEvent(events, LADY_EVENTS.RUN_START, this.handleRunStart, this)
    onLadyEvent(events, LADY_EVENTS.RUN_STOP, this.handleRunStop, this)
    onLadyEvent(events, LADY_EVENTS.ULTI, this.handleUlti, this)
    onLadyEvent(events, LADY_EVENTS.ABILITY, this.handleAbility, this)
    onLadyEvent(events, LADY_EVENTS.PASSIVE, this.handlePassive, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offLadyEvent(events, LADY_EVENTS.PLAY, this.handlePlay, this)
      offLadyEvent(events, LADY_EVENTS.PAUSE, this.handlePause, this)
      offLadyEvent(events, LADY_EVENTS.SPEED, this.handleSpeed, this)
      offLadyEvent(events, LADY_EVENTS.TIME, this.handleTime, this)
      offLadyEvent(events, LADY_EVENTS.WEATHER, this.handleWeather, this)
      offLadyEvent(events, LADY_EVENTS.SCENERY, this.handleScenery, this)
      offLadyEvent(events, LADY_EVENTS.OBSTACLE, this.handleObstacle, this)
      offLadyEvent(events, LADY_EVENTS.OBSTACLE_SETTINGS, this.handleObstacleSettings, this)
      offLadyEvent(events, LADY_EVENTS.RUN_START, this.handleRunStart, this)
      offLadyEvent(events, LADY_EVENTS.RUN_STOP, this.handleRunStop, this)
      offLadyEvent(events, LADY_EVENTS.ULTI, this.handleUlti, this)
      offLadyEvent(events, LADY_EVENTS.ABILITY, this.handleAbility, this)
      offLadyEvent(events, LADY_EVENTS.PASSIVE, this.handlePassive, this)
    })

    // Recupera lo que el usuario tenia puesto antes de cambiar de escenario.
    const registry = this.game.registry
    this.handleSpeed(readNumber(registry, STATE.SPEED, 1))
    if (registry.get(STATE.PAUSED)) this.handlePause()
    this.handleTime(readTime(registry))
    this.handleWeather(readWeather(registry))
    // El obstaculo elegido tambien sobrevive al cambio de escenario.
    const obstacle: unknown = registry.get(STATE.OBSTACLE)
    if (isObstacleId(obstacle)) this.handleObstacle(obstacle)
    const obstacleSettings: unknown = registry.get(STATE.OBSTACLE_SETTINGS)
    if (isObstacleSettings(obstacleSettings)) this.handleObstacleSettings(obstacleSettings)
    // Tambien la ulti elegida.
    const ulti: unknown = registry.get(STATE.ULTI)
    if (isUltiId(ulti)) this.handleUlti(ulti)
    const ability: unknown = registry.get(STATE.ABILITY)
    if (isPowerName(ability)) this.handleAbility(ability)
    const passives: unknown = registry.get(STATE.PASSIVES)
    if (Array.isArray(passives)) passives.forEach((level: unknown, index) => typeof level === 'number' && this.handlePassive(index, level))
  }

  update(_time: number, delta: number) {
    const stage = this.stage
    if (!stage) return
    stage.scenery.update(delta)
    stage.scenery.setLift?.(Math.max(0, this.sceneryDef.groundY - stage.lady.y))
    stage.run.setGroundShift(stage.scenery.groundShift?.() ?? 0)
    stage.obstacles.update(delta)
    stage.run.update(delta)
    const night = stage.scenery.climate.fx.nightDark.intensity
    stage.nightLift.setEnabled(night > 0.001)
    stage.nightLift.setIntensity(night)
  }

  // Los manejadores se enganchan al final de create(), con la escena ya montada.
  private readonly handlePlay = () => {
    this.game.registry.set(STATE.PAUSED, false)
    this.stage?.lady.anims.resume()
    // Al perder, el mundo queda parado hasta reintentar.
    if (!this.stage?.run.over) this.stage?.scenery.setPaused(false)
    this.stage?.obstacles.setPaused(false)
    this.stage?.run.setPaused(false)
  }

  private readonly handlePause = () => {
    this.game.registry.set(STATE.PAUSED, true)
    this.stage?.lady.anims.pause()
    this.stage?.scenery.setPaused(true)
    this.stage?.obstacles.setPaused(true)
    this.stage?.run.setPaused(true)
  }

  private readonly handleSpeed = (multiplier: number) => {
    this.game.registry.set(STATE.SPEED, multiplier)
    const stage = this.stage
    if (!stage) return
    stage.lady.anims.timeScale = multiplier
    stage.scenery.setSpeed(multiplier)
  }

  private readonly handleTime = (name: TimeName) => {
    this.game.registry.set(STATE.TIME, name)
    this.stage?.scenery.setTime(name)
  }

  private readonly handleWeather = (name: WeatherName) => {
    this.game.registry.set(STATE.WEATHER, name)
    this.stage?.scenery.setWeather(name)
  }

  private readonly handleRunStart = (mode: RunMode) => {
    const stage = this.stage
    if (!stage) return
    stage.obstacles.setSuspended(true)
    stage.run.start(mode)
  }

  private readonly handlePassive = (index: number, level: number) => {
    const current: unknown = this.game.registry.get(STATE.PASSIVES)
    const levels: unknown[] = Array.isArray(current) ? [...current] : []
    levels[index] = level
    this.game.registry.set(STATE.PASSIVES, levels)
    this.stage?.run.setPassive(index, level)
  }

  private readonly handleAbility = (style: PowerStyle) => {
    this.game.registry.set(STATE.ABILITY, style)
    this.stage?.run.setEquipped(style)
  }

  private readonly handleUlti = (id: UltiId) => {
    this.game.registry.set(STATE.ULTI, id)
    this.stage?.run.setUlti(id)
  }

  private readonly handleRunStop = () => {
    const stage = this.stage
    if (!stage) return
    stage.run.stop()
    stage.obstacles.setSuspended(false)
  }

  private readonly handleObstacle = (id: ObstacleId) => {
    this.game.registry.set(STATE.OBSTACLE, id)
    this.stage?.obstacles.show(id)
  }

  private readonly handleObstacleSettings = (settings: ObstacleSettings) => {
    this.game.registry.set(STATE.OBSTACLE_SETTINGS, settings)
    this.stage?.obstacles.setSettings(settings)
  }

  // Lady cruza una salida: el escenario y los obstaculos se paran, Lady de carrera sale de pantalla y una Lady de espaldas camina
  // hasta la puerta pasando por las tres imagenes de distancia; al llegar la camara se funde y se cambia de escenario.
  private startExit(exit: SceneryExit): void {
    const stage = this.stage
    if (!stage || this.exiting) return
    this.exiting = true
    const { depth, groundY } = this.sceneryDef
    stage.scenery.setPaused(true)
    stage.obstacles.setPaused(true)
    stage.lady.anims.pause()
    stage.lady.setX(-1000)
    stage.shadow.setVisible(false)
    const walker = this.add.image(LADY_X, groundY, WALK_AWAY_FRAMES[0].key).setOrigin(0.5, 1).setScale(WALK_AWAY_SCALE).setDepth(depth.LADY)
    const progress = { t: 0 }
    this.tweens.add({
      targets: progress,
      t: 1,
      duration: WALK_AWAY_MS,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const frame = WALK_AWAY_FRAMES[Math.min(WALK_AWAY_FRAMES.length - 1, Math.floor(progress.t * WALK_AWAY_FRAMES.length))]
        walker.setTexture(frame.key)
        walker.setPosition(Phaser.Math.Linear(LADY_X, exit.door.x, progress.t), Phaser.Math.Linear(groundY, exit.door.y, progress.t))
      },
      onComplete: () => {
        this.cameras.main.fadeOut(EXIT_FADE_MS)
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.handleScenery(exit.to))
      },
    })
  }

  // Cambia de escenario reiniciando la escena. La hora y el clima elegidos se mantienen.
  private readonly handleScenery = (name: SceneryName) => {
    if (!isSceneryName(name) || name === this.sceneryName) return
    const data: ForestSceneData = { scenery: name }
    this.scene.restart(data)
  }
}
