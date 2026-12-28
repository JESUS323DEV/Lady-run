# Biblioteca de efectos

Efectos visuales reutilizables para escenarios de Phaser. Cada uno vive en su archivo y se importa por separado. El escenario decide cuales usa y con que valores; la biblioteca implementa la logica. Ejemplo real: `../scenery/climate.js`.

## Como usar un efecto en otro escenario

```js
import { createFog, createLightRays, rgb } from '../effects/index.js'

const fog = createFog(scene, { y: 300, color: rgb(225, 238, 226), opacity: 0.2, depth: 5 })
// En cada fotograma, con el tiempo en segundos:
fog.update(t)
```

Todos los efectos son funcion del tiempo `t`: no guardan estado entre fotogramas. Quien los usa decide como avanza `t` (pausa, velocidad). Todas las opciones son opcionales y tienen valor por defecto; el tamaño por defecto es el de la escena (`scene.scale`).

## Contrato comun

Cada `createX(scene, opciones)` devuelve:

| Miembro | Que hace |
| --- | --- |
| `update(t, scroll)` | Coloca el efecto para el instante `t` (reloj ambiental). `scroll` es el reloj del mundo, que avanza con la velocidad del suelo y solo usan los efectos que se desplazan con el fondo; si se omite vale `t`. No hace nada si esta desactivado |
| `setEnabled(bool)` | Lo activa o desactiva sin afectar a los demas |
| `setIntensity(n)` | Multiplica su opacidad (1 = la configurada) |
| `destroy()` | Libera sus objetos de Phaser (se puede llamar mas de una vez) |
| `enabled`, `intensity` | Estado actual |

Los efectos no usan eventos de Phaser. Las texturas que necesitan (degradados dibujados en codigo) se crean una vez por escena y se reutilizan; las libera Phaser al destruir el juego.

## Efectos

Todos admiten tambien `depth` (orden de dibujado) e `intensity` (valor inicial del multiplicador).

| Efecto | Para que sirve | Opciones principales |
| --- | --- | --- |
| `createFog` | Niebla de manchas suaves que derivan y respiran | `seed`, `count`, `width`, `y`, `height`, `radius`, `color`, `opacity`, `speed` |
| `createDapples` | Sombras de follaje sobre el suelo | `seed`, `count`, `width`, `y`, `height`, `radius`, `color`, `opacity`, `speed` (el del suelo) |
| `createLightRays` | Haces de luz en mezcla aditiva | `seed`, `count`, `origin`, `angle`, `spread`, `length`, `color`, `opacity` |
| `createSunGlow` | Halo del sol que respira | `x`, `y`, `width`, `height`, `color`, `opacity` |
| `createColorGrade` | Capa de color uniforme (luz calida o fria) | `color`, `opacity`, `width`, `height` |
| `createVignette` | Oscurece los bordes | `width`, `height`, `color` |
| `createGradientOverlay` | Degradado vertical de color con transparencia por punto (cielo de atardecer, suelo mas oscuro) | `stops` (`at`, `color`, `alpha`), `blend`, `opacity` |
| `createRipples` | Anillos que se abren: salpicaduras de lluvia o ondas en el agua | `count`, `area`, `lifetime`, `maxRadius`, `squash`, `color`, `opacity` |
| `createLightning` | Relampagos con destello y rayo ramificado; expone `level` para modular otros efectos | `interval`, `firstAt`, `jitter`, `flashColor`, `flashOpacity`, `bolt`, `boltEndY` |
| `createDustDevil` | Torbellino de polvo que cruza la escena cada cierto tiempo | `interval`, `duration`, `area`, `speed`, `height`, `baseRadius`, `topRadius`, `count`, `spin`, `size`, `color`, `opacity` |
| `createWindowLights` | Luces calidas de ventanas y faroles, ancladas al fondo, con parpadeo y variacion lenta | `points` (`x`, `y` en la imagen), `color`, `haloScale`, `opacity`, `haloOpacity`, `poolOpacity` (y `pool` por luz: charco en el suelo), `flicker`, `variation`, `speed`, `loopWidth` |
| `createLitWindows` | Ventanas encendidas dibujadas (recortes de una capa de luces) con halo calido; se encienden una a una al subir la intensidad, y resplandor suave por edificio | `texture`, `image`, `windows` (`x`, `y`, `w`, `h` en la capa), `haloScale`, `haloOpacity`, `poolOpacity`, `poolSize`, `poolDrop` (charco de luz bajo los de `ground: true`), `sunSide` (apaga las luces del lado al que da el sol), `buildingGap`, `glowColor`, `glowOpacity`, `glowPad`, `stagger`, `flicker`, `speed`, `loopWidth` |
| `createNightLift` | Aclara personajes de noche: copia teñida encima de la penumbra y halo calido leve; la intensidad es el nivel de noche | `targets` (`sprite`, `height`), `tint`, `haloColor`, `haloOpacity`, `depth` |
| `createChimneySmoke` | Humo suave que sube desde puntos del fondo | `sources` (`x`, `y` en la imagen), `puffs`, `lifetime`, `rise`, `drift`, `wobble`, `size`, `color`, `opacity`, `speed`, `loopWidth` |

Los efectos anclados (`createWindowLights`, `createChimneySmoke`) reciben coordenadas de la imagen del fondo mas su `speed` y `loopWidth`; `anchorX` las convierte a pantalla.
| `createPuddles` | Charcos de agua ovalados (con otros colores y sin anillos sirve para manchas de nieve) con brillo y anillos de gotas, repartidos por franjas del suelo y desplazados con el fondo | `seed`, `zones` (`y`, `height`, `count`, `width`, `squash`), `color`, `opacity`, `sheenColor`, `rippleColor`, `speed`, `loopWidth` |
| `createStars` | Estrellas fijas que titilan y derivan despacio con el cielo | `seed`, `count`, `area`, `size`, `colors`, `twinkle`, `opacity`, `speed`, `loopWidth` |
| `createMoon` | Luna con crateres y halo frio, que deriva con el cielo | `x`, `y`, `radius`, `color`, `haloColor`, `haloScale`, `haloOpacity`, `speed`, `loopWidth` |
| `createParticleField` | Polvo luminoso (`shape: 'glint'`), hojas (`'leaf'`) y rachas de viento o arena (`'streak'`) | `seed`, `count`, `lifetime`, `area`, `vx`, `vy`, `sway`, `size`, `colors`, `flicker`, `opacity`, `additive`, `spin` |

El detalle de cada opcion esta en el comentario al inicio de cada archivo.

## Archivos internos

- `createEffect.js`: contrato comun.
- `textures.js`: texturas dibujadas en codigo.
- `anchor.js`: conversion de coordenadas del fondo a pantalla.
- `utils.js`: azar determinista y ruido (de HighLoop), `rgb`.
