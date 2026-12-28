import { typedKeys } from '../effects/utils'
import type { SceneryCategory } from '../scenery/types'
import type { ObstacleCategory, ObstacleEntry, ObstacleSettings } from './types'
import armadilloSheet from '../assets/obstacles/terrestres/obstaculo-armadillo.png'
import gatoSheet from '../assets/obstacles/terrestres/obstaculo-gato1.png'
import rataSheet from '../assets/obstacles/terrestres/obstaculo-rata.png'
import topoSheet from '../assets/obstacles/terrestres/obstaculo-topo1.png'
import obstaculo2Sheet from '../assets/obstacles/terrestres/obstaculo2.png'
import obstaculo3Sheet from '../assets/obstacles/terrestres/obstaculo3.png'
import obstaculo4Sheet from '../assets/obstacles/terrestres/obstaculo4.png'
import obstaculo6Sheet from '../assets/obstacles/terrestres/obstaculo6.png'
import aereoSheet from '../assets/obstacles/aereos/obstaculo-aereo.png'
import aereo2Sheet from '../assets/obstacles/aereos/obstaculo-aereo2.png'
import aereo3Sheet from '../assets/obstacles/aereos/obstaculo-aereo3.png'
import cuevasSheet from '../assets/obstacles/aereos/obstaculo-aereo-cuevas.png'
import cuevas2Sheet from '../assets/obstacles/aereos/obstaculo-aereo-cuevas2.png'

// Valores de partida de cada ajuste. La escala parte de la proporcion del original (obstaculo de
// 46 px frente a un perro de 64 px, con Lady a 100 px de alto). La velocidad es la del suelo de
// los escenarios, para que un terrestre parezca quieto sobre el camino.
const DEFAULT_SCALE = 0.7
const DEFAULT_TRAVEL_SPEED = 120
const GROUND_HEIGHT = 0
const AERIAL_HEIGHT = 90

// Obstaculo estatico: un solo fotograma, sin animacion.
const STILL = [1000]

// Lo que cambia de un obstaculo a otro; el resto lo pone el constructor de su categoria.
interface Artwork {
  name: string
  habitats: SceneryCategory[]
  sheet: string
  frameWidth: number
  frameHeight: number
  frameDurations: number[]
}

const defaultsFor = (height: number): ObstacleSettings => ({
  scale: DEFAULT_SCALE,
  height,
  travelSpeed: DEFAULT_TRAVEL_SPEED,
  animationSpeed: 1,
})

const entry = (category: ObstacleCategory, height: number, art: Artwork): ObstacleEntry => ({
  ...art,
  category,
  defaults: defaultsFor(height),
})

const ground = (art: Artwork): ObstacleEntry => entry('terrestre', GROUND_HEIGHT, art)
const aerial = (art: Artwork): ObstacleEntry => entry('aereo', AERIAL_HEIGHT, art)

