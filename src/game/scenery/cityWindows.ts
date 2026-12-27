import type { WindowBox } from '../effects/index'

// Ventanas de la ciudad, calculadas comparando la ciudad con las ventanas apagadas y la misma
// con las ventanas encendidas (misma imagen de 1755x896). Cada ventana es el recuadro, en pixeles de
// la imagen original, de un grupo de cristales que se encienden juntos. La capa ciudad-4-luces.png
// contiene solo esos pixeles encendidos.
export const CITY_WINDOWS_IMAGE: { width: number; height: number } = { width: 1755, height: 896 }
export const CITY_WINDOWS: readonly WindowBox[] = [
  { x: 57, y: 609, w: 25, h: 25 },
  { x: 82, y: 503, w: 27, h: 28 },
  { x: 191, y: 504, w: 28, h: 27 },
  { x: 227, y: 611, w: 25, h: 25 },
  { x: 493, y: 536, w: 14, h: 23 },
  { x: 591, y: 533, w: 25, h: 25 },
  { x: 630, y: 533, w: 16, h: 25 },
  { x: 1101, y: 532, w: 22, h: 25 },
  { x: 1136, y: 533, w: 25, h: 25 },
  { x: 1246, y: 538, w: 13, h: 21 },
  { x: 1502, y: 608, w: 24, h: 28 },
  { x: 1535, y: 504, w: 26, h: 28 },
  { x: 1645, y: 503, w: 27, h: 28 },
  { x: 1672, y: 608, w: 27, h: 28 },
]
