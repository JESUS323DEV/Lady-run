import Phaser from 'phaser'
import { FOREST_TEXTURE } from '../loaders/forestAssets.js'
import {
  createFog,
  createDapples,
  createLightRays,
  createSunGlow,
  createColorGrade,
  createVignette,
  createParticleField,
  rgb,
} from '../effects/index.js'

const WIDTH = 860

// El fondo original es una sola imagen plana: se desplaza entera y sin cortes.
const BACKGROUND_SPEED = 120

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  BACKGROUND: 0,
  SUN_GLOW: 3,
  RAYS: 4,
  FOG_FAR: 5,
  DAPPLES: 6,
  FOG_NEAR: 8,
  SHADOW: 9,
  LADY: 10,
  GLINTS: 21,
  LEAVES_NEAR: 22,
  GRADE: 25,
  VIGNETTE: 30,
}

// Escenario del bosque: el fondo, su desplazamiento y la eleccion y configuracion de los
// efectos de la biblioteca. La logica de cada efecto esta en ../effects.
export default class ForestScenery {
  constructor(scene) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    this.createBackground()

    // Efectos del bosque. El orden de creacion es el orden de actualizacion.
    // Cada uno se puede activar o desactivar por su nombre: this.fx.rays.setEnabled(false).
    this.fx = {
      sunGlow: createSunGlow(scene, {
        x: 50, y: 20, width: 900, height: 700,
        color: rgb(255, 232, 170), opacity: 0.3, depth: DEPTH.SUN_GLOW,
      }),
      grade: createColorGrade(scene, {
        color: rgb(255, 226, 170), opacity: 0.14, depth: DEPTH.GRADE,
      }),
      rays: createLightRays(scene, {
        seed: 5, count: 12, origin: { x: -160, y: -140 }, angle: -0.95, spread: 0.8, length: 1300,
        color: rgb(255, 236, 180), opacity: 0.1, depth: DEPTH.RAYS,
      }),
      // Niebla alta entre los arboles y baja sobre la pradera; se mueve casi con el suelo.
      fogHigh: createFog(scene, {
        seed: 2, count: 9, y: 235, height: 80, radius: 170,
        color: rgb(235, 245, 235), opacity: 0.16, speed: -70, depth: DEPTH.FOG_FAR,
      }),
      fogLow: createFog(scene, {
        seed: 1, count: 14, y: 318, height: 70, radius: 200,
        color: rgb(225, 238, 226), opacity: 0.26, speed: -105, depth: DEPTH.FOG_NEAR,
      }),
      dapples: createDapples(scene, {
        seed: 3, count: 12, y: 305, height: 100, radius: 90,
        color: rgb(6, 24, 10), opacity: 0.2, speed: BACKGROUND_SPEED, depth: DEPTH.DAPPLES,
      }),
      // Polen y brillos en el aire.
      glints: createParticleField(scene, {
        seed: 1, count: 40, lifetime: 7, area: { x: 0, y: 80, width: WIDTH + 200, height: 300 },
        vx: [-150, -70], vy: [-14, 3], sway: { amplitude: 10, frequency: 0.3 },
        size: [0.8, 1.8], colors: [rgb(255, 242, 184), rgb(255, 226, 138)], shape: 'glint',
        flicker: 0.7, opacity: 0.9, additive: true, depth: DEPTH.GLINTS,
      }),
      // Hojas lejanas (pequeñas, detras de Lady) y cercanas (mas grandes y rapidas, delante).
      leavesFar: createParticleField(scene, {
        seed: 2, count: 12, lifetime: 8, area: { x: 200, y: -20, width: 800, height: 200 },
        vx: [-150, -100], vy: [18, 45], sway: { amplitude: 26, frequency: 0.45 },
        size: [2.2, 3.6], colors: [rgb(217, 169, 60), rgb(155, 184, 58), rgb(201, 122, 44), rgb(111, 154, 42)],
        shape: 'leaf', spin: 2.4, opacity: 0.8, depth: DEPTH.FOG_FAR,
      }),
      leavesNear: createParticleField(scene, {
        seed: 3, count: 6, lifetime: 6, area: { x: 400, y: -30, width: 700, height: 180 },
        vx: [-280, -200], vy: [30, 70], sway: { amplitude: 34, frequency: 0.5 },
        size: [5, 7.5], colors: [rgb(217, 169, 60), rgb(155, 184, 58), rgb(201, 122, 44)],
        shape: 'leaf', spin: 3, opacity: 0.95, depth: DEPTH.LEAVES_NEAR,
      }),
      vignette: createVignette(scene, { depth: DEPTH.VIGNETTE }),
    }

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
  }

  createBackground() {
    const make = () => this.scene.add.image(0, 0, FOREST_TEXTURE).setOrigin(0).setDepth(DEPTH.BACKGROUND)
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
