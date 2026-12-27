import Phaser from 'phaser'
import { LADY_RUN_SHEET, loadLadyAssets } from '../loaders/ladyAssets.js'
// Temporal: se prueba la ciudad por capas en lugar del bosque (el bosque sigue en ForestScenery).
import { loadCityAssets } from '../loaders/cityAssets.js'
import { LADY_RUN_ANIM, createLadyAnimations } from '../animations/ladyAnimations.js'
import CityScenery, { DEPTH } from '../scenery/CityScenery.js'
import { LADY_EVENTS } from '../testEvents.js'

// Lady a escala 0.5: en el original se muestra a ese tamaño relativo al fondo de 860x440.
const LADY_SCALE = 0.5
const LADY_X = 190
// Los pies de Lady apoyan en el camino (naranja, y 396-422 del fondo).
const LADY_FEET_Y = 414

export default class ForestScene extends Phaser.Scene {
  constructor() {
    super('ForestScene')
  }

  preload() {
    loadCityAssets(this)
    loadLadyAssets(this)
  }

  create() {
    this.scenery = new CityScenery(this)

    createLadyAnimations(this)
    this.add
      .ellipse(LADY_X, LADY_FEET_Y + 1, 96, 10, 0x000000, 0.25)
      .setDepth(DEPTH.SHADOW)
    this.lady = this.add
      .sprite(LADY_X, LADY_FEET_Y, LADY_RUN_SHEET)
      .setOrigin(0.5, 1)
      .setScale(LADY_SCALE)
      .setDepth(DEPTH.LADY)
    this.lady.play(LADY_RUN_ANIM)

    this.cameras.main.fadeIn(700)

    const events = this.game.events
    events.on(LADY_EVENTS.PLAY, this.handlePlay, this)
    events.on(LADY_EVENTS.PAUSE, this.handlePause, this)
    events.on(LADY_EVENTS.SPEED, this.handleSpeed, this)
    events.on(LADY_EVENTS.AMBIENCE, this.handleAmbience, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      events.off(LADY_EVENTS.PLAY, this.handlePlay, this)
      events.off(LADY_EVENTS.PAUSE, this.handlePause, this)
      events.off(LADY_EVENTS.SPEED, this.handleSpeed, this)
      events.off(LADY_EVENTS.AMBIENCE, this.handleAmbience, this)
    })
  }

  update(time, delta) {
    this.scenery.update(delta)
  }

  handlePlay() {
    this.lady.anims.resume()
    this.scenery.setPaused(false)
  }

  handlePause() {
    this.lady.anims.pause()
    this.scenery.setPaused(true)
  }

  handleAmbience(name) {
    this.scenery.setAmbience?.(name)
  }

  handleSpeed(multiplier) {
    this.lady.anims.timeScale = multiplier
    this.scenery.setSpeed(multiplier)
  }
}
