# 1. Inventario de fondos de Lady Run

Estado: solo análisis. No se ha modificado ninguna imagen ni código. Fecha: 2026-12-26.

Abreviatura de rutas: `GR/` = `lady-run-app/src/assets/ui/icons-hud/hud-modals/game-run/`. `CSS` = `lady-run-app/src/styles/modals/RunnerScreen.css`. `RS` = `lady-run-app/src/screens/modalRunner/RunnerScreen.jsx`. `PRE` = `lady-run-app/src/screens/modalRunner/runnerPreloadAssets.js`.

Cómo se determinó "Estado": búsqueda del nombre de cada archivo en el código y el CSS. "Utilizado" significa referenciado **y** alcanzable desde la interfaz. "Referenciado, inalcanzable" significa que el código lo importa pero ninguna ruta de la interfaz llega a él (según `docs/lady-run-2-auditoria/02-modos-de-juego.md`). "No utilizado" significa sin referencias.

## Resumen de cantidades

| Concepto | Cantidad |
|---|---|
| Archivos de fondo con contenido escénico dentro del repositorio | **31** |
| Archivos con nombre de fondo que no son escenarios (foto de un perro) | 1 (`dayo-fondo.jpeg`) |
| Fondos horizontales animados 860x440 (167 fotogramas) | 14 |
| Fondos horizontales estáticos | 7 (6 fijos de Libre + `fondo-1.webp`) |
| Fondos verticales 941x1672 (Historia, mapa, taberna) | 10 (8 animados, 2 estáticos) |
| Escenarios únicos, variantes agrupadas (familias) | **13** |
| Escenas distintas contando cada variante | 17 |
| Fondos fuera del repositorio (borradores y fuentes en el escritorio) | unas 48 imágenes escénicas más 4 fuentes (ver sección 5) |

Escenarios únicos (familias), 13: Bosque con minas, Ciudad medieval, Desierto, Nieve, Cañón de las minas, Pradera con lago (con su variante `fondo-1`), Mina interior (3 escenas), Aldea (3 escenas), Bosque denso (Historia), Bosque con rocas y río (Historia), Habitación nocturna (8 archivos), Mapa del bosque, Taberna interior.

No están contados: los 6 marcos de avatar animados de `src/assets/ui/marcos-avatar/marco-fondo/` (marcos de interfaz, no escenarios) ni `public/og-image.png` (imagen promocional).

## 2. Fondos de partida horizontales (860x440)

Todos los animados: WebP, **167 fotogramas de 100 ms (16,7 s), en bucle**, y su movimiento es un desplazamiento horizontal horneado a 5 px por fotograma (50 px/s). Ver sección "Animación horneada" en el doc 2.

### 2.1 Modo Libre (utilizados)

