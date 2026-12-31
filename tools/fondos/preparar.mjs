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
//   --lejano          capa de ciudad lejana generada sobre magenta con bruma: quita el tinte rosa y
//                     la deja como silueta calida semitransparente (no usa --tolerancia)
//   --recortar=x0,x1  se queda solo con las columnas x0 a x1 de la imagen (para quitar casas partidas
//                     por los extremos); la imagen resultante es mas estrecha
//   --recortar=auto   igual, pero quitando solas las columnas de los extremos que quedan totalmente
//                     transparentes (por ejemplo, las que borraste a mano en Aseprite)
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
const LEJANO = flags.includes('--lejano')
const RECORTE_VALOR = (flags.find((x) => x.startsWith('--recortar=')) ?? '').split('=')[1]
const RECORTE_AUTO = RECORTE_VALOR === 'auto'
const RECORTE = RECORTE_VALOR && !RECORTE_AUTO ? RECORTE_VALOR.split(',').map(Number) : undefined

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

// Devuelve una copia con solo las columnas x0 (incluida) a x1 (excluida).
function recortar({ ancho, alto, pixeles }, x0, x1) {
  const nuevoAncho = x1 - x0
  const salida = Buffer.alloc(nuevoAncho * alto * 4)
  for (let y = 0; y < alto; y++) pixeles.copy(salida, y * nuevoAncho * 4, (y * ancho + x0) * 4, (y * ancho + x1) * 4)
  return { ancho: nuevoAncho, alto, pixeles: salida }
}

// Primera y ultima columna con algun pixel visible; se usa para quitar las franjas vacias de los extremos.
function columnasVisibles({ ancho, alto, pixeles }) {
  const hayPixel = (x) => {
    for (let y = 0; y < alto; y++) if (pixeles[(y * ancho + x) * 4 + 3] > 0) return true
    return false
  }
  let x0 = 0
  while (x0 < ancho && !hayPixel(x0)) x0++
  let x1 = ancho
  while (x1 > x0 && !hayPixel(x1 - 1)) x1--
  return [x0, x1]
}

// Capa lejana con bruma: el generador la mezcla con el magenta, asi que no se puede recortar como
// las demas. Se estima cuanta ciudad hay en cada pixel por su verde (en el magenta puro es casi 0)
// y se le da un tono calido que va de sombra a luz segun ese mismo valor.
function tenirLejano({ ancho, alto, pixeles }) {
  const mezcla = (a, b, k) => a + (b - a) * k
  for (let i = 0; i < ancho * alto; i++) {
    const o = i * 4
    const g = pixeles[o + 1]
    const opacidad = Math.max(0, Math.min(1, (g - 12) / 110))
    if (opacidad <= 0.02) {
      pixeles[o + 3] = 0
      continue
    }
    const luz = Math.max(0, Math.min(1, (g - 40) / 140))
    pixeles[o] = Math.round(mezcla(150, 232, luz))
    pixeles[o + 1] = Math.round(mezcla(100, 178, luz))
    pixeles[o + 2] = Math.round(mezcla(88, 132, luz))
    pixeles[o + 3] = Math.round(opacidad * 255)
  }
}

// Limpia el borde de los objetos recortados sobre magenta: en los pixeles cercanos al fondo
// transparente quita el tinte rosa (azul y rojo de mas respecto al verde) y baja su opacidad en
// proporcion, para que no quede un contorno rosado.
function limpiarMagenta({ ancho, alto, pixeles }) {
  const radio = 2
  const cerca = new Uint8Array(ancho * alto)
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (pixeles[(y * ancho + x) * 4 + 3]) continue
      for (let dy = -radio; dy <= radio; dy++) {
        for (let dx = -radio; dx <= radio; dx++) {
          const xx = x + dx
          const yy = y + dy
          if (xx >= 0 && yy >= 0 && xx < ancho && yy < alto) cerca[yy * ancho + xx] = 1
        }
      }
    }
  }
  for (let i = 0; i < ancho * alto; i++) {
    const o = i * 4
    if (!cerca[i] || !pixeles[o + 3]) continue
    const exceso = Math.min(pixeles[o], pixeles[o + 2]) - pixeles[o + 1]
    if (exceso <= 20) continue
    pixeles[o + 2] = Math.max(0, pixeles[o + 2] - exceso * 0.9)
    pixeles[o] = Math.max(0, pixeles[o] - exceso * 0.3)
    pixeles[o + 3] = Math.round(pixeles[o + 3] * Math.max(0, 1 - exceso / 140))
  }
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
  if (LEJANO) {
    tenirLejano(imagen)
  } else {
    quitarFondo(imagen)
    limpiarMagenta(imagen)
  }
  if (SIN_HUMO) quitarHumo(imagen)
  const camino = medirCamino(imagen)
  if (BORDES > 0) fundirBordes(imagen, BORDES)
  const [a0, a1] = RECORTE_AUTO ? columnasVisibles(imagen) : (RECORTE ?? [0, imagen.ancho])
  const final = a0 === 0 && a1 === imagen.ancho ? imagen : recortar(imagen, a0, a1)
  if (final !== imagen) console.log(`  recortado a las columnas ${a0} a ${a1} (ancho ${a1 - a0})`)
  writeFileSync(join(salida, nombre), escribirPng(final))
  const bajar = camino < 0 ? 'no se pudo medir' : `${(((camino - CAMINO_REFERENCIA) * ALTO_PANTALLA) / imagen.alto).toFixed(1)} px`
  console.log(`${nombre}: camino desde la fila ${camino} de ${imagen.alto}, bajar pies de aldeanos ${bajar}`)
}
