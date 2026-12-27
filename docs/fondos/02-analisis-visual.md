# 2. Análisis visual por escenario

Cómo se hizo: se extrajeron los fotogramas de los WebP y se compuso un mosaico de miniaturas para verlos (se inspeccionaron los archivos con herramientas de imagen, sin abrir el juego ni navegadores). Los colores de la tabla 2.1 son promedios medidos sobre los estáticos; el resto de descripciones son visuales y por tanto aproximadas. Rutas abreviadas igual que en el doc 1.

## Hechos que condicionan cualquier efecto

1. **Animación horneada.** Se midió el desplazamiento entre fotogramas consecutivos de los 14 fondos animados: todos se desplazan **5 px por fotograma (50 px/s) hacia la izquierda, con toda la imagen a la misma velocidad**. Tras compensar ese desplazamiento, el resto de cambios son ruido de compresión. No hay nubes que se muevan aparte, humo, agua, llamas ni cambios de luz en ninguno. (En la fila inferior, el camino da una medida ambigua por su textura repetitiva; el resultado no es concluyente para esa franja.)
2. **Son imágenes planas.** No existen capas separadas (cielo, montañas, árboles, suelo). Cualquier efecto debe superponerse; no se pueden separar planos sin recortar.
3. **Bucle.** El estático de cada fondo es el fotograma 0. La continuidad al repetirse cada 860 px **solo se comprobó a ojo en el bosque**. Para el resto hay un indicador numérico de salto entre el borde derecho y el izquierdo (salto de brillo medio, comparado con el salto típico entre columnas contiguas): bosque 14,7 (típico 7,2), ciudad 5,6 (8,5), desierto 7,4 (3,5), hielo 21,8 (8,2), minas 21,5 (5,6), pradera 9,3 (3,3). Valores muy por encima del típico (hielo, minas) sugieren una costura visible; **debe revisarse antes de usarlos como fondo repetido**.
4. **Los 8 fondos de biomas e Historia (mina 1-3, ciudad 1-3, bosque1-2) no tienen versión estática.** Para usarlos en 2.0 habría que extraer un fotograma, como se hizo con el bosque.
5. **Efecto existente en el original.** Mientras se juega, el original superpone un velo negro semitransparente sobre la parte superior de la pista (`.runner-sky-overlay`, CSS 895-907): opacidad 0,35 en exterior y 0,50 en interior (mina). Es el único tratamiento ambiental del original. Los fondos en 2.0 se ven más claros que en el original salvo que se reproduzca ese velo.
6. **Proporción.** Los horizontales son 860x440 (aprox. 1,95:1). Los borradores del escritorio son 1672x941 (1,78:1), con otra proporción.

## 2.1 Modo Libre (exteriores, utilizados)

### Bosque con minas
- **Qué representa:** claro de bosque con colinas boscosas, torres de vigilancia de madera, pasarelas y bocas de mina excavadas en montículos rocosos. Pradera de hierba y camino de tierra naranja con seto delante.
- **Estilo:** pixel art detallado, luz diurna suave, paleta verde y azul.
- **Colores medios:** cielo `#3b91d4`, horizonte `#778c77`, suelo `#595418`, camino `#b26b29`.
- **Iluminación actual:** difusa y fría, sin fuente de sol visible. Cielo azul con nubes pequeñas.
- **Profundidad:** montañas azuladas al fondo, bosque y estructuras en el plano medio, pradera y camino delante.
- **Zonas para efectos:** cielo abierto (rayos, halo), base del bosque (bruma), pradera (sombras, destellos), aire sobre el camino. Es el escenario que ya tiene ambientación en 2.0.
- **Animación incorporada:** solo desplazamiento.

