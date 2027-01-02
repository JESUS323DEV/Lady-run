import Phaser from 'phaser'
import { SKY_TEXTURE, CLOUDS_TEXTURE, LANDSCAPES, type LandscapeExit, type LandscapeName } from '../loaders/layeredAssets'
import { createClimate, type Climate } from './climate'
import type { NightLiftTarget } from '../effects/index'
import type { Scenery, SceneryExit } from './types'
import { DEFAULT_TIME, DEFAULT_WEATHER, type TimeName, type WeatherName } from './ambiences'
import { createBirds, birdActivity, type Birds } from './birds'
import { createEffect } from '../effects/createEffect'
import { createStripLights, type StripLights, type StripLightSource } from './stripLights'
import { LIGHT_BOXES } from './lightBoxes'
import { createCityVillagers, type CityVillagers } from './cityVillagers'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, igual que en la ciudad: el paisaje (capa cercana) va a la velocidad del
// suelo y las nubes y el cielo, mas lejanos, mas despacio. El clima (amanecer o lluvioso) viene
// de climate.js.
const LANDSCAPE_SPEED = 120
// Las luces de las casas de primer plano van por encima de la penumbra de la noche (20) para no apagarse, como
// en la ciudad original, pero por debajo de los aldeanos (20.2) y Lady (20.25) aclarados de noche, para que
// ellos pasen por delante de las ventanas. Las del castillo lejano van con su capa, por detras de las casas.
const LIGHTS_DEPTH = 20.1
// Los aldeanos van sobre el suelo (1.1) y por detras de las aves del suelo (1.2) y de Lady.
const VILLAGERS_DEPTH = 1.15
// 0.16 son unos 46 px de alto (en la ciudad antigua, 0.12 y unos 35 px).
const VILLAGERS_SCALE = 0.16
// Se suben 12 px respecto a la fila de pies de la ciudad antigua (negativo es hacia arriba).
const VILLAGERS_FEET_OFFSET = -12
// Parallax vertical al saltar Lady: cuanto sube la escena (fraccion de la altura del salto). El cielo no
// se mueve (dejaria un hueco arriba); las casas y el suelo van juntos para que no se abra una rendija.
const CLOUDS_LIFT = 0.02
const HOUSES_LIFT = 0.08
const MAX_LIFT = 200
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
  // Si sigue el ritmo del camino (el de la partida) o va al del fondo. Solo se distinguen en escenarios con `constantBackground`.
  path: boolean
  // Parallax vertical: cuanto se mueve con el salto de Lady (fraccion de la altura) y su y de reposo.
  lift: number
  baseY: number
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
  // Ampliacion de la imagen (1 es el alto de pantalla).
  scale?: number
}

export default class LayeredScenery implements Scenery {
  private readonly layers: BackgroundLayer[]
  // Zonas pulsables que llevan a otro escenario (el puente): la capa, la textura de la imagen que las lleva y su ficha.
  private readonly exits: { layer: BackgroundLayer; texture: string; exit: LandscapeExit }[]
  readonly climate: Climate
  // Los aldeanos (si hay) se aclaran de noche igual que en la ciudad.
  readonly liftTargets: readonly NightLiftTarget[]
  // Reloj ambiental (a ritmo normal: lluvia, humo) y reloj del mundo (con la velocidad del suelo).
  private t = 0
  private scroll = 0
  // Recorrido de las capas de fondo: igual que `scroll` salvo en escenarios con `constantBackground`.
  private backgroundScroll = 0
  private speedMultiplier = 1
  private backgroundMultiplier = 1
  private readonly constantBackground: boolean
  private paused = false
  private readonly birds?: Birds
  private readonly stripLights?: StripLights
  // Altura a la que esta Lady sobre el suelo (px), limitada.
  private lift = 0
  // Parallax vertical del camino: el mayor de las capas a la velocidad del suelo y por delante de Lady (o el de la imagen principal).
  private readonly groundLift: number
  private readonly villagers?: CityVillagers
  private time: TimeName = DEFAULT_TIME
  private weather: WeatherName = DEFAULT_WEATHER