| Escenario | Archivo | Estado | Formato | Dim. | Animación | Peso |
|---|---|---|---|---|---|---|
| Bosque con minas | `GR/escenarios-run-libre/libre-bosque.webp` | Utilizado | WebP | 860x440 | Animado 167 f | 12,9 MB |
| Bosque con minas | `GR/escenarios-run-libre/img-fija/libre-bosque-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 74 KB |
| Ciudad medieval | `GR/escenarios-run-libre/libre-ciudad.webp` | Utilizado (también 4ª escena del bioma Ciudad) | WebP | 860x440 | Animado 167 f | 14,7 MB |
| Ciudad medieval | `GR/escenarios-run-libre/img-fija/libre-ciudad-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 85 KB |
| Desierto | `GR/escenarios-run-libre/libre-desierto.webp` | Utilizado | WebP | 860x440 | Animado 167 f | 7,5 MB |
| Desierto | `GR/escenarios-run-libre/img-fija/libre-desierto-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 42 KB |
| Nieve | `GR/escenarios-run-libre/libre-hielo.webp` | Utilizado | WebP | 860x440 | Animado 167 f | 12,9 MB |
| Nieve | `GR/escenarios-run-libre/img-fija/libre-hielo-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 77 KB |
| Cañón de las minas | `GR/escenarios-run-libre/libre-minas.webp` | Utilizado | WebP | 860x440 | Animado 167 f | 12,5 MB |
| Cañón de las minas | `GR/escenarios-run-libre/img-fija/libre-minas-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 71 KB |
| Pradera con lago | `GR/escenarios-run-libre/libre-pradera.webp` | Utilizado | WebP | 860x440 | Animado 167 f | 6,5 MB |
| Pradera con lago | `GR/escenarios-run-libre/img-fija/libre-pradera-estatica.webp` | Utilizado | WebP | 860x440 | Estático | 38 KB |

Referencias: CSS `.runner-track-scene-libre-*` (líneas 639-701, estáticos 665-685), `RS` importa los estáticos en las líneas 134-139 y los asigna en la 483. Cada estático es el fotograma 0 de su animado (diferencia media entre 0 y 2 sobre 255; el de hielo es idéntico).

### 2.2 Biomas Mina y Ciudad (referenciados, inalcanzables)

| Escenario | Archivo | Estado | Dim. | Animación | Peso |
|---|---|---|---|---|---|
| Mina interior 1 | `GR/escenarios-run/card-1/escenario-mina-1.webp` | Referenciado, inalcanzable (modo biomas) | 860x440 | Animado 167 f | 12,7 MB |
| Mina interior 2 | `GR/escenarios-run/card-1/escenario-mina-2.webp` | idem | 860x440 | Animado 167 f | 14,0 MB |
| Mina interior 3 | `GR/escenarios-run/card-1/escenario-mina-3.webp` | idem | 860x440 | Animado 167 f | 15,2 MB |
| Aldea 1 | `GR/escenarios-run/card-2/escenario-ciudad-1.webp` | idem | 860x440 | Animado 167 f | 7,5 MB |
| Aldea 2 | `GR/escenarios-run/card-2/escenario-ciudad-2.webp` | idem | 860x440 | Animado 167 f | 12,7 MB |
| Aldea 3 | `GR/escenarios-run/card-2/escenario-ciudad-3.webp` | idem | 860x440 | Animado 167 f | 10,6 MB |

Referencias: `RS` líneas 123-128 y 277-278 (`BIOMES`), CSS 705-725. **No existe versión estática de ninguno**; solo los animados.

### 2.3 Historia: capítulo 1 (referenciados, inalcanzables)

| Escenario | Archivo | Estado | Dim. | Animación | Peso |
|---|---|---|---|---|---|
| Bosque denso | `GR/assets-historia/capitulo-1-bosque-escenarios/bosque1.webp` | Referenciado, inalcanzable (Historia) | 860x440 | Animado 167 f | 16,9 MB |
| Bosque con rocas y río | `GR/assets-historia/capitulo-1-bosque-escenarios/bosque2.webp` | idem | 860x440 | Animado 167 f | 13,6 MB |

Referencias: CSS 649-653, `RS` 340-342 (`CHAPTER1_NODE_RUN_CONFIG`). Sin versión estática.

### 2.4 Otros horizontales

| Escenario | Archivo | Estado | Dim. | Animación | Peso |
|---|---|---|---|---|---|
| Pradera con lago, versión anterior | `GR/fondo-1.webp` | Referenciado; se aplica como `.runner-track-static` a la pista CPU en la pantalla de game over (RS 3322, CSS 733, PRE 74). Alcance real no confirmado | 1823x863 | Estático | 73 KB |

## 3. Fondos verticales (941x1672)

Todos WebP salvo la taberna (PNG). Pensados para pantallas de menú, cinemática y mapa, no para la pista.

| Escenario | Archivo | Estado | Animación |
|---|---|---|---|
| Habitación nocturna, selección de capítulo | `GR/assets-historia/assets-hud-ui/fondos/fondo-fijo-seleccion.webp` | Referenciado, inalcanzable (Historia). PRE 100, RS 13 | Estático, 95 KB |
| Habitación, menú de Historia 1 | `GR/assets-historia/assets-hud-ui/fondos/fondo-principal-historia.webp` | idem (RS 9) | 30 f, 300 ms, 294 KB |
| Habitación, menú de Historia 2 | `.../fondo-principal-historia2.webp` | idem (RS 10) | 6 f, 300 ms, 106 KB |
| Habitación, menú de Historia 3 | `.../fondo-principal-historia3.webp` | idem (RS 11) | 7 f, 600 ms, 140 KB |
| Habitación, tráiler | `GR/assets-historia/assets-hud-ui/fondos/trailer/fondo-trailer.webp` | idem (RS 12) | 52 f, 300 ms, 941 KB |
| Habitación, prólogo parte 0 | `GR/assets-historia/prologo-part-1/escenas/escena-1/lore-lady-prologo-part0.webp` | idem (RS 6) | 8 f, 300 ms, 196 KB |
| Habitación, prólogo parte 0,5 | `.../lore-lady-prologo-part0-5.webp` | idem | 2 f, 300 ms, 105 KB |
| Habitación, prólogo parte 1 | `.../lore-lady-prologo-part1.webp` | idem (RS 5) | 43 f, 300 ms, 872 KB |
| Mapa del bosque | `GR/assets-historia/prologo-part-2/fondos/map-bosque.webp` | Referenciado (RS 8, 4294, 4321). Se usa también en el mapa de Eventos, que es el modo parcialmente alcanzable | 12 f, 200 ms, 716 KB |
| Taberna interior | `lady-run-app/src/assets/backgrounds/bg-modal-raids/bg-raids-passive/raids-passive-bg.png` | Utilizado como fondo del modal de la tienda (`LadyRunShopModal.css:13`, PRE 143) | Estático, 2,0 MB |

## 4. Archivos con nombre de fondo que no son escenarios

| Archivo | Estado | Contenido |
|---|---|---|
| `lady-run-app/src/assets/ui/icons-pets/forge/dayo-fondo.jpeg` (768x1024) | No utilizado (0 referencias) | Fotografía de un perro con una capa de Superman sobre un suelo de terrazo. No es un escenario |

## 5. Fuera del repositorio (escritorio)

Carpetas de trabajo que **no forman parte de `lady-run-app`**. No se han importado a ningún proyecto. Su clasificación se hizo con hojas de miniaturas (ver doc 2); los índices son el orden alfabético dentro de la carpeta. No se ha verificado qué borrador corresponde a qué fondo final salvo donde se indica.

| Carpeta | Contenido |
|---|---|
| `C:\Users\Jesus\Desktop\esenarios-lady-run\` (4 PNG) | Cuatro fuentes de escenario: pradera con río (1774x887), bosque denso (1536x1024), playa con palmeras (1672x941), bosque con minas (1672x941, origen visible de `libre-bosque`). La **playa no existe en el juego**; es la usada en la composición de HighLoop |
| `C:\Users\Jesus\Desktop\lady-run\` (118 imágenes) | Borradores y recursos de todo tipo (sprites, iconos, UI, capturas). Unos 48 son fondos o mapas; detalle en el doc 2 |
| `C:\Users\Jesus\Desktop\lore-lady-run\lady\lady-lore-img\` (22 PNG) | Cuadros de la secuencia de la habitación (941x1672, 13 imágenes) y 9 sprites del efecto de luz dorada (programador y perro absorbidos) |
| `C:\Users\Jesus\Desktop\ladyRunItch\bg.png` (1672x941) | Ciudad medieval (variante de `libre-ciudad`) |
| `C:\Users\Jesus\Desktop\assets-prox\` (2 PNG, 2172x724) | Dos bandas de miniaturas de cueva (cristales azules y cristales verdes). No son fondos de pista |
