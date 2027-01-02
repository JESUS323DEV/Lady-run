// Busca los elementos sueltos de una imagen con varios sprites (componentes conexos) y los ordena
// en orden de lectura: filas de arriba a abajo y, dentro de cada fila, de izquierda a derecha.
// Lo usa extraer.mjs. Solo lee pixeles; no modifica nada.

// Detecta como es el fondo a partir de las esquinas y devuelve { tipo, esFondo(pixeles, indice) }.
//   alfa     esquinas transparentes: fondo = alfa 0
//   magenta  esquinas magenta del generador de imagenes
//   color    esquinas de un mismo color plano: fondo = ese color con tolerancia
// `umbralAlfa`: con fondo transparente, los pixeles con alfa igual o menor cuentan como fondo (para ignorar
// el ruido casi invisible que dejan algunos generadores entre sprites y que los une).
export function detectarFondo({ ancho, alto, pixeles }, tolerancia = 12, umbralAlfa = 0) {
  const esquinas = [0, ancho - 1, (alto - 1) * ancho, alto * ancho - 1].map((i) => i * 4)
  const transparentes = esquinas.filter((o) => pixeles[o + 3] === 0).length
  if (transparentes >= 3) return { tipo: 'alfa', esFondo: (p, i) => p[i * 4 + 3] <= umbralAlfa }
  const magenta = (p, o) => p[o] >= 185 && p[o + 2] >= 165 && p[o + 1] <= 125
  if (esquinas.filter((o) => magenta(pixeles, o)).length >= 3) {
    return { tipo: 'magenta', esFondo: (p, i) => p[i * 4 + 3] === 0 || magenta(p, i * 4) }
  }
  const [r, g, b] = [pixeles[esquinas[0]], pixeles[esquinas[0] + 1], pixeles[esquinas[0] + 2]]
  const iguales = esquinas.filter((o) => Math.abs(pixeles[o] - r) <= tolerancia && Math.abs(pixeles[o + 1] - g) <= tolerancia && Math.abs(pixeles[o + 2] - b) <= tolerancia).length
  if (iguales >= 3) {
    return {
      tipo: 'color',
      esFondo: (p, i) => p[i * 4 + 3] === 0 || (Math.abs(p[i * 4] - r) <= tolerancia && Math.abs(p[i * 4 + 1] - g) <= tolerancia && Math.abs(p[i * 4 + 2] - b) <= tolerancia),
    }
  }
  return undefined
}

// Dilata una mascara binaria `radio` pixeles (cuadrado), en dos pasadas para ir rapido.
function dilatar(mascara, ancho, alto, radio) {
  if (radio <= 0) return mascara
  const horizontal = new Uint8Array(ancho * alto)
  for (let y = 0; y < alto; y++) {
    let ultimo = Infinity
    for (let x = ancho - 1; x >= 0; x--) {
      if (mascara[y * ancho + x]) ultimo = x
      if (ultimo - x <= radio) horizontal[y * ancho + x] = 1
    }
    ultimo = -Infinity
    for (let x = 0; x < ancho; x++) {
      if (mascara[y * ancho + x]) ultimo = x
      if (x - ultimo <= radio) horizontal[y * ancho + x] = 1
    }
  }
  const salida = new Uint8Array(ancho * alto)
  for (let x = 0; x < ancho; x++) {
    let ultimo = -Infinity
    for (let y = 0; y < alto; y++) {
      if (horizontal[y * ancho + x]) ultimo = y
      if (y - ultimo <= radio) salida[y * ancho + x] = 1
    }
    ultimo = Infinity
    for (let y = alto - 1; y >= 0; y--) {
      if (horizontal[y * ancho + x]) ultimo = y
      if (ultimo - y <= radio) salida[y * ancho + x] = 1
    }
  }
  return salida
}

