# 3. Propuesta de efectos por escenario

Estado: propuesta. **No se ha decidido ni implementado nada**; la identidad visual y el orden los decides tú.

## Cómo leer este documento

Efectos que hoy ya están en la biblioteca (`src/game/effects/`): niebla (`createFog`), sombras de follaje (`createDapples`), rayos de luz (`createLightRays`), halo del sol (`createSunGlow`), capa de color (`createColorGrade`), viñeta (`createVignette`) y partículas (`createParticleField`, con las formas "brillo" y "hoja").

Clasificación de cada propuesta:

| Código | Significado |
|---|---|
| **E** | Existe y ya se usa en el bosque; serviría casi igual |
| **C** | Existe en la biblioteca, pero habría que configurarlo de forma muy distinta (colores, zona, velocidad, intensidad) |
| **N** | No existe; habría que desarrollarlo. Si es una ampliación pequeña de un efecto existente se indica "ampliación" |

Restricciones que se aplican a todo (ver doc 2): los fondos son imágenes planas con un desplazamiento horneado, sin capas; no se proponen falsos parallax. Los efectos superpuestos que dependen de un elemento concreto del dibujo (un farol, una chimenea) deben **anclarse a coordenadas del fondo y desplazarse con él**, y eso hoy no existe (ver doc 4).

## Tabla maestra de ambientación

| Escenario | Estado | Efectos propuestos (código) |
|---|---|---|
| Bosque con minas | Utilizado | Ya ambientado: halo, rayos, niebla alta y baja, sombras, polen, hojas, viñeta (E) |
| Ciudad medieval | Utilizado | Halo bajo cálido (C), capa ámbar suave (C), polvo dorado (C), bruma de polvo baja (C), rayos rasantes tenues (C), humo de chimeneas (N), luz de ventanas y farolas (N), viñeta (C) |
| Desierto | Utilizado | Calor en el horizonte (N), polvo y arena al viento (N), bruma de polvo baja (C), halo solar fuerte (C), capa cálida seca (C), viñeta (C) |
| Nieve | Utilizado | Nieve cayendo (N), ráfagas rasantes de nieve (N), destellos de hielo (C), bruma fría baja (C), capa fría (C), halo frío (C) |
| Cañón de las minas | Utilizado | Luz rasante dorada (C), halo bajo anaranjado (C), polvo ámbar (C), calor sobre el suelo (N), bruma de polvo baja (C), viñeta cálida (C) |
| Pradera con lago | Utilizado | Destellos del agua (C), bruma sobre el lago (C), halo amplio (C), rayos muy suaves (C), semillas y polen (C), ondulación del agua (N) |
| Mina interior (3) | Inalcanzable | Oscuridad ambiental (C con ampliación), luz de faroles con parpadeo (N), polvo en el aire iluminado (C), chispas y brasas (C con ampliación), destellos de cristales (N), bruma cálida baja (C), viñeta fuerte (C) |
| Aldea (3) | Inalcanzable | Como la ciudad, más brasas y resplandor de la herrería en la escena 3 (N) |
| Bosque denso | Inalcanzable | Configuración del bosque más intensa: sombras, rayos, bruma, polen, hojas (E) |
| Bosque con rocas y río | Inalcanzable | Rayos suaves (C), destellos y bruma en el río (C), pocas hojas (C) |
| Habitación nocturna | Inalcanzable | Ninguno recomendado como escenario de juego; si se decidiera: parpadeo del monitor y brillo de la ciudad (N), polvo en la lámpara (C) |
| Mapa del bosque | Parcial (Eventos) | Hojas y polen (C), rayos suaves (C), bruma en el valle (C), destellos en el río (N, anclado) |
| Taberna interior | Utilizado (modal) | Luz de faroles con parpadeo (N), polvo flotante (C), viñeta (C) |

## Propuestas detalladas

### Bosque con minas (referencia)
- **Efectos:** los ya implementados (E). Es la base de comparación del resto.
- **Conservar:** composición, minas y torres, claridad del camino.
- **Excesivo:** subir más la niebla taparía las bocas de mina.
- **Limitaciones:** la imagen es plana; el único movimiento de fondo es el desplazamiento de toda la imagen.
- **Nuevos assets:** ninguno.

### Ciudad medieval
| Efecto | Tipo | Aporta |
|---|---|---|
| Halo bajo cálido y capa ámbar muy suave | C | Refuerza la tarde dorada sin cambiar los colores del dibujo |
| Polvo dorado en suspensión | C | Profundidad en el aire de la calle |
| Bruma de polvo baja | C | Separa la calle de las casas sin cortes |
| Rayos rasantes muy tenues | C | Luz entre torres; pocos rayos, baja opacidad |
| Humo de chimeneas | N | Vida en los tejados (emisor anclado a la chimenea) |
| Luz de ventanas y farolas con parpadeo suave | N | Calidez y profundidad (luz anclada) |
- **Conservar:** figuras, banderines, farolas y humo pintados, silueta de la muralla.
- **Excesivo o inadecuado:** hojas y sombras de follaje (no hay copas), rayos intensos (crean ruido sobre la arquitectura), niebla densa que tape las casas.
- **Limitaciones:** el dibujo ya tiene humo pintado fijo; el humo animado se **sumaría** al pintado (no se puede quitar sin modificar la imagen). Las posiciones de chimeneas y luces hay que fijarlas a mano.
- **Nuevos assets:** ninguno; sí coordenadas medidas sobre el fondo.

