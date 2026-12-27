// Utilidades compartidas por los efectos.
//
// azar y ruido1 vienen de la biblioteca grafica de HighLoop (src/grafico/azar.ts):
// el mismo (a, b, c) da siempre el mismo valor en [0, 1), asi que cada efecto es funcion
// pura del tiempo y no necesita estado ni Math.random().

// Tipos geometricos compartidos por las opciones de los efectos.
export interface Point {
  x: number
  y: number
}

export interface Area extends Point {
  width: number
  height: number
}

export const azar = (a: number, b = 0, c = 0): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483629)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

const suavizar = (t: number): number => t * t * (3 - 2 * t)

// Ruido de valor suave en una dimension, en [0, 1).
export const ruido1 = (x: number, semilla = 0): number => {
  const i = Math.floor(x)
  const f = suavizar(x - i)
  return azar(i, semilla) * (1 - f) + azar(i + 1, semilla) * f
}

// Claves de un registro con su tipo literal: Object.keys solo devuelve string[].
export function typedKeys<K extends string>(record: Record<K, unknown>): K[] {
  return Object.keys(record).filter((key): key is K => key in record)
}

export const mod = (n: number, m: number): number => ((n % m) + m) % m
export const limitar = (v: number, min = 0, max = 1): number => Math.min(max, Math.max(min, v))

// Color de Phaser (0xRRGGBB) a partir de componentes 0-255.
export const rgb = (r: number, g: number, b: number): number => (r << 16) | (g << 8) | b

// Interpolacion suave de 0 a 1 (curva en S).
export const smoothstep = (t: number): number => {
  const u = limitar(t)
  return u * u * (3 - 2 * u)
}