// Devuelve { elementos, etiquetas }. Cada elemento: { numero, fila, x0, y0, x1, y1, ancho, alto, area, id }.
// `etiquetas` es un Int32Array con el id del elemento de cada pixel (-1 si es fondo).
//   union   los trozos separados por hasta `union` pixeles cuentan como un solo elemento
//   minimo  los elementos con menos pixeles de area se descartan (motas)
export function encontrarElementos({ ancho, alto, pixeles }, esFondo, { union = 0, minimo = 4 } = {}) {
  const solido = new Uint8Array(ancho * alto)
  for (let i = 0; i < ancho * alto; i++) if (!esFondo(pixeles, i)) solido[i] = 1
  const ancha = dilatar(solido, ancho, alto, union)
  const manchas = new Int32Array(ancho * alto).fill(-1)
  const crudos = []
  for (let inicio = 0; inicio < ancho * alto; inicio++) {
    if (!ancha[inicio] || manchas[inicio] !== -1) continue
    const id = crudos.length
    const pila = [inicio]
    manchas[inicio] = id
    while (pila.length) {
      const p = pila.pop()
      const x = p % ancho
      const y = (p - x) / ancho
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          const yy = y + dy
          if (xx < 0 || yy < 0 || xx >= ancho || yy >= alto) continue
          const q = yy * ancho + xx
          if (ancha[q] && manchas[q] === -1) {
            manchas[q] = id
            pila.push(q)
          }
        }
      }
    }
    crudos.push({ id, x0: ancho, y0: alto, x1: -1, y1: -1, area: 0 })
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x
      if (!solido[i]) continue
      const c = crudos[manchas[i]]
      c.area++
      if (x < c.x0) c.x0 = x
      if (x > c.x1) c.x1 = x
      if (y < c.y0) c.y0 = y
      if (y > c.y1) c.y1 = y
    }
  }
  const validos = crudos.filter((c) => c.area >= minimo).map((c) => ({ ...c, ancho: c.x1 - c.x0 + 1, alto: c.y1 - c.y0 + 1, cy: (c.y0 + c.y1) / 2 }))
  // Orden de lectura: se agrupa por filas segun la altura central.
  validos.sort((a, b) => a.cy - b.cy)
  const altos = validos.map((c) => c.alto).sort((a, b) => a - b)
  const umbralFila = (altos[Math.floor(altos.length / 2)] ?? 1) * 0.5
  const filas = []
  validos.forEach((c) => {
    const ultima = filas[filas.length - 1]
    if (ultima && Math.abs(c.cy - ultima.media) <= umbralFila) {
      ultima.items.push(c)
      ultima.media = ultima.items.reduce((s, i) => s + i.cy, 0) / ultima.items.length
    } else filas.push({ media: c.cy, items: [c] })
  })
  const elementos = []
  filas.forEach((fila, k) => {
    fila.items.sort((a, b) => a.x0 - b.x0)
    fila.items.forEach((c) => {
      const { cy, ...resto } = c
      elementos.push({ ...resto, numero: elementos.length + 1, fila: k + 1 })
    })
  })
  // Los elementos descartados por area no cuentan como fondo para quien use `etiquetas`.
  const conservados = new Set(elementos.map((e) => e.id))
  const etiquetas = new Int32Array(ancho * alto).fill(-1)
  for (let i = 0; i < ancho * alto; i++) if (solido[i] && conservados.has(manchas[i])) etiquetas[i] = manchas[i]
  return { elementos, etiquetas }
}

// Avisos de posible ambiguedad en la separacion. Cada aviso es una frase lista para mostrar.
export function avisosDeSeparacion(elementos, { union = 0 } = {}) {
  const avisos = []
  if (!elementos.length) return ['No se ha encontrado ningun elemento.']
  const areas = elementos.map((e) => e.area).sort((a, b) => a - b)
  const mediana = areas[Math.floor(areas.length / 2)]
  elementos.forEach((e) => {
    if (e.area < mediana * 0.12) {
      const vecino = elementos.find((o) => o !== e && o.area > mediana * 0.5 && distanciaCajas(e, o) <= Math.max(6, union + 4))
      if (vecino) avisos.push(`El elemento ${e.numero} es muy pequeno (${e.area} px) y esta pegado al ${vecino.numero}: puede ser parte de ese sprite. Prueba --union=${Math.max(union, distanciaCajas(e, vecino)) + 1}.`)
      else avisos.push(`El elemento ${e.numero} es muy pequeno (${e.area} px): puede ser una mota o residuo de fondo.`)
    }
    if (e.area > mediana * 3) avisos.push(`El elemento ${e.numero} es mucho mayor que el resto (${e.area} px frente a una mediana de ${mediana}): puede ser varios sprites pegados.`)
  })
  for (let a = 0; a < elementos.length; a++) {
    for (let b = a + 1; b < elementos.length; b++) {
      const d = distanciaCajas(elementos[a], elementos[b])
      if (d < 0) avisos.push(`Los elementos ${elementos[a].numero} y ${elementos[b].numero} tienen las cajas solapadas: pueden estar entrelazados.`)
    }
  }
  return [...new Set(avisos)]
}

// Distancia entre cajas (negativa si se solapan).
function distanciaCajas(a, b) {
  const dx = Math.max(a.x0 - b.x1, b.x0 - a.x1) - 1
  const dy = Math.max(a.y0 - b.y1, b.y0 - a.y1) - 1
  return Math.max(dx, dy)
}
