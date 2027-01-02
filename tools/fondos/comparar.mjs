// Compara dos imagenes pixel a pixel y guarda un PNG transparente con solo los pixeles que cambian
// en la segunda. Mantiene ancho, alto y coordenadas de la original, asi que se superpone encima.
//
//   node tools/fondos/comparar.mjs <base.png> <modificada.png> <salida.png> [--tolerancia=N]
//
// --tolerancia=N  diferencia maxima por canal (0 a 255) que se sigue considerando "igual". Por
//                 defecto 8, para absorber el ruido de compresion. Con 0 se marca cualquier cambio.
//
// Sirve para sacar capas de iluminacion (noche encendida menos noche apagada) sin IA. Solo funciona
// si las dos imagenes estan alineadas al pixel y la segunda solo anade cosas. El script avisa si
// las dimensiones no coinciden, si cambia casi toda la imagen o si un pequeno desplazamiento
// reduce mucho la diferencia (señal de desalineacion).
//
// Tambien se puede importar: compararImagenes(a, b, { tolerancia }).
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { leerPng, escribirPng } from './png.mjs'

const UMBRAL_MASIVO = 0.6
const DESPLAZAMIENTO_MAX = 3

function difiere(a, b, ia, ib, tolerancia) {
  return (
    Math.abs(a[ia] - b[ib]) > tolerancia ||
    Math.abs(a[ia + 1] - b[ib + 1]) > tolerancia ||
    Math.abs(a[ia + 2] - b[ib + 2]) > tolerancia ||
    Math.abs(a[ia + 3] - b[ib + 3]) > tolerancia
  )
}

// Devuelve { ancho, alto, pixeles, cambiados, caja } o lanza un Error si las dimensiones no coinciden.
export function compararImagenes(a, b, { tolerancia = 8 } = {}) {
  if (a.ancho !== b.ancho || a.alto !== b.alto) {
    throw new Error(`Dimensiones distintas: ${a.ancho}x${a.alto} frente a ${b.ancho}x${b.alto}. Hay que igualarlas antes de comparar.`)
  }
  const { ancho, alto } = a
  const pixeles = Buffer.alloc(ancho * alto * 4)
  let cambiados = 0
  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 4
      if (!difiere(a.pixeles, b.pixeles, i, i, tolerancia)) continue
      b.pixeles.copy(pixeles, i, i, i + 4)
      cambiados++
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  const caja = cambiados ? { x0, y0, x1, y1 } : undefined
  return { ancho, alto, pixeles, cambiados, caja }
}

// Cuenta los pixeles que cambian si se desplaza la segunda (dx, dy), muestreando para ir rapido.
function cambiadosConDesplazamiento(a, b, dx, dy, tolerancia) {
  const { ancho, alto } = a
  const paso = Math.max(1, Math.floor(Math.sqrt((ancho * alto) / 40000)))
  let total = 0
  let distintos = 0
  for (let y = 0; y < alto; y += paso) {
    for (let x = 0; x < ancho; x += paso) {
      const xb = x + dx
      const yb = y + dy
      if (xb < 0 || yb < 0 || xb >= ancho || yb >= alto) continue
      total++
      if (difiere(a.pixeles, b.pixeles, (y * ancho + x) * 4, (yb * ancho + xb) * 4, tolerancia)) distintos++
    }
  }
  return total ? distintos / total : 1
}

// Devuelve la lista de avisos sobre la calidad de la comparacion.
export function avisosDeComparacion(a, b, resultado, tolerancia) {
  const avisos = []
  const total = resultado.ancho * resultado.alto
  const fraccion = resultado.cambiados / total
  if (resultado.cambiados === 0) avisos.push('No hay ningun pixel distinto: las imagenes son iguales con esta tolerancia.')
  if (fraccion > UMBRAL_MASIVO) {
    avisos.push(`Cambia el ${(fraccion * 100).toFixed(1)}% de los pixeles: la segunda imagen parece rehecha entera, no solo ampliada. El resultado no sirve como capa.`)
  }
  if (resultado.cambiados > 0) {
    const sinMover = cambiadosConDesplazamiento(a, b, 0, 0, tolerancia)
    let mejor = { dx: 0, dy: 0, fraccion: sinMover }
    for (let dy = -DESPLAZAMIENTO_MAX; dy <= DESPLAZAMIENTO_MAX; dy++) {
      for (let dx = -DESPLAZAMIENTO_MAX; dx <= DESPLAZAMIENTO_MAX; dx++) {
        if (!dx && !dy) continue
        const f = cambiadosConDesplazamiento(a, b, dx, dy, tolerancia)
        if (f < mejor.fraccion) mejor = { dx, dy, fraccion: f }
      }
    }
    if (mejor.fraccion < sinMover * 0.6 && sinMover > 0.02) {
      avisos.push(
        `Posible desalineacion: desplazando la segunda (${mejor.dx}, ${mejor.dy}) px la diferencia baja de ${(sinMover * 100).toFixed(1)}% a ${(mejor.fraccion * 100).toFixed(1)}%. Alinea las imagenes antes de usar el resultado.`,
      )
    }
  }
  return avisos
}

function principal() {
  const args = process.argv.slice(2)
  const flags = args.filter((x) => x.startsWith('--'))
  const [base, modificada, salida] = args.filter((x) => !x.startsWith('--'))
  if (!base || !modificada || !salida) {
    console.error('Uso: node tools/fondos/comparar.mjs <base.png> <modificada.png> <salida.png> [--tolerancia=N]')
    process.exit(1)
  }
  const t = flags.find((x) => x.startsWith('--tolerancia='))
  const tolerancia = t ? Number(t.split('=')[1]) : 8
  if (!Number.isFinite(tolerancia) || tolerancia < 0 || tolerancia > 255) {
    console.error('--tolerancia debe estar entre 0 y 255.')
    process.exit(1)
  }
  const a = leerPng(readFileSync(base))
  const b = leerPng(readFileSync(modificada))
  let resultado
  try {
    resultado = compararImagenes(a, b, { tolerancia })
  } catch (e) {
    console.error(e.message)
    process.exit(2)
  }
  writeFileSync(salida, escribirPng(resultado))
  const total = resultado.ancho * resultado.alto
  console.log(`${resultado.ancho}x${resultado.alto}, tolerancia ${tolerancia}: ${resultado.cambiados} pixeles distintos (${((resultado.cambiados / total) * 100).toFixed(2)}%)`)
  if (resultado.caja) {
    const { x0, y0, x1, y1 } = resultado.caja
    console.log(`zona modificada: x ${x0}..${x1}, y ${y0}..${y1}`)
  }
  avisosDeComparacion(a, b, resultado, tolerancia).forEach((s) => console.log('AVISO: ' + s))
  console.log('guardado: ' + salida)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal()
