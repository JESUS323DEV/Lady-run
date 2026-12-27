import Phaser from 'phaser'
import { DESERT_TEXTURE } from '../loaders/desertAssets.js'
import { createSunGlow, createParticleField, createDapples, createFog, createDustDevil, rgb } from '../effects/index.js'

const WIDTH = 860

// El fondo original es una sola imagen plana: se desplaza entera y sin cortes.
const BACKGROUND_SPEED = 120

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  BACKGROUND: 0,
  SUN_GLOW: 3,
  HAZE: 4,
  CLOUD_SHADOWS: 5,
  DEVIL: 8,
  SHADOW: 9,
  LADY: 10,
  SAND: 21,
}

// Escenario del desierto: fondo, su desplazamiento y eleccion y configuracion de los efectos
// de la biblioteca. La logica de cada efecto esta en ../effects.
export default class DesertScenery {
  constructor(scene) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    this.createBackground()

    // Cada efecto se puede activar o desactivar por su nombre: this.fx.sand.setEnabled(false).
    this.fx = {
      // Halo del sol sobre el cielo azul, alto y a un lado.
      sunGlow: createSunGlow(scene, {
        x: 620, y: 30, width: 1000, height: 700,
        color: rgb(255, 240, 190), opacity: 0.4, depth: DEPTH.SUN_GLOW,
      }),
      sunCore: createSunGlow(scene, {
        x: 650, y: 40, width: 380, height: 280,
        color: rgb(255, 250, 215), opacity: 0.38, depth: DEPTH.SUN_GLOW,
      }),
      // Bruma clara al pie de las montañas.
      haze: createFog(scene, {
        seed: 4, count: 9, y: 322, height: 24, radius: 170,
        color: rgb(238, 228, 212), opacity: 0.22, speed: -90, depth: DEPTH.HAZE,
      }),
      // Sombras de nubes: manchas grandes, oscuras y suaves que cruzan la llanura despacio.
      cloudShadows: createDapples(scene, {
        seed: 11, count: 5, y: 335, height: 75, radius: 210,
        color: rgb(60, 38, 20), opacity: 0.4, speed: 70, depth: DEPTH.CLOUD_SHADOWS,
      }),
      // Torbellino de polvo que cruza de vez en cuando.
      dustDevil: createDustDevil(scene, {
        seed: 3, interval: 13, duration: 7, area: { x: WIDTH + 60, y: 372, width: 160, height: 30 },
        speed: 170, height: 95, topRadius: 28, opacity: 0.5, depth: DEPTH.DEVIL,
      }),
      // Rachas de arena rasante sobre la llanura.
      sand: createParticleField(scene, {
        seed: 8, count: 55, lifetime: 3, area: { x: 100, y: 320, width: WIDTH + 200, height: 90 },
        vx: [-480, -320], vy: [-3, 3],
        size: [1.2, 3], colors: [rgb(244, 220, 176), rgb(232, 200, 150)], shape: 'streak',
        opacity: 0.6, additive: true, depth: DEPTH.SAND,
      }),
      // Tierra arrastrada por el viento sobre el camino naranja: mas lenta, gruesa y baja.
      groundDust: createParticleField(scene, {
        seed: 12, count: 30, lifetime: 2.6, area: { x: 100, y: 392, width: WIDTH + 200, height: 38 },
        vx: [-330, -220], vy: [-5, 1],
        size: [1.8, 3.6], colors: [rgb(236, 206, 156), rgb(214, 176, 122)], shape: 'streak',
        opacity: 0.45, additive: false, depth: DEPTH.SAND,
      }),
    }

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
  }

  createBackground() {
    const make = () => this.scene.add.image(0, 0, DESERT_TEXTURE).setOrigin(0).setDepth(DEPTH.BACKGROUND)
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
