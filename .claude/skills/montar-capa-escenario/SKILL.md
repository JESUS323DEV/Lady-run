---
name: montar-capa-escenario
description: Monta una imagen de escenario ya preparada (fondo transparente) en el ciclo de Ciudad por capas de Lady Run 2.0. Calcula la y para alinear su suelo con las demás imágenes y la registra en layeredAssets.ts. Úsala cuando el usuario diga que hay una imagen nueva para el ciclo o pida colocar, alinear o añadir una calle, un mercado o una capa al escenario.
argument-hint: <imagen> <fila del camino> <intro | alternates | capa>
---

# Montar capa de escenario

Se usa después de `preparar-escenario`, que deja la imagen con fondo transparente e imprime la fila del camino.
Si la imagen lleva luces de noche, el paso siguiente es `luces-de-noche`.

Argumentos recibidos: $ARGUMENTS

## Datos necesarios

1. La imagen preparada, en `src/game/assets/city/capas-nuevas/<nombre>.png` (1755x896 salvo que sea más estrecha).
2. La **fila del camino** que imprimió `preparar-escenario` ("camino desde la fila F de 896").
3. Dónde va, según el ciclo de `LandscapeName` `ciudad-capas`: `intro` (antes de la imagen principal, al empezar), `alternates` (después de la principal) o `extraLayers` (capa de fondo o de suelo, con su velocidad y profundidad). El orden dentro del array es el orden del ciclo.

Si falta alguno, pregúntalo en texto plano.

## Cálculo de la y

`y = -round((F - 704) * 440 / 896) + 3`

- 704 es la fila del camino de la primera calle, la referencia de todas.
- 440 / 896 es la escala a la que se muestran las imágenes.
- El `+3` mete la base bajo la hierba del suelo para que no quede una rendija con el horizonte.

`node -e "console.log(-Math.round((F - 704) * 440 / 896) + 3)"`, cambiando F.

La medida automática del camino puede fallar (véase "Cosas a revisar a mano" en `tools/fondos/README.md`). Si la base de las casas no parece coincidir con la fila que dio el script, usa la de las casas.

## Pasos

1. En `src/game/loaders/layeredAssets.ts`: importa la imagen y añade la entrada en el array elegido con `texture: 'city-layers-<nombre>'`, `url` y la `y` calculada. Copia el estilo de las entradas vecinas, incluido el comentario en español que explica la alineación.
2. `npx tsc --noEmit`.
3. Una imagen en un escenario nuevo (no `ciudad-capas`) además necesita su `LandscapeName` y su entrada en `LANDSCAPES`, y registrarse en `src/game/scenery/sceneries.ts`. Consulta cómo lo hacen los escenarios existentes.

## Lo que el usuario debe comprobar (la verificación visual es suya)

- La unión con las imágenes vecinas: sin cortes bruscos de color ni franjas.
- Que la base de los edificios apoya en el suelo igual que en las demás, sin rendija ni flotando. Si falla, se ajusta la `y` de 1 en 1 o de 3 en 3.
