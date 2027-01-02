// Inventario de assets graficos: escanea carpetas (tambien fuera del proyecto), lee formato,
// dimensiones y fotogramas de la cabecera de cada archivo, clasifica y guarda un indice JSON que
// se puede actualizar y consultar. SOLO LEE: nunca mueve, renombra, modifica ni borra los originales.
// Unico archivo que escribe: el indice (por defecto tools/inventario/indice.json, ignorado por git).
//
//   node tools/inventario/inventario.mjs escanear <carpeta> [<carpeta> ...] [--forzar] [--indice=<json>]
//   node tools/inventario/inventario.mjs buscar [texto] [--etiqueta=x] [--tipo=x] [--formato=x]
//        [--min-ancho=N] [--max-ancho=N] [--min-alto=N] [--max-alto=N] [--frames=N] [--carpeta=texto]
//        [--limite=N] [--indice=<json>]
//   node tools/inventario/inventario.mjs duplicados [--indice=<json>]
//   node tools/inventario/inventario.mjs resumen [--indice=<json>]
//
// escanear es incremental: un archivo con el mismo tamano y fecha no se vuelve a leer. Los archivos
// --forzar relee todo (util si cambian las reglas de clasificacion). Los archivos que ya no existen dentro de las carpetas escaneadas se quitan del indice.
//
// Clasificacion (heuristica, no reconoce el contenido de la imagen):
//   tipo       imagen | spritesheet | animacion | aseprite
//   etiquetas  escenario, personaje, enemigo, obstaculo, efecto, ave, ui; salen de palabras del nombre
//              y de la ruta DENTRO de la carpeta escaneada (no del nombre de la carpeta raiz).
// buscar [texto] y --carpeta miran la ruta dentro de la carpeta escaneada (no el nombre de la raiz).
// Duplicados: mismo contenido exacto (hash SHA-1 del archivo). Dos imagenes iguales pero guardadas en
// formatos distintos no se detectan.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join, resolve, relative, extname, basename, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const INDICE_POR_DEFECTO = join(AQUI, 'indice.json')
const EXTENSIONES = new Set(['.png', '.webp', '.gif', '.jpg', '.jpeg', '.svg', '.aseprite', '.ase'])
const IGNORAR = new Set(['node_modules', '.git', 'dist', '.vite'])

// ---------- Lectura de cabeceras ----------

function leerPng(b) {
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return undefined
  let frames = 1
  let p = 8
  while (p + 8 <= b.length) {
    const len = b.readUInt32BE(p)
    const tipo = b.toString('latin1', p + 4, p + 8)
    if (tipo === 'acTL') frames = b.readUInt32BE(p + 8)
    if (tipo === 'IDAT') break
    p += 12 + len
  }
  return { formato: 'png', ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), frames }
}

function leerWebp(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return undefined
  const tipo = b.toString('latin1', 12, 16)
  let ancho, alto
  let frames = 1
  if (tipo === 'VP8X') {
    ancho = 1 + b.readUIntLE(24, 3)
    alto = 1 + b.readUIntLE(27, 3)
    let p = 12
    let anmf = 0
    while (p + 8 <= b.length) {
      const nombre = b.toString('latin1', p, p + 4)
      if (nombre === 'ANMF') anmf++
      p += 8 + b.readUInt32LE(p + 4) + (b.readUInt32LE(p + 4) & 1)
    }
    if (anmf) frames = anmf
  } else if (tipo === 'VP8 ') {
    ancho = b.readUInt16LE(26) & 0x3fff
    alto = b.readUInt16LE(28) & 0x3fff
  } else if (tipo === 'VP8L') {
    const v = b.readUInt32LE(21)
    ancho = (v & 0x3fff) + 1
    alto = ((v >> 14) & 0x3fff) + 1
  } else return undefined
  return { formato: 'webp', ancho, alto, frames }
}

