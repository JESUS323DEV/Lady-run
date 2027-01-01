import Phaser from 'phaser'
import { SKY_TEXTURE, CLOUDS_TEXTURE, LANDSCAPES, type LandscapeName } from '../loaders/layeredAssets'
import { createClimate, type Climate } from './climate'
import type { NightLiftTarget } from '../effects/index'
import type { Scenery } from './types'
import { DEFAULT_TIME, DEFAULT_WEATHER, type TimeName, type WeatherName } from './ambiences'
import { createBirds, birdActivity, type Birds } from './birds'
import { createGlows, type Glows } from './glows'
import { createCityVillagers, type CityVillagers } from './cityVillagers'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, igual que en la ciudad: el paisaje (capa cercana) va a la velocidad del
// suelo y las nubes y el cielo, mas lejanos, mas despacio. El clima (amanecer o lluvioso) viene
// de climate.js.
const LANDSCAPE_SPEED = 120
// Cuanto brillan las luces (fraguas, fogatas) a cada hora.
const NIGHT_LEVEL: Record<TimeName, number> = { amanecer: 0.25, mediodia: 0, atardecer: 0.6, anochecer: 1 }
const NIGHT_FADE = 1.5
// Los aldeanos van sobre el suelo (1.1) y por detras de las aves del suelo (1.2) y de Lady.
const VILLAGERS_DEPTH = 1.15
// 0.16 son unos 46 px de alto (en la ciudad antigua, 0.12 y unos 35 px).
const VILLAGERS_SCALE = 0.16
// Se suben 12 px respecto a la fila de pies de la ciudad antigua (negativo es hacia arriba).
const VILLAGERS_FEET_OFFSET = -12
const CLOUD_SPEED = 40
const SKY_SPEED = 12

// Las nubes son una franja de 2172x724 (dibujo en las filas 311 a 428). A 860 de ancho se
// escalan por 0.396 y no se estiran. Se colocan con el borde inferior de la franja justo encima
// de la silueta del paisaje (su `horizon`); van por detras del paisaje, asi que las cumbres
// mas altas las tapan un poco.
const CLOUDS_SCALE = WIDTH / 2172
const CLOUDS_BAND_BOTTOM = 428 * CLOUDS_SCALE
const CLOUDS_GAP = 2

// Orden de dibujado. Lady va en 10; lo que esta por debajo queda detras de ella.
export const DEPTH = {
  SKY: 0,
  CLOUDS: 0.5,
  BACKGROUND: 1,
  SHADOW: 9,
  LADY: 10,
}

// Escenario de paisaje por capas: cielo, nubes y el paisaje que se indique (clave de LANDSCAPES),
// con clima.
interface BackgroundLayer {
  a: Phaser.GameObjects.Image
  b: Phaser.GameObjects.Image
  speed: number
  // Si la capa alterna varias imagenes (de ancho distinto) una tras otra en bucle: la tercera
  // imagen de la pareja (en pantalla pueden verse hasta tres) y la lista con el ancho ya calculado.
  strip?: { c: Phaser.GameObjects.Image; items: StripItem[]; length: number }
}

interface StripItem {
  texture: string
  y: number
  // Ancho en pantalla: la altura de la imagen se ajusta a HEIGHT y el ancho la sigue.
  width: number
  // Cuanto se mete la imagen siguiente por debajo de esta (px de pantalla), para cerrar huecos.
  overlap?: number
}

export default class LayeredScenery implements Scenery {
  private readonly layers: BackgroundLayer[]
  readonly climate: Climate
  // Los aldeanos (si hay) se aclaran de noche igual que en la ciudad.
  readonly liftTargets: readonly NightLiftTarget[]
  // Reloj ambiental (a ritmo normal: lluvia, humo) y reloj del mundo (con la velocidad del suelo).
  private t = 0
  private scroll = 0
  private speedMultiplier = 1
  private paused = false
  private readonly birds?: Birds
  private readonly glows?: Glows
  private readonly villagers?: CityVillagers
  // Lo de noche que es (0 a 1) y hacia donde va: las luces se encienden y apagan con fundido.
  private night = 0
  private time: TimeName = DEFAULT_TIME
  private weather: WeatherName = DEFAULT_WEATHER

