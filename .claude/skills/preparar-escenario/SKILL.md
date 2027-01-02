---
name: preparar-escenario
description: Prepara y limpia imágenes de fondo de escenario de Lady Run 2.0 generadas sobre fondo magenta o cielo plano. Quita el fondo a transparente, limpia el borde rosado, funde bordes para encadenar imágenes y mide dónde empieza el camino. Úsala cuando el usuario pida preparar, limpiar, recortar o pasar a transparente fondos de escenario, capas de ciudad o imágenes con fondo magenta.
argument-hint: <carpetaEntrada> <carpetaSalida> [opciones]
---

# Preparar escenario

Todo el trabajo lo hace `tools/fondos/preparar.mjs` (solo Node, sin dependencias). Esta skill no lo
reimplementa ni lo modifica: decide los parámetros, lo ejecuta y revisa el resultado.

La referencia de opciones y los avisos de revisión manual están en `tools/fondos/README.md` y en la
cabecera de `tools/fondos/preparar.mjs`. No los repitas aquí ni los copies en la respuesta.

Argumentos recibidos: $ARGUMENTS

## Cuándo usarla

- Hay imágenes de escenario recién generadas sobre magenta o sobre cielo plano y hay que dejarlas con fondo transparente.
- Hay que encadenar varias imágenes (fundir bordes) o quitar el humo dibujado.

No es para: hojas de aves (`aves.mjs`) ni recuadros de luces (`ventanas.mjs`), documentados en el README; el contorno de sprites
y las hojas de un perro van con la skill `hoja-de-sprites`.

## Parámetros

1. **carpetaEntrada** (obligatorio): carpeta con PNG de 8 bits, RGB o RGBA. Se procesan todos los PNG. La herramienta solo lee PNG.
2. **carpetaSalida** (obligatorio): distinta de la de entrada. Nunca sobrescribas originales. Si el usuario no la da, propón una nueva y confirma.
3. **Opciones**, según la imagen:
   - Sin opciones: cielo gris plano o magenta puro, con limpieza del tinte rosa en los bordes.
   - `--lejano`: capa de ciudad lejana con bruma mezclada con el magenta.
   - `--sin-humo` (y `--humo-hasta=N`): humo dibujado sobre los tejados.
   - `--bordes=N`: imágenes que se encadenan en el ciclo (la ciudad usa 300).
   - `--recortar=auto` o `--recortar=x0,x1`: quitar columnas vacías o casas partidas en los extremos.
   - `--tolerancia=N`: solo si el fondo queda a medias o se come detalle.

Si no está claro el tipo de fondo, abre una imagen de la carpeta con Read antes de elegir.

## Ejecución

Desde la raíz del repo, con las rutas entre comillas si tienen espacios:

```
node tools/fondos/preparar.mjs "<carpetaEntrada>" "<carpetaSalida>" [opciones]
```

## Resultado

- Cada imagen sale con el mismo nombre en `carpetaSalida`, con el fondo transparente.
- Por cada imagen el script imprime la fila donde empieza el camino y cuántos píxeles bajar los pies de los aldeanos. Con `--recortar` también imprime las columnas que conserva.
- Da esas cifras al usuario y recuérdale lo que el README indica revisar a mano (la medida del camino es automática y quitar humo puede comerse grises claros).
- Si quiere ver el resultado, compón una vista previa con un script Node en el scratchpad, nunca dentro del proyecto.

## Relacionadas

- Siguiente paso para colocar la imagen en el ciclo: `montar-capa-escenario`, que usa la fila del camino que imprime este script.
- Para sus luces de noche: `luces-de-noche`.
- No modifiques los scripts de `tools/fondos/`: si algo falla, explica el fallo y propón el cambio sin aplicarlo.
