// Utilidades compartidas por los efectos.
//
// azar y ruido1 vienen de la biblioteca grafica de HighLoop (src/grafico/azar.ts):
// el mismo (a, b, c) da siempre el mismo valor en [0, 1), asi que cada efecto es funcion
// pura del tiempo y no necesita estado ni Math.random().

export const azar = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483629)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

const suavizar = (t) => t * t * (3 - 2 * t)

// Ruido de valor suave en una dimension, en [0, 1).
export const ruido1 = (x, semilla = 0) => {
  const i = Math.floor(x)
  const f = suavizar(x - i)
  return azar(i, semilla) * (1 - f) + azar(i + 1, semilla) * f
}

export const mod = (n, m) => ((n % m) + m) % m
export const limitar = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

// Color de Phaser (0xRRGGBB) a partir de componentes 0-255.
export const rgb = (r, g, b) => (r << 16) | (g << 8) | b

// Interpolacion suave de 0 a 1 (curva en S).
export const smoothstep = (t) => {
  const u = limitar(t)
  return u * u * (3 - 2 * u)
}
