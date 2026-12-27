import CityScenery, { DEPTH as CITY_DEPTH } from './CityScenery.js'
import LayeredScenery, { DEPTH as LAYERED_DEPTH } from './LayeredScenery.js'
import { loadCityAssets } from '../loaders/cityAssets.js'
import { loadLayeredAssets } from '../loaders/layeredAssets.js'
import { TIME_NAMES, WEATHER_NAMES, DEFAULT_TIME, DEFAULT_WEATHER } from './ambiences.js'

// Escenarios parallax disponibles en el selector de pruebas. Cada uno indica como cargar sus
// imagenes, como crearlo, su orden de dibujado (para colocar a Lady y su sombra) y las horas y
// climas que admite. Para añadir uno nuevo basta con registrarlo aqui.
const layered = (landscape) => ({
  load: (scene) => loadLayeredAssets(scene, landscape),
  create: (scene) => new LayeredScenery(scene, landscape),
  depth: LAYERED_DEPTH,
  times: TIME_NAMES,
  weathers: WEATHER_NAMES,
})

export const SCENERIES = {
  ciudad: {
    load: loadCityAssets,
    create: (scene) => new CityScenery(scene),
    depth: CITY_DEPTH,
    times: TIME_NAMES,
    weathers: WEATHER_NAMES,
  },
  'minas-desierto': layered('minas-desierto'),
  'minas-desierto-2': layered('minas-desierto-2'),
  'minas-bosque': layered('minas-bosque'),
  'minas-nevadas': layered('minas-nevadas'),
  pradera: layered('pradera'),
}

export const SCENERY_NAMES = Object.keys(SCENERIES)
export const DEFAULT_SCENERY = 'ciudad'
export { DEFAULT_TIME, DEFAULT_WEATHER }
