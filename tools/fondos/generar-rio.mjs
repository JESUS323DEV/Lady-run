// Genera la textura de un rio en pixel art: una banda de agua con degradado, sombra bajo la orilla
// lejana, rayas de corriente claras y oscuras y unos destellos. Encadena sin costura por los lados
// (las rayas dan la vuelta), asi que sirve para una capa que se repite.
//
//   node tools/fondos/generar-rio.mjs <salida.png> [--semilla=N] [--filas=676,796] [--celda=5]
//        [--lejos=r,g,b] [--cerca=r,g,b]
//
// El lienzo mide 1755x896 (como las demas capas del paisaje) y solo se pinta la banda entre las filas
// indicadas (por defecto 676 a 796, que son las 332 a 391 de 440 en pantalla). El resto es transparente.
// Todo sale de un generador con semilla, asi que la misma semilla da siempre el mismo rio.
import { writeFileSync } from 'node:fs'
import { escribirPng } from './png.mjs'

const args = process.argv.slice(2)
const salida = args.find((a) => !a.startsWith('--'))
if (!salida) {
  console.error('Uso: node tools/fondos/generar-rio.mjs <salida.png> [--semilla=N] [--filas=676,796] [--celda=5] [--lejos=r,g,b] [--cerca=r,g,b]')
  process.exit(1)
}
const opcion = (nombre, porDefecto) => args.find((a) => a.startsWith(`--${nombre}=`))?.split('=')[1] ?? porDefecto
const SEMILLA = Number(opcion('semilla', 7))
const [FILA0, FILA1] = opcion('filas', '676,796').split(',').map(Number)
const CELDA = Number(opcion('celda', 5))
const LEJOS = opcion('lejos', '82,178,214').split(',').map(Number)
const CERCA = opcion('cerca', '30,108,172').split(',').map(Number)

const ANCHO = 1755
const ALTO = 896
const COLUMNAS = Math.floor(ANCHO / CELDA)
const FILAS = Math.ceil((FILA1 - FILA0 + 1) / CELDA)

// Generador pseudoaleatorio con semilla (mulberry32).
let estado = SEMILLA >>> 0
function azar() {
  estado = (estado + 0x6d2b79f5) >>> 0
  let t = estado
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
const celdas = Array.from({ length: FILAS }, (_, f) => Array.from({ length: COLUMNAS }, () => mezcla(LEJOS, CERCA, f / (FILAS - 1))))

// Sombra de la orilla lejana: las dos primeras filas se oscurecen.
for (let f = 0; f < 2; f++) for (let c = 0; c < COLUMNAS; c++) celdas[f][c] = mezcla(celdas[f][c], [20, 70, 110], f === 0 ? 0.55 : 0.25)

// Rayas de corriente: tramos horizontales que dan la vuelta por los lados. Claras cerca de la orilla lejana,
// oscuras mas abajo; los tramos son mas largos cuanto mas cerca.
function raya(fila, color, largoMin, largoMax, cantidad, fuerza) {
  for (let n = 0; n < cantidad; n++) {
    const inicio = Math.floor(azar() * COLUMNAS)
    const largo = largoMin + Math.floor(azar() * (largoMax - largoMin + 1))
    for (let i = 0; i < largo; i++) {
      const c = (inicio + i) % COLUMNAS
      const borde = i === 0 || i === largo - 1
      celdas[fila][c] = mezcla(celdas[fila][c], color, borde ? fuerza * 0.5 : fuerza)
    }
  }
}
for (let f = 2; f < FILAS; f++) {
  const cerca = f / (FILAS - 1)
  raya(f, [170, 225, 240], 3 + Math.round(cerca * 3), 7 + Math.round(cerca * 6), Math.round(26 - cerca * 10), 0.55)
  raya(f, [18, 80, 140], 4, 10 + Math.round(cerca * 6), Math.round(10 + cerca * 16), 0.45)
}

// Destellos sueltos: una celda casi blanca.
for (let n = 0; n < 70; n++) {
  const f = 2 + Math.floor(azar() * (FILAS - 2))
  celdas[f][Math.floor(azar() * COLUMNAS)] = [235, 248, 252]
}

const pixeles = Buffer.alloc(ANCHO * ALTO * 4)
for (let y = FILA0; y <= FILA1 && y < ALTO; y++) {
  const f = Math.min(FILAS - 1, Math.floor((y - FILA0) / CELDA))
  for (let x = 0; x < ANCHO; x++) {
    const c = Math.min(COLUMNAS - 1, Math.floor(x / CELDA))
    const o = (y * ANCHO + x) * 4
    const [r, g, b] = celdas[f][c]
    pixeles[o] = r
    pixeles[o + 1] = g
    pixeles[o + 2] = b
    pixeles[o + 3] = 255
  }
}
writeFileSync(salida, escribirPng({ ancho: ANCHO, alto: ALTO, pixeles }))
console.log(`rio: ${COLUMNAS}x${FILAS} celdas de ${CELDA} px, filas ${FILA0} a ${FILA1}, semilla ${SEMILLA} -> ${salida}`)
