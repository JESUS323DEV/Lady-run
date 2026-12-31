// Lectura y escritura de PNG sin dependencias (solo Node). Soporta imagenes de 8 bits, RGB o RGBA,
// sin entrelazado, que es lo que sueltan los generadores de imagenes y Aseprite.
import { inflateSync, deflateSync } from 'node:zlib'

const FIRMA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function crc32(buf) {
  let crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    let c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}

// Devuelve { ancho, alto, pixeles } con pixeles siempre en RGBA (4 bytes por pixel).
export function leerPng(archivo) {
  let p = 8
  let ancho = 0
  let alto = 0
  let tipoColor = 0
  let profundidad = 0
  let entrelazado = 0
  const datos = []
  while (p < archivo.length) {
    const largo = archivo.readUInt32BE(p)
    const tipo = archivo.toString('ascii', p + 4, p + 8)
    if (tipo === 'IHDR') {
      ancho = archivo.readUInt32BE(p + 8)
      alto = archivo.readUInt32BE(p + 12)
      profundidad = archivo[p + 16]
      tipoColor = archivo[p + 17]
      entrelazado = archivo[p + 20]
    }
    if (tipo === 'IDAT') datos.push(archivo.subarray(p + 8, p + 8 + largo))
    p += 12 + largo
  }
  if (profundidad !== 8 || entrelazado !== 0 || (tipoColor !== 2 && tipoColor !== 6)) {
    throw new Error('PNG no soportado: hace falta RGB o RGBA de 8 bits y sin entrelazado')
  }
  const bpp = tipoColor === 6 ? 4 : 3
  const crudo = inflateSync(Buffer.concat(datos))
  const fila = ancho * bpp
  const out = Buffer.alloc(alto * fila)
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (fila + 1)]
    for (let x = 0; x < fila; x++) {
      const v = crudo[y * (fila + 1) + 1 + x]
      const a = x >= bpp ? out[y * fila + x - bpp] : 0
      const u = y ? out[(y - 1) * fila + x] : 0
      const c = x >= bpp && y ? out[(y - 1) * fila + x - bpp] : 0
      let r
      if (filtro === 0) r = v
      else if (filtro === 1) r = v + a
      else if (filtro === 2) r = v + u
      else if (filtro === 3) r = v + ((a + u) >> 1)
      else {
        const pp = a + u - c
        const pa = Math.abs(pp - a)
        const pb = Math.abs(pp - u)
        const pc = Math.abs(pp - c)
        r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? u : c)
      }
      out[y * fila + x] = r & 255
    }
  }
  const pixeles = Buffer.alloc(ancho * alto * 4)
  for (let i = 0; i < ancho * alto; i++) {
    pixeles[i * 4] = out[i * bpp]
    pixeles[i * 4 + 1] = out[i * bpp + 1]
    pixeles[i * 4 + 2] = out[i * bpp + 2]
    pixeles[i * 4 + 3] = bpp === 4 ? out[i * bpp + 3] : 255
  }
  return { ancho, alto, pixeles }
}

export function escribirPng({ ancho, alto, pixeles }) {
  const fila = ancho * 4
  const crudo = Buffer.alloc(alto * (fila + 1))
  for (let y = 0; y < alto; y++) {
    crudo[y * (fila + 1)] = 0
    pixeles.copy(crudo, y * (fila + 1) + 1, y * fila, (y + 1) * fila)
  }
  const trozo = (tipo, d) => {
    const largo = Buffer.alloc(4)
    largo.writeUInt32BE(d.length)
    const cuerpo = Buffer.concat([Buffer.from(tipo), d])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(cuerpo))
    return Buffer.concat([largo, cuerpo, crc])
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
  cabecera[8] = 8
  cabecera[9] = 6
  return Buffer.concat([
    FIRMA,
    trozo('IHDR', cabecera),
    trozo('IDAT', deflateSync(crudo, { level: 9 })),
    trozo('IEND', Buffer.alloc(0)),
  ])
}