### Ciudad medieval
- **Qué representa:** calle de una ciudad amurallada con casas de entramado, torres de piedra, banderines, humo de chimeneas, farolas y pequeñas figuras caminando. Suelo de tierra naranja.
- **Estilo:** pixel art detallado, ambiente cálido de tarde.
- **Colores medios:** cielo `#61b2e9`, horizonte `#847d6e`, suelo `#6f4a1f`, camino `#d27f32`.
- **Iluminación:** cálida y baja, cielo azul con nubes doradas en los bordes.
- **Profundidad:** muralla y torres lejanas, casas en primer plano medio, calle delante.
- **Zonas para efectos:** humo sobre las chimeneas, aire cálido sobre la calle, ventanas y faroles, cielo.
- **Animación incorporada:** solo desplazamiento. El humo y las figuras están pintados fijos.
- **Variantes:** este mismo fondo se reutiliza como cuarta escena del bioma Ciudad. Existe una variante cercana en `Desktop\ladyRunItch\bg.png`.

### Desierto
- **Qué representa:** llanura árida con cadenas de montañas de arena, minas lejanas y torres de vigilancia diminutas. Mucho cielo despejado.
- **Estilo:** pixel art más sencillo, composición muy abierta y baja.
- **Colores medios:** cielo `#4aa9e0`, horizonte `#97d4de`, suelo `#b89375`, camino `#e19346`.
- **Iluminación:** luz alta y seca, cielo celeste que aclara hacia el horizonte con tono casi blanco.
- **Profundidad:** capas de montañas lejanas, estructuras diminutas, suelo plano largo.
- **Zonas para efectos:** horizonte (calor), suelo (polvo y viento), cielo despejado.
- **Animación incorporada:** solo desplazamiento. Es el más ligero (7,5 MB) y el de menos detalle.

### Nieve
- **Qué representa:** llanura nevada con montañas con nieve, torres de vigilancia, minas excavadas en montículos nevados y pequeños abetos. Suelo de hielo con borde de cristales.
- **Estilo:** pixel art, contraste fuerte entre cielo azul saturado y suelo blanco.
- **Colores medios:** cielo `#1687e4`, horizonte `#8ba9c6`, suelo `#becee0`, camino `#ccdaea`.
- **Iluminación:** luz fría y brillante, sin sombras largas.
- **Profundidad:** montañas al fondo, estructuras en el plano medio, gran extensión blanca delante.
- **Zonas para efectos:** todo el aire (nieve), suelo (nieve levantada por el viento, destellos), horizonte (bruma fría).
- **Animación incorporada:** solo desplazamiento.
- **Ojo:** el suelo es casi blanco; los destellos o la nieve clara pueden perderse ahí.

### Cañón de las minas
- **Qué representa:** cañón rojizo al atardecer con mesetas y formaciones rocosas, minas excavadas en montículos de mineral, torres y un cartel de raíles. Cielo con degradado de azul a dorado.
- **Estilo:** pixel art con paleta cálida saturada (naranjas y ocres).
- **Colores medios:** cielo `#5495ce`, horizonte `#a9703e`, suelo `#a85518`, camino `#d27f31`.
- **Iluminación:** ya es de atardecer, con luz baja y dorada.
- **Profundidad:** mesetas lejanas, montículos con minas en el plano medio, suelo y raíles delante.
- **Zonas para efectos:** horizonte dorado (halo bajo), suelo (calor y polvo), cielo en degradado.
- **Animación incorporada:** solo desplazamiento. Es el fondo más cargado de color de los seis.
- **Ojo:** su nombre de archivo es "minas", pero es un exterior (el interior está en `escenarios-run/card-1`).

