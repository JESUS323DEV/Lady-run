// Regenera src/game/scenery/lightBoxes.ts con los recuadros de luces de TODAS las imagenes que tienen
// `nightLights` en src/game/loaders/layeredAssets.ts. Llama a ventanas.mjs; no tiene logica propia de
// deteccion. Hace falta porque ventanas.mjs reescribe el archivo entero y hay que pasarle todos los pares.
//
// Uso: node tools/fondos/regenerar-luces.mjs [--salida=<ruta.ts>] [--union=3] [--minimo=6]
//   --salida:  escribe en otra ruta (para comparar sin tocar lightBoxes.ts)
//   --union y --minimo: se pasan tal cual a ventanas.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const registro = resolve(raiz, 'src/game/loaders/layeredAssets.ts')
const actual = resolve(raiz, 'src/game/scenery/lightBoxes.ts')
const args = process.argv.slice(2)
const salida = (args.find((a) => a.startsWith('--salida=')) ?? '').split('=')[1] ?? actual
const pasar = args.filter((a) => a.startsWith('--') && !a.startsWith('--salida='))

const texto = readFileSync(registro, 'utf8')
const importaciones = new Map([...texto.matchAll(/import\s+(\w+)\s+from\s+'([^']+)'/g)].map((m) => [m[1], resolve(dirname(registro), m[2])]))

// Cada `nightLights` pertenece a la ultima `texture` escrita antes de el.
const pares = []
for (const m of texto.matchAll(/nightLights:\s*\{\s*texture:\s*'([^']+)',\s*url:\s*(\w+)/g)) {
  const propietarias = [...texto.slice(0, m.index).matchAll(/texture:\s*'([^']+)'/g)]
  const clave = propietarias[propietarias.length - 1]?.[1]
  const ruta = importaciones.get(m[2])
  if (!clave || !ruta) {
    console.error(`No se pudo resolver las luces ${m[1]} (${m[2]})`)
    process.exit(1)
  }
  if (!existsSync(ruta)) {
    console.error(`Falta el archivo de luces de ${clave}: ${ruta}`)
    process.exit(1)
  }
  pares.push([clave, ruta])
}

// Conserva el orden actual del archivo para que el diff solo muestre lo que cambia; las nuevas van al final.
const previas = existsSync(actual) ? [...readFileSync(actual, 'utf8').matchAll(/^\s+'([^']+)': \[/gm)].map((m) => m[1]) : []
const orden = (clave) => {
  const i = previas.indexOf(clave)
  return i < 0 ? previas.length : i
}
pares.sort((a, b) => orden(a[0]) - orden(b[0]))

execFileSync(process.execPath, [resolve(raiz, 'tools/fondos/ventanas.mjs'), salida, ...pares.map(([c, r]) => `${c}=${r}`), ...pasar], { stdio: 'inherit' })
