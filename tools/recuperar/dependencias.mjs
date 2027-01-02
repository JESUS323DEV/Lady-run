// Traza todo lo que necesita un archivo de otro proyecto para funcionar: modulos propios (imports
// relativos, de forma recursiva), paquetes externos, assets, configuracion y datos externos.
// SOLO LEE: no modifica ningun proyecto.
//
//   node tools/recuperar/dependencias.mjs <archivo-de-entrada> [--raiz=<carpeta-del-proyecto>] [--json]
//
// --raiz  carpeta que se usa para resolver rutas absolutas de assets ("/img/x.png" busca en
//         <raiz>/public/img/x.png y <raiz>/img/x.png). Por defecto, la carpeta mas cercana con package.json.
//
// Informa de:
//   modulos      archivos propios alcanzados, con lineas y tamano (marca los que parecen config o reglas)
//   paquetes     dependencias de npm usadas (con la version del package.json del proyecto si existe)
//   assets       imagenes, sonidos, etc. importados o nombrados en el codigo, con tamano
//   no resueltos imports o rutas que no se pudieron localizar (revisar a mano)
//   datos        variables de entorno (import.meta.env) y tablas de Supabase (.from('tabla')) usadas
//
// Limitaciones: lee el codigo como texto (expresiones regulares), no lo ejecuta. Los imports
// dinamicos con rutas calculadas, los alias de Vite y los assets con nombre armado en runtime no se
// resuelven y pueden faltar en el informe.
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve, dirname, extname, join, relative, basename, isAbsolute } from 'node:path'

const CODIGO = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.css']
const ASSETS = new Set(['.png', '.webp', '.jpg', '.jpeg', '.gif', '.svg', '.mp3', '.ogg', '.wav', '.mp4', '.webm', '.woff', '.woff2', '.ttf', '.aseprite'])
const PARECE_REGLAS = /(config|constants?|rules?|settings|balance|levels?|difficulty|dogs?config)/i

const args = process.argv.slice(2)
const entrada = args.find((x) => !x.startsWith('--'))
const salidaJson = args.includes('--json')
if (!entrada) {
  console.error('Uso: node tools/recuperar/dependencias.mjs <archivo-de-entrada> [--raiz=<carpeta>] [--json]')
  process.exit(1)
}
const rutaEntrada = resolve(entrada)
if (!existsSync(rutaEntrada)) {
  console.error('No existe: ' + rutaEntrada)
  process.exit(1)
}

function buscarRaiz(desde) {
  let d = dirname(desde)
  while (true) {
    if (existsSync(join(d, 'package.json'))) return d
    const padre = dirname(d)
    if (padre === d) return dirname(desde)
    d = padre
  }
}
const raizArg = args.find((x) => x.startsWith('--raiz='))
const raiz = raizArg ? resolve(raizArg.slice(7)) : buscarRaiz(rutaEntrada)
const versiones = existsSync(join(raiz, 'package.json'))
  ? (() => {
      const p = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'))
      return { ...p.dependencies, ...p.devDependencies }
    })()
  : {}

function esArchivo(p) {
  return existsSync(p) && statSync(p).isFile()
}

// Resuelve un import relativo probando extensiones e index.
function resolverModulo(desde, especificador) {
  const base = resolve(dirname(desde), especificador)
  if (esArchivo(base)) return base
  for (const e of CODIGO) if (esArchivo(base + e)) return base + e
  for (const e of CODIGO) if (esArchivo(join(base, 'index' + e))) return join(base, 'index' + e)
  return undefined
}

function resolverAsset(desde, ruta) {
  const candidatos = isAbsolute(ruta) || ruta.startsWith('/')
    ? [join(raiz, 'public', ruta), join(raiz, ruta), join(raiz, 'src', ruta)]
    : [resolve(dirname(desde), ruta), join(raiz, 'public', ruta), join(raiz, ruta)]
  return candidatos.find(esArchivo)
}

const modulos = new Map()
const paquetes = new Map()
const assets = new Map()
const noResueltos = []
const entornos = new Set()
const tablas = new Set()

function nombrePaquete(especificador) {
  const t = especificador.split('/')
  return especificador.startsWith('@') ? t.slice(0, 2).join('/') : t[0]
}