### Pradera con lago
- **Qué representa:** pradera con un lago azul y cordillera nevada al fondo, arbustos en la orilla y un camino de tierra clara. Cielo muy despejado con pocas nubes.
- **Estilo:** pixel art limpio, paleta azul y verde, luz serena.
- **Colores medios:** cielo `#5baee2`, horizonte `#9cd9e4`, suelo `#79959f`, camino `#ca985e`.
- **Iluminación:** diurna y suave; el cielo tiene mucho espacio libre arriba.
- **Profundidad:** montañas lejanas, banda de agua larga y estrecha, orilla con arbustos, camino.
- **Zonas para efectos:** lago (destellos), horizonte (bruma), cielo despejado (halo).
- **Animación incorporada:** solo desplazamiento.
- **Variante:** `GR/fondo-1.webp` (1823x863, estático) es una versión anterior del mismo paisaje, con un camino liso y sin arbustos. Lo aplica el CSS a la pista CPU en el game over.

## 2.2 Biomas (referenciados, inalcanzables)

### Mina interior (3 escenas)
- **Qué representa:** galería de mina excavada en roca marrón oscuro con vigas de madera, estalactitas, faroles encendidos, vagonetas con mineral, cristales azules y salida de luz al fondo. Suelo de tierra naranja.
  - Escena 1: galería con arcos redondos y cristales azules en las esquinas.
  - Escena 2: pared de roca con tres faroles y una vagoneta.
  - Escena 3: pilares y vigas con más mineral y faroles.
- **Estilo:** pixel art con luz de faroles, muy contrastado, interior cerrado.
- **Colores:** marrones oscuros y naranjas con puntos cian de los cristales.
- **Iluminación:** solo los faroles (focos cálidos), el resto oscuro.
- **Zonas para efectos:** alrededor de los faroles, aire de la galería, cristales.
- **Animación incorporada:** solo desplazamiento (los faroles no parpadean).
- **Ojo:** el original aplica a la mina un velo del 0,50. En el borrador `Desktop\lady-run` hay una cuarta galería (túnel con luz al fondo, índice 64) sin usar.

### Aldea (3 escenas)
- **Qué representa:** pueblo rural de casas de madera y teja, con ahumaderos y árboles, vallas, humo de chimenea, siluetas de torres lejanas y suelo de tierra.
  - Escena 1: casas sueltas con valla y cartel, cielo muy amplio.
  - Escena 2: calle densa de casas con toldos y farolas.
  - Escena 3: taller con herrería, grúas de carga y torre.
- **Estilo:** pixel art cálido, tarde dorada.
- **Colores:** cielo azul con nubes doradas, casas ocres y tejados rojizos.
- **Zonas para efectos:** chimeneas y herrería (humo, brasas), aire cálido, cielo.
- **Animación incorporada:** solo desplazamiento.

## 2.3 Historia: bosque (referenciados, inalcanzables)

### Bosque denso
- **Qué representa:** bosque muy cerrado de árboles de copa ancha con hierba y troncos caídos, montañas azuladas al fondo.
- **Estilo:** pixel art, verde saturado, luz difusa.
- **Zonas para efectos:** bajo la copa, sobre el suelo. Es el escenario donde mejor encajarían sombras de follaje y haces de luz.
- **Animación:** solo desplazamiento.

### Bosque con rocas y río
- **Qué representa:** hilera de pinos sobre montículos de roca, una franja de río en primer plano y cordillera lejana.
- **Zonas para efectos:** río (destellos), base de los pinos (bruma).
- **Animación:** solo desplazamiento.

## 2.4 Fondos verticales (941x1672)

### Habitación nocturna (8 archivos)
- **Qué representa:** habitación de un programador al atardecer-noche, con ventana hacia una ciudad con cielo rosa, escritorio con monitor, cama, plantas, puerta abierta y un perro blanco. Paleta azul verdosa con luz cálida de lámpara.
- **Variantes:** selección de capítulo (estático, sin personaje), 3 fondos de menú, tráiler, y las partes 0, 0,5 y 1 del prólogo. Representan momentos distintos de la misma escena.
- **Animación incorporada (se midió):** en los menús y la parte 0 cambia solo la zona del escritorio y el suelo (aprox. entre un 14 y un 26 % del cuadro). En el **tráiler** y la **parte 1** (52 y 43 fotogramas) cambia casi todo el cuadro: es una secuencia narrativa en la que el programador es absorbido por la pantalla con un destello dorado y el perro lo sigue.
- **Para efectos:** no es un fondo de juego sino cinemática; las figuras ya están animadas. Encaja mejor con la producción de vídeo (Remotion) que con efectos de escenario.

