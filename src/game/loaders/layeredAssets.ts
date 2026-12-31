import type Phaser from 'phaser'
import skyUrl from '../assets/sky/cielo.png'
import cloudsUrl from '../assets/sky/nubes.png'
import minesDesertUrl from '../assets/mines-desert/paisaje.png'
import minesDesert2Url from '../assets/mines-desert-2/paisaje.png'
import minesForestUrl from '../assets/mines-forest/paisaje.png'
import minesSnowUrl from '../assets/mines-snow/paisaje.png'
import meadowUrl from '../assets/meadow/paisaje.png'
import cityFarUrl from '../assets/city/capas-nuevas/ciudadela.png'
import cityStreetUrl from '../assets/city/capas-nuevas/calle.png'
import cityStreet2Url from '../assets/city/capas-nuevas/calle-2.png'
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
  // Capas extra de 1755x896 (la ciudad lejana por detras, el suelo por delante), cada una con su
  // velocidad (px/s del fondo), orden de dibujado y desplazamiento vertical en pantalla.
  extraLayers?: ExtraLayer[]
  // Otras imagenes que se alternan con la principal en el mismo orden, una tras otra (la principal
  // es la primera). `y` sube o baja esa imagen en pantalla para alinear su suelo con las demas.
  alternates?: Alternate[]
}

export interface Alternate {
  texture: string
  url: string
  y: number
}

export interface ExtraLayer {
  texture: string
  url: string
  speed: number
  depth: number
  y: number
  // Opacidad (0 a 1): bajarla mezcla la capa con el cielo y da la bruma de lejania sin dibujarla.
  alpha?: number
}

export type LandscapeName = 'minas-desierto' | 'minas-desierto-2' | 'minas-bosque' | 'minas-nevadas' | 'pradera' | 'ciudad-capas'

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
    horizon: 170,
    footY: 345,
    alternates: [
      // Sus edificios acaban 59 px (de 896) mas abajo que los demas: se sube para que apoyen igual. Se
      // queda 3 px por debajo del ajuste exacto (-29) para que su base entre bajo el suelo y no deje
      // una rendija por la que se vea el horizonte.
      { texture: 'city-layers-street-2', url: cityStreet2Url, y: -26 },
    ],
    extraLayers: [
      // La ciudadela del reino, muy al fondo: casi quieta (a un 4% de la velocidad del suelo) y bastante
      // mezclada con el cielo para que se note lejana.
      { texture: 'city-layers-far', url: cityFarUrl, speed: 5, depth: 0.8, y: 0, alpha: 0.6 },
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
  LANDSCAPES[landscape].alternates?.forEach((alternate) => scene.load.image(alternate.texture, alternate.url))
  LANDSCAPES[landscape].extraLayers?.forEach((extra) => scene.load.image(extra.texture, extra.url))
}