function analizar(archivo) {
  if (modulos.has(archivo)) return
  const texto = readFileSync(archivo, 'utf8')
  modulos.set(archivo, { lineas: texto.split('\n').length, tam: statSync(archivo).size, reglas: PARECE_REGLAS.test(basename(archivo)) })
  if (extname(archivo) === '.json') return
  const esCss = extname(archivo) === '.css'
  const especificadores = new Set()
  if (esCss) {
    for (const m of texto.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]/g)) especificadores.add(m[1])
  } else {
    for (const m of texto.matchAll(/(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]/g)) especificadores.add(m[1])
    for (const m of texto.matchAll(/import\s*['"]([^'"]+)['"]/g)) especificadores.add(m[1])
    for (const m of texto.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) especificadores.add(m[1])
    for (const m of texto.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) especificadores.add(m[1])
    for (const m of texto.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g)) especificadores.add(m[1])
    for (const m of texto.matchAll(/import\.meta\.env\.([A-Z0-9_]+)/g)) entornos.add(m[1])
    for (const m of texto.matchAll(/\.from\(\s*['"]([a-z0-9_]+)['"]\s*\)/gi)) tablas.add(m[1])
  }
  for (const e of especificadores) {
    const sinConsulta = e.split('?')[0]
    const ext = extname(sinConsulta).toLowerCase()
    if (ASSETS.has(ext)) {
      registrarAsset(archivo, sinConsulta, e)
    } else if (sinConsulta.startsWith('.')) {
      const destino = resolverModulo(archivo, sinConsulta)
      if (destino) analizar(destino)
      else noResueltos.push({ desde: archivo, especificador: e })
    } else if (!sinConsulta.startsWith('/') && !sinConsulta.startsWith('http') && !sinConsulta.startsWith('node:')) {
      const nombre = nombrePaquete(sinConsulta)
      if (!paquetes.has(nombre)) paquetes.set(nombre, versiones[nombre] ?? 'no figura en package.json')
    }
  }
  // Rutas de assets escritas como texto: 'sounds/x.mp3', "/img/y.png", url(...).
  for (const m of texto.matchAll(/['"(]([A-Za-z0-9_\-./ ]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav|mp4|webm|woff2?|ttf))['")]/g)) {
    if (!especificadores.has(m[1])) registrarAsset(archivo, m[1], m[1])
  }
}

function registrarAsset(desde, ruta, original) {
  const destino = resolverAsset(desde, ruta)
  if (destino) {
    if (!assets.has(destino)) assets.set(destino, statSync(destino).size)
  } else if (!noResueltos.some((n) => n.especificador === original && n.desde === desde)) {
    noResueltos.push({ desde, especificador: original })
  }
}

analizar(rutaEntrada)

const rel = (p) => relative(raiz, p).replace(/\\/g, '/')
const informe = {
  entrada: rel(rutaEntrada),
  raiz,
  modulos: [...modulos.entries()].map(([p, m]) => ({ archivo: rel(p), ...m })),
  paquetes: [...paquetes.entries()].map(([nombre, version]) => ({ nombre, version })),
  assets: [...assets.entries()].map(([p, tam]) => ({ archivo: rel(p), tam })),
  noResueltos: noResueltos.map((n) => ({ desde: rel(n.desde), especificador: n.especificador })),
  datos: { entorno: [...entornos], tablasSupabase: [...tablas] },
}

if (salidaJson) {
  console.log(JSON.stringify(informe, null, 2))
} else {
  console.log(`Entrada: ${informe.entrada}  (raiz del proyecto: ${raiz})`)
  console.log(`\nMODULOS PROPIOS (${informe.modulos.length})`)
  informe.modulos.forEach((m) => console.log(`  ${m.archivo}  ${m.lineas} lineas${m.reglas ? '  [config o reglas]' : ''}`))
  console.log(`\nPAQUETES (${informe.paquetes.length})`)
  informe.paquetes.forEach((p) => console.log(`  ${p.nombre}  ${p.version}`))
  console.log(`\nASSETS (${informe.assets.length})`)
  informe.assets.forEach((a) => console.log(`  ${a.archivo}  ${(a.tam / 1024).toFixed(1)} KB`))
  console.log(`\nDATOS EXTERNOS`)
  console.log(`  variables de entorno: ${informe.datos.entorno.join(', ') || 'ninguna'}`)
  console.log(`  tablas de Supabase: ${informe.datos.tablasSupabase.join(', ') || 'ninguna'}`)
  console.log(`\nNO RESUELTOS (${informe.noResueltos.length})`)
  informe.noResueltos.forEach((n) => console.log(`  ${n.especificador}  (en ${n.desde})`))
}
