// Prepara fondos de escenario para el juego: quita el cielo plano, el humo dibujado y funde los
// bordes para encadenarlos. Tambien mide donde empieza el camino. Sin dependencias.
//
// Uso:
//   node tools/fondos/preparar.mjs <carpetaEntrada> <carpetaSalida> [opciones]
//
// Opciones:
//   --tolerancia=14   cuanto se parece un pixel al cielo plano para quitarlo (0 a 60)
//   --sin-humo        borra tambien el humo dibujado sobre los tejados
//   --humo-hasta=545  fila (de la imagen) por debajo de la cual no se busca humo
//   --bordes=300      funde los bordes izquierdo y derecho en ese ancho (px de la imagen)
//
// Cada imagen de la carpeta de entrada sale con el mismo nombre en la carpeta de salida, con el
// cielo transparente, y se imprime la fila donde empieza el camino (ver README.md).
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { leerPng, escribirPng } from './png.mjs'

const [entrada, salida, ...flags] = process.argv.slice(2)
if (!entrada || !salida) {
  console.error('Uso: node tools/fondos/preparar.mjs <carpetaEntrada> <carpetaSalida> [--sin-humo] [--bordes=300] [--tolerancia=14]')
  process.exit(1)
}

const opcion = (nombre, porDefecto) => {
  const f = flags.find((x) => x.startsWith(`--${nombre}=`))
  return f ? Number(f.split('=')[1]) : porDefecto
}
const TOLERANCIA = opcion('tolerancia', 14)
const SIN_HUMO = flags.includes('--sin-humo')
const HUMO_HASTA = opcion('humo-hasta', 545)
const BORDES = opcion('bordes', 0)

// Fila del camino en la ciudad original (de 896): referencia para calcular cuanto bajar los pies
// de los aldeanos en cada fondo.
const CAMINO_REFERENCIA = 704
const ALTO_PANTALLA = 440

const suave = (t) => {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

// Quita el cielo plano: gris uniforme, o magenta puro si el fondo viene ya recortado a color.
function quitarFondo({ ancho, alto, pixeles }) {
  let sr = 0
  let sg = 0
  let sb = 0
  let n = 0
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 4
      sr += pixeles[o]
      sg += pixeles[o + 1]
      sb += pixeles[o + 2]
      n++
    }
  }
  const ref = [sr / n, sg / n, sb / n]
  const parecido = (o) =>
    Math.abs(pixeles[o] - ref[0]) <= TOLERANCIA &&
    Math.abs(pixeles[o + 1] - ref[1]) <= TOLERANCIA &&
    Math.abs(pixeles[o + 2] - ref[2]) <= TOLERANCIA
  const fondo = new Uint8Array(ancho * alto)
  const pila = []
  for (let x = 0; x < ancho; x++) pila.push(x)
  while (pila.length) {
    const i = pila.pop()
    if (fondo[i] || !parecido(i * 4)) continue
    fondo[i] = 1
    const x = i % ancho
    const y = (i / ancho) | 0
    if (x > 0) pila.push(i - 1)
    if (x < ancho - 1) pila.push(i + 1)
    if (y > 0) pila.push(i - ancho)
    if (y < alto - 1) pila.push(i + ancho)
  }
  const magenta = ref[0] > 200 && ref[1] < 60 && ref[2] > 200
  if (magenta) {
    for (let i = 0; i < ancho * alto; i++) {
      const o = i * 4
      if (pixeles[o] - pixeles[o + 1] > 45 && pixeles[o + 2] - pixeles[o + 1] > 45) fondo[i] = 1
    }
  }
  for (let i = 0; i < ancho * alto; i++) if (fondo[i]) pixeles[i * 4 + 3] = 0
}

// Borra el humo dibujado: pixeles claros y poco saturados por encima de los tejados, ensanchados
// 3 pixeles para llevarse el borde. Solo mira por encima de HUMO_HASTA para no tocar toldos.
function quitarHumo({ ancho, alto, pixeles }) {
  let marca = new Uint8Array(ancho * alto)
  for (let y = 0; y < Math.min(HUMO_HASTA, alto); y++) {
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 4
      if (!pixeles[o + 3]) continue
      const mx = Math.max(pixeles[o], pixeles[o + 1], pixeles[o + 2])
      const mn = Math.min(pixeles[o], pixeles[o + 1], pixeles[o + 2])
      if (mx >= 150 && mx - mn <= 34) marca[y * ancho + x] = 1
    }
  }
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const siguiente = new Uint8Array(ancho * alto)
    for (let y = 1; y < alto - 1; y++) {
      for (let x = 1; x < ancho - 1; x++) {
        const i = y * ancho + x
        if (marca[i] || marca[i - 1] || marca[i + 1] || marca[i - ancho] || marca[i + ancho]) siguiente[i] = 1
      }
    }
    marca = siguiente
  }
  for (let y = 0; y < Math.min(HUMO_HASTA, alto); y++) {
    for (let x = 0; x < ancho; x++) if (marca[y * ancho + x]) pixeles[(y * ancho + x) * 4 + 3] = 0
  }
}

// El fondo que entra aparece poco a poco por la izquierda y el que sale se apaga en su mitad
// derecha, de modo que el borde de la imagen nunca queda a la vista.
function fundirBordes({ ancho, alto, pixeles }, f) {
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 4
      if (!pixeles[o + 3]) continue
      let k = 1
      if (x < f) k *= suave(x / f)
      if (x > ancho - f) k *= 1 - suave(((x - (ancho - f)) / f - 0.5) / 0.5)
      pixeles[o + 3] = Math.round(pixeles[o + 3] * k)
    }
  }
}

// Fila donde empieza el camino: la primera a partir de la cual la tierra anaranjada ocupa casi
// todo el ancho en las 60 filas siguientes.
function medirCamino({ ancho, alto, pixeles }) {
  const tierra = []
  for (let y = 0; y < alto; y++) {
    let n = 0
    let total = 0
    for (let x = 0; x < ancho; x++) {
      const o = (y * ancho + x) * 4
      if (!pixeles[o + 3]) continue
      total++
      const r = pixeles[o]
      const g = pixeles[o + 1]
      const b = pixeles[o + 2]
      if (r > g && g > b && r - b > 60 && r > 95) n++
    }
    tierra.push(total ? n / total : 0)
  }
  for (let y = Math.floor(alto * 0.55); y < alto - 60; y++) {
    let c = 0
    for (let k = 0; k < 60; k++) if (tierra[y + k] > 0.85) c++
    if (c >= 54) return y
  }
  return -1
}

mkdirSync(salida, { recursive: true })
for (const nombre of readdirSync(entrada).filter((f) => /\.png$/i.test(f)).sort()) {
  const imagen = leerPng(readFileSync(join(entrada, nombre)))
  quitarFondo(imagen)
  if (SIN_HUMO) quitarHumo(imagen)
  const camino = medirCamino(imagen)
  if (BORDES > 0) fundirBordes(imagen, BORDES)
  writeFileSync(join(salida, nombre), escribirPng(imagen))
  const bajar = camino < 0 ? 'no se pudo medir' : `${(((camino - CAMINO_REFERENCIA) * ALTO_PANTALLA) / imagen.alto).toFixed(1)} px`
  console.log(`${nombre}: camino desde la fila ${camino} de ${imagen.alto}, bajar pies de aldeanos ${bajar}`)
}
