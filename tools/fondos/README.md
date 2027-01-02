# Preparar fondos

Herramienta para dejar listos los fondos de escenario que salen del generador de imagenes. No
necesita instalar nada, solo Node.

## Uso

```
node tools/fondos/preparar.mjs <carpetaEntrada> <carpetaSalida> [opciones]
```

Ejemplo para los barrios de la ciudad:

```
node tools/fondos/preparar.mjs "../imagenes originales lady-run-2/ciudad-edificios" salida --sin-humo --bordes=300
```

Opciones:

- `--tolerancia=14`: cuanto se parece un pixel al cielo plano para quitarlo.
- `--sin-humo`: borra tambien el humo dibujado sobre los tejados.
- `--humo-hasta=545`: fila de la imagen por debajo de la cual no se busca humo (para no tocar toldos).
- `--bordes=300`: funde los bordes izquierdo y derecho en ese ancho, en pixeles de la imagen.

## Que hace

1. Quita el cielo plano (gris uniforme, o magenta si el fondo ya viene recortado a color).
2. Con `--sin-humo`, borra el humo dibujado.
3. Con `--bordes`, funde los bordes para encadenar imagenes.
4. Mide donde empieza el camino y dice cuanto bajar los pies de los aldeanos.

Las imagenes de entrada deben ser PNG de 8 bits, RGB o RGBA.

## Hojas de aves

```
node tools/fondos/aves.mjs <hoja.png> <carpetaSalida>
```

Corta la hoja de aves (tres especies en filas, 24 dibujos por fila: parado 4, caminar 6, despegar 4, volar 6, aterrizar 4) en una hoja de sprites por especie, con celdas iguales y el centro de masa del pajaro en el centro. Si dos dibujos salen pegados los separa. Imprime el tamano de celda y lo que hay de los pies al centro, que se copian a `src/game/loaders/birdAssets.ts`.

## Cosas a revisar a mano

- La medida del camino es automatica. En la aldea medieval da la fila 802 (el camino llano) y
  a ojo la base de las casas esta en la 758, asi que los pies de los aldeanos van a 26,5 px y no
  a los 48,1 que dice la herramienta. Conviene mirar la imagen cuando el numero parezca mucho.
- Quitar el humo puede comerse algun gris claro de piedra o de una grua. Mira el resultado.

## Lo que todavia no hace

- Detectar ventanas y faroles de una pareja de imagenes (encendida y apagada).
- Registrar el fondo en el juego (eso se sigue haciendo en `src/game/scenery`).

## Otras herramientas de esta carpeta

- `comparar.mjs`: diferencia entre dos imagenes alineadas, en un PNG transparente (skill `comparar-imagenes`).
- `extraer.mjs`: recorta los sprites sueltos de una hoja en PNG independientes; usa `componentes.mjs` y `fondo.mjs` (skill `extraer-assets`).
- `generar-rio.mjs`: genera la textura de un rio en pixel art (agua con degradado, rayas de corriente y destellos, sin costura por los lados). El de la pradera, `src/game/assets/agua/rio-pradera.png`, salio con `node tools/fondos/generar-rio.mjs <salida.png>` (semilla 7, filas 676 a 796, celda 5, colores por defecto); otra semilla o colores dan otros rios.
- `aves.mjs`, `contorno.mjs`, `ventanas.mjs`, `regenerar-luces.mjs`: ver la cabecera de cada archivo.

Fuera de esta carpeta: `tools/inventario/inventario.mjs` (skill `inventario-assets`) y `tools/recuperar/dependencias.mjs` (skill `recuperar-modulo`).
