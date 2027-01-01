import type Phaser from 'phaser'
import skyUrl from '../assets/sky/cielo.png'
import cloudsUrl from '../assets/sky/nubes.png'
import minesDesertUrl from '../assets/mines-desert/paisaje.png'
import minesDesert2Url from '../assets/mines-desert-2/paisaje.png'
import minesForestUrl from '../assets/mines-forest/paisaje.png'
import minesSnowUrl from '../assets/mines-snow/paisaje.png'
import meadowUrl from '../assets/meadow/paisaje.png'
import cityFarUrl from '../assets/city/capas-nuevas/ciudadela.png'
import cityStreetUrl from '../assets/city/capas-nuevas/callejon.png'
import cityStreet2Url from '../assets/city/capas-nuevas/calle-2.png'
import cityOutskirtsUrl from '../assets/city/capas-nuevas/afueras.png'
import cityWorkshopUrl from '../assets/city/capas-nuevas/taller.png'
import cityMarketUrl from '../assets/city/capas-nuevas/mercado.png'
import { loadVillagerAssets } from './cityAssets'
import type { GlowSpot } from '../scenery/glows'
import cityPlazaUrl from '../assets/city/capas-nuevas/plaza.png'
import cityWallUrl from '../assets/city/capas-nuevas/muralla.png'
import cityStreet3Url from '../assets/city/capas-nuevas/calle-3.png'
import { loadBirdAssets } from './birdAssets'
import cityGroundUrl from '../assets/city/capas-nuevas/suelo.png'

export const SKY_TEXTURE = 'layered-sky'
export const CLOUDS_TEXTURE = 'layered-clouds'

// Paisajes parallax (1755x896, sin cielo). Se muestran a 860x440. El cielo y las nubes son
// comunes a todos. `horizon` es la altura (y de la pantalla, de 440) de la silueta del paisaje,
// medida como la mediana de la fila donde empieza el dibujo en cada columna; las nubes se colocan
// justo encima. `footY` es la altura estimada del pie del paisaje (donde se reparten los charcos
// lejanos); no esta medida, se ajusta a ojo.
export interface Landscape {
  texture: string
  url: string
  horizon: number
  footY: number
  // Desplazamiento vertical de la imagen principal (para alinear su suelo con las demas).
  y?: number
  // Capas extra de 1755x896 (la ciudad lejana por detras, el suelo por delante), cada una con su
  // velocidad (px/s del fondo), orden de dibujado y desplazamiento vertical en pantalla.
  extraLayers?: ExtraLayer[]
  // Otras imagenes que se alternan con la principal en el mismo orden, una tras otra (la principal
  // es la primera). `y` sube o baja esa imagen en pantalla para alinear su suelo con las demas.
  alternates?: Alternate[]
  // Imagenes que van antes de la principal al empezar el ciclo (la entrada a la ciudad).
  intro?: Alternate[]
  // Si el escenario tiene aves (en el cielo y en el suelo).
  birds?: boolean
  // Si el escenario tiene aldeanos caminando por el camino.
  villagers?: boolean
}

export interface Alternate {
  texture: string
  url: string
  y: number
  // Px de pantalla que se mete la imagen siguiente por debajo de esta.
  overlap?: number
  // Luces de la imagen (fraguas, fogatas) que brillan de noche.
  lights?: GlowSpot[]
}

export interface ExtraLayer {
  texture: string
  url: string
  speed: number
  depth: number
  y: number
  // Opacidad (0 a 1): bajarla mezcla la capa con el cielo y da la bruma de lejania sin dibujarla.
  alpha?: number
  // Imagenes que van antes de la de la capa en su ciclo (la muralla de entrada antes de la ciudadela).
  intro?: Alternate[]
}

export type LandscapeName = 'minas-desierto' | 'minas-desierto-2' | 'minas-bosque' | 'minas-nevadas' | 'pradera' | 'ciudad-capas'

// La fortaleza (muralla entre dos torres grandes): guardada y lista para usarse, pero fuera del ciclo
// de calles de la ciudad por capas por ahora. Para activarla, añadirla a `alternates` de
// 'ciudad-capas'. Su camino empieza 28 px (de 896) mas abajo que el de las primeras calles, y se
// deja 3 px mas bajo del ajuste exacto (-14) para que su base entre bajo el suelo.
export const FORTRESS_STREET: Alternate = { texture: 'city-layers-street-3', url: cityStreet3Url, y: -11 }

