import type { SceneryCategory } from '../scenery/types'

// Tipos de la biblioteca de obstaculos. Es solo grafica: no hay colisiones ni mecanicas.

export type ObstacleCategory = 'terrestre' | 'aereo'

// Los cuatro ajustes independientes de un obstaculo. Ninguno afecta al escenario ni a otros elementos.
export interface ObstacleSettings {
  // Multiplicador del tamaño del fotograma (1 = tamaño original).
  scale: number
  // Pixeles entre el suelo del escenario y la base del obstaculo (0 = apoyado en el camino).
  height: number
  // Velocidad de desplazamiento de derecha a izquierda, en px/s.
  travelSpeed: number
  // Multiplicador de la velocidad de la animacion (1 = la original).
  animationSpeed: number
}

// Ficha de un obstaculo en el registro (el identificador es la clave del registro).
export interface ObstacleEntry {
  name: string
  category: ObstacleCategory
  // Escenarios (por su categoria) donde el original usa este obstaculo.
  habitats: SceneryCategory[]
  // Hoja de fotogramas en fila, todos del mismo tamaño.
  sheet: string
  frameWidth: number
  frameHeight: number
  // Duracion de cada fotograma en ms, la original. Con un solo fotograma el obstaculo es estatico.
  frameDurations: number[]
  defaults: ObstacleSettings
}
