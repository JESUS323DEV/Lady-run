import Phaser from 'phaser'
import { CITY_SKY, CITY_CLOUDS, CITY_LAYER, CITY_LIGHTS, CITY_LANTERNS_LAYER } from '../loaders/cityAssets'
import { createCityVillagers, type CityVillagers } from './cityVillagers'
import { createClimate, type Climate } from './climate'
import type { Scenery } from './types'
import type { TimeName, WeatherName } from './ambiences'
import { createChimneySmoke, createLitWindows, rgb } from '../effects/index'
import { CITY_WINDOWS, CITY_WINDOWS_IMAGE } from './cityWindows'
import { CITY_LANTERNS } from './cityLanterns'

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
  // Cristal de los faroles del camino: detras de Lady (su halo sigue por encima de la penumbra).
  GROUND_LANTERN_GLASS: 9.5,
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

// Escenario de la ciudad medieval por capas: cielo, nubes, edificios y aldeanos, con las luces
// de ventanas y el humo de chimeneas propios de la ciudad y el clima compartido (climate.js).
interface BackgroundLayer {
  a: Phaser.GameObjects.Image
  b: Phaser.GameObjects.Image
  speed: number
}

export default class CityScenery implements Scenery {
  private readonly scene: Phaser.Scene
  private readonly layers: BackgroundLayer[]
  private readonly villagers: CityVillagers
  readonly climate: Climate
  // Reloj ambiental (a ritmo normal: lluvia, humo, aldeanos) y reloj del mundo (con la velocidad del suelo).
  private t = 0
  private scroll = 0
  private speedMultiplier = 1
  private paused = false

  constructor(scene: Phaser.Scene) {
    this.scene = scene

    this.layers = this.createBackground()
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
        windowLights: createLitWindows(scene, {
          texture: CITY_LIGHTS, image: CITY_WINDOWS_IMAGE, windows: CITY_WINDOWS,
          seed: 4, haloScale: 4.5, haloOpacity: 0.4, stagger: 0.7, flicker: 0.08,
          // Atardecer: el sol da por la derecha, ahi las ventanas siguen apagadas (tercio derecho).
          // level() se consulta ya durante createClimate, cuando this.climate aun no existe.
          sunSide: { level: () => this.climate?.fx.sunGlowDusk.intensity ?? 0, from: WIDTH / 3, to: (WIDTH * 2) / 3 },
          height: HEIGHT, ...anchored, depth: DEPTH.WINDOW_LIGHTS,
        }),
        // Faroles: mismo efecto que las ventanas, sin resplandor de edificio y con charco en los de suelo.
        lanterns: createLitWindows(scene, {
          texture: CITY_LANTERNS_LAYER, image: CITY_WINDOWS_IMAGE, windows: CITY_LANTERNS,
          seed: 9, haloScale: 6, haloOpacity: 0.5, glowOpacity: 0, stagger: 0.4, flicker: 0.12,
          height: HEIGHT, ...anchored, depth: DEPTH.WINDOW_LIGHTS, groundGlassDepth: DEPTH.GROUND_LANTERN_GLASS,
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
  private createBackground(): BackgroundLayer[] {
    const layer = (key: string, depth: number, speed: number): BackgroundLayer => {
      this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      const make = () =>
        this.scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(WIDTH, HEIGHT).setDepth(depth)
      return { a: make(), b: make(), speed }
    }
    return [
      layer(CITY_SKY, DEPTH.SKY, SKY_SPEED),
      layer(CITY_CLOUDS, DEPTH.CLOUDS, CLOUD_SPEED),
      layer(CITY_LAYER, DEPTH.BACKGROUND, BACKGROUND_SPEED),
    ]
  }

  // Personajes que el escenario aporta para aclararlos de noche.
  get liftTargets(): CityVillagers['liftTargets'] {
    return this.villagers.liftTargets
  }

  setTime(name: TimeName): void {
    this.climate.setTime(name)
  }

  setWeather(name: WeatherName): void {
    this.climate.setWeather(name)
  }

  setSpeed(multiplier: number): void {
    this.speedMultiplier = multiplier
    this.climate.setWorldSpeed(multiplier)
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    this.villagers.setPaused(paused)
  }

  private applyTime(): void {
    this.layers.forEach(({ a, b, speed }) => {
      const offset = (this.scroll * speed) % WIDTH
      a.x = -offset
      b.x = WIDTH - offset
    })
    this.villagers.update(this.t, this.scroll)
    this.climate.update(this.t, this.scroll)
  }

  update(delta: number): void {
    this.climate.fade(delta)
    if (this.paused) return
    this.t += delta / 1000
    this.scroll += (delta / 1000) * this.speedMultiplier
    this.applyTime()
  }

  destroy(): void {
    this.villagers.destroy()
    this.climate.destroy()
  }
}