  constructor(scene: Phaser.Scene, landscape: LandscapeName) {
    const layer = (
      key: string,
      depth: number,
      speed: number,
      place: (image: Phaser.GameObjects.Image) => Phaser.GameObjects.Image,
      sequence?: { texture: string; y: number; overlap?: number }[],
    ): BackgroundLayer => {
      sequence?.forEach((item) => scene.textures.get(item.texture).setFilter(Phaser.Textures.FilterMode.LINEAR))
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      const make = () => place(scene.add.image(0, 0, key).setOrigin(0).setDepth(depth))
      if (!sequence) return { a: make(), b: make(), speed }
      const items = sequence.map((item) => {
        const source = scene.textures.get(item.texture).getSourceImage()
        return { ...item, width: Math.round((source.width * HEIGHT) / source.height) }
      })
      const length = items.reduce((total, item) => total + item.width - (item.overlap ?? 0), 0)
      return { a: make(), b: make(), speed, strip: { c: make(), items, length } }
    }
    const full = (image: Phaser.GameObjects.Image) => image.setDisplaySize(WIDTH, HEIGHT)
    const cloudsY = LANDSCAPES[landscape].horizon - CLOUDS_GAP - CLOUDS_BAND_BOTTOM
    const clouds = (image: Phaser.GameObjects.Image) => image.setScale(CLOUDS_SCALE).setY(cloudsY)

    const alternates = LANDSCAPES[landscape].alternates
    const mainSequence = alternates && [...(LANDSCAPES[landscape].intro ?? []), { texture: LANDSCAPES[landscape].texture, y: LANDSCAPES[landscape].y ?? 0 }, ...alternates]

    this.layers = [
      layer(SKY_TEXTURE, DEPTH.SKY, SKY_SPEED, full),
      layer(CLOUDS_TEXTURE, DEPTH.CLOUDS, CLOUD_SPEED, clouds),
      layer(LANDSCAPES[landscape].texture, DEPTH.BACKGROUND, LANDSCAPE_SPEED, full, mainSequence),
      ...(LANDSCAPES[landscape].extraLayers ?? []).map((extra) =>
        layer(
          extra.texture,
          extra.depth,
          extra.speed,
          (image) => full(image).setY(extra.y).setAlpha(extra.alpha ?? 1),
          extra.intro && [...extra.intro, { texture: extra.texture, y: extra.y }],
        ),
      ),
    ]

    this.climate = createClimate(scene, {
      backgroundSpeed: LANDSCAPE_SPEED,
      skySpeed: SKY_SPEED,
      footY: LANDSCAPES[landscape].footY,
      horizon: LANDSCAPES[landscape].horizon,
      skyImages: [this.layers[0].a, this.layers[0].b],
      cloudsImages: [this.layers[1].a, this.layers[1].b],
    })
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.climate.destroy())
    if (LANDSCAPES[landscape].birds) {
      const birds = createBirds(scene)
      this.birds = birds
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => birds.destroy())
    }
    const lit = [...(LANDSCAPES[landscape].intro ?? []), ...(alternates ?? [])].flatMap(({ texture, lights }) =>
      lights ? [{ texture, spots: lights }] : [],
    )
    if (lit.length > 0) {
      const glows = createGlows(scene, lit)
      this.glows = glows
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => glows.destroy())
    }
    if (LANDSCAPES[landscape].villagers) {
      const villagers = createCityVillagers(scene, { worldSpeed: LANDSCAPE_SPEED, depth: VILLAGERS_DEPTH, scale: VILLAGERS_SCALE, feetOffset: () => VILLAGERS_FEET_OFFSET })
      this.villagers = villagers
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => villagers.destroy())
    }
    this.liftTargets = this.villagers?.liftTargets ?? []
    this.night = NIGHT_LEVEL[this.time]
    this.applyTime()
  }

  setTime(name: TimeName): void {
    this.climate.setTime(name)
    this.time = name
    this.birds?.setActivity(birdActivity(this.time, this.weather))
  }

  setWeather(name: WeatherName): void {
    this.climate.setWeather(name)
    this.weather = name
    this.birds?.setActivity(birdActivity(this.time, this.weather))
  }

  setSpeed(multiplier: number): void {
    this.speedMultiplier = multiplier
    this.climate.setWorldSpeed(multiplier)
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    this.birds?.setPaused(paused)
    this.villagers?.setPaused(paused)
  }

  private applyTime(): void {
    this.glows?.hideAll()
    this.layers.forEach(({ a, b, speed, strip }) => {
      const travelled = this.scroll * speed
      if (!strip) {
        const offset = travelled % WIDTH
        a.x = -offset
        b.x = WIDTH - offset
        return
      }
      // Las imagenes van una tras otra y el ciclo vuelve a empezar al acabar la lista.
      const position = travelled % strip.length
      let index = 0
      let start = 0
      while (position >= start + strip.items[index].width - (strip.items[index].overlap ?? 0)) {
        start += strip.items[index].width - (strip.items[index].overlap ?? 0)
        index++
      }
      let x = start - position
      ;[a, b, strip.c].forEach((sprite, k) => {
        const item = strip.items[(index + k) % strip.items.length]
        if (sprite.texture.key !== item.texture) sprite.setTexture(item.texture)
        sprite.setDisplaySize(item.width, HEIGHT).setPosition(x, item.y)
        this.glows?.place(item.texture, x, item.y, item.width / sprite.width)
        x += item.width - (item.overlap ?? 0)
      })
    })
    this.villagers?.update(this.t, this.scroll)
    this.glows?.setLevel(this.night)
    this.glows?.update(this.t)
    this.climate.update(this.t, this.scroll)
  }

  update(delta: number): void {
    this.climate.fade(delta)
    const goal = NIGHT_LEVEL[this.time]
    this.night += (goal - this.night) * Math.min(1, (delta / 1000) * NIGHT_FADE)
    if (this.paused) return
    this.t += delta / 1000
    this.scroll += (delta / 1000) * this.speedMultiplier
    this.birds?.update(delta / 1000, (delta / 1000) * this.speedMultiplier)
    this.applyTime()
  }
}