// Registro de obstaculos. La clave es el identificador interno (el nombre del archivo WebP original
// del juego). Para añadir uno nuevo: dejar su hoja en assets/obstacles/ y añadir una entrada aqui.
// Las hojas se generaron desde los WebP originales sin cambiar pixeles, con las duraciones originales.
export const OBSTACLES = {
  'obstaculo-gato1': ground({ name: 'Gato bravo', habitats: ['ciudad'], sheet: gatoSheet, frameWidth: 96, frameHeight: 100, frameDurations: [130, 130] }),
  'obstaculo-armadillo': ground({ name: 'Armadillo', habitats: ['pradera'], sheet: armadilloSheet, frameWidth: 96, frameHeight: 100, frameDurations: [130, 130, 130] }),
  'obstaculo-rata': ground({ name: 'Rata', habitats: ['minas'], sheet: rataSheet, frameWidth: 96, frameHeight: 100, frameDurations: [120, 120, 120] }),
  'obstaculo-topo1': ground({ name: 'Topo', habitats: ['minas'], sheet: topoSheet, frameWidth: 96, frameHeight: 100, frameDurations: [130, 130, 130] }),
  // Nombre provisional: bloque de tierra con hierba encima.
  obstaculo2: ground({ name: 'Bloque de tierra', habitats: ['minas'], sheet: obstaculo2Sheet, frameWidth: 96, frameHeight: 100, frameDurations: STILL }),
  obstaculo3: ground({ name: 'Pinchos', habitats: ['ciudad', 'pradera'], sheet: obstaculo3Sheet, frameWidth: 100, frameHeight: 100, frameDurations: [120, 120, 120, 120, 120] }),
  obstaculo4: ground({ name: 'Empalizada', habitats: ['ciudad', 'pradera'], sheet: obstaculo4Sheet, frameWidth: 96, frameHeight: 100, frameDurations: STILL }),
  obstaculo6: ground({ name: 'Barricada de tablas', habitats: ['pradera'], sheet: obstaculo6Sheet, frameWidth: 96, frameHeight: 100, frameDurations: STILL }),
  'obstaculo-aereo': aerial({ name: 'Gaviota', habitats: ['ciudad'], sheet: aereoSheet, frameWidth: 100, frameHeight: 100, frameDurations: [120, 150, 120] }),
  'obstaculo-aereo2': aerial({ name: 'Buitre', habitats: ['pradera'], sheet: aereo2Sheet, frameWidth: 96, frameHeight: 100, frameDurations: [120, 120, 120] }),
  'obstaculo-aereo3': aerial({ name: 'Cuervo', habitats: ['pradera'], sheet: aereo3Sheet, frameWidth: 96, frameHeight: 100, frameDurations: [120, 120, 120] }),
  'obstaculo-aereo-cuevas': aerial({ name: 'Murciélago', habitats: ['minas'], sheet: cuevasSheet, frameWidth: 100, frameHeight: 100, frameDurations: [120, 150, 120] }),
  'obstaculo-aereo-cuevas2': aerial({ name: 'Polilla', habitats: ['minas'], sheet: cuevas2Sheet, frameWidth: 100, frameHeight: 100, frameDurations: [120, 150, 120] }),
}

export type ObstacleId = keyof typeof OBSTACLES

export interface ObstacleDef extends ObstacleEntry {
  id: ObstacleId
}

export const OBSTACLE_IDS = typedKeys(OBSTACLES)

export const getObstacle = (id: ObstacleId): ObstacleDef => ({ id, ...OBSTACLES[id] })

export const isObstacleId = (value: unknown): value is ObstacleId => typeof value === 'string' && value in OBSTACLES

// Categorias en el orden en que aparecen por primera vez en el registro.
export const OBSTACLE_CATEGORIES: ObstacleCategory[] = OBSTACLE_IDS.reduce<ObstacleCategory[]>(
  (found, id) => (found.includes(OBSTACLES[id].category) ? found : [...found, OBSTACLES[id].category]),
  [],
)

// Obstaculos de una categoria, en el orden del registro.
export const obstaclesOf = (category: ObstacleCategory): ObstacleDef[] =>
  OBSTACLE_IDS.filter((id) => OBSTACLES[id].category === category).map(getObstacle)

// Obstaculos de una categoria que el original usa en un tipo de escenario.
export const obstacleIdsFor = (habitat: SceneryCategory, category: ObstacleCategory): ObstacleId[] =>
  OBSTACLE_IDS.filter((id) => OBSTACLES[id].category === category && OBSTACLES[id].habitats.includes(habitat))

export const isAnimated = (obstacle: ObstacleEntry): boolean => obstacle.frameDurations.length > 1

// Comprueba un valor leido del registro de Phaser (que devuelve any).
export const isObstacleSettings = (value: unknown): value is ObstacleSettings =>
  typeof value === 'object' &&
  value !== null &&
  'scale' in value && typeof value.scale === 'number' &&
  'height' in value && typeof value.height === 'number' &&
  'travelSpeed' in value && typeof value.travelSpeed === 'number' &&
  'animationSpeed' in value && typeof value.animationSpeed === 'number'
