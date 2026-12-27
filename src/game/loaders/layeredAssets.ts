import type Phaser from 'phaser'
import skyUrl from '../assets/sky/cielo.png'
import cloudsUrl from '../assets/sky/nubes.png'
import minesDesertUrl from '../assets/mines-desert/paisaje.png'
import minesDesert2Url from '../assets/mines-desert-2/paisaje.png'
import minesForestUrl from '../assets/mines-forest/paisaje.png'
import minesSnowUrl from '../assets/mines-snow/paisaje.png'
import meadowUrl from '../assets/meadow/paisaje.png'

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
}

export type LandscapeName = 'minas-desierto' | 'minas-desierto-2' | 'minas-bosque' | 'minas-nevadas' | 'pradera'

export const LANDSCAPES: Record<LandscapeName, Landscape> = {
  'minas-desierto': { texture: 'landscape-mines-desert', url: minesDesertUrl, horizon: 284, footY: 345 },
  'minas-desierto-2': { texture: 'landscape-mines-desert-2', url: minesDesert2Url, horizon: 193, footY: 335 },
  'minas-bosque': { texture: 'landscape-mines-forest', url: minesForestUrl, horizon: 194, footY: 335 },
  'minas-nevadas': { texture: 'landscape-mines-snow', url: minesSnowUrl, horizon: 203, footY: 335 },
  pradera: { texture: 'landscape-meadow', url: meadowUrl, horizon: 284, footY: 345 },
}

// Carga el cielo, las nubes y el paisaje indicado. Phaser no repite una textura ya cargada.
export function loadLayeredAssets(scene: Phaser.Scene, landscape: LandscapeName): void {
  scene.load.image(SKY_TEXTURE, skyUrl)
  scene.load.image(CLOUDS_TEXTURE, cloudsUrl)
  const { texture, url } = LANDSCAPES[landscape]
  scene.load.image(texture, url)
}
