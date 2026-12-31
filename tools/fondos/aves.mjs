// Corta la hoja de aves del generador de imagenes en hojas de sprites listas para el juego.
//
//   node tools/fondos/aves.mjs <hoja.png> <carpetaSalida>
//
// La hoja trae tres filas de especies (gorrion, paloma, gaviota) sobre magenta, con 24 dibujos por
// fila en cinco grupos: parado (4), caminar (6), despegar (4), volar (6) y aterrizar (4). Los dibujos
// no estan en una cuadricula, asi que se buscan uno a uno (por manchas) y se colocan en celdas
// iguales con el centro de masa del pajaro en el centro de la celda. Asi no tiemblan al animarse ni
// al pasar de una animacion a otra.
//
// Salida: una hoja por especie (6 columnas, una fila por animacion) y los numeros que hay que copiar
// a src/game/loaders/birdAssets.ts.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { leerPng, escribirPng } from './png.mjs'

const ESPECIES = ['gorrion', 'paloma', 'gaviota']
const GRUPOS = [
  { nombre: 'idle', frames: 4 },
  { nombre: 'walk', frames: 6 },
  { nombre: 'takeoff', frames: 4 },
  { nombre: 'fly', frames: 6 },
  { nombre: 'land', frames: 4 },
]
const COLUMNAS = 6
const AREA_MINIMA = 150
const JUNTAR = 0

const [, , entrada, salida] = process.argv
if (!entrada || !salida) {
  console.error('Uso: node tools/fondos/aves.mjs <hoja.png> <carpetaSalida>')
  process.exit(1)
}

const hoja = leerPng(readFileSync(entrada))
const { ancho: W, alto: H, pixeles: px } = hoja

// Magenta del generador: rojo y azul altos y verde bajo.
const esFondo = (i) => px[i * 4] >= 185 && px[i * 4 + 2] >= 165 && px[i * 4 + 1] <= 125

// 1. Mancha de cada pajaro: las partes separadas por menos de JUNTAR pixeles cuentan como una.
const dilatado = new Uint8Array(W * H)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (esFondo(y * W + x)) continue
    for (let dy = -JUNTAR; dy <= JUNTAR; dy++) {
      for (let dx = -JUNTAR; dx <= JUNTAR; dx++) {
        const xx = x + dx
        const yy = y + dy
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) dilatado[yy * W + xx] = 1
      }
    }
  }
}
const etiqueta = new Int32Array(W * H).fill(-1)
const manchas = []
for (let inicio = 0; inicio < W * H; inicio++) {
  if (!dilatado[inicio] || etiqueta[inicio] !== -1) continue
  const id = manchas.length
  const pila = [inicio]
  etiqueta[inicio] = id
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  while (pila.length) {
    const p = pila.pop()
    const x = p % W
    const y = (p - x) / W
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx
        const yy = y + dy
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue
        const q = yy * W + xx
        if (dilatado[q] && etiqueta[q] === -1) {
          etiqueta[q] = id
          pila.push(q)
        }
      }
    }
  }
  manchas.push({ id, x0, y0, x1, y1 })
}

// 2. Recorta cada mancha con solo sus pixeles de pajaro y quita el borde rosado.
function recortar(m) {
  const w = m.x1 - m.x0 + 1
  const h = m.y1 - m.y0 + 1
  const out = Buffer.alloc(w * h * 4)
  let area = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (m.y0 + y) * W + m.x0 + x
      if (etiqueta[i] !== m.id || esFondo(i)) continue
      px.copy(out, (y * w + x) * 4, i * 4, i * 4 + 4)
      area++
    }
  }
  return { w, h, px: out, area }
}

function quitarRosa(f) {
  const { w, h, px: d } = f
  const transparente = (x, y) => x < 0 || y < 0 || x >= w || y >= h || d[(y * w + x) * 4 + 3] === 0
  for (let pasada = 0; pasada < 2; pasada++) {
    const borrar = []
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        if (d[i + 3] === 0) continue
        const rosa = Math.min(d[i] - d[i + 1], d[i + 2] - d[i + 1])
        if (rosa < 40) continue
        let cerca = false
        for (let dy = -1; dy <= 1 && !cerca; dy++) for (let dx = -1; dx <= 1; dx++) if (transparente(x + dx, y + dy)) cerca = true
        if (cerca) borrar.push(i)
      }
    }
    borrar.forEach((i) => (d[i + 3] = 0))
  }
}

// Mide un recorte: centro de masa, base y posicion en la hoja (x0, y0 de su esquina).
function medir(f, x0, y0) {
  let sx = 0, sy = 0, n = 0, base = 0
  for (let y = 0; y < f.h; y++) {
    for (let x = 0; x < f.w; x++) {
      if (f.px[(y * f.w + x) * 4 + 3] === 0) continue
      sx += x
      sy += y
      n++
      if (y > base) base = y
    }
  }
  return { cx: x0 + f.w / 2, cy: y0 + f.h / 2, f, com: { x: sx / n, y: sy / n }, base }
}

