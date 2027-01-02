// Recorta los sprites sueltos de una imagen con varios elementos y los guarda como PNG
// independientes y transparentes, sin margen vacio y sin tocar los colores.
//
//   Listar:    node tools/fondos/extraer.mjs <hoja.png> --listar [--previa=<png>] [--union=N] [--minimo=N]
//   Extraer:   node tools/fondos/extraer.mjs <hoja.png> --salida=<carpeta> (--todos | --fila=N | --elementos=1,3,5)
//                                            [--nombres=a,b,c | --prefijo=x] [--limpiar] [--sobrescribir]
//
// --listar      numera los elementos en orden de lectura (filas de arriba a abajo, izquierda a derecha),
//               muestra su caja y tamano y avisa si la separacion es dudosa. Con --previa guarda una
//               copia de la hoja con cada elemento enmarcado y numerado, para revisarla a ojo.
// --union=N     los trozos separados por hasta N pixeles cuentan como un solo elemento (por defecto 0)
// --minimo=N    descarta los elementos con menos de N pixeles (por defecto 4)
// --alfa=N      con fondo transparente, ignora los pixeles con alfa menor o igual que N (0 a 255, por defecto 0).
//               Sirve cuando hay ruido casi invisible entre sprites que los une; esos pixeles se pierden en el recorte.
// --nombres     nombres de los archivos, en el orden de la seleccion (sin .png)
// --prefijo     si no hay nombres, los archivos se llaman <prefijo>-<numero>
// --limpiar     si el fondo es magenta, quita el tinte rosa del borde (mismo proceso que preparar.mjs)
// --sobrescribir  permite reemplazar archivos que ya existan; por defecto se para si existen
//
// Fondo: se detecta por las esquinas (transparente, magenta del generador o un color plano). Solo PNG;
// para WebP u otros formatos convertir antes con ffmpeg (ver la skill hoja-de-sprites).
// Solo se escribe en la carpeta de salida; la imagen original no se toca.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, basename, extname } from 'node:path'
import { leerPng, escribirPng } from './png.mjs'
import { limpiarMagenta } from './fondo.mjs'
import { detectarFondo, encontrarElementos, avisosDeSeparacion } from './componentes.mjs'

const args = process.argv.slice(2)
const entrada = args.find((x) => !x.startsWith('--'))
const opcion = (nombre) => {
  const a = args.find((x) => x.startsWith(`--${nombre}=`))
  return a ? a.slice(nombre.length + 3) : undefined
}
const tiene = (nombre) => args.includes(`--${nombre}`)

function salirConError(texto, codigo = 1) {
  console.error(texto)
  process.exit(codigo)
}

if (!entrada) salirConError('Uso: node tools/fondos/extraer.mjs <hoja.png> --listar | --salida=<carpeta> (--todos | --fila=N | --elementos=1,3)')
if (extname(entrada).toLowerCase() !== '.png') salirConError('Solo se admite PNG. Convierte antes la imagen con ffmpeg.')

const imagen = leerPng(readFileSync(entrada))
const fondo = detectarFondo(imagen, 12, Number(opcion('alfa') ?? 0))
if (!fondo) salirConError('No se reconoce el fondo: las esquinas no son transparentes, magenta ni de un mismo color plano.', 2)
const union = Number(opcion('union') ?? 0)
const minimo = Number(opcion('minimo') ?? 4)
const { elementos, etiquetas } = encontrarElementos(imagen, fondo.esFondo, { union, minimo })

// Fuente 3x5 de digitos para numerar la vista previa.
const DIGITOS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
}

function guardarPrevia(ruta) {
  const factor = Math.max(1, Math.min(4, Math.floor(900 / imagen.ancho)))
  const W = imagen.ancho * factor
  const H = imagen.alto * factor
  const out = Buffer.alloc(W * H * 4)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const s = (Math.floor(y / factor) * imagen.ancho + Math.floor(x / factor)) * 4
      const o = (y * W + x) * 4
      const a = imagen.pixeles[s + 3] / 255
      // Sobre un gris a cuadros para ver la transparencia.
      const base = ((Math.floor(x / 8) + Math.floor(y / 8)) & 1) === 0 ? 70 : 100
      for (let c = 0; c < 3; c++) out[o + c] = Math.round(imagen.pixeles[s + c] * a + base * (1 - a))
      out[o + 3] = 255
    }
  }
  const punto = (x, y, color) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return
    const o = (y * W + x) * 4
    out[o] = color[0]
    out[o + 1] = color[1]
    out[o + 2] = color[2]
  }
  elementos.forEach((e) => {
    const color = e.fila % 2 ? [0, 255, 0] : [255, 255, 0]
    const x0 = e.x0 * factor
    const y0 = e.y0 * factor
    const x1 = (e.x1 + 1) * factor - 1
    const y1 = (e.y1 + 1) * factor - 1
    for (let x = x0; x <= x1; x++) (punto(x, y0, color), punto(x, y1, color))
    for (let y = y0; y <= y1; y++) (punto(x0, y, color), punto(x1, y, color))
    // Numero en una etiqueta oscura sobre la esquina superior izquierda, dentro de la caja.
    const texto = String(e.numero)
    const escala = Math.max(2, factor)
    const anchoTexto = texto.length * 4 * escala + escala
    for (let y = 0; y < 7 * escala; y++) for (let x = 0; x < anchoTexto; x++) punto(x0 + x, y0 + y, [0, 0, 0])
    texto.split('').forEach((d, k) => {
      for (let fy = 0; fy < 5; fy++) {
        for (let fx = 0; fx < 3; fx++) {
          if (DIGITOS[d][fy * 3 + fx] !== '1') continue
          for (let sy = 0; sy < escala; sy++) for (let sx = 0; sx < escala; sx++) punto(x0 + escala + (k * 4 + fx) * escala + sx, y0 + escala + fy * escala + sy, color)
        }
      }
    })
  })
  writeFileSync(ruta, escribirPng({ ancho: W, alto: H, pixeles: out }))
}