  constructor(scene: Phaser.Scene, landscape: LandscapeName) {
    const constantBackground = LANDSCAPES[landscape].constantBackground ?? false
    this.constantBackground = constantBackground
    const layer = (
      key: string,
      depth: number,
      speed: number,
      place: (image: Phaser.GameObjects.Image) => Phaser.GameObjects.Image,
      sequence?: { texture: string; y: number; overlap?: number; scale?: number }[],
      lift = 0,
    ): BackgroundLayer => {
      sequence?.forEach((item) => scene.textures.get(item.texture).setFilter(Phaser.Textures.FilterMode.LINEAR))
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      const make = () => place(scene.add.image(0, 0, key).setOrigin(0).setDepth(depth))
      if (!sequence) {
        const a = make()
        return { a, b: make(), speed, path: !constantBackground || speed >= LANDSCAPE_SPEED, lift, baseY: a.y }
      }
      const items = sequence.map((item) => {
        const source = scene.textures.get(item.texture).getSourceImage()
        return { ...item, width: Math.round((source.width * HEIGHT * (item.scale ?? 1)) / source.height) }
      })
      const length = items.reduce((total, item) => total + item.width - (item.overlap ?? 0), 0)
      return { a: make(), b: make(), speed, path: !constantBackground || speed >= LANDSCAPE_SPEED, lift, baseY: 0, strip: { c: make(), items, length } }
    }
    const full = (image: Phaser.GameObjects.Image) => image.setDisplaySize(WIDTH, HEIGHT)
    const cloudsY = LANDSCAPES[landscape].horizon - CLOUDS_GAP - CLOUDS_BAND_BOTTOM
    const clouds = (image: Phaser.GameObjects.Image) => image.setScale(CLOUDS_SCALE).setY(cloudsY)

    const alternates = LANDSCAPES[landscape].alternates
    const mainSequence = alternates && [...(LANDSCAPES[landscape].intro ?? []), { texture: LANDSCAPES[landscape].texture, y: LANDSCAPES[landscape].y ?? 0, overlap: LANDSCAPES[landscape].overlap, scale: LANDSCAPES[landscape].scale }, ...alternates]

    this.layers = [
      layer(SKY_TEXTURE, DEPTH.SKY, SKY_SPEED, full),
      layer(CLOUDS_TEXTURE, DEPTH.CLOUDS, CLOUD_SPEED, clouds, undefined, CLOUDS_LIFT),
      layer(LANDSCAPES[landscape].texture, DEPTH.BACKGROUND, LANDSCAPE_SPEED, full, mainSequence, LANDSCAPES[landscape].lift ?? HOUSES_LIFT),
      ...(LANDSCAPES[landscape].extraLayers ?? []).map((extra) =>
        layer(
          extra.texture,
          extra.depth,
          extra.speed,
          (image) => full(image).setY(extra.y).setAlpha(extra.alpha ?? 1),
          extra.intro && [...extra.intro, { texture: extra.texture, y: extra.y, overlap: extra.overlap, scale: extra.scale }],
          extra.lift,
        ),
      ),
    ]

    // Las capas extra van despues del cielo, las nubes y la imagen principal.
    this.exits = (LANDSCAPES[landscape].extraLayers ?? []).flatMap((extra, index) => (extra.exit ? [{ layer: this.layers[index + 3], texture: extra.texture, exit: extra.exit }] : []))

    this.climate = createClimate(scene, {
      // Las luces de noche siguen el nivel de windowLights del clima (horas, amanecer, clima y fundidos
      // incluidos), como las ventanas de la ciudad original. Este efecto no dibuja nada: solo lleva el nivel.
      extraFx: { windowLights: createEffect({ objects: [], draw: () => undefined, intensity: 0 }) },
      backgroundSpeed: LANDSCAPE_SPEED,
      skySpeed: SKY_SPEED,
      footY: LANDSCAPES[landscape].footY,
      horizon: LANDSCAPES[landscape].horizon,
      skyImages: [this.layers[0].a, this.layers[0].b],
      cloudsImages: [this.layers[1].a, this.layers[1].b],
    })
    const extras = LANDSCAPES[landscape].extraLayers ?? []
    const ground = extras.filter((extra) => extra.speed >= LANDSCAPE_SPEED && extra.depth >= 1)
    this.groundLift = ground.length > 0 ? Math.max(...ground.map((extra) => extra.lift ?? 0)) : (LANDSCAPES[landscape].lift ?? HOUSES_LIFT)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.climate.destroy())
    if (LANDSCAPES[landscape].birds) {
      const birds = createBirds(scene)
      this.birds = birds
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => birds.destroy())
    }
    if (LANDSCAPES[landscape].villagers) {
      const villagers = createCityVillagers(scene, { worldSpeed: LANDSCAPE_SPEED, depth: VILLAGERS_DEPTH, scale: VILLAGERS_SCALE, feetOffset: () => VILLAGERS_FEET_OFFSET + this.lift * HOUSES_LIFT })
      this.villagers = villagers
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => villagers.destroy())
    }
    this.liftTargets = this.villagers?.liftTargets ?? []
    const lightSources: StripLightSource[] = [
      ...[...(LANDSCAPES[landscape].intro ?? []), { texture: LANDSCAPES[landscape].texture, nightLights: LANDSCAPES[landscape].nightLights }, ...(alternates ?? [])].map((item) => ({ item, depth: LIGHTS_DEPTH, alpha: undefined })),
      ...(LANDSCAPES[landscape].extraLayers ?? []).flatMap((extra) =>
        [...(extra.intro ?? []), extra].map((item) => ({ item, depth: extra.lightsOverNight ? LIGHTS_DEPTH : extra.depth + 0.01, alpha: extra.lightsAlpha ?? extra.alpha })),
      ),
    ].flatMap(({ item, depth, alpha }, index) =>
      item.nightLights ? [{ base: item.texture, lights: item.nightLights.texture, boxes: LIGHT_BOXES[item.texture] ?? [], depth, alpha, seed: index + 1 }] : [],
    )
    if (lightSources.length > 0) {
      const lights = createStripLights(scene, lightSources)
      this.stripLights = lights
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => lights.destroy())
    }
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

  setSpeed(multiplier: number, backgroundMultiplier = multiplier): void {
    this.speedMultiplier = multiplier
    this.backgroundMultiplier = backgroundMultiplier
    this.climate.setWorldSpeed(multiplier)
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    this.birds?.setPaused(paused)
    this.villagers?.setPaused(paused)
  }

  // Devuelve la salida que hay en el punto (x, y) de pantalla, si lo pulsado es una (el puente visible), con la puerta ya en pantalla.
  exitAt(x: number, y: number): SceneryExit | undefined {
    for (const { layer, texture, exit } of this.exits) {
      const sprites = layer.strip ? [layer.a, layer.b, layer.strip.c] : [layer.a, layer.b]
      for (const sprite of sprites) {
        if (sprite.texture.key !== texture) continue
        const left = sprite.x + exit.box.x
        const top = sprite.y + exit.box.y
        if (x >= left && x <= left + exit.box.width && y >= top && y <= top + exit.box.height) {
          return { to: exit.to, door: { x: sprite.x + exit.door.x, y: sprite.y + exit.door.y } }
        }
      }
    }
    return undefined
  }

  groundShift(): number {
    return this.lift * this.groundLift
  }

  setLift(pixels: number): void {
    this.lift = Math.min(MAX_LIFT, Math.max(0, pixels))
  }

  private applyTime(): void {
    this.stripLights?.hideAll()
    this.layers.forEach(({ a, b, speed, path, strip, lift, baseY }) => {
      const travelled = (path ? this.scroll : this.backgroundScroll) * speed
      const shift = this.lift * lift
      if (!strip) {
        a.y = baseY + shift
        b.y = baseY + shift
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
        sprite.setDisplaySize(item.width, HEIGHT * (item.scale ?? 1)).setPosition(x, item.y + shift)
        this.stripLights?.place(item.texture, x, item.y + shift, item.width, HEIGHT * (item.scale ?? 1))
        x += item.width - (item.overlap ?? 0)
      })
    })
    this.villagers?.update(this.t, this.scroll)
    this.stripLights?.update(this.t, this.climate.fx.windowLights?.intensity ?? 0)
    this.climate.update(this.t, this.scroll)
  }

  update(delta: number): void {
    this.climate.fade(delta)
    if (this.paused) return
    this.t += delta / 1000
    this.scroll += (delta / 1000) * this.speedMultiplier
    this.backgroundScroll += (delta / 1000) * (this.constantBackground ? this.backgroundMultiplier : this.speedMultiplier)
    this.birds?.update(delta / 1000, (delta / 1000) * this.speedMultiplier)
    this.applyTime()
  }
}
