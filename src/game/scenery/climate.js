import Phaser from 'phaser'
import {
  createFog,
  createDapples,
  createLightRays,
  createSunGlow,
  createColorGrade,
  createVignette,
  createParticleField,
  createGradientOverlay,
  createRipples,
  createLightning,
  rgb,
} from '../effects/index.js'
import { AMBIENCES, DEFAULT_AMBIENCE, FADE_SECONDS } from './ambiences.js'

const WIDTH = 860

// Orden de dibujado de los efectos de clima. Lady va en 10.
const DEPTH = {
  SUN_GLOW: 3,
  RAYS: 4,
  FOG_FAR: 5,
  DAPPLES: 6,
  SPLASHES: 7,
  FOG_NEAR: 8,
  DARKNESS: 20,
  GLINTS: 21,
  LEAVES_NEAR: 22,
  RAIN: 22,
  BOLT: 23,
  FLASH: 24,
  GRADE: 25,
  VIGNETTE: 30,
}

// Tormenta: el cielo y las nubes se oscurecen con un tinte que se multiplica con su color
// (0xffffff las deja como estan). El relampago las acerca a su color normal.
const SKY_STORM_TINT = [92, 104, 132]
const CLOUDS_STORM_TINT = [74, 84, 108]
const lerp = (a, b, k) => a + (b - a) * k
const toTint = ([r, g, b], storm, flash) => {
  const mix = (c) => lerp(lerp(255, c, storm), 255, flash)
  return Phaser.Display.Color.GetColor(mix(r), mix(g), mix(b))
}

// Clima de un escenario por capas: los efectos del bosque para el ambiente despejado y los de
// tormenta para el lluvioso (los mismos que la ciudad), con el fundido entre ambientes de
// ambiences.js. Cada escenario solo aporta lo que depende de su dibujo:
//   backgroundSpeed  velocidad del suelo (px/s), para las sombras de hojas
//   horizon          altura de la silueta del paisaje: donde termina el rayo
//   skyImages, cloudsImages  imagenes del cielo y de las nubes (se tintan en la tormenta)
// Devuelve { fx, update(t), fade(delta), setAmbience(name), destroy() }.
export function createClimate(scene, { backgroundSpeed, horizon, skyImages, cloudsImages }) {
  const fx = {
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
      color: rgb(6, 24, 10), opacity: 0.2, speed: backgroundSpeed, depth: DEPTH.DAPPLES,
    }),
    glints: createParticleField(scene, {
      seed: 1, count: 40, lifetime: 7, area: { x: 0, y: 80, width: WIDTH + 200, height: 300 },
      vx: [-150, -70], vy: [-14, 3], sway: { amplitude: 10, frequency: 0.3 },
      size: [0.8, 1.8], colors: [rgb(255, 242, 184), rgb(255, 226, 138)], shape: 'glint',
      flicker: 0.7, opacity: 0.9, additive: true, depth: DEPTH.GLINTS,
    }),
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
    vignette: createVignette(scene, { color: [10, 12, 20], intensity: 0.6, depth: DEPTH.VIGNETTE }),
    splashes: createRipples(scene, {
      seed: 3, count: 30, area: { x: 0, y: 360, width: WIDTH, height: 56 },
      lifetime: 0.8, maxRadius: 18, color: rgb(207, 224, 255), opacity: 0.4, depth: DEPTH.SPLASHES,
    }),
    darkness: createGradientOverlay(scene, {
      blend: 'multiply',
      stops: [
        { at: 0, color: [185, 192, 212], alpha: 1 },
        { at: 1, color: [185, 192, 212], alpha: 1 },
      ],
      depth: DEPTH.DARKNESS,
    }),
    lightning: createLightning(scene, {
      seed: 9, interval: 9, firstAt: 2.2, jitter: 3, flashOpacity: 0.28,
      boltEndY: horizon, depth: DEPTH.FLASH,
    }),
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
  }

  // `levels` guarda la intensidad actual de cada efecto y `storm` cuanto se oscurece el cielo;
  // setAmbience cambia el objetivo y fade() los acerca poco a poco.
  let ambience = DEFAULT_AMBIENCE
  const levels = { storm: 0 }
  const applied = {}
  Object.keys(fx).forEach((name) => (levels[name] = 0))

  const fade = (delta) => {
    const target = AMBIENCES[ambience]
    const step = delta / 1000 / FADE_SECONDS
    const approach = (name, goal) => {
      const diff = goal - levels[name]
      levels[name] += Math.abs(diff) <= step ? diff : Math.sign(diff) * step
    }
    approach('storm', target.storm)
    Object.keys(fx).forEach((name) => {
      approach(name, target.fx[name] ?? 0)
      if (applied[name] === levels[name]) return
      applied[name] = levels[name]
      fx[name].setIntensity(levels[name])
      fx[name].setEnabled(levels[name] > 0.001)
    })
  }
  fade(Infinity)

  // Tinte del cielo y de las nubes y oscuridad general: el relampago los aclara un momento.
  const applyStorm = () => {
    const flash = fx.lightning.enabled ? fx.lightning.level : 0
    const sky = toTint(SKY_STORM_TINT, levels.storm, flash * 0.6)
    const clouds = toTint(CLOUDS_STORM_TINT, levels.storm, flash * 0.6)
    skyImages.forEach((image) => image.setTint(sky))
    cloudsImages.forEach((image) => image.setTint(clouds))
    fx.darkness.setIntensity(levels.darkness * (1 - 0.5 * flash))
  }

  return {
    fx,
    fade,
    update(t) {
      applyStorm()
      Object.values(fx).forEach((effect) => effect.update(t))
    },
    setAmbience(name) {
      if (AMBIENCES[name]) ambience = name
    },
    destroy() {
      Object.values(fx).forEach((effect) => effect.destroy())
    },
  }
}
