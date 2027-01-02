---
name: luces-de-noche
description: Incorpora o actualiza las luces de noche, ventana a ventana, de las imágenes del escenario por capas de Lady Run 2.0 (pares "apagado" y "solo luces" exportados de Aseprite). Registra las luces en layeredAssets.ts y regenera los recuadros en lightBoxes.ts. Úsala cuando el usuario aporte imágenes de luces, diga que ha hecho las luces de un fondo o pida regenerar los recuadros de luces.
argument-hint: "[nombre de la imagen]"
---

# Luces de noche

Cada imagen del escenario puede llevar una segunda imagen con solo sus luces, que aparece de noche. El
efecto (encendido escalonado, halo, resplandor por edificio) ya está hecho en `src/game/scenery/stripLights.ts`
y no se toca aquí. Esta skill solo mete las imágenes nuevas y regenera los recuadros.

Argumentos recibidos: $ARGUMENTS

## Lo que debe traer el usuario

- `<nombre>.png`: la escena apagada. Si la imagen ya existe, esta sustituye a la actual.
- `<nombre>-luces.png`: solo los píxeles de luz (la llama del farol, el cristal de la ventana, el brasero), sin poste ni pared, con fondo transparente y **el mismo tamaño** que la escena. Si se ve el poste entero encendido, hay que exportar solo la capa de la luz.

Si el usuario solo tiene dos versiones de la escena (apagada y encendida) y no la capa de luces suelta, se puede intentar sacarla con la skill `comparar-imagenes`, que deja solo los píxeles que cambian. Solo sirve si ambas están alineadas al píxel y la encendida solo añade luz.

Ambas van en `src/game/assets/city/capas-nuevas/`. Comprueba que miden lo mismo:
`ffprobe -v error -show_entries stream=width,height -of csv=p=0 <archivo>`.

## Pasos

1. **Registrar.** En `src/game/loaders/layeredAssets.ts`, importa el `-luces.png` y añade a la entrada de esa imagen
   `nightLights: { texture: '<textura>-lights', url: <import> }`. La textura de luces es la de la imagen más el sufijo `-lights`. Las entradas
   existentes son el modelo. `loadLayeredAssets` ya carga las luces de todos los tipos de entrada: no hay que cambiar nada más.
   Si la imagen es nueva y no está en el ciclo, primero hay que montarla con la skill `montar-capa-escenario`.
2. **Regenerar los recuadros.** `node tools/fondos/regenerar-luces.mjs`. Lee todos los `nightLights` del registro y llama a `ventanas.mjs`
   con todos los pares (hace falta, porque reescribe el archivo entero). Muestra las luces detectadas por imagen.
   Nunca edites `src/game/scenery/lightBoxes.ts` a mano.
3. `npx tsc --noEmit`.
4. Cuéntale al usuario cuántas luces salieron en cada imagen. Si una cifra parece baja o alta, pueden ajustarse `--union` y `--minimo` (véase la cabecera de `tools/fondos/ventanas.mjs`).

## Lo que el usuario debe comprobar (la verificación visual es suya)

- Que las luces encajan con la escena en el ciclo de noche despejada.
- Que el nivel de luces **no es un fallo** cuando hay clima: las luces siguen el nivel `windowLights` de `src/game/scenery/ambiences.ts`. Con nevado o lluvia quedan luces a medias a propósito, y en un atardecer despejado están apagadas.
- La opacidad máxima de las luces de una capa se ajusta con `lightsAlpha` (véase `ExtraLayer` en `layeredAssets.ts`).