export const LANDSCAPES: Record<LandscapeName, Landscape> = {
  'minas-desierto': { texture: 'landscape-mines-desert', url: minesDesertUrl, horizon: 284, footY: 345 },
  'minas-desierto-2': { texture: 'landscape-mines-desert-2', url: minesDesert2Url, horizon: 193, footY: 335 },
  'minas-bosque': { texture: 'landscape-mines-forest', url: minesForestUrl, horizon: 194, footY: 335 },
  'minas-nevadas': { texture: 'landscape-mines-snow', url: minesSnowUrl, horizon: 203, footY: 335 },
  pradera: { texture: 'landscape-meadow', url: meadowUrl, horizon: 284, footY: 345 },
  // Prueba de parallax con tres capas: la ciudad lejana (lenta), las casas y el suelo, que va por
  // delante de las casas y se baja 42 px para que su hierba tape la base de los edificios.
  'ciudad-capas': {
    texture: 'city-layers-street',
    url: cityStreetUrl,
    // Callejon con casas de piedra: su camino empieza 39 px (de 896) mas arriba; ajuste exacto mas 3 px.
    y: 22,
    horizon: 170,
    footY: 345,
    birds: true,
    villagers: true,
    intro: [
      // Afueras con casitas: su camino empieza 57 px (de 896) mas abajo; se sube 3 px menos del ajuste exacto (-28).
      { texture: 'city-layers-outskirts', url: cityOutskirtsUrl, y: -25 },
      // Taller: sus edificios apoyan unos 8 px (de 896) mas abajo que los de la primera calle.
      {
        texture: 'city-layers-workshop',
        url: cityWorkshopUrl,
        y: -1,
        // La fragua (casa de piedra del centro), la puerta de esa casa, y la ventana del frontón y la puerta
        // de la casa de la derecha.
        lights: [
          { x: 632, y: 655, radius: 120 },
          { x: 505, y: 645, radius: 45 },
          { x: 1387, y: 555, radius: 40 },
          { x: 1398, y: 615, radius: 45 },
        ],
      },
      // Mercado y plaza con fuente: sus casas apoyan unos 76 y 41 px (de 896) mas abajo; ajuste exacto menos 3 px para que la base entre bajo el suelo.
      { texture: 'city-layers-market', url: cityMarketUrl, y: -34 },
      { texture: 'city-layers-plaza', url: cityPlazaUrl, y: -17 },
    ],
    alternates: [
      // Sus edificios acaban 59 px (de 896) mas abajo que los demas: se sube para que apoyen igual. Se
      // queda 3 px por debajo del ajuste exacto (-29) para que su base entre bajo el suelo y no deje
      // una rendija por la que se vea el horizonte.
      { texture: 'city-layers-street-2', url: cityStreet2Url, y: -26 },
    ],
    extraLayers: [
      // La ciudadela del reino, muy al fondo: lenta (a un sexto de la velocidad del suelo) y bastante
      // mezclada con el cielo para que se note lejana.
      // Antes de la ciudadela va la muralla de entrada: su base (fila 823 de 896) se sube 92 px para que apoye en la misma linea.
      {
        texture: 'city-layers-far',
        url: cityFarUrl,
        speed: 20,
        depth: 0.8,
        // Su base (fila 636) queda en la 312 y el suelo empieza en la 317: entre las dos se ve una franja azul de cielo.
        y: 0,
        alpha: 0.45,
        intro: [{ texture: 'city-layers-wall', url: cityWallUrl, y: -92 }],
      },
      { texture: 'city-layers-ground', url: cityGroundUrl, speed: 120, depth: 1.1, y: 42 },
    ],
  },
}

// Carga el cielo, las nubes y el paisaje indicado. Phaser no repite una textura ya cargada.
export function loadLayeredAssets(scene: Phaser.Scene, landscape: LandscapeName): void {
  scene.load.image(SKY_TEXTURE, skyUrl)
  scene.load.image(CLOUDS_TEXTURE, cloudsUrl)
  const { texture, url } = LANDSCAPES[landscape]
  scene.load.image(texture, url)
  LANDSCAPES[landscape].intro?.forEach((item) => scene.load.image(item.texture, item.url))
  LANDSCAPES[landscape].alternates?.forEach((alternate) => scene.load.image(alternate.texture, alternate.url))
  LANDSCAPES[landscape].extraLayers?.forEach((extra) => {
    scene.load.image(extra.texture, extra.url)
    extra.intro?.forEach((item) => scene.load.image(item.texture, item.url))
  })
  if (LANDSCAPES[landscape].birds) loadBirdAssets(scene)
  if (LANDSCAPES[landscape].villagers) loadVillagerAssets(scene)
}