### Desierto
| Efecto | Tipo | Aporta |
|---|---|---|
| Calor en el horizonte y el suelo | N | Ondulación del aire sobre la arena |
| Polvo y arena al viento | N | Sensación de velocidad y sequedad |
| Bruma de polvo baja | C | Profundidad sobre el suelo |
| Halo solar fuerte y cenital | C | Luz alta y seca |
| Capa cálida seca, suave | C | Cohesión de color |
- **Conservar:** el cielo limpio y la claridad del horizonte, que son su rasgo.
- **Excesivo o inadecuado:** rayos de luz (cielo abierto, no hay copas), niebla densa o fría, hojas, sombras de follaje.
- **Limitaciones:** es el fondo con menos detalle; admite más efecto, pero la distorsión de calor depende de validar el filtro de desplazamiento de Phaser 4 en móviles (no verificado).
- **Nuevos assets:** ninguno. Buitres o aves requerirían una hoja de sprites (existe una en `Desktop\lady-run`, índice 55, sin integrar).

### Nieve
| Efecto | Tipo | Aporta |
|---|---|---|
| Nieve cayendo, 2 profundidades | N | Atmósfera invernal y movimiento |
| Ráfagas rasantes de nieve | N | Viento sobre el suelo |
| Destellos de hielo, poco densos | C | Brillo sobre la superficie |
| Bruma fría baja | C | Separación de planos |
| Capa fría y halo frío | C | Cohesión |
- **Conservar:** el contraste entre el cielo saturado y el suelo blanco, las torres y las minas.
- **Excesivo o inadecuado:** nieve densa o grande (tapa a Lady y a futuros obstáculos), brillos aditivos claros sobre suelo casi blanco (se pierden), rayos de luz.
- **Limitaciones:** el suelo y el camino son casi blancos (`#becee0`, `#ccdaea`); lo claro se funde y lo oscuro llama la atención. La costura del bucle tiene un indicador alto (21,8): revisar.
- **Nuevos assets:** ninguno.

### Cañón de las minas
| Efecto | Tipo | Aporta |
|---|---|---|
| Luz rasante dorada | C | Haces bajos y cálidos acordes al atardecer |
| Halo bajo anaranjado en el horizonte | C | Un sol implícito que el dibujo no muestra |
| Polvo ámbar y bruma de polvo baja | C | Profundidad y textura |
| Calor sobre el suelo | N | Aire caliente |
| Viñeta cálida | C | Foco central |
- **Conservar:** el degradado de cielo, el color de las mesetas y los montículos de mineral.
- **Excesivo o inadecuado:** más tinte naranja (el fondo ya está saturado), niebla blanca o fría, hojas.
- **Limitaciones:** domina el naranja; los efectos claros se pierden y los oscuros ensucian. Costura del bucle con indicador alto (21,5): revisar.
- **Nuevos assets:** ninguno.

### Pradera con lago (incluye la variante `fondo-1`)
| Efecto | Tipo | Aporta |
|---|---|---|
| Destellos sobre el agua, confinados a la franja del lago | C | Brillo de superficie |
| Bruma suave sobre el lago | C | Profundidad al fondo |
| Halo amplio y rayos muy suaves | C | Luz sobre el cielo despejado |
| Semillas y polen flotando | C | Vida en la pradera |
| Ondulación leve del agua | N | Movimiento del lago |
- **Conservar:** el cielo despejado y el azul del lago.
- **Excesivo o inadecuado:** sombras de follaje y hojas (no hay árboles), niebla densa.
- **Limitaciones:** el lago es una franja muy fina; los destellos deben quedar dentro. La ondulación de una banda estrecha depende de validar el filtro de desplazamiento.
- **Nuevos assets:** ninguno.

### Mina interior (3 escenas, inalcanzable)
| Efecto | Tipo | Aporta |
|---|---|---|
| Oscuridad ambiental (equivalente al velo 0,50 del original) | C, con ampliación (modo de mezcla) | Interior cerrado |
| Luz de faroles con parpadeo | N | Faroles vivos (principio de `iluminar` de HighLoop) |
| Polvo flotando en los haces cálidos | C | Aire denso |
| Chispas y brasas | C, con ampliación (que se encojan y suban) | Calor de la mina |
| Destellos de cristales | N | Brillo de mineral |
| Bruma cálida baja y viñeta fuerte | C | Profundidad |
- **Conservar:** la luz propia de los faroles pintados, los cristales azules, el contraste cálido.
- **Excesivo o inadecuado:** rayos de sol, hojas, bruma clara o fría, halo solar.
- **Limitaciones:** los faroles ya están pintados con su halo; la luz añadida debe ser leve para no duplicarlo. Cada una de las 3 escenas tiene posiciones distintas y todas se desplazan. No hay versión estática de ninguna.
- **Nuevos assets:** ninguno. La galería 64 de `Desktop\lady-run` (túnel con luz al fondo) no está integrada.

