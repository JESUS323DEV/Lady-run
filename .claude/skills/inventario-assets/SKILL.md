---
name: inventario-assets
description: Busca y cataloga los archivos gráficos de las carpetas que se indiquen, incluidas carpetas fuera del proyecto, clasificándolos (imagen, spritesheet, animación, Aseprite) con formato, dimensiones, fotogramas y etiquetas (escenario, personaje, enemigo, obstáculo, efecto, ave, ui), y detecta duplicados por contenido. Úsala cuando el usuario pregunte qué assets tiene, si ya existe una imagen, dónde está algo o pida ordenar o revisar sus carpetas de recursos. Nunca mueve ni modifica los originales.
argument-hint: "[carpetas a escanear | texto a buscar]"
---

# Inventario de assets

Argumentos recibidos: $ARGUMENTS

La herramienta es `tools/inventario/inventario.mjs` (sin dependencias). Solo lee; el único archivo que escribe es el índice `tools/inventario/indice.json`, que git ignora. **Nunca mueve, renombra, modifica ni borra originales**, y esta skill tampoco debe hacerlo aunque encuentre duplicados: los lista y el usuario decide.

## Comandos

```
node tools/inventario/inventario.mjs escanear <carpeta> [<carpeta> ...] [--forzar]
node tools/inventario/inventario.mjs buscar [texto] [--etiqueta=x] [--tipo=x] [--formato=x] [--min-ancho=N] [--max-ancho=N] [--min-alto=N] [--max-alto=N] [--frames=N] [--carpeta=texto] [--limite=N]
node tools/inventario/inventario.mjs duplicados
node tools/inventario/inventario.mjs resumen
```

Carpetas habituales: `src/game/assets` (juego), `C:\Users\Jesus\Desktop\imagenes originales lady-run-2` (imágenes generadas y sin integrar) y, si hace falta, `../lady-run-app/src/assets` (original, solo lectura).

## Cómo trabajar

1. Si el usuario pregunta por algo concreto y no hay índice, o dice que ha añadido archivos, ejecuta `escanear` con las carpetas pertinentes. Es incremental: solo relee lo nuevo o cambiado y quita del índice lo que ya no existe en las carpetas escaneadas. Usa `--forzar` si cambiaron las reglas de clasificación.
2. Responde con `buscar`, `duplicados` o `resumen` según la pregunta. `buscar [texto]` mira la ruta **dentro** de la carpeta escaneada (no el nombre de la carpeta raíz).
3. Di siempre desde qué carpetas se escaneó, para que el usuario sepa qué cubre la respuesta.

## Qué significa cada clasificación

- `tipo`: `aseprite` (cabecera .aseprite), `animacion` (PNG animado, WebP animado o GIF con más de un fotograma), `spritesheet` (nombre con sheet, hoja, sprite, atlas, o imagen muy apaisada y baja) e `imagen` (el resto).
- `etiquetas`: salen de palabras del nombre y de la ruta interna (fondo, ciudad, lady, enemigo, piedra, lluvia, gorrión, icono...). Un archivo sin etiqueta no es "desconocido", solo no tiene palabras reconocibles.

## Limitaciones (decirlas cuando importen)

- La clasificación es por nombre, ruta, formato y proporciones, **no reconoce el contenido de la imagen**. Un `spritesheet` puede ser un fondo apaisado y una `imagen` puede ser una hoja sin "sheet" en el nombre.
- Duplicados: solo mismo contenido exacto (hash de archivo). La misma imagen guardada en otro formato, recomprimida o con otro tamaño no se detecta.
- Formatos leídos: PNG (incluye APNG), WebP (incluye animado), GIF (fotogramas aproximados), JPEG, Aseprite (cabecera) y SVG (sin dimensiones). Otros formatos se ignoran.
- Ignora `node_modules`, `.git`, `dist` y `.vite`.

## Enlaces

- Para recortar sprites sueltos de una hoja encontrada: `extraer-assets`.
- Para pasar un WebP animado del original a hoja de Phaser: `hoja-de-sprites`.
- Para revisar el estado de las imágenes de un escenario nuevo: `preparar-escenario`.
