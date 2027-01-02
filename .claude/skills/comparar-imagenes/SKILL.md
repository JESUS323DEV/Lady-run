---
name: comparar-imagenes
description: Compara dos imágenes píxel a píxel y genera un PNG transparente con solo los píxeles que cambian en la segunda, con las mismas dimensiones y coordenadas para poder superponerlo. Sirve para extraer capas de iluminación (noche encendida menos noche apagada) sin IA. Úsala cuando el usuario tenga dos versiones de una misma imagen y quiera aislar lo que se añadió, o diga "saca la diferencia" o "extrae las luces" de un par de imágenes.
argument-hint: "<base.png> <modificada.png> <salida.png> [tolerancia]"
---

# Comparar imágenes

Argumentos recibidos: $ARGUMENTS

La herramienta es `tools/fondos/comparar.mjs` (sin dependencias, usa `tools/fondos/png.mjs`). No se reescribe aquí.

```
node tools/fondos/comparar.mjs <base.png> <modificada.png> <salida.png> [--tolerancia=N]
```

- La salida conserva ancho, alto y coordenadas: cada píxel cambiado lleva el color de la **segunda** imagen y el resto es transparente.
- `--tolerancia` (0 a 255, por defecto 8) es la diferencia máxima por canal que se sigue dando por "igual". Con 0 cualquier ruido cuenta. Si aparecen motas sueltas, sube la tolerancia; si faltan zonas tenues (halos), bájala.
- El script imprime cuántos píxeles cambian y la caja que ocupan.

## Antes de fiarte del resultado

1. **Las dimensiones deben coincidir.** Si no, el script se para con un error (código 2) y dice las medidas. No se reescala por su cuenta: hay que decidir con el usuario cómo igualarlas.
2. **Lee los AVISO que imprime:**
   - "rehecha entera" (más del 60% de píxeles cambiados): la segunda imagen se regeneró en vez de editarse, y la diferencia no sirve como capa. Suele pasar con generadores de imágenes. Dilo al usuario y no uses el resultado.
   - "posible desalineación": un desplazamiento de pocos píxeles reduce mucho la diferencia. Hay que alinear las imágenes antes.
3. **Mira el resultado.** Genera una vista previa sobre fondo oscuro con un script Node corto en el scratchpad y léela con Read (nunca navegador ni capturas). Comprueba que solo aparece lo añadido.

## Limitaciones

- Solo funciona si las dos imágenes están alineadas al píxel y la segunda solo **añade** cosas. Lo que se quita o se oscurece en la segunda también aparece como cambio.
- Lo semitransparente (halos suaves) se toma como píxel completo de la segunda imagen, no como la diferencia de color, así que puede verse más opaco de lo real.
- Solo PNG de 8 bits RGB o RGBA sin entrelazado (limitación de `png.mjs`). Para otros formatos, convertir antes con ffmpeg.

## Enlaces

- Para meter luces de noche en el juego con el resultado, sigue la skill `luces-de-noche` (la capa de luces debe venir sin poste ni pared y del mismo tamaño que la escena).
- Si el usuario quiere separar sprites sueltos de una hoja en vez de comparar versiones, es `extraer-assets`.

No modifica los originales ni el juego, y no hace commit ni push.
