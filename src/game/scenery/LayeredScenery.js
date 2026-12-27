import Phaser from 'phaser'
import { SKY_TEXTURE, CLOUDS_TEXTURE, LANDSCAPES } from '../loaders/layeredAssets.js'
import { createClimate } from './climate.js'

const WIDTH = 860
const HEIGHT = 440

// Parallax por capas, igual que en la ciudad: el paisaje (capa cercana) va a la velocidad del
// suelo y las nubes y el cielo, mas lejanos, mas despacio. El clima (amanecer o lluvioso) viene
// de climate.js.
const LANDSCAPE_SPEED = 120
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
export default class LayeredScenery {
  constructor(scene, landscape) {
    this.scene = scene
    this.t = 0
    this.speedMultiplier = 1
    this.paused = false

    const layer = (key, depth, speed, place) => {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR)
      const make = () => place(scene.add.image(0, 0, key).setOrigin(0).setDepth(depth))
      return { a: make(), b: make(), speed }
    }
    const full = (image) => image.setDisplaySize(WIDTH, HEIGHT)
    const cloudsY = LANDSCAPES[landscape].horizon - CLOUDS_GAP - CLOUDS_BAND_BOTTOM
    const clouds = (image) => image.setScale(CLOUDS_SCALE).setY(cloudsY)

    this.layers = [
      layer(SKY_TEXTURE, DEPTH.SKY, SKY_SPEED, full),
      layer(CLOUDS_TEXTURE, DEPTH.CLOUDS, CLOUD_SPEED, clouds),
      layer(LANDSCAPES[landscape].texture, DEPTH.BACKGROUND, LANDSCAPE_SPEED, full),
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
    this.applyTime()
  }

  setTime(name) {
    this.climate.setTime(name)
  }

  setWeather(name) {
    this.climate.setWeather(name)
  }

  setSpeed(multiplier) {
    this.speedMultiplier = multiplier
  }

  setPaused(paused) {
    this.paused = paused
  }

  applyTime() {
    this.layers.forEach(({ a, b, speed }) => {
      const offset = (this.t * speed) % WIDTH
      a.x = -offset
      b.x = WIDTH - offset
    })
    this.climate.update(this.t)
  }

  update(delta) {
    this.climate.fade(delta)
    if (this.paused) return
    this.t += (delta / 1000) * this.speedMultiplier
    this.applyTime()
  }
}