function leerGif(b) {
  if (b.length < 10 || !b.toString('latin1', 0, 3).startsWith('GIF')) return undefined
  let frames = 0
  for (let i = 0; i < b.length - 3; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 0x04) frames++
  return { formato: 'gif', ancho: b.readUInt16LE(6), alto: b.readUInt16LE(8), frames: Math.max(1, frames) }
}

function leerJpeg(b) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return undefined
  let p = 2
  while (p + 9 < b.length) {
    if (b[p] !== 0xff) {
      p++
      continue
    }
    const m = b[p + 1]
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { formato: 'jpeg', alto: b.readUInt16BE(p + 5), ancho: b.readUInt16BE(p + 7), frames: 1 }
    }
    p += 2 + b.readUInt16BE(p + 2)
  }
  return { formato: 'jpeg', frames: 1 }
}

function leerAseprite(b) {
  if (b.length < 14 || b.readUInt16LE(4) !== 0xa5e0) return undefined
  return { formato: 'aseprite', frames: b.readUInt16LE(6), ancho: b.readUInt16LE(8), alto: b.readUInt16LE(10) }
}

function leerCabecera(b, ext) {
  try {
    if (ext === '.png') return leerPng(b)
    if (ext === '.webp') return leerWebp(b)
    if (ext === '.gif') return leerGif(b)
    if (ext === '.jpg' || ext === '.jpeg') return leerJpeg(b)
    if (ext === '.aseprite' || ext === '.ase') return leerAseprite(b)
    if (ext === '.svg') return { formato: 'svg', frames: 1 }
  } catch {
    return undefined
  }
  return undefined
}

// ---------- Clasificacion ----------

const PALABRAS = {
  escenario: ['fondo', 'bg', 'background', 'escenario', 'scene', 'forest', 'bosque', 'ciudad', 'city', 'parallax', 'layer', 'capa', 'nieve', 'noche', 'night', 'cielo', 'sky', 'suelo', 'ground'],
  personaje: ['lady', 'perro', 'dog', 'character', 'personaje', 'skin', 'muna', 'player', 'husky', 'pug'],
  enemigo: ['enemy', 'enemigo', 'boss', 'jefe', 'murcielago', 'bat', 'aldeano', 'monster'],
  obstaculo: ['obstacle', 'obstaculo', 'rock', 'piedra', 'caja', 'box', 'cono', 'cactus', 'valla', 'fence'],
  efecto: ['effect', 'efecto', 'fx', 'particle', 'particula', 'rain', 'lluvia', 'smoke', 'humo', 'light', 'luz', 'explosion', 'glow', 'brillo', 'sparkle'],
  ave: ['bird', 'ave', 'gorrion', 'paloma', 'gaviota', 'pajaro'],
  ui: ['ui', 'icon', 'icono', 'btn', 'button', 'boton', 'hud', 'corazon', 'heart', 'coin', 'moneda', 'hueso', 'bone'],
}

const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function etiquetar(rutaRelativa) {
  const base = sinAcentos(rutaRelativa).split(/[^a-z0-9]+/).filter(Boolean)
  const trozos = [...base, ...base.filter((t) => t.length > 3 && t.endsWith('s')).map((t) => t.slice(0, -1))]
  return Object.entries(PALABRAS)
    .filter(([, palabras]) => palabras.some((p) => trozos.includes(p)))
    .map(([etiqueta]) => etiqueta)
}

function clasificar(cabecera, nombre) {
  if (cabecera.formato === 'aseprite') return 'aseprite'
  if ((cabecera.frames ?? 1) > 1) return 'animacion'
  const n = sinAcentos(nombre)
  const { ancho, alto } = cabecera
  const pareceHoja = /(sheet|hoja|sprites?|atlas|frames?)/.test(n) || (ancho && alto && ancho / alto >= 3 && alto <= 512)
  return pareceHoja ? 'spritesheet' : 'imagen'
}

// ---------- Indice ----------

function cargarIndice(ruta) {
  if (!existsSync(ruta)) return { version: 1, raices: [], archivos: {} }
  return JSON.parse(readFileSync(ruta, 'utf8'))
}

