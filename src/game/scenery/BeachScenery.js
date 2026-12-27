import Phaser from 'phaser'
import { BEACH_TEXTURE } from '../loaders/beachAssets.js'
import {
  createFog,
  createVignette,
  createParticleField,
  createGradientOverlay,
  createRipples,
  createLightning,
  rgb,
} from '../effects/index.js'

const WIDTH = 860

// Velocidad de desplazamiento del fondo (la misma que en los demas escenarios).
const BACKGROUND_SPEED = 120

// La imagen (1672x941) se escala al ancho de la pantalla; sobran unos 44 px por abajo.
// No es un bucle limpio (la costura es visible), asi que se repite en espejo: copia normal,
// copia volteada, copia normal. El borde de una copia y el de su espejo coinciden siempre.
const LOOP = WIDTH * 2

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  BACKGROUND: 0,
  SEA_GLINTS: 2,
  MIST: 5,
  SEA_RIPPLES: 6,
  SPLASHES: 7,
  FOG_DARK: 8,
  SHADOW: 9,
  LADY: 10,
  DARKNESS: 20,
  RAIN: 22,
  BOLT: 23,
  FLASH: 24,
  VIGNETTE: 30,
}

// Escenario de la playa con tormenta: fondo, su desplazamiento y eleccion y configuracion de
// los efectos de la biblioteca. La logica de cada efecto esta en ../effects.
export default class BeachScenery {
  constructor(scene) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    this.createBackground()

    // Cada efecto se puede activar o desactivar por su nombre: this.fx.rainNear.setEnabled(false).
    this.fx = {
      // Destellos en la franja del mar (y 238 a 296 de la pantalla).
      seaGlints: createParticleField(scene, {
        seed: 7, count: 26, lifetime: 2.2, area: { x: 0, y: 238, width: WIDTH + 200, height: 58 },
        vx: [-150, -90], vy: [-2, 2], size: [0.8, 1.6], colors: [rgb(207, 226, 255)],
        shape: 'glint', flicker: 0.85, opacity: 0.8, additive: true, depth: DEPTH.SEA_GLINTS,
      }),
      mist: createFog(scene, {
        seed: 6, count: 10, y: 250, height: 50, radius: 240,
        color: rgb(190, 205, 225), opacity: 0.2, speed: -20, depth: DEPTH.MIST,
      }),
      seaRipples: createRipples(scene, {
        seed: 5, count: 20, area: { x: 0, y: 246, width: WIDTH, height: 50 },
        lifetime: 1.1, maxRadius: 22, color: rgb(220, 235, 255), opacity: 0.35, depth: DEPTH.SEA_RIPPLES,
      }),
      splashes: createRipples(scene, {
        seed: 3, count: 36, area: { x: 0, y: 335, width: WIDTH, height: 80 },
        lifetime: 0.8, maxRadius: 22, color: rgb(207, 224, 255), opacity: 0.5, depth: DEPTH.SPLASHES,
      }),
      fogDark: createFog(scene, {
        seed: 4, count: 12, y: 250, height: 150, radius: 260,
        color: rgb(30, 38, 58), opacity: 0.4, speed: -35, depth: DEPTH.FOG_DARK,
      }),
      // Oscuridad de tormenta: una capa que multiplica el color de toda la escena (tambien a
      // Lady) y un velo azul encima. El relampago la aclara un momento (ver applyTime).
      darkness: createGradientOverlay(scene, {
        blend: 'multiply',
        stops: [
          { at: 0, color: [150, 162, 188], alpha: 1 },
          { at: 1, color: [150, 162, 188], alpha: 1 },
        ],
        depth: DEPTH.DARKNESS,
      }),
      veil: createGradientOverlay(scene, {
        stops: [
          { at: 0, color: [20, 30, 52], alpha: 0.2 },
          { at: 1, color: [20, 30, 52], alpha: 0.2 },
        ],
        depth: DEPTH.DARKNESS,
      }),
      lightning: createLightning(scene, {
        seed: 9, interval: 9, firstAt: 2.2, jitter: 3, flashOpacity: 0.28,
        boltEndY: 240, depth: DEPTH.FLASH,
      }),
      // Lluvia en dos capas: gotas finas y lejanas, y gotas largas y rapidas en primer plano.
      rainFar: createParticleField(scene, {
        seed: 1, count: 120, lifetime: 0.65, area: { x: -150, y: -90, width: WIDTH + 300, height: 120 },
        vx: [-190, -140], vy: [650, 850], size: [0.9, 1.5], colors: [rgb(190, 210, 240)],
        shape: 'streak', opacity: 0.32, depth: DEPTH.RAIN,
      }),
      rainNear: createParticleField(scene, {
        seed: 2, count: 40, lifetime: 0.45, area: { x: -150, y: -90, width: WIDTH + 300, height: 120 },
        vx: [-300, -230], vy: [1100, 1350], size: [1.6, 2.4], colors: [rgb(214, 228, 255)],
        shape: 'streak', opacity: 0.4, depth: DEPTH.RAIN,
      }),
      vignette: createVignette(scene, { color: [2, 6, 16], intensity: 0.8, depth: DEPTH.VIGNETTE }),
    }

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
  }

  createBackground() {
    const scale = WIDTH / 1672
    this.bg = [0, 1, 2].map((k) =>
      this.scene.add
        .image(0, 0, BEACH_TEXTURE)
        .setOrigin(0)
        .setScale(scale)
        .setFlipX(k % 2 === 1)
        .setDepth(DEPTH.BACKGROUND),
    )
  }

  setSpeed(multiplier) {
    this.speedMultiplier = multiplier
  }

  setPaused(paused) {
    this.paused = paused
  }

  applyTime() {
    const offset = (this.t * BACKGROUND_SPEED) % LOOP
    this.bg.forEach((image, k) => {
      image.x = k * WIDTH - offset
    })
    Object.values(this.fx).forEach((effect) => effect.update(this.t))
    // El relampago aclara la oscuridad mientras dura el destello.
    this.fx.darkness.setIntensity(1 - 0.6 * this.fx.lightning.level)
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
