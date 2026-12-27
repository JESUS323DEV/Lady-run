import CityScenery, { DEPTH as CITY_DEPTH } from './CityScenery.js'
import LayeredScenery, { DEPTH as LAYERED_DEPTH } from './LayeredScenery.js'
import { loadCityAssets } from '../loaders/cityAssets.js'
import { loadLayeredAssets } from '../loaders/layeredAssets.js'
import { AMBIENCE_NAMES, DEFAULT_AMBIENCE } from './ambiences.js'

// Escenarios parallax disponibles en el selector de pruebas. Cada uno indica como cargar sus
// imagenes, como crearlo, su orden de dibujado (para colocar a Lady y su sombra) y sus ambientes. Para añadir uno nuevo basta con registrarlo aqui.
const layered = (landscape) => ({
  load: (scene) => loadLayeredAssets(scene, landscape),
  create: (scene) => new LayeredScenery(scene, landscape),
  depth: LAYERED_DEPTH,
  ambiences: AMBIENCE_NAMES,
  defaultAmbience: DEFAULT_AMBIENCE,
})

export const SCENERIES = {
  ciudad: {
    load: loadCityAssets,
    create: (scene) => new CityScenery(scene),
    depth: CITY_DEPTH,
    ambiences: AMBIENCE_NAMES,
    defaultAmbience: DEFAULT_AMBIENCE,
  },
  'minas-desierto': layered('minas-desierto'),
  'minas-bosque': layered('minas-bosque'),
  'minas-nevadas': layered('minas-nevadas'),
  pradera: layered('pradera'),
}

export const SCENERY_NAMES = Object.keys(SCENERIES)
export const DEFAULT_SCENERY = 'ciudad'
