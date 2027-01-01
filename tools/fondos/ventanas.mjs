// Saca los recuadros de cada luz (ventana, farol, brasero) de imagenes de "solo luces": cada grupo de
// pixeles encendidos cercanos es una luz. Escribe un archivo TypeScript con los recuadros, en
// pixeles de la imagen original, listos para el efecto de luces del escenario por capas.
//
// Uso: node tools/fondos/ventanas.mjs <salida.ts> <clave>=<luces.png> [<clave>=<luces.png> ...] [--union=3] [--minimo=6]
//   clave:   la textura de la imagen en el juego (por ejemplo city-layers-workshop)
//   --union: separacion maxima (px) para que dos pixeles encendidos sean la misma luz
//   --minimo: una luz con menos pixeles se descarta como ruido
import { readFileSync, writeFileSync } from 'node:fs'
import { leerPng } from './png.mjs'

const args = process.argv.slice(2)
const opciones = args.filter((a) => a.startsWith('--'))
const posicionales = args.filter((a) => !a.startsWith('--'))
const [salida, ...entradas] = posicionales
const opcion = (nombre, porDefecto) => {
  const hallada = opciones.find((o) => o.startsWith(`--${nombre}=`))
  return hallada ? Number(hallada.split('=')[1]) : porDefecto
}
if (!salida || entradas.length === 0) {
  console.log('Uso: node tools/fondos/ventanas.mjs <salida.ts> <clave>=<luces.png> ... [--union=3] [--minimo=6]')
  process.exit(1)
}
const UNION = opcion('union', 3)
const MINIMO = opcion('minimo', 6)

function cajas(ruta) {
  const { ancho, alto, pixeles } = leerPng(readFileSync(ruta))
  const encendidos = []
  for (let i = 0; i < ancho * alto; i++) if (pixeles[i * 4 + 3] > 0) encendidos.push(i)
  // Union-find entre pixeles encendidos a menos de UNION de distancia.
  const padre = new Map(encendidos.map((i) => [i, i]))
  const raiz = (i) => {
    let r = i
    while (padre.get(r) !== r) r = padre.get(r)
    padre.set(i, r)
    return r
  }
  for (const i of encendidos) {
    const x = i % ancho
    const y = Math.floor(i / ancho)
    for (let dy = -UNION; dy <= UNION; dy++) {
      for (let dx = -UNION; dx <= UNION; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto) continue
        const j = ny * ancho + nx
        if (padre.has(j)) padre.set(raiz(i), raiz(j))
      }
    }
  }
  const grupos = new Map()
  for (const i of encendidos) {
    const r = raiz(i)
    const x = i % ancho
    const y = Math.floor(i / ancho)
    const g = grupos.get(r) ?? { x0: x, x1: x, y0: y, y1: y, n: 0 }
    g.x0 = Math.min(g.x0, x)
    g.x1 = Math.max(g.x1, x)
    g.y0 = Math.min(g.y0, y)
    g.y1 = Math.max(g.y1, y)
    g.n++
    grupos.set(r, g)
  }
  return [...grupos.values()]
    .filter((g) => g.n >= MINIMO)
    .map((g) => ({ x: g.x0, y: g.y0, w: g.x1 - g.x0 + 1, h: g.y1 - g.y0 + 1 }))
    .sort((a, b) => a.x - b.x || a.y - b.y)
}

let texto = `import type { WindowBox } from '../effects/index'

// Recuadros de las luces de cada imagen del escenario por capas (ventanas, faroles, braseros), en
// pixeles de la imagen original. Generado con tools/fondos/ventanas.mjs a partir de las imagenes de
// solo luces: no se edita a mano, se vuelve a generar.
export const LIGHT_BOXES: Record<string, readonly WindowBox[]> = {
`
for (const entrada of entradas) {
  const [clave, ruta] = entrada.split('=')
  const lista = cajas(ruta)
  console.log(`${clave}: ${lista.length} luces`)
  texto += `  '${clave}': [\n${lista.map((b) => `    { x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h} },`).join('\n')}\n  ],\n`
}
texto += '}\n'
writeFileSync(salida, texto)