### Aldea (3 escenas, inalcanzable)
- **Efectos:** los de la ciudad (humo de chimeneas, luz de ventanas, polvo dorado, bruma de polvo baja, halo cálido). En la escena 3, resplandor de la herrería con chispas (N, anclado).
- **Conservar:** la composición y el humo pintado.
- **Excesivo o inadecuado:** hojas, sombras de follaje, rayos intensos.
- **Limitaciones:** las mismas que la ciudad (humo pintado y animado superpuestos; coordenadas manuales). Sin versión estática.
- **Nuevos assets:** ninguno.

### Bosque denso (Historia, inalcanzable)
- **Efectos:** los del bosque con otra intensidad (E): más sombras de follaje, rayos más marcados, bruma baja, polen y hojas. Es el escenario donde mejor encajan.
- **Excesivo:** demasiada sombra tapa el suelo.
- **Limitaciones:** sin versión estática; es el fondo más pesado (16,9 MB).
- **Nuevos assets:** ninguno.

### Bosque con rocas y río (Historia, inalcanzable)
- **Efectos:** rayos suaves (C), destellos y bruma sobre el río (C), pocas hojas (C).
- **Conservar:** el río y las rocas.
- **Limitaciones:** sin versión estática.
- **Nuevos assets:** ninguno.

### Habitación nocturna (8 archivos verticales)
- **Efectos:** no se recomienda ambientarla como escenario de juego: son 941x1672, tienen movimiento propio (el programador y el perro) y, en el tráiler y la parte 1, cambia casi todo el cuadro. Si se decidiera: parpadeo del monitor y brillo de la ciudad en la ventana (N, anclados), polvo en la luz de la lámpara (C).
- **Limitaciones:** formato vertical; superponer efectos puede interferir con las figuras animadas.
- **Hecho relevante:** es material de cinemática; las herramientas de vídeo del proyecto (Remotion) son un mejor encaje. Decisión tuya.

### Mapa del bosque (Eventos)
- **Efectos:** hojas y polen (C), rayos suaves (C), bruma baja en el valle (C), destellos sobre el río (N, anclado: el mapa no se desplaza, por lo que es el caso más sencillo de luz anclada).
- **Conservar:** las huellas de los nodos y su legibilidad.
- **Excesivo:** cualquier efecto que tape los nodos.
- **Limitaciones:** formato vertical; es pantalla de menú con nodos pulsables en React.
- **Nuevos assets:** ninguno.

### Taberna interior (modal de tienda)
- **Efectos:** luz de faroles con parpadeo (N, anclado y estático), polvo flotante (C), viñeta (C).
- **Limitaciones:** es un fondo de una interfaz de React, no de la pista. Aplicar un efecto de Phaser exigiría un lienzo en el modal. Decisión tuya.
- **Nuevos assets:** ninguno.

## Escenarios que no están en el juego (borradores)

Solo si decides incorporarlos. Propuestas orientativas, no evaluadas en detalle:

| Borrador (índice en `Desktop\lady-run`) | Efectos que encajarían | Observación |
|---|---|---|
| Cañón rojo oscuro con lava (87) | Brasas, calor, ceniza, brillo pulsante de la lava (N, anclado) | Ya tiene el tono; evitar tinte adicional |
| Bosque encantado nocturno con cascada y setas (101) | Luciérnagas (C), bruma (C), brillo pulsante de setas (N, anclado), bruma de la cascada (C) | Es de noche: no usar los rayos del sol |
| Fondo submarino (102) | Rayos de luz inclinados (C), burbujas (N), partículas flotantes (C), ondulación (N) | Burbujas y ondulación no existen |
| Ruinas con luna y niebla (103) | Bruma baja (C), halo de luna (C), estrellas (N) | Estrellas no existen |
| Cueva de cristales (104) | Destellos y pulso de brillo (N), bruma (C) | Reflejos del agua |
| Túnel de mina con luz al fondo (64) | Polvo (C), luz volumétrica (C) | Variante de la mina |
| Playa con palmeras (`esenarios-lady-run`, 2) | Destellos de agua (C), ondulación (N), olas (N); gaviotas requieren sprites (hoja en `Desktop\lady-run`, 36) | Es la usada en la composición de HighLoop |
| Desierto del oeste con raíles y tren (45-59) | Calor (N), polvo (N), humo de tren (N) | Existen bandas de raíles y trenes (50-54), sin integrar |

Todos estos borradores tienen proporción 1,78:1 y no están preparados como bucle; habría que prepararlos antes de que un efecto tenga sentido.
