# 4. Efectos nuevos reutilizables

Lista consolidada de módulos nuevos que saldrían de la propuesta (doc 3). Cada uno se concibe como módulo de la biblioteca `src/game/effects/`, con el mismo contrato que los actuales (`update(t)`, `setEnabled`, `setIntensity`, `destroy`), configurable, **no como copia por escenario**. Estado: solo propuesta. No se ha implementado nada ni se ha medido el coste en móvil.

## Resumen

| # | Efecto | Tipo | Escenarios que lo usarían | Coste móvil previsto | Depende de |
|---|---|---|---|---|---|
| 1 | Anclaje al fondo (base de los efectos anclados) | Utilidad | Ciudad, aldea, mina, taberna, mapa del bosque | Nulo | Posiciones medidas a mano |
| 2 | Luz puntual con parpadeo | Efecto | Mina, taberna, ciudad, aldea, herrería | Bajo (pocos sprites aditivos) | 1 |
| 3 | Humo ascendente | Efecto | Ciudad, aldea, tren (borrador) | Bajo a medio | 1 |
| 4 | Precipitación (nieve, lluvia, ceniza) | Ampliación de partículas | Nieve, lava (borrador) | Bajo a medio | Nada |
| 5 | Rachas de viento (arena o nieve rasante) | Ampliación de partículas | Desierto, nieve, cañón | Bajo | Nada |
| 6 | Ondulación de calor | Efecto con filtro | Desierto, cañón, lava (borrador) | **Sin medir**, posible riesgo | Filtro de desplazamiento de Phaser 4 |
| 7 | Ondulación de agua | Efecto con filtro | Pradera, río, playa (borrador) | **Sin medir** | Igual que el 6 |
| 8 | Oscuridad ambiental | Ampliación de `colorGrade` | Mina, taberna, cuevas | Nulo | Modo de mezcla multiplicativo |
| 9 | Brillo pulsante anclado | Efecto | Cristales de mina, setas y lava (borradores) | Bajo | 1 |
| 10 | Chispas y brasas ascendentes | Ampliación de partículas | Mina, herrería, lava | Bajo | Nada |
| 11 | Ciclo de hora del día | Ampliación de `colorGrade` | Cualquiera | Nulo | Decisión de diseño tuya |
| 12 | Burbujas y estrellas | Ampliación de partículas | Submarino y ruinas (borradores) | Bajo | Solo si se incorporan los borradores |

## Detalle

### 1. Anclaje al fondo
- **Qué hace:** da a un efecto coordenadas en el espacio de la imagen (no de la pantalla) y las desplaza con el fondo a la misma velocidad, incluido el envolvimiento cada 860 px y la copia de la imagen que sigue a la primera.
- **Por qué es necesario:** hoy todos los efectos están fijos en pantalla o flotan libres. Una luz sobre un farol que se mueve con el fondo es imposible sin esto.
- **Parámetros previstos:** lista de puntos `x, y` en píxeles de la imagen, escala, velocidad de fondo (la que ya usa la escena).
- **Condición:** las posiciones se miden a mano sobre cada fondo. Cada imagen necesita su lista. Los fondos con animación horneada habría que anclarlos al fotograma que se use como estático.
- **Los fondos animados originales** (WebP de 167 fotogramas) cambian de posición sin que Phaser conozca la velocidad, por lo que solo se podrían anclar si se pasa a usar el fotograma estático.

### 2. Luz puntual con parpadeo
- **Qué hace:** halo aditivo en un punto, con parpadeo suave determinista (función del tiempo y azar sembrado, como el resto).
- **Parámetros previstos:** color, radio, intensidad, frecuencia y amplitud del parpadeo, lista de puntos.
- **Referencia:** el principio de `iluminar` de HighLoop; no se reutiliza su código tal cual.
- **Riesgo:** duplicar el halo ya pintado en los faroles. Debe poder reducirse a muy poco.

### 3. Humo ascendente
- **Qué hace:** pocas partículas grandes y suaves que suben desde un punto, se ensanchan y se desvanecen, con deriva.
- **Parámetros previstos:** color, velocidad de ascenso, altura, ancho, ritmo, deriva lateral.
- **Limitación:** si el dibujo ya tiene humo pintado, el animado se suma; no se puede eliminar el pintado.