function guardarIndice(ruta, indice) {
  mkdirSync(dirname(ruta), { recursive: true })
  writeFileSync(ruta, JSON.stringify(indice, null, 1))
}

function* recorrer(carpeta) {
  for (const e of readdirSync(carpeta, { withFileTypes: true })) {
    if (IGNORAR.has(e.name)) continue
    const ruta = join(carpeta, e.name)
    if (e.isDirectory()) yield* recorrer(ruta)
    else if (EXTENSIONES.has(extname(e.name).toLowerCase())) yield ruta
  }
}

function escanear(carpetas, rutaIndice, forzar) {
  const indice = cargarIndice(rutaIndice)
  const raices = carpetas.map((c) => resolve(c))
  raices.forEach((r) => {
    if (!existsSync(r) || !statSync(r).isDirectory()) throw new Error(`No es una carpeta: ${r}`)
  })
  let nuevos = 0, actualizados = 0, iguales = 0, ilegibles = 0
  const vistos = new Set()
  for (const raiz of raices) {
    for (const ruta of recorrer(raiz)) {
      vistos.add(ruta)
      const st = statSync(ruta)
      const previo = indice.archivos[ruta]
      if (!forzar && previo && previo.tam === st.size && previo.mtime === Math.floor(st.mtimeMs)) {
        iguales++
        continue
      }
      const contenido = readFileSync(ruta)
      const ext = extname(ruta).toLowerCase()
      const cabecera = leerCabecera(contenido, ext)
      if (!cabecera) {
        ilegibles++
        console.warn(`AVISO: cabecera no reconocida, se indexa sin dimensiones: ${ruta}`)
      }
      const datos = cabecera ?? { formato: ext.slice(1), frames: 1 }
      indice.archivos[ruta] = {
        ruta,
        raiz,
        nombre: basename(ruta),
        tam: st.size,
        mtime: Math.floor(st.mtimeMs),
        hash: createHash('sha1').update(contenido).digest('hex'),
        formato: datos.formato,
        ancho: datos.ancho ?? null,
        alto: datos.alto ?? null,
        frames: datos.frames ?? 1,
        tipo: clasificar(datos, basename(ruta)),
        etiquetas: etiquetar(relative(raiz, ruta)),
      }
      if (previo) actualizados++
      else nuevos++
    }
  }
  // Quita del indice lo que ya no existe dentro de las carpetas escaneadas.
  let eliminados = 0
  for (const ruta of Object.keys(indice.archivos)) {
    const dentro = raices.some((r) => ruta.startsWith(r))
    if (dentro && !vistos.has(ruta)) {
      delete indice.archivos[ruta]
      eliminados++
    }
  }
  indice.raices = [...new Set([...indice.raices, ...raices])]
  guardarIndice(rutaIndice, indice)
  console.log(`escaneado: ${nuevos} nuevos, ${actualizados} actualizados, ${iguales} sin cambios, ${eliminados} quitados del indice, ${ilegibles} sin cabecera reconocida`)
  console.log(`total en el indice: ${Object.keys(indice.archivos).length}  (${rutaIndice})`)
}

// ---------- Consultas ----------

function describir(a) {
  const dim = a.ancho ? `${a.ancho}x${a.alto}` : 'sin dimensiones'
  const fr = a.frames > 1 ? ` ${a.frames} fotogramas` : ''
  const et = a.etiquetas.length ? ` [${a.etiquetas.join(', ')}]` : ''
  return `${a.tipo.padEnd(11)} ${a.formato.padEnd(8)} ${dim}${fr}${et}  ${a.ruta}`
}

