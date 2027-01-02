// Utilidades de fondo compartidas por preparar.mjs y extraer.mjs.

// Limpia el borde de los objetos recortados sobre magenta: en los pixeles cercanos al fondo
// transparente quita el tinte rosa (azul y rojo de mas respecto al verde) y baja su opacidad en
// proporcion, para que no quede un contorno rosado.
export function limpiarMagenta({ ancho, alto, pixeles }) {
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