function listar() {
  console.log(`${basename(entrada)}: ${imagen.ancho}x${imagen.alto}, fondo ${fondo.tipo}, union ${union}, minimo ${minimo}`)
  console.log(`${elementos.length} elementos en ${new Set(elementos.map((e) => e.fila)).size} filas`)
  elementos.forEach((e) => console.log(`  n${e.numero}  fila ${e.fila}  x ${e.x0}..${e.x1}  y ${e.y0}..${e.y1}  ${e.ancho}x${e.alto}  area ${e.area}`))
  const avisos = avisosDeSeparacion(elementos, { union })
  avisos.forEach((a) => console.log('AVISO: ' + a))
  if (avisos.length) console.log('Hay dudas en la separacion: conviene confirmar con el usuario antes de extraer.')
  const previa = opcion('previa')
  if (previa) {
    guardarPrevia(previa)
    console.log('vista previa: ' + previa)
  }
}

function recortar(e) {
  const out = Buffer.alloc(e.ancho * e.alto * 4)
  for (let y = 0; y < e.alto; y++) {
    for (let x = 0; x < e.ancho; x++) {
      const i = (e.y0 + y) * imagen.ancho + e.x0 + x
      if (etiquetas[i] !== e.id) continue
      imagen.pixeles.copy(out, (y * e.ancho + x) * 4, i * 4, i * 4 + 4)
    }
  }
  const recorte = { ancho: e.ancho, alto: e.alto, pixeles: out }
  if (tiene('limpiar')) {
    if (fondo.tipo === 'magenta') limpiarMagenta(recorte)
    else console.warn('AVISO: --limpiar solo actua sobre fondo magenta; se ignora.')
  }
  return recorte
}

function extraer() {
  const carpeta = opcion('salida')
  if (!carpeta) salirConError('Falta --salida=<carpeta>.')
  let elegidos
  if (tiene('todos')) elegidos = elementos
  else if (opcion('fila')) elegidos = elementos.filter((e) => e.fila === Number(opcion('fila')))
  else if (opcion('elementos')) {
    const numeros = opcion('elementos').split(',').map(Number)
    const faltan = numeros.filter((n) => !elementos.some((e) => e.numero === n))
    if (faltan.length) salirConError(`No existen los elementos: ${faltan.join(', ')}. Hay ${elementos.length}. Usa --listar.`)
    elegidos = numeros.map((n) => elementos.find((e) => e.numero === n))
  } else salirConError('Indica que extraer: --todos, --fila=N o --elementos=1,3,5.')
  if (!elegidos.length) salirConError('La seleccion no contiene ningun elemento.')
  const nombres = opcion('nombres')?.split(',')
  if (nombres && nombres.length !== elegidos.length) salirConError(`Hay ${elegidos.length} elementos y ${nombres.length} nombres.`)
  const prefijo = opcion('prefijo') ?? basename(entrada, '.png')
  const destinos = elegidos.map((e, k) => join(carpeta, `${nombres ? nombres[k] : `${prefijo}-${e.numero}`}.png`))
  if (new Set(destinos).size !== destinos.length) salirConError('Hay nombres repetidos.')
  const existentes = destinos.filter((d) => existsSync(d))
  if (existentes.length && !tiene('sobrescribir')) salirConError(`Ya existen y no se sobrescriben sin --sobrescribir:\n  ${existentes.join('\n  ')}`, 3)
  mkdirSync(carpeta, { recursive: true })
  elegidos.forEach((e, k) => {
    const recorte = recortar(e)
    writeFileSync(destinos[k], escribirPng(recorte))
    console.log(`n${e.numero} -> ${destinos[k]}  (${recorte.ancho}x${recorte.alto})`)
  })
  avisosDeSeparacion(elegidos, { union }).forEach((a) => console.log('AVISO: ' + a))
}

if (tiene('listar')) listar()
else extraer()