function buscar(indice, texto, filtros) {
  const t = texto ? sinAcentos(texto) : undefined
  const num = (k) => (filtros[k] !== undefined ? Number(filtros[k]) : undefined)
  const [minAncho, maxAncho, minAlto, maxAlto, frames] = ['min-ancho', 'max-ancho', 'min-alto', 'max-alto', 'frames'].map(num)
  const resultado = Object.values(indice.archivos).filter((a) => {
    const interna = sinAcentos(relative(a.raiz, a.ruta))
    if (t && !interna.includes(t)) return false
    if (filtros.etiqueta && !a.etiquetas.includes(sinAcentos(filtros.etiqueta))) return false
    if (filtros.tipo && a.tipo !== sinAcentos(filtros.tipo)) return false
    if (filtros.formato && a.formato !== filtros.formato.toLowerCase()) return false
    if (filtros.carpeta && !interna.includes(sinAcentos(filtros.carpeta))) return false
    if (minAncho !== undefined && !(a.ancho >= minAncho)) return false
    if (maxAncho !== undefined && !(a.ancho <= maxAncho)) return false
    if (minAlto !== undefined && !(a.alto >= minAlto)) return false
    if (maxAlto !== undefined && !(a.alto <= maxAlto)) return false
    if (frames !== undefined && a.frames < frames) return false
    return true
  })
  resultado.sort((a, b) => a.ruta.localeCompare(b.ruta))
  const limite = filtros.limite ? Number(filtros.limite) : 50
  resultado.slice(0, limite).forEach((a) => console.log(describir(a)))
  console.log(`${resultado.length} resultados${resultado.length > limite ? ` (se muestran ${limite}; sube --limite)` : ''}`)
}

function duplicados(indice) {
  const grupos = new Map()
  Object.values(indice.archivos).forEach((a) => {
    const g = grupos.get(a.hash) ?? []
    g.push(a)
    grupos.set(a.hash, g)
  })
  const repetidos = [...grupos.values()].filter((g) => g.length > 1)
  repetidos.forEach((g) => {
    console.log(`mismo contenido (${g[0].tam} bytes, ${g.length} copias):`)
    g.forEach((a) => console.log('  ' + a.ruta))
  })
  const sobrante = repetidos.reduce((s, g) => s + g[0].tam * (g.length - 1), 0)
  console.log(`${repetidos.length} grupos de duplicados, ${(sobrante / 1024).toFixed(1)} KB repetidos`)
}

function resumen(indice) {
  const todos = Object.values(indice.archivos)
  console.log(`${todos.length} archivos en ${indice.raices.length} carpetas escaneadas`)
  indice.raices.forEach((r) => console.log('  ' + r))
  const contar = (f) => {
    const m = new Map()
    todos.forEach((a) => f(a).forEach((k) => m.set(k, (m.get(k) ?? 0) + 1)))
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join(', ')
  }
  console.log('tipos: ' + contar((a) => [a.tipo]))
  console.log('formatos: ' + contar((a) => [a.formato]))
  console.log('etiquetas: ' + contar((a) => (a.etiquetas.length ? a.etiquetas : ['sin etiqueta'])))
}

// ---------- Entrada ----------

function principal() {
  const [orden, ...resto] = process.argv.slice(2)
  const flags = Object.fromEntries(resto.filter((x) => x.startsWith('--')).map((x) => {
    const i = x.indexOf('=')
    return i < 0 ? [x.slice(2), 'true'] : [x.slice(2, i), x.slice(i + 1)]
  }))
  const posicionales = resto.filter((x) => !x.startsWith('--'))
  const rutaIndice = resolve(flags.indice ?? INDICE_POR_DEFECTO)
  try {
    if (orden === 'escanear') {
      if (!posicionales.length) throw new Error('Indica al menos una carpeta a escanear.')
      escanear(posicionales, rutaIndice, flags.forzar === 'true')
      return
    }
    if (!['buscar', 'duplicados', 'resumen'].includes(orden)) {
      throw new Error('Uso: inventario.mjs escanear <carpetas...> | buscar [texto] [filtros] | duplicados | resumen')
    }
    if (!existsSync(rutaIndice)) throw new Error(`No hay indice en ${rutaIndice}. Ejecuta primero "escanear <carpetas>".`)
    const indice = cargarIndice(rutaIndice)
    if (orden === 'buscar') buscar(indice, posicionales[0], flags)
    else if (orden === 'duplicados') duplicados(indice)
    else resumen(indice)
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}

principal()
