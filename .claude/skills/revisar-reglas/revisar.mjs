// Comprueba las reglas de CLAUDE.md que se pueden detectar sin interpretar. Mira solo las lineas
// añadidas respecto a HEAD (cambios, preparados o no) y el contenido completo de los archivos nuevos.
// Salida: una linea por hallazgo. Codigo de salida 1 si hay alguno. Sin dependencias.
//
// Uso (desde la raiz del repo): node .claude/skills/revisar-reglas/revisar.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })

// Lineas añadidas por archivo: [{ archivo, numero, texto }]
function lineasAñadidas() {
  const lineas = []
  let archivo = null
  let numero = 0
  for (const linea of git('diff', 'HEAD', '-U0', '--no-color').split('\n')) {
    if (linea.startsWith('+++ ')) {
      archivo = linea.startsWith('+++ b/') ? linea.slice(6) : null
    } else if (linea.startsWith('@@')) {
      numero = Number(/\+(\d+)/.exec(linea)?.[1] ?? 0)
    } else if (archivo && linea.startsWith('+')) {
      lineas.push({ archivo, numero, texto: linea.slice(1) })
      numero += 1
    }
  }
  for (const nuevo of git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
    if (!/\.(ts|tsx|css|md|mjs)$/.test(nuevo)) continue
    readFileSync(nuevo, 'utf8')
      .split('\n')
      .forEach((texto, i) => lineas.push({ archivo: nuevo, numero: i + 1, texto }))
  }
  return lineas
}

// Quita comentarios de linea y el contenido de las cadenas, para no confundir texto con codigo.
const soloCodigo = (texto) =>
  texto
    .replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""')
    .replace(/\/\/.*$/, '')
    .replace(/\/\*.*?\*\//g, '')

const esComentario = (texto) => /^\s*(\*|\/\*|\/\/)/.test(texto)

const reglas = [
  { nombre: 'guion largo', tipos: /\.(ts|tsx|css|md|mjs)$/, prueba: (t) => t.includes('\u2014') },
  { nombre: 'emoji', tipos: /\.(ts|tsx|css|md|mjs)$/, prueba: (t) => /\p{Extended_Pictographic}/u.test(t) },
  { nombre: '@ts-ignore', tipos: /\.(ts|tsx)$/, prueba: (t) => /@ts-(ignore|nocheck|expect-error)/.test(t) },
  { nombre: '`any`', tipos: /\.(ts|tsx)$/, codigo: true, prueba: (t) => /\bany\b/.test(t) },
  {
    nombre: 'aserción `as`',
    tipos: /\.(ts|tsx)$/,
    codigo: true,
    prueba: (t) => !/^\s*(import|export)\b/.test(t) && /\bas\s+(?!const\b)[A-Za-z_{[(]/.test(t),
  },
  { nombre: 'no nulo `!`', tipos: /\.(ts|tsx)$/, codigo: true, prueba: (t) => /[\w)\]]!(?!=)(?=[.[;,)\s:}]|$)/.test(t) },
  { nombre: 'estilo en línea', tipos: /\.tsx$/, codigo: true, prueba: (t) => /\bstyle\s*=/.test(t) },
  { nombre: '`%` en CSS', tipos: /\.css$/, prueba: (t) => /%/.test(t.replace(/\/\*.*?\*\//g, '')) },
  { nombre: '`flex: 1`', tipos: /\.css$/, prueba: (t) => /flex:\s*1\s*;/.test(t) },
]

const hallazgos = []
for (const { archivo, numero, texto } of lineasAñadidas()) {
  if (archivo.startsWith('.claude/skills/revisar-reglas/')) continue
  for (const regla of reglas) {
    if (!regla.tipos.test(archivo)) continue
    if (regla.codigo && esComentario(texto)) continue
    if (regla.prueba(regla.codigo ? soloCodigo(texto) : texto)) hallazgos.push(`${archivo}:${numero}  ${regla.nombre}  ${texto.trim().slice(0, 100)}`)
  }
}

if (hallazgos.length === 0) {
  console.log('Sin hallazgos en las lineas añadidas.')
} else {
  console.log(hallazgos.join('\n'))
  console.log(`\n${hallazgos.length} hallazgo(s). Revisa cada uno: pueden ser falsos positivos (por ejemplo "as" en un import de varias lineas).`)
  process.exit(1)
}
