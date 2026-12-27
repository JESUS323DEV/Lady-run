import Phaser from 'phaser'
import { CITY_TEXTURE } from '../loaders/cityAssets.js'
import {
  createVignette,
  createChimneySmoke,
  createWindowLights,
  rgb,
} from '../effects/index.js'

const WIDTH = 860

// El fondo original es una sola imagen plana: se desplaza entera y sin cortes.
const BACKGROUND_SPEED = 120

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  BACKGROUND: 0,
  WINDOW_LIGHTS: 2,
  DUSK: 1.5,
  SUN_GLOW: 3,
  SMOKE: 4,
  FOG_NEAR: 8,
  SHADOW: 9,
  LADY: 10,
  DUST: 21,
  VIGNETTE: 30,
}

// Chimeneas: punto de salida en coordenadas de la IMAGEN del fondo (860x440).
const CHIMNEYS = [
  { x: 110, y: 152 },
  { x: 296, y: 186, strength: 0.8 },
  { x: 429, y: 168 },
  { x: 565, y: 186, strength: 0.8 },
  { x: 750, y: 152 },
]

// Luces: centro en coordenadas de la imagen. Faroles colgantes, faroles de suelo, faroles de
// puertas y ventanas. Las ventanas son algo mas anaranjadas y mas tenues. Los faroles dejan
// un charco de luz en la calle (pool).
const LAMP = rgb(255, 224, 150)
const WINDOW = rgb(255, 196, 116)
const hanging = (x) => ({ x, y: 244, color: LAMP })
const door = (x, strength = 0.9) => ({ x, y: 287, color: LAMP, strength })
const groundLamp = (x) => ({ x, y: 357, width: 6, height: 9, color: LAMP })
const windowLight = (x, y, strength) => ({ x, y, width: 9, height: 11, color: WINDOW, strength })
const LIGHTS = [
  hanging(172), hanging(385), hanging(472), hanging(687),
  groundLamp(146), groundLamp(714),
  door(54), door(170), door(280), door(327), door(575), door(767),
  windowLight(47, 236, 0.8), windowLight(100, 236, 0.8), windowLight(135, 236, 0.75), windowLight(270, 255, 0.75),
]

// Escenario de la ciudad medieval: fondo, su desplazamiento y eleccion y configuracion de los
// efectos de la biblioteca. La logica de cada efecto esta en ../effects.
export default class CityScenery {
  constructor(scene) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    this.createBackground()

    const anchored = { speed: BACKGROUND_SPEED, loopWidth: WIDTH }

    // Cada efecto se puede activar o desactivar por su nombre: this.fx.smoke.setEnabled(false).
    // Ambientacion discreta: fondo original, humo en las chimeneas y luces suaves en ventanas y faroles.
    this.fx = {
      windowLights: createWindowLights(scene, {
        seed: 4, points: LIGHTS, haloScale: 3.5, opacity: 0.8, haloOpacity: 0.3,
        flicker: 0.14, variation: 0.6, ...anchored, depth: DEPTH.WINDOW_LIGHTS,
      }),
      smoke: createChimneySmoke(scene, {
        seed: 3, sources: CHIMNEYS, puffs: 5, lifetime: 5.5, rise: 13, drift: 7, wobble: 4,
        size: [4, 14], color: rgb(236, 226, 216), opacity: 0.5, ...anchored, depth: DEPTH.SMOKE,
      }),
      vignette: createVignette(scene, { color: [40, 14, 18], intensity: 0.6, depth: DEPTH.VIGNETTE }),
    }

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
  }

  createBackground() {
    const make = () => this.scene.add.image(0, 0, CITY_TEXTURE).setOrigin(0).setDepth(DEPTH.BACKGROUND)
    this.bgA = make()
    this.bgB = make()
  }

  setSpeed(multiplier) {
    this.speedMultiplier = multiplier
  }

  setPaused(paused) {
    this.paused = paused
  }

  applyTime() {
    const offset = (this.t * BACKGROUND_SPEED) % WIDTH
    this.bgA.x = -offset
    this.bgB.x = WIDTH - offset
    Object.values(this.fx).forEach((effect) => effect.update(this.t))
  }

  update(delta) {
    if (this.paused) return
    this.t += (delta / 1000) * this.speedMultiplier
    this.applyTime()
  }

  destroy() {
    Object.values(this.fx).forEach((effect) => effect.destroy())
  }
}
