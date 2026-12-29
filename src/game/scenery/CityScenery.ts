import Phaser from 'phaser'
import { CITY_SKY, CITY_CLOUDS, CITY_DISTRICTS, CITY_LIGHTS, CITY_LANTERNS_LAYER } from '../loaders/cityAssets'
import { createCityVillagers, type CityVillagers } from './cityVillagers'
import { createClimate, type Climate } from './climate'
import type { Scenery } from './types'
import type { TimeName, WeatherName } from './ambiences'
import { createChimneySmoke, createLitWindows, rgb } from '../effects/index'
import { CITY_WINDOWS_IMAGE } from './cityWindows'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, todas de 860x440 en pantalla y en bucle. La ciudad (capa cercana) va a la
// velocidad del suelo; las nubes y el cielo, mas lejanos, van mas despacio.
const BACKGROUND_SPEED = 120
const CLOUD_SPEED = 40
const SKY_SPEED = 12

// Barrios: cada imagen se muestra a 860x440 y se solapa con la siguiente en OVERLAP pixeles de
// pantalla (300 de los 1755 de la imagen). En esa franja el barrio que entra aparece poco a poco sobre el
// anterior, que sigue opaco debajo: asi no queda un hueco donde se vea el cielo palido del horizonte. Cada barrio dura DISTRICT_METERS metros; el mundo avanza PX_PER_METER pixeles de fondo
// por metro (en la partida, 0.35 x velocidad / 50 metros por segundo).
const OVERLAP = (300 * WIDTH) / 1755
const STEP = WIDTH - OVERLAP
const PX_PER_METER = 17.5
const DISTRICT_METERS = 40
const DISTRICT_PX = DISTRICT_METERS * PX_PER_METER

// Pixeles que hay que bajar los pies de los aldeanos en cada barrio (mismo orden que CITY_DISTRICTS):
// medido en cada imagen: el camino empieza en la fila 704 de 896 en la ciudad original (a la que
// estaban ajustados los pies) y en 758, 735, 724, 704 y 707 en los barrios, a 440/896 en pantalla.
const DISTRICT_FEET_OFFSET = [26.5, 15, 10, 0, 1.5]

// Barrios por los que pasean aldeanos (mismo orden). En la aldea medieval no hay camino donde ponerlos.
const DISTRICT_VILLAGERS = [false, true, true, true, true]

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
// De momento las ventanas, faroles y chimeneas dibujadas estaban hechas para la ciudad original y no
// encajan con los barrios nuevos: se dejan sin elementos hasta recolocarlas por barrio.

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
  // Pool de 3 imagenes de barrio: cada una ocupa el hueco (slot) que le toca segun lo avanzado.
  private readonly districts: Phaser.GameObjects.Image[]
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
    this.districts = this.createDistricts()
    this.villagers = createCityVillagers(scene, {
      worldSpeed: BACKGROUND_SPEED,
      depth: DEPTH.VILLAGERS,
      feetOffset: (x) => this.feetOffsetAt(x),
      allowedAt: (x) => this.blendAt(x, (d) => (DISTRICT_VILLAGERS[d] ? 1 : 0)) >= 0.5,
    })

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
          texture: CITY_LIGHTS, image: CITY_WINDOWS_IMAGE, windows: [],
          seed: 4, haloScale: 4.5, haloOpacity: 0.4, stagger: 0.7, flicker: 0.08,
          // Atardecer: el sol da por la derecha, ahi las ventanas siguen apagadas (tercio derecho).
          // level() se consulta ya durante createClimate, cuando this.climate aun no existe.
          sunSide: { level: () => this.climate?.fx.sunGlowDusk.intensity ?? 0, from: WIDTH / 3, to: (WIDTH * 2) / 3 },
          height: HEIGHT, ...anchored, depth: DEPTH.WINDOW_LIGHTS,
        }),
        // Faroles: mismo efecto que las ventanas, sin resplandor de edificio y con charco en los de suelo.
        lanterns: createLitWindows(scene, {
          texture: CITY_LANTERNS_LAYER, image: CITY_WINDOWS_IMAGE, windows: [],
          seed: 9, haloScale: 6, haloOpacity: 0.5, glowOpacity: 0, stagger: 0.4, flicker: 0.12,
          height: HEIGHT, ...anchored, depth: DEPTH.WINDOW_LIGHTS, groundGlassDepth: DEPTH.GROUND_LANTERN_GLASS,
        }),
        smoke: createChimneySmoke(scene, {
          seed: 3, sources: [], puffs: 5, lifetime: 5.5, rise: 13, drift: 7, wobble: 4,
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
    ]
  }

  private createDistricts(): Phaser.GameObjects.Image[] {
    CITY_DISTRICTS.forEach(({ key }) => this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR))
    return [0, 1, 2].map(() =>
      this.scene.add.image(0, 0, CITY_DISTRICTS[0].key).setOrigin(0).setDisplaySize(WIDTH, HEIGHT).setDepth(DEPTH.BACKGROUND),
    )
  }

  // Coloca cada imagen en su hueco. El hueco k empieza en k * STEP pixeles del mundo y su barrio
  // sale de la distancia: cada DISTRICT_PX pasa al siguiente, en bucle. Los huecos posteriores se
  // dibujan encima, de modo que el suelo del que entra se mezcla sobre el que sale.
  // Barrio que ocupa un hueco: cada DISTRICT_PX de mundo pasa al siguiente, en bucle.
  private districtOf(slot: number): number {
    return Math.floor(Math.max(0, slot * STEP) / DISTRICT_PX) % CITY_DISTRICTS.length
  }

  private districtIndex(poolIndex: number): number {
    const first = Math.floor((this.scroll * BACKGROUND_SPEED - WIDTH) / STEP) + 1
    return this.districtOf(first + poolIndex)
  }

  private placeDistricts(): void {
    const worldX = this.scroll * BACKGROUND_SPEED
    const first = Math.floor((worldX - WIDTH) / STEP) + 1
    this.districts.forEach((image, i) => {
      const slot = first + i
      const slotX = slot * STEP
      image.setTexture(CITY_DISTRICTS[this.districtOf(slot)].key)
      image.setDisplaySize(WIDTH, HEIGHT)
      image.x = slotX - worldX
      image.setDepth(DEPTH.BACKGROUND + i * 0.001)
    })
  }

  // Desplazamiento vertical de los pies en la columna x de pantalla. Los huecos van de izquierda a
  // derecha y cada uno entra por encima del anterior, asi que en la zona de solape se mezcla igual
  // que el suelo: de 0 a 1 segun entra el barrio nuevo.
  private feetOffsetAt(x: number): number {
    return this.blendAt(x, (d) => DISTRICT_FEET_OFFSET[d] ?? 0)
  }

  private blendAt(x: number, valueOf: (district: number) => number): number {
    let value = 0
    this.districts.forEach((image, i) => {
      const into = x - image.x
      if (into < 0 || into >= WIDTH) return
      const own = valueOf(this.districtIndex(i))
      const s = Math.min(1, into / OVERLAP)
      value = value + (own - value) * (s * s * (3 - 2 * s))
    })
    return value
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
    this.placeDistricts()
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
