import CityScenery, { DEPTH as CITY_DEPTH } from './CityScenery'
import LayeredScenery, { DEPTH as LAYERED_DEPTH } from './LayeredScenery'
import { loadCityAssets } from '../loaders/cityAssets'
import { loadLayeredAssets, type LandscapeName } from '../loaders/layeredAssets'
import { TIME_NAMES, WEATHER_NAMES, DEFAULT_TIME, DEFAULT_WEATHER } from './ambiences'
import { typedKeys } from '../effects/utils'
import type { SceneryCategory, SceneryDef } from './types'

// Los pies de Lady apoyan en el camino (naranja, y 396-422 del fondo). Todos los escenarios lo comparten.
const GROUND_Y = 414

export type SceneryName = 'ciudad' | LandscapeName

// Escenarios parallax disponibles en el selector de pruebas. Cada uno indica como cargar sus
// imagenes, como crearlo, su orden de dibujado (para colocar a Lady y su sombra) y las horas y
// climas que admite. Para añadir uno nuevo basta con registrarlo aqui.
const layered = (landscape: LandscapeName, category: SceneryCategory): SceneryDef => ({
  category,
  groundY: GROUND_Y,
  load: (scene) => loadLayeredAssets(scene, landscape),
  create: (scene) => new LayeredScenery(scene, landscape),
  depth: LAYERED_DEPTH,
  times: TIME_NAMES,
  weathers: WEATHER_NAMES,
})

export const SCENERIES: Record<SceneryName, SceneryDef> = {
  ciudad: {
    category: 'ciudad',
    groundY: GROUND_Y,
    load: loadCityAssets,
    create: (scene) => new CityScenery(scene),
    depth: CITY_DEPTH,
    times: TIME_NAMES,
    weathers: WEATHER_NAMES,
  },
  'minas-desierto': layered('minas-desierto', 'minas'),
  'minas-desierto-2': layered('minas-desierto-2', 'minas'),
  'minas-bosque': layered('minas-bosque', 'minas'),
  'minas-nevadas': layered('minas-nevadas', 'minas'),
  pradera: layered('pradera', 'pradera'),
  'pradera-capas': layered('pradera-capas', 'pradera'),
  'pradera-aldea': layered('pradera-aldea', 'pradera'),
  'ciudad-capas': layered('ciudad-capas', 'ciudad'),
}

export const SCENERY_NAMES = typedKeys(SCENERIES)
// Categorias en el orden en que aparecen por primera vez en el registro.
export const SCENERY_CATEGORIES: SceneryCategory[] = SCENERY_NAMES.reduce<SceneryCategory[]>(
  (found, name) => (found.includes(SCENERIES[name].category) ? found : [...found, SCENERIES[name].category]),
  [],
)

// Variantes (escenarios) de una categoria, en el orden del registro.
export const sceneriesOf = (category: SceneryCategory): SceneryName[] =>
  SCENERY_NAMES.filter((name) => SCENERIES[name].category === category)

export const DEFAULT_SCENERY: SceneryName = 'ciudad'
export const isSceneryName = (value: unknown): value is SceneryName => typeof value === 'string' && value in SCENERIES
export { DEFAULT_TIME, DEFAULT_WEATHER }
