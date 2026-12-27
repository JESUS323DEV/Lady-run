import type { WindowBox } from '../effects/index'

// Faroles de la ciudad, calculados comparando la ciudad con solo las ventanas encendidas y la misma
// con ventanas y faroles encendidos (misma imagen de 1755x896). Cada farol es el recuadro, en pixeles
// de la imagen original, de sus pixeles encendidos; `ground` marca los de suelo, junto al camino.
// La capa ciudad-5-faroles.png contiene solo esos pixeles.
export const CITY_LANTERNS: readonly WindowBox[] = [
  { x: 53, y: 506, w: 11, h: 11 },
  { x: 103, y: 611, w: 13, h: 13 },
  { x: 166, y: 506, w: 10, h: 12 },
  { x: 187, y: 613, w: 10, h: 15 },
  { x: 273, y: 505, w: 9, h: 12 },
  { x: 289, y: 762, w: 21, h: 23, ground: true },
  { x: 340, y: 612, w: 15, h: 18 },
  { x: 342, y: 522, w: 16, h: 18 },
  { x: 564, y: 613, w: 14, h: 15 },
  { x: 565, y: 535, w: 11, h: 12 },
  { x: 656, y: 611, w: 17, h: 18 },
  { x: 669, y: 537, w: 7, h: 9 },
  { x: 778, y: 529, w: 14, h: 15 },
  { x: 959, y: 529, w: 14, h: 15 },
  { x: 1074, y: 537, w: 9, h: 11 },
  { x: 1081, y: 612, w: 14, h: 17 },
  { x: 1175, y: 612, w: 15, h: 15 },
  { x: 1178, y: 535, w: 10, h: 11 },
  { x: 1291, y: 537, w: 11, h: 12 },
  { x: 1398, y: 522, w: 10, h: 14 },
  { x: 1402, y: 617, w: 10, h: 12 },
  { x: 1447, y: 763, w: 18, h: 22, ground: true },
  { x: 1556, y: 617, w: 9, h: 8 },
  { x: 1577, y: 507, w: 9, h: 11 },
  { x: 1640, y: 611, w: 10, h: 13 },
  { x: 1691, y: 506, w: 9, h: 14 },
]