### Mapa del bosque
- **Qué representa:** mapa cenital de un bosque con río, cascadas, caminos de tierra, puentes y huellas de pata como nodos; una cueva con cabeza de lobo y antorchas al final.
- **Animación incorporada:** 12 fotogramas a 200 ms (un 40 % del cuadro cambia: agua y antorchas).
- **Zonas para efectos:** hojas, destellos, rayos de luz sobre el bosque.

### Taberna interior
- **Qué representa:** almacén o taberna subterránea con barriles, cofres, faroles y un suelo central vacío. Estilo más pictórico que el resto.
- **Uso:** fondo del modal de la tienda (interfaz de React, no la pista).
- **Animación:** ninguna (PNG estático).

## 2.5 Borradores del escritorio

Fuente: hojas de miniaturas de `Desktop\lady-run` (118 imágenes) y de `Desktop\esenarios-lady-run`. Los números son el orden alfabético en la carpeta. **Aproximado, sin verificar contra el código**; los sprites, iconos, capturas de UI y personajes de esa carpeta no se detallan.

| Grupo | Índices | Qué son |
|---|---|---|
| Variantes del desierto y del oeste | 45-49, 56-60 | Diez imágenes: paisajes de desierto con y sin pueblo de madera, con raíles o con cañón, y una banda de cielo y dunas (60) |
| Interiores de mina | 61-64 | Cuatro galerías; las tres primeras son las del juego, **la 64 (túnel con luz al fondo) no está en el juego** |
| Pueblos | 65-68, 81, 83, 84, 112 | Variantes de ciudad y aldea |
| Variantes cálidas | 82, 85, 86, 87 | Cañón con tren; cañón al atardecer (es `libre-minas`); nieve (es `libre-hielo`); **cañón rojo oscuro con lava, sin usar** |
| Fantasía | 101, 102, 103, 104 | **Bosque encantado de noche con cascada y setas luminosas; fondo submarino; ruinas con luna y niebla; cueva de cristales. Ninguno está en el juego** |
| Pradera | 33, 42 | Pradera con lago; ambas tienen las mismas dimensiones que `fondo-1.webp` (1823x863), probablemente son sus versiones sin recortar, no verificado |
| Mapas y fondos verticales | 13, 93, 94, 95, 96, 97, 105, 116, 117 | Mapas de cañón, ciudad y bosque con caminos |
| Fondos auxiliares | 14, 15, 16, 17, 32 | Textura de agua, degradado de cielo, dos siluetas de ciudad, camino nocturno |
| Habitación | 91, 92 | Fotogramas de la habitación (vertical) |
| Franjas de raíles y trenes | 50-54 | Cinco bandas (2172x724) |
| Hojas de sprites útiles para efectos | 34, 35, 36, 41, 55, 100 | Abetos, nubes, gaviotas y aves, plataformas, buitres, arbustos |
| Franjas de iconos de bioma | 28, 29, 30 | Miniaturas de biomas: nieve, desierto, montañas, lava; bosque, vacío, ruinas, rosa; y variantes verdosas y nocturnas. Sugieren biomas planeados; **no verificado** |

Fuentes en `Desktop\esenarios-lady-run`: pradera con río (índice 0, no está en el juego tal cual), bosque denso (1; coincide en tema con `bosque1`), **playa con palmeras (2, no está en el juego)** y bosque con minas (3; origen de `libre-bosque`).

Importante para decidir: estos borradores tienen proporción 1,78:1, están sin recortar al formato de pista y, en general, **no existen como bucle**; solo los fondos del juego fueron convertidos a animación en bucle.
