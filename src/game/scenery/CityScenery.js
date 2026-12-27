import Phaser from 'phaser'
import { CITY_SKY, CITY_CLOUDS, CITY_LAYER } from '../loaders/cityAssets.js'
import { createCityVillagers } from './cityVillagers.js'
import { AMBIENCES, DEFAULT_AMBIENCE, FADE_SECONDS } from './cityAmbiences.js'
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
  createChimneySmoke,
  createWindowLights,
  rgb,
} from '../effects/index.js'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, todas de 860x440 en pantalla y en bucle. La ciudad (capa cercana) va a la
// velocidad del suelo; las nubes y el cielo, mas lejanos, van mas despacio.
const BACKGROUND_SPEED = 120
const CLOUD_SPEED = 40
const SKY_SPEED = 12

// Tormenta (reutilizada de la playa). El cielo y las nubes se oscurecen con un tinte que se
// multiplica con su color: 0xffffff las deja como estan y un gris azulado las apaga. El relampago
// las acerca a su color normal mientras dura el destello.
const SKY_STORM_TINT = [92, 104, 132]
const CLOUDS_STORM_TINT = [74, 84, 108]
const lerp = (a, b, k) => a + (b - a) * k
// Del blanco (sin tinte) al color de tormenta segun `storm` (0 a 1) y de ahi, hacia el blanco, segun
// el destello del relampago.
const toTint = ([r, g, b], storm, flash) => {
  const mix = (c) => lerp(lerp(255, c, storm), 255, flash)
  return Phaser.Display.Color.GetColor(mix(r), mix(g), mix(b))
}

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  SKY: 0,
  CLOUDS: 0.5,
  BACKGROUND: 1,
  VILLAGERS: 1.2,
  WINDOW_LIGHTS: 2,
  DUSK: 1.5,
  SUN_GLOW: 3,
  RAYS: 4,
  FOG_FAR: 5,
  DAPPLES: 6,
  SMOKE: 4,
  SPLASHES: 7,
  FOG_NEAR: 8,
  SHADOW: 9,
  LADY: 10,
  DARKNESS: 20,
  GLINTS: 21,
  LEAVES_NEAR: 22,
  GRADE: 25,
  DUST: 21,
  RAIN: 22,
  BOLT: 23,
  FLASH: 24,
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
    this.villagers = createCityVillagers(scene, { worldSpeed: BACKGROUND_SPEED, depth: DEPTH.VILLAGERS })

    const anchored = { speed: BACKGROUND_SPEED, loopWidth: WIDTH }

    // Cada efecto se puede activar o desactivar por su nombre: this.fx.smoke.setEnabled(false).
    // Ambientacion discreta: fondo original, humo en las chimeneas y luces suaves en ventanas y faroles.
    this.fx = {
      // Efectos del bosque (resplandor, grade, rayos, niebla, sombras, brillos y hojas), para el
      // ambiente despejado.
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
        color: rgb(6, 24, 10), opacity: 0.2, speed: BACKGROUND_SPEED, depth: DEPTH.DAPPLES,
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
      windowLights: createWindowLights(scene, {
        seed: 4, points: LIGHTS, haloScale: 3.5, opacity: 0.8, haloOpacity: 0.3,
        flicker: 0.14, variation: 0.6, ...anchored, depth: DEPTH.WINDOW_LIGHTS,
      }),
      smoke: createChimneySmoke(scene, {
        seed: 3, sources: CHIMNEYS, puffs: 5, lifetime: 5.5, rise: 13, drift: 7, wobble: 4,
        size: [4, 14], color: rgb(236, 226, 216), opacity: 0.5, ...anchored, depth: DEPTH.SMOKE,
      }),
      vignette: createVignette(scene, { color: [40, 14, 18], intensity: 0.6, depth: DEPTH.VIGNETTE }),
      // Salpicaduras de la lluvia en el suelo (y 345 a 420 de la pantalla).
      splashes: createRipples(scene, {
        seed: 3, count: 30, area: { x: 0, y: 360, width: WIDTH, height: 56 },
        lifetime: 0.8, maxRadius: 18, color: rgb(207, 224, 255), opacity: 0.4, depth: DEPTH.SPLASHES,
      }),
      // Oscuridad de tormenta sobre la escena, mas suave que en la playa para no apagar del todo
      // las luces y los aldeanos. El relampago la aclara (ver applyTime).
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
        boltEndY: 175, depth: DEPTH.FLASH,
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

    // Ambiente: `levels` guarda la intensidad actual de cada efecto (y `storm`, cuanto se oscurece
    // el cielo); setAmbience cambia el objetivo y updateAmbience los acerca poco a poco.
    this.ambience = DEFAULT_AMBIENCE
    this.levels = { storm: 0 }
    this.applied = {}
    Object.keys(this.fx).forEach((name) => (this.levels[name] = 0))
    this.updateAmbience(Infinity)

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
  }

  setAmbience(name) {
    if (AMBIENCES[name]) this.ambience = name
  }

  // Lleva cada intensidad hacia la del ambiente actual. `delta` en ms; Infinity lo aplica de golpe.
  updateAmbience(delta) {
    const target = AMBIENCES[this.ambience]
    const step = delta / 1000 / FADE_SECONDS
    const approach = (name, goal) => {
      const diff = goal - this.levels[name]
      this.levels[name] += Math.abs(diff) <= step ? diff : Math.sign(diff) * step
    }
    approach('storm', target.storm)
    Object.keys(this.fx).forEach((name) => {
      approach(name, target.fx[name] ?? 0)
      const level = this.levels[name]
      if (this.applied[name] === level) return
      this.applied[name] = level
      const effect = this.fx[name]
      effect.setIntensity(level)
      effect.setEnabled(level > 0.001)
    })
  }

  // Cada capa es una pareja de imagenes contiguas que se desplazan y se repiten. Las capas son
  // mas grandes que el lienzo (1752x898) y se ajustan a 860x440. Filtro LINEAL para que la
  // reduccion no deje dientes de sierra.
  createBackground() {
    const layer = (key, depth, speed) => {
      this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      const make = () =>
        this.scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(WIDTH, HEIGHT).setDepth(depth)
      return { a: make(), b: make(), speed }
    }
    this.layers = [
      layer(CITY_SKY, DEPTH.SKY, SKY_SPEED),
      layer(CITY_CLOUDS, DEPTH.CLOUDS, CLOUD_SPEED),
      layer(CITY_LAYER, DEPTH.BACKGROUND, BACKGROUND_SPEED),
    ]
  }

  setSpeed(multiplier) {
    this.speedMultiplier = multiplier
    this.villagers.setSpeed(multiplier)
  }

  setPaused(paused) {
    this.paused = paused
    this.villagers.setPaused(paused)
  }

  applyTime() {
    this.layers.forEach(({ a, b, speed }) => {
      const offset = (this.t * speed) % WIDTH
      a.x = -offset
      b.x = WIDTH - offset
    })
    this.villagers.update(this.t)
    this.applyStorm()
    Object.values(this.fx).forEach((effect) => effect.update(this.t))
  }

  // Tinte del cielo y de las nubes, y oscuridad general: el relampago los aclara un momento.
  applyStorm() {
    const flash = this.fx.lightning.enabled ? this.fx.lightning.level : 0
    const storm = this.levels.storm
    const sky = toTint(SKY_STORM_TINT, storm, flash * 0.6)
    const clouds = toTint(CLOUDS_STORM_TINT, storm, flash * 0.6)
    this.layers[0].a.setTint(sky)
    this.layers[0].b.setTint(sky)
    this.layers[1].a.setTint(clouds)
    this.layers[1].b.setTint(clouds)
    this.fx.darkness.setIntensity(this.levels.darkness * (1 - 0.5 * flash))
  }

  update(delta) {
    this.updateAmbience(delta)
    if (this.paused) return
    this.t += (delta / 1000) * this.speedMultiplier
    this.applyTime()
  }

  destroy() {
    this.villagers.destroy()
    Object.values(this.fx).forEach((effect) => effect.destroy())
  }
}
