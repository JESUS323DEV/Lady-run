---
name: hoja-de-sprites
description: Convierte las animaciones de un perro o personaje del juego original (WebP animado) en una hoja de sprites para Phaser con contorno oscuro, y la registra en el laboratorio de Lady Run 2.0. Úsala cuando el usuario pida poner un perro, enemigo o personaje nuevo en el laboratorio o decida añadir un sprite del original.
argument-hint: <perro>
---

# Hoja de sprites

Phaser no anima WebP, así que cada animación del original se pasa a una hoja PNG con los fotogramas en fila. Lady y Muna ya están hechas así
y son el modelo (`src/game/assets/lady/lady-run-sheet.png` y `muna-run-sheet.png`).

Argumentos recibidos: $ARGUMENTS

## Origen (solo lectura: el original no se modifica)

`../lady-run-app/src/assets/ui/lady-sprite/sprite-run/<perro>-run/`: `<perro>-1.webp` es la carrera (WebP animado) y `<perro>-2.webp` el salto (una imagen).
Algunos perros traen la carrera en archivos sueltos en vez de un WebP animado: míralo antes de seguir.

## Estructura de la hoja

Fotogramas de 250x200 en fila: los de carrera primero y la pose de salto al final. Lady y Muna tienen 4 de carrera y el salto en el
fotograma 4 (`LADY_JUMP_FRAME` en `src/game/loaders/ladyAssets.ts`). Si un perro tiene otro número de fotogramas, hay que adaptar el
rango de la animación y el fotograma de salto.

## Pasos

1. **Extraer.** Usa una carpeta temporal en el scratchpad, nunca dentro del proyecto:
   ```
   ffmpeg -y -loglevel error -i "<perro>-1.webp" -fps_mode passthrough "<tmp>/f%d.png"
   ffmpeg -y -loglevel error -i "<perro>-2.webp" "<tmp>/j.png"
   ```
   Este ffmpeg no acepta `-vsync`: se usa `-fps_mode passthrough`. Cuenta los `f*.png` que salen.
2. **Montar la fila** (ejemplo con 4 de carrera y el salto; ajusta las entradas si el número cambia):
   ```
   ffmpeg -y -loglevel error -i f1.png -i f2.png -i f3.png -i f4.png -i j.png -filter_complex "[0:v]format=rgba[a];[1:v]format=rgba[b];[2:v]format=rgba[c];[3:v]format=rgba[d];[4:v]format=rgba[e];[a][b][c][d][e]hstack=inputs=5" hoja.png
   ```
   Comprueba el tamaño: `ffprobe -v error -show_entries stream=width,height -of csv=p=0 hoja.png` (1250x200 para 5 fotogramas).
3. **Contorno oscuro** (mismo que Lady, para que no se pierda con el escenario):
   `node tools/fondos/contorno.mjs <tmp>/hoja.png src/game/assets/lady/<perro>-run-sheet.png --ancho=250 --alto=200 --grosor=2 --color=1c1008`
4. **Registrar**, copiando el patrón de Muna: la constante y la carga de la hoja en `src/game/loaders/ladyAssets.ts` y su animación en
   `src/game/animations/ladyAnimations.ts`. Se usa donde haga falta (véase `src/game/run/phaseOne.ts`, que usa a Muna).
5. `npx tsc --noEmit`.
6. Si el usuario quiere ver el resultado, compón una vista previa de la hoja con un script en el scratchpad y ábrela con Read. La comprobación final es suya.

## Relacionadas

`revisar-reglas`, antes de dar el trabajo por terminado. `extraer-assets` si los fotogramas vienen dibujados sueltos en una sola imagen en vez de un WebP animado, e `inventario-assets` para localizar qué hojas ya existen.
