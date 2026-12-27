import Phaser from 'phaser'
import { CITY_SKY, CITY_CLOUDS, CITY_LAYER } from '../loaders/cityAssets.js'
import { createCityVillagers } from './cityVillagers.js'
import { createClimate } from './climate.js'
import { createChimneySmoke, createWindowLights, rgb } from '../effects/index.js'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, todas de 860x440 en pantalla y en bucle. La ciudad (capa cercana) va a la
// velocidad del suelo; las nubes y el cielo, mas lejanos, van mas despacio.
const BACKGROUND_SPEED = 120
const CLOUD_SPEED = 40
const SKY_SPEED = 12

// Silueta de la ciudad (y de la pantalla): la franja calida del amanecer se centra ahi y el
// rayo de la tormenta termina en los tejados.
const HORIZON = 200
const BOLT_END_Y = 175

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella. El clima
// (climate.js) tiene sus propias alturas.
export const DEPTH = {
  SKY: 0,
  CLOUDS: 0.5,
  BACKGROUND: 1,
  VILLAGERS: 1.2,
  // Las luces van por encima de la penumbra del amanecer y del anochecer (20) para no apagarse.
  WINDOW_LIGHTS: 20.5,
  SMOKE: 4,
  SHADOW: 9,
  LADY: 10,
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

// Escenario de la ciudad medieval por capas: cielo, nubes, edificios y aldeanos, con las luces
// de ventanas y el humo de chimeneas propios de la ciudad y el clima compartido (climate.js).
export default class CityScenery {
  constructor(scene) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    this.createBackground()
    this.villagers = createCityVillagers(scene, { worldSpeed: BACKGROUND_SPEED, depth: DEPTH.VILLAGERS })

    const anchored = { speed: BACKGROUND_SPEED, loopWidth: WIDTH }

    // Efectos propios de la ciudad: se activan y apagan con los ambientes igual que los del clima.
    this.climate = createClimate(scene, {
      backgroundSpeed: BACKGROUND_SPEED,
      horizon: HORIZON,
      boltEndY: BOLT_END_Y,
      skySpeed: SKY_SPEED,
      footY: 362,
      skyImages: [this.layers[0].a, this.layers[0].b],
      cloudsImages: [this.layers[1].a, this.layers[1].b],
      vignette: { color: [40, 14, 18], intensity: 0.6 },
      extraFx: {
        windowLights: createWindowLights(scene, {
          seed: 4, points: LIGHTS, haloScale: 3.5, opacity: 0.8, haloOpacity: 0.3,
          flicker: 0.14, variation: 0.6, ...anchored, depth: DEPTH.WINDOW_LIGHTS,
        }),
        smoke: createChimneySmoke(scene, {
          seed: 3, sources: CHIMNEYS, puffs: 5, lifetime: 5.5, rise: 13, drift: 7, wobble: 4,
          size: [4, 14], color: rgb(236, 226, 216), opacity: 0.5, ...anchored, depth: DEPTH.SMOKE,
        }),
      },
    })

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy())
    this.applyTime()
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

  setTime(name) {
    this.climate.setTime(name)
  }

  setWeather(name) {
    this.climate.setWeather(name)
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
    this.climate.update(this.t)
  }

  update(delta) {
    this.climate.fade(delta)
    if (this.paused) return
    this.t += (delta / 1000) * this.speedMultiplier
    this.applyTime()
  }

  destroy() {
    this.villagers.destroy()
    this.climate.destroy()
  }
}
