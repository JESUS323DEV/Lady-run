# Lady Run 2.0

Reconstruccion de Lady Run. Proyecto independiente del original (`../lady-run-app`), que no se modifica. Referencia de sistemas y recursos: `../lady-run-app/docs/lady-run-2-auditoria/`.

Etapa actual: prueba visual del bosque del Modo Libre con Lady corriendo. Sin mecanicas, economia, Supabase ni assets migrados.

## Tecnologias

- React + Vite: aplicacion y, mas adelante, menus y pantallas fuera de la partida.
- Phaser: motor del juego (render 2D, sprites, capas, particulas, camara, fisicas).
- Remotion: cinematicas y videos, entorno separado en `remotion/` (su propio `package.json`). No participa en el bucle de juego.
- JavaScript y CSS. Sin TypeScript.

## Estructura

```
index.html
vite.config.js
src/
  main.jsx, App.jsx, index.css
  game/
    PhaserGame.jsx          contenedor React; crea y destruye la instancia de Phaser
    gameConfig.js           configuracion de Phaser (860x440, FIT, pixelArt)
    testEvents.js           nombres de eventos entre los controles y la escena
    scenes/ForestScene.js   escena: monta el escenario y a Lady
    scenery/ForestScenery.js  escenario del bosque: fondo desplazable y eleccion de efectos
    effects/                  biblioteca de efectos reutilizables (ver su README)
    animations/ladyAnimations.js  definicion de la animacion de carrera
    loaders/ladyAssets.js, forestAssets.js   carga de recursos
    assets/forest/libre-bosque-estatica.webp  fondo original (copia sin modificar)
    assets/lady/lady-run-sheet.png  fotogramas de Lady en fila (1000x200)
  ui/LadyAnimationControls.jsx  controles de prueba: reproducir, pausar, velocidad
remotion/                   proyecto Remotion independiente
  src/index.js, Root.jsx, Placeholder.jsx
```

## Comandos

- `npm run dev`, `npm run build`, `npm run preview`: juego.
- En `remotion/`: `npm run studio`, `npm run render`.

Las carpetas para escenarios, sprites, efectos y precarga se crearan cuando haya contenido real.

## Sprites de Lady

`lady-run-sheet.png` sale de `lady-1.webp` del original (WebP animado, 4 fotogramas de 250x200, 130 ms cada uno). Phaser no anima WebP, asi que los 4 fotogramas se colocaron en fila en un PNG sin alterar sus pixeles. Los originales no se modifican.

## Escenario del bosque

Usa la imagen fija original del bosque (75 KB) en lugar del WebP animado (13 MB). Es una sola imagen plana, sin capas separadas, asi que se desplaza entera (velocidad en `BACKGROUND_SPEED` de `ForestScenery.js`). Los efectos adaptan la biblioteca grafica de HighLoop (`src/grafico`, usada en `LaboratorioCanvas`): niebla, rayos de luz, sombras de follaje, luz calida, particulas y vineta. Las texturas se dibujan una vez y solo se animan sprites segun el tiempo; sin assets nuevos. Parallax real requeriria capas separadas.
