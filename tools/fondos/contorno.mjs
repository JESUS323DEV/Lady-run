// Anade un contorno oscuro a una hoja de sprites (cada fotograma por separado, para que el contorno
// de uno no invada al de al lado). El contorno crece hacia fuera de la silueta, no se come el dibujo.
//
// Uso: node tools/fondos/contorno.mjs <hoja.png> <salida.png> --ancho=250 --alto=200 [--grosor=2] [--color=1c1008]
//   --ancho y --alto: tamano de un fotograma de la hoja.
//   --grosor: px de la hoja que crece el contorno (con escala 0.5 en el juego, 2 px son 1 px en pantalla).
import { readFileSync, writeFileSync } from 'node:fs'
import { leerPng, escribirPng } from './png.mjs'

const [entrada, salida, ...opciones] = process.argv.slice(2)
const opcion = (nombre, porDefecto) => {
  const hallada = opciones.find((o) => o.startsWith(`--${nombre}=`))
  return hallada ? hallada.split('=')[1] : porDefecto
}
if (!entrada || !salida || !opcion('ancho') || !opcion('alto')) {
  console.log('Uso: node tools/fondos/contorno.mjs <hoja.png> <salida.png> --ancho=250 --alto=200 [--grosor=2] [--color=1c1008]')
  process.exit(1)
}
const FW = Number(opcion('ancho'))
const FH = Number(opcion('alto'))
const GROSOR = Number(opcion('grosor', 2))
const COLOR = opcion('color', '1c1008')
const color = [0, 2, 4].map((i) => parseInt(COLOR.slice(i, i + 2), 16))
const SOLIDO = 128

const hoja = leerPng(readFileSync(entrada))
const { ancho, alto, pixeles } = hoja
if (ancho % FW !== 0 || alto % FH !== 0) throw new Error(`La hoja ${ancho}x${alto} no es multiplo de ${FW}x${FH}`)

// Desplazamientos que caen dentro del circulo del grosor.
const vecinos = []
for (let dy = -GROSOR; dy <= GROSOR; dy++)
  for (let dx = -GROSOR; dx <= GROSOR; dx++) if (dx * dx + dy * dy <= GROSOR * GROSOR + 1) vecinos.push([dx, dy])

const salidaPixeles = Buffer.from(pixeles)
let anadidos = 0
for (let fy = 0; fy < alto; fy += FH) {
  for (let fx = 0; fx < ancho; fx += FW) {
    for (let y = 0; y < FH; y++) {
      for (let x = 0; x < FW; x++) {
        const i = ((fy + y) * ancho + fx + x) * 4
        const a = pixeles[i + 3]
        if (a >= 255) continue
        // Dentro del circulo hay algun pixel solido del propio dibujo?
        let cerca = false
        for (const [dx, dy] of vecinos) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) continue
          if (pixeles[((fy + ny) * ancho + fx + nx) * 4 + 3] >= SOLIDO) {
            cerca = true
            break
          }
        }
        if (!cerca) continue
        // Lo que ya hubiera (borde suavizado) se pone encima del contorno.
        const t = a / 255
        for (let c = 0; c < 3; c++) salidaPixeles[i + c] = Math.round(pixeles[i + c] * t + color[c] * (1 - t))
        salidaPixeles[i + 3] = 255
        anadidos++
      }
    }
  }
}
writeFileSync(salida, escribirPng({ ancho, alto, pixeles: salidaPixeles }))
console.log(`${anadidos} pixeles de contorno anadidos (grosor ${GROSOR}, color #${COLOR})`)