// Parte un dibujo en dos por la columna menos ocupada de su zona central (dos fotogramas pegados).
function partir(d) {
  const { f } = d
  let mejor = Math.floor(f.w / 2)
  let menos = Infinity
  for (let x = Math.floor(f.w * 0.35); x <= Math.ceil(f.w * 0.65); x++) {
    let n = 0
    for (let y = 0; y < f.h; y++) if (f.px[(y * f.w + x) * 4 + 3] !== 0) n++
    if (n < menos) {
      menos = n
      mejor = x
    }
  }
  const trozo = (a, b) => {
    const w = b - a
    const px2 = Buffer.alloc(w * f.h * 4)
    for (let y = 0; y < f.h; y++) f.px.copy(px2, y * w * 4, (y * f.w + a) * 4, (y * f.w + b) * 4)
    // Ajusta a lo que ocupa de verdad.
    let y0 = f.h, y1 = 0, x0 = w, x1 = 0
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < w; x++) {
        if (px2[(y * w + x) * 4 + 3] === 0) continue
        if (y < y0) y0 = y
        if (y > y1) y1 = y
        if (x < x0) x0 = x
        if (x > x1) x1 = x
      }
    }
    const nw = x1 - x0 + 1
    const nh = y1 - y0 + 1
    const px3 = Buffer.alloc(nw * nh * 4)
    for (let y = 0; y < nh; y++) px2.copy(px3, y * nw * 4, ((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + nw) * 4)
    return { w: nw, h: nh, px: px3 }
  }
  const izq = trozo(0, mejor)
  const der = trozo(mejor, f.w)
  const origenX = d.cx - f.w / 2
  const origenY = d.cy - f.h / 2
  return [medir(izq, origenX, origenY), medir(der, origenX + mejor, origenY)]
}

const dibujos = manchas
  .map((m) => ({ m, f: recortar(m) }))
  .filter(({ f }) => f.area >= AREA_MINIMA)
  .map(({ m, f }) => {
    quitarRosa(f)
    return medir(f, m.x0, m.y0)
  })

// 3. Filas de especies: se agrupan por altura y solo valen las tres primeras.
dibujos.sort((a, b) => a.cy - b.cy)
const filas = []
dibujos.forEach((d) => {
  const ultima = filas[filas.length - 1]
  if (ultima && Math.abs(d.cy - ultima.media) < 70) {
    ultima.items.push(d)
    ultima.media = ultima.items.reduce((s, i) => s + i.cy, 0) / ultima.items.length
  } else filas.push({ media: d.cy, items: [d] })
})
const esperados = GRUPOS.reduce((s, g) => s + g.frames, 0)
console.log('filas encontradas:', filas.map((f) => f.items.length).join(', '))
const especies = filas.slice(0, ESPECIES.length)
especies.forEach((fila, k) => {
  while (fila.items.length < esperados) {
    const ancho = fila.items.map((i) => i.f.w).sort((a, b) => a - b)
    const mediana = ancho[Math.floor(ancho.length / 2)]
    const grande = fila.items.reduce((a, b) => (b.f.w > a.f.w ? b : a))
    if (grande.f.w < mediana * 1.5) break
    fila.items.splice(fila.items.indexOf(grande), 1, ...partir(grande))
    console.log(`  ${ESPECIES[k]}: separado un dibujo pegado de ${grande.f.w} px`)
  }
  if (fila.items.length !== esperados) {
    console.error(`La fila de ${ESPECIES[k]} tiene ${fila.items.length} dibujos y se esperaban ${esperados}. Revisa la hoja.`)
    process.exit(1)
  }
  fila.items.sort((a, b) => a.cx - b.cx)
})

// 4. Una celda comun para todos: el centro de masa va al centro.
let mitadW = 0
let mitadH = 0
especies.forEach((fila) =>
  fila.items.forEach(({ f, com }) => {
    mitadW = Math.max(mitadW, com.x + 1, f.w - com.x)
    mitadH = Math.max(mitadH, com.y + 1, f.h - com.y)
  }),
)
const celdaW = Math.ceil(mitadW) * 2
const celdaH = Math.ceil(mitadH) * 2
console.log(`celda ${celdaW}x${celdaH}`)

mkdirSync(salida, { recursive: true })
especies.forEach((fila, k) => {
  const hojaAncho = celdaW * COLUMNAS
  const hojaAlto = celdaH * GRUPOS.length
  const out = Buffer.alloc(hojaAncho * hojaAlto * 4)
  let indice = 0
  const pies = []
  GRUPOS.forEach((grupo, filaGrupo) => {
    for (let c = 0; c < grupo.frames; c++) {
      const { f, com, base } = fila.items[indice++]
      const ox = c * celdaW + Math.round(celdaW / 2 - com.x)
      const oy = filaGrupo * celdaH + Math.round(celdaH / 2 - com.y)
      for (let y = 0; y < f.h; y++) {
        for (let x = 0; x < f.w; x++) {
          const s = (y * f.w + x) * 4
          if (f.px[s + 3] === 0) continue
          f.px.copy(out, ((oy + y) * hojaAncho + ox + x) * 4, s, s + 4)
        }
      }
      if (grupo.nombre === 'idle' || grupo.nombre === 'walk') pies.push(base - com.y)
    }
  })
  const media = pies.reduce((s, v) => s + v, 0) / pies.length
  writeFileSync(join(salida, `${ESPECIES[k]}.png`), escribirPng({ ancho: hojaAncho, alto: hojaAlto, pixeles: out }))
  console.log(`${ESPECIES[k]}: pies a ${media.toFixed(1)} px bajo el centro de la celda`)
})
