---
name: extraer-assets
description: Recorta los elementos de una imagen con varios sprites (una hoja de objetos, enemigos, iconos) y los guarda como PNG independientes y transparentes, sin márgenes vacíos, conservando resolución y colores. Elige los elementos por número, fila o descripción, les pone nombres descriptivos y puede limpiar el halo rosa del fondo magenta. Si la separación es ambigua, pregunta al usuario. Úsala cuando el usuario pida sacar, cortar o separar sprites u objetos de una imagen. No integra nada en el juego.
argument-hint: "<imagen.png> [qué elementos] [carpeta de salida]"
---

# Extraer assets de una hoja

Argumentos recibidos: $ARGUMENTS

La herramienta es `tools/fondos/extraer.mjs` (sin dependencias; usa `png.mjs`, `componentes.mjs` y `fondo.mjs`, este último compartido con `preparar.mjs`). Solo escribe en la carpeta de salida: la imagen original no se toca y **no se integra nada en el juego** (registrar los assets es otro paso que el usuario debe pedir).

## Pasos

1. **Listar y revisar.** Siempre primero:
   ```
   node tools/fondos/extraer.mjs <hoja.png> --listar --previa=<scratchpad>/previa.png
   ```
   Numera los elementos en orden de lectura (filas de arriba abajo, izquierda a derecha), con caja, tamaño y área, y detecta el fondo por las esquinas (transparente, magenta del generador o color plano). La previa enmarca y numera cada elemento: léela con Read (nunca navegador).
2. **Identificar lo que pide el usuario** (número, fila, posición "el segundo de la fila de abajo" o descripción "la caja roja") relacionándolo con la previa. Una descripción solo puede comprobarse mirando la previa: di cómo la interpretaste.
3. **Si hay ambigüedad, preguntar en texto plano antes de extraer.** Hay ambigüedad cuando: el script imprime AVISO (trozo muy pequeño pegado a otro, elemento enorme que puede ser varios sprites, cajas solapadas); la descripción encaja con varios elementos; o lo que se ve en la previa no coincide con lo que dice el usuario. Para unir trozos de un mismo sprite prueba `--union=N` (píxeles de separación que se consideran un solo elemento) y vuelve a listar. Para descartar motas, `--minimo=N`.
4. **Extraer:**
   ```
   node tools/fondos/extraer.mjs <hoja.png> --salida=<carpeta> (--todos | --fila=N | --elementos=1,3,5) [--nombres=a,b,c | --prefijo=x] [--union=N] [--limpiar]
   ```
   - Nombres descriptivos en minúsculas con guiones (`caja-roja`, `piedra-grande`), en el orden de la selección. Sin `--nombres` se llaman `<prefijo>-<número>`.
   - Carpeta de salida: la que indique el usuario. Si no dice, propón una dentro de la carpeta de la imagen y confírmala.
   - No sobrescribe archivos existentes salvo `--sobrescribir` (úsalo solo si el usuario lo pide).
5. **Comprobar.** Cada recorte sale sin margen transparente, con los píxeles del sprite intactos (los colores no se tocan; solo el fondo pasa a transparente). Con fondo magenta, `--limpiar` quita el tinte rosa de los bordes con el mismo proceso que `preparar-escenario` (`limpiarMagenta`); no lo uses si el sprite tiene bordes rosados legítimos. Confirma con el usuario la lista de archivos creados.

## Limitaciones

- Solo PNG de 8 bits RGB o RGBA sin entrelazado. WebP u otros: convertir antes con ffmpeg (ver `hoja-de-sprites`).
- Un elemento es un grupo de píxeles conectados (8 vecinos). Si dos sprites se tocan, salen como uno; si un sprite tiene partes sueltas, salen como varios salvo que uses `--union`. Un sprite con píxeles del color del fondo dentro de su silueta conservará esos huecos transparentes.
- Fondo de color plano: se quita todo píxel parecido al color de las esquinas (tolerancia 12), también dentro del sprite si tiene ese color.
- La numeración de la previa puede tapar un elemento muy pequeño; el listado del terminal es la referencia.

## Enlaces

- Para saber qué hojas hay disponibles: `inventario-assets`.
- Para animaciones de perros del original: `hoja-de-sprites`. Para fondos y capas: `preparar-escenario`.
