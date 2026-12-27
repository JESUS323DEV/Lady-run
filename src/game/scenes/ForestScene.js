import Phaser from 'phaser'
import { LADY_RUN_SHEET, loadLadyAssets } from '../loaders/ladyAssets.js'
import { LADY_RUN_ANIM, createLadyAnimations } from '../animations/ladyAnimations.js'
import { SCENERIES, DEFAULT_SCENERY } from '../scenery/sceneries.js'
import { LADY_EVENTS } from '../testEvents.js'

// Lady a escala 0.5: en el original se muestra a ese tamaño relativo al fondo de 860x440.
const LADY_SCALE = 0.5
const LADY_X = 190
// Los pies de Lady apoyan en el camino (naranja, y 396-422 del fondo).
const LADY_FEET_Y = 414

// Estado de los controles de prueba que debe sobrevivir al cambio de escenario (el selector
// reinicia la escena): se guarda en el registro del juego.
const STATE = { SPEED: 'lady:speed', PAUSED: 'lady:paused', AMBIENCE: 'lady:ambience' }

// Escena de pruebas (el nombre es historico, empezo con el bosque). El escenario que muestra se
// elige en el selector de la interfaz y se define en scenery/sceneries.js.
export default class ForestScene extends Phaser.Scene {
  constructor() {
    super('ForestScene')
  }

  init(data) {
    this.sceneryName = SCENERIES[data?.scenery] ? data.scenery : DEFAULT_SCENERY
    this.sceneryDef = SCENERIES[this.sceneryName]
  }

  preload() {
    this.sceneryDef.load(this)
    loadLadyAssets(this)
  }

  create() {
    const { depth } = this.sceneryDef
    this.scenery = this.sceneryDef.create(this)

    createLadyAnimations(this)
    this.add
      .ellipse(LADY_X, LADY_FEET_Y + 1, 96, 10, 0x000000, 0.25)
      .setDepth(depth.SHADOW)
    this.lady = this.add
      .sprite(LADY_X, LADY_FEET_Y, LADY_RUN_SHEET)
      .setOrigin(0.5, 1)
      .setScale(LADY_SCALE)
      .setDepth(depth.LADY)
    this.lady.play(LADY_RUN_ANIM)

    this.cameras.main.fadeIn(700)

    const events = this.game.events
    events.on(LADY_EVENTS.PLAY, this.handlePlay, this)
    events.on(LADY_EVENTS.PAUSE, this.handlePause, this)
    events.on(LADY_EVENTS.SPEED, this.handleSpeed, this)
    events.on(LADY_EVENTS.AMBIENCE, this.handleAmbience, this)
    events.on(LADY_EVENTS.SCENERY, this.handleScenery, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(LADY_EVENTS.PLAY, this.handlePlay, this)
      events.off(LADY_EVENTS.PAUSE, this.handlePause, this)
      events.off(LADY_EVENTS.SPEED, this.handleSpeed, this)
      events.off(LADY_EVENTS.AMBIENCE, this.handleAmbience, this)
      events.off(LADY_EVENTS.SCENERY, this.handleScenery, this)
    })

    // Recupera lo que el usuario tenia puesto antes de cambiar de escenario.
    const registry = this.game.registry
    this.handleSpeed(registry.get(STATE.SPEED) ?? 1)
    if (registry.get(STATE.PAUSED)) this.handlePause()
    this.handleAmbience(registry.get(STATE.AMBIENCE) ?? this.sceneryDef.defaultAmbience)
  }

  update(time, delta) {
    this.scenery.update(delta)
  }

  handlePlay() {
    this.game.registry.set(STATE.PAUSED, false)
    this.lady.anims.resume()
    this.scenery.setPaused(false)
  }

  handlePause() {
    this.game.registry.set(STATE.PAUSED, true)
    this.lady.anims.pause()
    this.scenery.setPaused(true)
  }

  handleSpeed(multiplier) {
    this.game.registry.set(STATE.SPEED, multiplier)
    this.lady.anims.timeScale = multiplier
    this.scenery.setSpeed(multiplier)
  }

  handleAmbience(name) {
    this.game.registry.set(STATE.AMBIENCE, name)
    if (name) this.scenery.setAmbience?.(name)
  }

  // Cambia de escenario reiniciando la escena. El ambiente vuelve al de por defecto del nuevo.
  handleScenery(name) {
    if (!SCENERIES[name] || name === this.sceneryName) return
    this.game.registry.set(STATE.AMBIENCE, SCENERIES[name].defaultAmbience)
    this.scene.restart({ scenery: name })
  }
}