### 4. Precipitación
- **Qué hace:** nuevas formas de partícula (copo, gota, brizna) con caída, balanceo y dos profundidades de tamaño.
- **Dónde encaja:** ampliación natural de `particleField`, que hoy solo tiene `glint` y `leaf`.
- **Parámetros previstos:** forma, densidad, velocidad de caída, balanceo, escala por profundidad.
- **Riesgo:** en nieve, mucha densidad estorba a Lady y a elementos futuros de juego.

### 5. Rachas de viento
- **Qué hace:** partículas alargadas horizontales, rápidas y muy tenues, que cruzan la pantalla en ráfagas.
- **Dónde encaja:** nueva forma en `particleField` (`streak`) con control de dirección.
- **Parámetros previstos:** color, longitud, velocidad, frecuencia de ráfaga, altura de banda.

### 6. Ondulación de calor
- **Qué hace:** distorsión suave del aire en una franja, con un filtro de desplazamiento de Phaser 4 (`addDisplacement`, comprobado que existe en `FilterList`) y una textura de ruido generada en código.
- **Parámetros previstos:** banda (altura y grosor), amplitud, velocidad, intensidad.
- **Riesgos sin comprobar:** rendimiento en móviles; que el filtro sea compatible con `pixelArt` y con el escalado FIT; que no desenfoque. **Requiere una prueba visual tuya antes de decidir.**

### 7. Ondulación de agua
- **Qué hace:** mismo mecanismo que el calor, confinado a la franja del lago o del río, con movimiento más lento y horizontal.
- **Parámetros previstos:** igual que el 6.
- **Riesgo:** bandas muy estrechas; el efecto puede no notarse o dejar bordes visibles. Los destellos (ya existentes) pueden bastar.

### 8. Oscuridad ambiental
- **Qué hace:** oscurece el cuadro con una capa multiplicativa y deja las luces (efecto 2) iluminar en aditivo.
- **Dónde encaja:** ampliación de `colorGrade` con modo de mezcla `MULTIPLY`, sin módulo nuevo.
- **Contexto:** el original aplica un velo negro de 0,35 (exterior) o 0,50 (interior) sobre la parte superior; no está reproducido en 2.0.

### 9. Brillo pulsante anclado
- **Qué hace:** brillo lento y suave en puntos concretos (cristales, setas, lava).
- **Se puede construir como variante del 2** con parámetros distintos (más lento, sin parpadeo irregular).

### 10. Chispas y brasas ascendentes
- **Qué hace:** partículas pequeñas y cálidas que suben, se encogen y se apagan.
- **Dónde encaja:** ampliación de `particleField`, nueva forma `ember`.
- Algunos usos (polvo cálido, polen) ya son posibles con el campo actual configurado; este solo añade movimiento ascendente y decaimiento.

### 11. Ciclo de hora del día
- **Qué hace:** transición lenta entre colores de la capa de color y del halo.
- **Dónde encaja:** extensión de `colorGrade` y `sunGlow` con una lista de claves de color.
- **Nota:** cambia la identidad visual del escenario. Es una decisión tuya, no solo técnica.

### 12. Burbujas y estrellas
- **Solo tienen sentido si se incorporan los borradores** submarino o ruinas. No son prioritarios.

## Qué se puede hacer con la biblioteca actual, sin código nuevo

Solo reconfigurando lo que ya existe (comprobado por las opciones que expone la biblioteca; el resultado visual **no se ha comprobado**): otro color o altura en bruma, halo, rayos y capa de color; destellos, hojas o semillas con otra densidad, tamaño y color; viñeta más fuerte. Con esto sería posible una primera ambientación de ciudad, desierto, nieve, cañón y pradera sin los efectos nuevos, aunque más limitada.

## Observaciones

- Dos efectos (1 y 6) condicionan a varios escenarios y tienen incertidumbres que solo se resuelven probando.
- Los fondos animados originales no admiten anclaje de forma natural (ver 1).
- Ninguna de estas propuestas necesita imágenes nuevas, salvo aves o buitres (hoja de sprites existente sin integrar).
